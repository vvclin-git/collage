import { describe, expect, it, vi } from "vitest";
import type { AppState } from "../types";
import {
  createDefaultExportFileName,
  getExportDrawPlan,
  getExportFileName,
  getExportRect,
} from "./export";
import { fitAspectRect, getPreviewSpacingScale, getRenderableLeafRects } from "./layout";
import { createCoverPlacement, getPlacedImageRect, panPlacement } from "./photos";

describe("export sizing", () => {
  it("keeps the longest custom-ratio dimension at the requested size", () => {
    expect(
      getExportRect({ kind: "custom", width: 7, height: 3 }, 2048),
    ).toEqual({ x: 0, y: 0, width: 2048, height: 878 });
    expect(
      getExportRect({ kind: "custom", width: 2, height: 5 }, 2048),
    ).toEqual({ x: 0, y: 0, width: 819, height: 2048 });
  });
});

describe("export filenames", () => {
  it("preserves an explicit filename override", () => {
    expect(getExportFileName({ fileName: "family.png" })).toBe("family.png");
  });

  it("uses a millisecond timestamp and sequences exports in the same millisecond", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 6, 1, 9, 8, 7, 6));

    expect(createDefaultExportFileName()).toBe("collage-20260701-090807-006.png");
    expect(createDefaultExportFileName()).toBe("collage-20260701-090807-006-1.png");
    expect(createDefaultExportFileName()).toBe("collage-20260701-090807-006-2.png");

    vi.advanceTimersByTime(1);
    expect(createDefaultExportFileName()).toBe("collage-20260701-090807-007.png");
    vi.useRealTimers();
  });
});

describe("export transform parity", () => {
  it("matches preview geometry across default and non-default export sizes", () => {
    const photo = {
      id: "photo-1",
      src: "blob:one",
      fileName: "one.jpg",
      width: 1600,
      height: 900,
      mimeType: "image/jpeg",
    };
    const state: AppState = {
      workflowStep: "edit-collage",
      layout: {
        root: {
          id: "split-1",
          type: "split",
          direction: "vertical",
          ratio: 0.4,
          children: [
            { id: "left", type: "leaf" },
            { id: "right", type: "leaf" },
          ],
        },
        gap: 24,
        padding: 16,
        aspectRatio: { kind: "preset", value: "4:3" },
      },
      photos: [photo],
      placements: {},
    };

    const previewStage = { x: 0, y: 0, width: 640, height: 480 };
    const previewCanvas = fitAspectRect(previewStage, state.layout.aspectRatio);
    const previewScale = getPreviewSpacingScale(previewStage, state.layout.aspectRatio);
    const previewLeaves = getRenderableLeafRects(state.layout, previewStage, previewScale);
    const leftPreview = previewLeaves[0]!;
    const initial = createCoverPlacement(photo, leftPreview.rect, previewCanvas);
    const initialRect = getPlacedImageRect(initial, photo, previewCanvas);
    const panned = panPlacement(
      { ...initial, scale: 1.5 },
      initialRect.x + 40,
      initialRect.y - 25,
      photo,
      leftPreview.rect,
      previewCanvas,
    );
    state.placements.left = panned;

    const previewImageRect = getPlacedImageRect(panned, photo, previewCanvas);

    for (const exportSize of [2048, 1024]) {
      const plan = getExportDrawPlan(state, exportSize);
      const scaleFactor = plan.rect.width / previewCanvas.width;
      const exportedLeft = plan.cells.find((cell) => cell.leaf.id === "left");
      const exportedRight = plan.cells.find((cell) => cell.leaf.id === "right");

      expect(exportedRight?.photo).toBeUndefined();
      expect(exportedLeft?.imageRect).toBeDefined();
      if (!exportedLeft?.imageRect) continue;

      expect(exportedLeft.leaf.rect.x).toBeCloseTo((leftPreview.rect.x - previewCanvas.x) * scaleFactor, 3);
      expect(exportedLeft.leaf.rect.width).toBeCloseTo(leftPreview.rect.width * scaleFactor, 3);
      expect(exportedLeft.imageRect.x).toBeCloseTo((previewImageRect.x - previewCanvas.x) * scaleFactor, 3);
      expect(exportedLeft.imageRect.y).toBeCloseTo((previewImageRect.y - previewCanvas.y) * scaleFactor, 3);
      expect(exportedLeft.imageRect.width).toBeCloseTo(previewImageRect.width * scaleFactor, 3);
      expect(exportedLeft.imageRect.height).toBeCloseTo(previewImageRect.height * scaleFactor, 3);
    }
  });
});
