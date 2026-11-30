import type { CopiedPhotoView, PhotoAsset, PhotoPlacement, Rect } from "../types";

export const MIN_PHOTO_SCALE = 0.25;
export const MAX_PHOTO_SCALE = 4;

export type CoverTransform = {
  width: number;
  height: number;
  x: number;
  y: number;
  scale: number;
};

export function getTrayPhotos(
  photos: PhotoAsset[],
  _placements: Record<string, PhotoPlacement | undefined>,
): PhotoAsset[] {
  return photos;
}

export function getCoverTransform(photo: PhotoAsset, rect: Rect): CoverTransform {
  const scale = Math.max(rect.width / photo.width, rect.height / photo.height);
  const width = photo.width * scale;
  const height = photo.height * scale;

  return {
    width,
    height,
    x: rect.x + (rect.width - width) / 2,
    y: rect.y + (rect.height - height) / 2,
    scale,
  };
}

export function createCoverPlacement(
  photo: PhotoAsset,
  cellRect: Rect,
  canvasRect: Rect,
): PhotoPlacement {
  const refLength = Math.max(canvasRect.width, canvasRect.height);
  const centerX =
    canvasRect.width > 0 ? (cellRect.x + cellRect.width / 2 - canvasRect.x) / canvasRect.width : 0.5;
  const centerY =
    canvasRect.height > 0 ? (cellRect.y + cellRect.height / 2 - canvasRect.y) / canvasRect.height : 0.5;

  if (photo.width <= 0 || photo.height <= 0 || refLength <= 0) {
    return {
      photoId: photo.id,
      centerX,
      centerY,
      baseWidth: 1,
      scale: 1,
    };
  }

  const cover = getCoverTransform(photo, cellRect);
  return {
    photoId: photo.id,
    centerX,
    centerY,
    baseWidth: cover.width / refLength,
    scale: 1,
  };
}

export function getPlacedImageRect(
  placement: PhotoPlacement,
  photo: PhotoAsset,
  canvasRect: Rect,
): Rect {
  const refLength = Math.max(canvasRect.width, canvasRect.height);
  const width = placement.baseWidth * placement.scale * refLength;
  const height = photo.width > 0 ? width * (photo.height / photo.width) : width;

  return {
    x: canvasRect.x + placement.centerX * canvasRect.width - width / 2,
    y: canvasRect.y + placement.centerY * canvasRect.height - height / 2,
    width,
    height,
  };
}

export function clampImageRectPosition(
  position: { x: number; y: number },
  imageSize: { width: number; height: number },
  cellRect: Rect,
): { x: number; y: number } {
  const edgeAX = cellRect.x;
  const edgeBX = cellRect.x + cellRect.width - imageSize.width;
  const edgeAY = cellRect.y;
  const edgeBY = cellRect.y + cellRect.height - imageSize.height;

  return {
    x: Math.min(Math.max(edgeAX, edgeBX), Math.max(Math.min(edgeAX, edgeBX), position.x)),
    y: Math.min(Math.max(edgeAY, edgeBY), Math.max(Math.min(edgeAY, edgeBY), position.y)),
  };
}

export function clampPlacementToCell(
  placement: PhotoPlacement,
  photo: PhotoAsset,
  cellRect: Rect,
  canvasRect: Rect,
): PhotoPlacement {
  if (
    cellRect.width <= 0 ||
    cellRect.height <= 0 ||
    canvasRect.width <= 0 ||
    canvasRect.height <= 0
  ) {
    return placement;
  }

  const rect = getPlacedImageRect(placement, photo, canvasRect);
  const clamped = clampImageRectPosition(rect, rect, cellRect);

  return {
    ...placement,
    centerX: (clamped.x + rect.width / 2 - canvasRect.x) / canvasRect.width,
    centerY: (clamped.y + rect.height / 2 - canvasRect.y) / canvasRect.height,
  };
}

