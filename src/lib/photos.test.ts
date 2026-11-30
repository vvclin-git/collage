import { describe, expect, it } from "vitest";
import type { PhotoAsset } from "../types";
import {
  applyCopiedPlacementView,
  centerPlacementAxis,
  copyPlacementView,
  createCoverPlacement,
  getCoverTransform,
  getPlacedImageRect,
  getTrayPhotos,
  MAX_PHOTO_SCALE,
  MIN_PHOTO_SCALE,
  panPlacement,
  zoomPlacement,
} from "./photos";

const photo: PhotoAsset = {
  id: "photo-1",
  src: "blob:test",
  fileName: "test.jpg",
  width: 400,
  height: 200,
  mimeType: "image/jpeg",
};

describe("photo utilities", () => {
  it("keeps all imported photos in the tray even when placed", () => {
    expect(
      getTrayPhotos(
        [photo, { ...photo, id: "photo-2" }],
        { cell: { photoId: "photo-1", centerX: 0.5, centerY: 0.5, baseWidth: 1, scale: 1 } },
      ).map((item) => item.id),
    ).toEqual(["photo-1", "photo-2"]);
  });

  it("computes cover transform", () => {
    expect(getCoverTransform(photo, { x: 0, y: 0, width: 100, height: 100 })).toEqual({
      width: 200,
      height: 100,
      x: -50,
      y: 0,
      scale: 0.5,
    });
  });

  it("creates canvas-normalized cover placements that scale consistently across canvas sizes", () => {
    const previewCanvas = { x: 20, y: 10, width: 400, height: 400 };
    const previewCell = { x: 20, y: 10, width: 200, height: 400 };
    const placement = createCoverPlacement(photo, previewCell, previewCanvas);

    expect(placement).toEqual({
      photoId: "photo-1",
      centerX: 0.25,
      centerY: 0.5,
      baseWidth: 2,
      scale: 1,
    });

    expect(getPlacedImageRect(placement, photo, previewCanvas)).toEqual({
      x: -280,
      y: 10,
      width: 800,
      height: 400,
    });

    const exportCanvas = { x: 0, y: 0, width: 2048, height: 2048 };
    const exportRect = getPlacedImageRect(placement, photo, exportCanvas);
    expect(exportRect.width).toBeCloseTo(4096);
    expect(exportRect.height).toBeCloseTo(2048);
    expect(exportRect.x).toBeCloseTo(-1536);
    expect(exportRect.y).toBeCloseTo(0);
  });

  it("preserves photo aspect ratio and relative focal position when canvas aspect changes", () => {
    const squareCanvas = { x: 0, y: 0, width: 1000, height: 1000 };
    const placement = createCoverPlacement(photo, squareCanvas, squareCanvas);
    const wideCanvas = { x: 0, y: 0, width: 1600, height: 900 };
    const wideRect = getPlacedImageRect(placement, photo, wideCanvas);

    expect(wideRect.width / wideRect.height).toBeCloseTo(photo.width / photo.height);
    expect(wideRect.x + wideRect.width / 2).toBeCloseTo(wideCanvas.width * 0.5);
    expect(wideRect.y + wideRect.height / 2).toBeCloseTo(wideCanvas.height * 0.5);
  });

  it("clamps panning cleanly for both full-bleed photos and smaller photos with blank margins", () => {
    const canvas = { x: 0, y: 0, width: 200, height: 200 };
    const cell = { x: 0, y: 0, width: 100, height: 100 };
    const coverPlacement = createCoverPlacement(photo, cell, canvas);

    const pannedFullBleed = panPlacement(coverPlacement, 50, 20, photo, cell, canvas);
    const fullBleedRect = getPlacedImageRect(pannedFullBleed, photo, canvas);
    expect(fullBleedRect.x).toBeCloseTo(0);
    expect(fullBleedRect.y).toBeCloseTo(0);

    const smallerPlacement = { ...coverPlacement, scale: 0.4 };
    const pannedSmaller = panPlacement(smallerPlacement, 15, 25, photo, cell, canvas);
    const smallerRect = getPlacedImageRect(pannedSmaller, photo, canvas);
    expect(smallerRect.x).toBeCloseTo(15);
    expect(smallerRect.y).toBeCloseTo(25);

    const clampedSmaller = panPlacement(smallerPlacement, 999, 999, photo, cell, canvas);
    const clampedSmallerRect = getPlacedImageRect(clampedSmaller, photo, canvas);
    expect(clampedSmallerRect.x).toBeCloseTo(100 - clampedSmallerRect.width);
    expect(clampedSmallerRect.y).toBeCloseTo(100 - clampedSmallerRect.height);
  });

  it("clamps zoom scale to supported bounds without forcing cover refit", () => {
    const canvas = { x: 0, y: 0, width: 200, height: 200 };
    const cell = { x: 0, y: 0, width: 100, height: 100 };
    const placement = { photoId: "photo-1", centerX: 0.25, centerY: 0.25, baseWidth: 1, scale: 1 };

    const zoomedIn = zoomPlacement(placement, photo, cell, canvas, 9);
    expect(zoomedIn.scale).toBe(MAX_PHOTO_SCALE);
    expect(zoomedIn.centerX).toBeCloseTo(0.25);
    expect(zoomedIn.centerY).toBeCloseTo(0.25);

    const zoomedOut = zoomPlacement(placement, photo, cell, canvas, 0.01);
    expect(zoomedOut.scale).toBe(MIN_PHOTO_SCALE);
  });

  it("centers a placed photo horizontally or vertically without changing zoom or the other axis", () => {
    const canvas = { x: 20, y: 10, width: 400, height: 200 };
    const cell = { x: 220, y: 10, width: 200, height: 200 };
    const placement = { photoId: "photo-1", centerX: 0.62, centerY: 0.31, baseWidth: 0.9, scale: 1.8 };

    const centeredH = centerPlacementAxis(placement, "horizontal", cell, canvas);
    expect(centeredH.centerX).toBeCloseTo(0.75);
    expect(centeredH.centerY).toBe(0.31);
    expect(centeredH.baseWidth).toBe(0.9);
    expect(centeredH.scale).toBe(1.8);

    const centeredV = centerPlacementAxis(centeredH, "vertical", cell, canvas);
    expect(centeredV.centerX).toBeCloseTo(0.75);
    expect(centeredV.centerY).toBeCloseTo(0.5);
    expect(centeredV.baseWidth).toBe(0.9);
    expect(centeredV.scale).toBe(1.8);
  });

  it("copies and pastes cell-relative zoom and offset across different cell sizes while preserving target photo", () => {
    const canvas = { x: 0, y: 0, width: 600, height: 300 };
    const sourceCell = { x: 0, y: 0, width: 200, height: 300 };
    const targetCell = { x: 200, y: 0, width: 400, height: 300 };
    const targetPhoto: PhotoAsset = {
      id: "photo-2",
      src: "blob:two",
      fileName: "two.jpg",
      width: 300,
      height: 300,
      mimeType: "image/jpeg",
    };

    const sourceBase = createCoverPlacement(photo, sourceCell, canvas);
    const sourcePlacement = {
      ...sourceBase,
      scale: 2,
      centerX: (100 + 40) / canvas.width,
      centerY: (150 - 30) / canvas.height,
    };

    const copied = copyPlacementView(sourcePlacement, photo, sourceCell, canvas);
    expect(copied.scale).toBeCloseTo(2);
    expect(copied.offsetXRatio).toBeCloseTo(0.2);
    expect(copied.offsetYRatio).toBeCloseTo(-0.1);

    const pasted = applyCopiedPlacementView(copied, targetPhoto, targetCell, canvas);
    expect(pasted.photoId).toBe("photo-2");
    expect(pasted.scale).toBeCloseTo(2);
    const pastedRect = getPlacedImageRect(pasted, targetPhoto, canvas);
    expect(pastedRect.x + pastedRect.width / 2).toBeCloseTo(400 + 0.2 * 400);
    expect(pastedRect.y + pastedRect.height / 2).toBeCloseTo(150 - 0.1 * 300);
  });
});