export function panPlacement(
  placement: PhotoPlacement,
  nextImageX: number,
  nextImageY: number,
  photo: PhotoAsset,
  cellRect: Rect,
  canvasRect: Rect,
): PhotoPlacement {
  if (canvasRect.width <= 0 || canvasRect.height <= 0) {
    return placement;
  }

  const rect = getPlacedImageRect(placement, photo, canvasRect);
  const moved: PhotoPlacement = {
    ...placement,
    centerX: (nextImageX + rect.width / 2 - canvasRect.x) / canvasRect.width,
    centerY: (nextImageY + rect.height / 2 - canvasRect.y) / canvasRect.height,
  };
  return clampPlacementToCell(moved, photo, cellRect, canvasRect);
}

export function zoomPlacement(
  placement: PhotoPlacement,
  photo: PhotoAsset,
  cellRect: Rect,
  canvasRect: Rect,
  nextScale: number,
  maxScale = MAX_PHOTO_SCALE,
  minScale = MIN_PHOTO_SCALE,
): PhotoPlacement {
  const scale = Math.min(maxScale, Math.max(minScale, nextScale));
  return clampPlacementToCell({ ...placement, scale }, photo, cellRect, canvasRect);
}

export function centerPlacementAxis(
  placement: PhotoPlacement,
  axis: "horizontal" | "vertical",
  cellRect: Rect,
  canvasRect: Rect,
): PhotoPlacement {
  if (axis === "horizontal") {
    if (canvasRect.width <= 0) {
      return placement;
    }
    return {
      ...placement,
      centerX: (cellRect.x + cellRect.width / 2 - canvasRect.x) / canvasRect.width,
    };
  }

  if (canvasRect.height <= 0) {
    return placement;
  }

  return {
    ...placement,
    centerY: (cellRect.y + cellRect.height / 2 - canvasRect.y) / canvasRect.height,
  };
}

export function copyPlacementView(
  placement: PhotoPlacement,
  photo: PhotoAsset,
  cellRect: Rect,
  canvasRect: Rect,
): CopiedPhotoView {
  const cover = getCoverTransform(photo, cellRect);
  const imageRect = getPlacedImageRect(placement, photo, canvasRect);
  const rawScale = cover.width > 0 ? imageRect.width / cover.width : placement.scale;
  const scale = Math.min(
    MAX_PHOTO_SCALE,
    Math.max(MIN_PHOTO_SCALE, Number.isFinite(rawScale) ? rawScale : placement.scale),
  );
  const offsetXRatio =
    cellRect.width > 0
      ? (imageRect.x + imageRect.width / 2 - (cellRect.x + cellRect.width / 2)) / cellRect.width
      : 0;
  const offsetYRatio =
    cellRect.height > 0
      ? (imageRect.y + imageRect.height / 2 - (cellRect.y + cellRect.height / 2)) / cellRect.height
      : 0;

  return {
    scale,
    offsetXRatio,
    offsetYRatio,
  };
}

export function applyCopiedPlacementView(
  view: CopiedPhotoView,
  photo: PhotoAsset,
  cellRect: Rect,
  canvasRect: Rect,
): PhotoPlacement {
  const base = createCoverPlacement(photo, cellRect, canvasRect);
  const scale = Math.min(MAX_PHOTO_SCALE, Math.max(MIN_PHOTO_SCALE, view.scale));
  const centerX =
    canvasRect.width > 0
      ? (cellRect.x + cellRect.width / 2 + view.offsetXRatio * cellRect.width - canvasRect.x) /
        canvasRect.width
      : base.centerX;
  const centerY =
    canvasRect.height > 0
      ? (cellRect.y + cellRect.height / 2 + view.offsetYRatio * cellRect.height - canvasRect.y) /
        canvasRect.height
      : base.centerY;

  return clampPlacementToCell(
    {
      ...base,
      scale,
      centerX,
      centerY,
    },
    photo,
    cellRect,
    canvasRect,
  );
}

export async function getImageSize(src: string): Promise<{ width: number; height: number }> {
  const image = new Image();
  image.decoding = "async";

  await new Promise<void>((resolve, reject) => {
    image.onload = () => resolve();
    image.onerror = () => reject(new Error("Unable to load image."));
    image.src = src;
  });

  return {
    width: image.naturalWidth,
    height: image.naturalHeight,
  };
}
