import { describe, expect, it } from "vitest";
import type { CollageNode, LayoutState } from "../types";
import {
  aspectRatioToSliderPosition,
  aspectRatioValue,
  clampRatio,
  clampSplitHandlePosition,
  collapseSplit,
  collectLeafIds,
  createWeightedLinearLayout,
  formatAspectRatioLabel,
  formatAspectValue,
  getCanonicalCanvasRect,
  getPreviewSpacingScale,
  equalizeSplitChildren,
  equalizeSelectedLeaves,
  getRenderableLeafRects,
  getSplitGesture,
  getSplitHandleRatio,
  getSplitHandles,
  layoutNode,
  parseCustomAspectRatio,
  removeSplit,
  sliderPositionToAspectRatio,
  splitLeaf,
  updateSplitRatio,
} from "./layout";

const root: CollageNode = { id: "root", type: "leaf" };

describe("layout engine", () => {
  describe("weighted linear layouts", () => {
    it("creates one leaf for one weight", () => {
      const result = createWeightedLinearLayout([3], "vertical");

      expect(result.ok).toBe(true);
      if (!result.ok) return;
      expect(result.root).toEqual({ id: result.leafIds[0], type: "leaf" });
      expect(result.leafIds).toHaveLength(1);
    });

    it("creates a proportional two-cell split", () => {
      const result = createWeightedLinearLayout([1, 3], "vertical");

      expect(result.ok).toBe(true);
      if (!result.ok || result.root.type !== "split") return;
      expect(result.root.direction).toBe("vertical");
      expect(result.root.ratio).toBe(0.25);
    });

    it("uses subtree weight sums for a balanced three-cell tree", () => {
      const result = createWeightedLinearLayout([1, 2, 3], "horizontal");

      expect(result.ok).toBe(true);
      if (!result.ok || result.root.type !== "split") return;
      expect(result.root.direction).toBe("horizontal");
      expect(result.root.ratio).toBeCloseTo(1 / 6);
      expect(result.root.children[1].type).toBe("split");
      if (result.root.children[1].type !== "split") return;
      expect(result.root.children[1].ratio).toBeCloseTo(2 / 5);
    });

    it("keeps seven-photo partitions balanced and contiguous", () => {
      const result = createWeightedLinearLayout([1, 1, 1, 1, 1, 1, 1], "vertical");

      expect(result.ok).toBe(true);
      if (!result.ok || result.root.type !== "split") return;
      expect(result.root.ratio).toBeCloseTo(3 / 7);
      expect(layoutNode(result.root, { x: 0, y: 0, width: 700, height: 100 }).map(({ rect }) => rect.width)).toEqual(
        Array(7).fill(100),
      );
    });

    it("clamps extreme subtree ratios deterministically", () => {
      const first = createWeightedLinearLayout([1e-300, 1e300], "vertical");
      const second = createWeightedLinearLayout([1e-300, 1e300], "vertical");

      expect(first.ok).toBe(true);
      expect(second.ok).toBe(true);
      if (!first.ok || !second.ok || first.root.type !== "split" || second.root.type !== "split") return;
      expect(first.root.ratio).toBe(0.15);
      expect(second.root.ratio).toBe(0.15);
    });

    it.each([
      { weights: [], reason: "empty-weights" },
      { weights: [0], reason: "invalid-weight" },
      { weights: [-1], reason: "invalid-weight" },
      { weights: [Number.NaN], reason: "invalid-weight" },
      { weights: [Number.POSITIVE_INFINITY], reason: "invalid-weight" },
    ] as const)("rejects $reason input $weights", ({ weights, reason }) => {
      expect(createWeightedLinearLayout(weights, "vertical")).toEqual({ ok: false, reason });
    });

    it("returns leaf IDs in visual order for either direction", () => {
      for (const direction of ["vertical", "horizontal"] as const) {
        const result = createWeightedLinearLayout([7, 1, 4, 2, 8, 3, 5], direction);
        expect(result.ok).toBe(true);
        if (!result.ok) continue;
        expect(layoutNode(result.root, { x: 0, y: 0, width: 100, height: 100 }).map(({ id }) => id)).toEqual(
          result.leafIds,
        );
        expect(new Set(result.leafIds).size).toBe(7);
      }
    });
  });

  it("returns one rect for a leaf node", () => {
    expect(layoutNode(root, { x: 0, y: 0, width: 100, height: 80 })).toEqual([
      { id: "root", rect: { x: 0, y: 0, width: 100, height: 80 } },
    ]);
  });

  it("calculates vertical and horizontal nested splits", () => {
    const tree: CollageNode = {
      id: "split-a",
      type: "split",
      direction: "vertical",
      ratio: 0.4,
      children: [
        { id: "left", type: "leaf" },
        {
          id: "split-b",
          type: "split",
          direction: "horizontal",
          ratio: 0.25,
          children: [
            { id: "top", type: "leaf" },
            { id: "bottom", type: "leaf" },
          ],
        },
      ],
    };

    expect(layoutNode(tree, { x: 0, y: 0, width: 100, height: 80 })).toEqual([
      { id: "left", rect: { x: 0, y: 0, width: 40, height: 80 } },
      { id: "top", rect: { x: 40, y: 0, width: 60, height: 20 } },
      { id: "bottom", rect: { x: 40, y: 20, width: 60, height: 60 } },
    ]);
  });

  it("splits only the requested leaf, retains original leaf as first child, and clamps ratio", () => {
    const next = splitLeaf(root, "root", "vertical", 0.95);

    expect(next.type).toBe("split");
    if (next.type === "split") {
      expect(next.direction).toBe("vertical");
      expect(next.ratio).toBe(0.85);
      expect(next.children).toHaveLength(2);
      expect(next.children[0]).toEqual({ id: "root", type: "leaf" });
      expect(next.children[1].type).toBe("leaf");
      expect(next.children[1].id).not.toBe("root");
    }
  });

  it("preserves unaffected subtrees when splitting nested leaves", () => {
    const untouched: CollageNode = { id: "right", type: "leaf" };
    const tree: CollageNode = {
      id: "root-split",
      type: "split",
      direction: "vertical",
      ratio: 0.5,
      children: [{ id: "left", type: "leaf" }, untouched],
    };

    const next = splitLeaf(tree, "left", "horizontal", 0.4);
    expect(next.type).toBe("split");
    if (next.type !== "split") return;
    expect(next.children[1]).toBe(untouched);
    expect(next.children[0].type).toBe("split");
    if (next.children[0].type !== "split") return;
    expect(next.children[0].children[0]).toEqual({ id: "left", type: "leaf" });
    expect(next.children[0].children[1].id).not.toBe("left");
  });

  it("collapses subtrees deterministically in visual order and reports removed IDs", () => {
    const unaffected: CollageNode = { id: "outside", type: "leaf" };
    const tree: CollageNode = {
      id: "outer",
      type: "split",
      direction: "vertical",
      ratio: 0.5,
      children: [
        unaffected,
        {
          id: "inner",
          type: "split",
          direction: "horizontal",
          ratio: 0.5,
          children: [
            { id: "top", type: "leaf" },
            {
              id: "deep",
              type: "split",
              direction: "vertical",
              ratio: 0.5,
              children: [
                { id: "bottom-left", type: "leaf" },
                { id: "bottom-right", type: "leaf" },
              ],
            },
          ],
        },
      ],
    };

    const keepOccupied = collapseSplit(tree, "inner", new Set(["bottom-left", "bottom-right"]));
    expect(keepOccupied.retainedLeafId).toBe("bottom-left");
    expect(keepOccupied.removedLeafIds).toEqual(["top", "bottom-right"]);
    expect(keepOccupied.removedSplitIds).toEqual(["inner", "deep"]);
    expect(collectLeafIds(keepOccupied.root)).toEqual(["outside", "bottom-left"]);
    if (keepOccupied.root.type === "split") {
      expect(keepOccupied.root.children[0]).toBe(unaffected);
    }

    const keepEmptyFirst = collapseSplit(tree, "inner", new Set(["outside"]));
    expect(keepEmptyFirst.retainedLeafId).toBe("top");
    expect(keepEmptyFirst.removedLeafIds).toEqual(["bottom-left", "bottom-right"]);
    expect(collectLeafIds(keepEmptyFirst.root)).toEqual(["outside", "top"]);
  });

  it("computes canonical unit canvas rectangles preserving aspect ratio", () => {
    expect(getCanonicalCanvasRect({ kind: "preset", value: "16:9" })).toEqual({
      x: 0,
      y: 0,
      width: 1,
      height: 9 / 16,
    });
    expect(getCanonicalCanvasRect({ kind: "preset", value: "9:16" })).toEqual({
      x: 0,
      y: 0,
      width: 9 / 16,
      height: 1,
    });
  });

  it("updates and removes split nodes immutably", () => {
    const tree = splitLeaf(root, "root", "horizontal", 0.5);
    if (tree.type !== "split") {
      throw new Error("Expected split.");
    }

    const updated = updateSplitRatio(tree, tree.id, 0.1);
    expect(updated).not.toBe(tree);
    expect(updated.type).toBe("split");
    if (updated.type === "split") {
      expect(updated.ratio).toBe(0.15);
    }

    const removed = removeSplit(updated, tree.id);
    expect(removed.type).toBe("leaf");
  });

  it("applies aspect ratio, padding, and gap", () => {
    const layout: LayoutState = {
      root,
      gap: 10,
      padding: 20,
      aspectRatio: { kind: "preset", value: "1:1" },
    };

    expect(getRenderableLeafRects(layout, { x: 0, y: 0, width: 200, height: 100 })).toEqual([
      { id: "root", rect: { x: 75, y: 25, width: 50, height: 50 } },
    ]);
  });

  it("scales editor spacing previews against export size", () => {
    const layout: LayoutState = {
      root,
      gap: 16,
      padding: 16,
      aspectRatio: { kind: "preset", value: "1:1" },
    };
    const scale = getPreviewSpacingScale({ x: 0, y: 0, width: 256, height: 256 }, { kind: "preset", value: "1:1" });

    expect(scale).toBe(0.125);
    expect(getRenderableLeafRects(layout, { x: 0, y: 0, width: 256, height: 256 }, scale)).toEqual([
      { id: "root", rect: { x: 3, y: 3, width: 250, height: 250 } },
    ]);
  });

  it("clamps split ratios", () => {
    expect(clampRatio(0)).toBe(0.15);
    expect(clampRatio(0.5)).toBe(0.5);
    expect(clampRatio(1)).toBe(0.85);
  });

  it("supports portrait and landscape aspect ratios", () => {
    expect(aspectRatioValue({ kind: "preset", value: "4:5" })).toBe(4 / 5);
    expect(aspectRatioValue({ kind: "preset", value: "5:4" })).toBe(5 / 4);
    expect(aspectRatioValue({ kind: "preset", value: "3:4" })).toBe(3 / 4);
    expect(aspectRatioValue({ kind: "preset", value: "4:3" })).toBe(4 / 3);
    expect(aspectRatioValue({ kind: "preset", value: "16:9" })).toBe(16 / 9);
    expect(aspectRatioValue({ kind: "preset", value: "9:16" })).toBe(9 / 16);
    expect(aspectRatioValue({ kind: "custom", width: 7, height: 3 })).toBe(7 / 3);
  });

  it("equalizes arbitrary selected leaf widths without changing horizontal ratios or IDs", () => {
    const tree: CollageNode = { id: "v", type: "split", direction: "vertical", ratio: 0.3, children: [
      { id: "a", type: "leaf" },
      { id: "h", type: "split", direction: "horizontal", ratio: 0.4, children: [
        { id: "b", type: "leaf" },
        { id: "v2", type: "split", direction: "vertical", ratio: 0.7, children: [{ id: "c", type: "leaf" }, { id: "d", type: "leaf" }] },
      ] },
    ] };
    const snapshot = structuredClone(tree);
    const result = equalizeSelectedLeaves(tree, new Set(["a", "c"]), "width");
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    const rects = layoutNode(result.root, { x: 0, y: 0, width: 1, height: 1 });
    expect(rects.find((x) => x.id === "a")!.rect.width).toBeCloseTo(rects.find((x) => x.id === "c")!.rect.width, 12);
    expect(result.root.type).toBe("split");
    if (result.root.type !== "split") return;
    expect((result.root.children[1] as Extract<CollageNode, { type: "split" }>).ratio).toBe(0.4);
    expect(tree).toEqual(snapshot);
    expect(rects.map((x) => x.id)).toEqual(["a", "b", "c", "d"]);
  });

  it("reports explicit selection failures", () => {
    expect(equalizeSelectedLeaves(root, new Set(["root"]), "width")).toEqual({ ok: false, reason: "insufficient-selection" });
    expect(equalizeSelectedLeaves(root, new Set(["root", "missing"]), "width")).toEqual({ ok: false, reason: "stale-leaf-ids" });
  });

  it("equalizes heights while preserving every vertical ratio", () => {
    const tree: CollageNode = {
      id: "h",
      type: "split",
      direction: "horizontal",
      ratio: 0.7,
      children: [
        { id: "v", type: "split", direction: "vertical", ratio: 0.23, children: [{ id: "a", type: "leaf" }, { id: "b", type: "leaf" }] },
        { id: "c", type: "leaf" },
      ],
    };
    const result = equalizeSelectedLeaves(tree, new Set(["a", "c"]), "height");
    expect(result.ok).toBe(true);
    if (!result.ok || result.root.type !== "split" || result.root.children[0].type !== "split") return;
    const rects = layoutNode(result.root, { x: 0, y: 0, width: 1, height: 1 });
    expect(rects.find((item) => item.id === "a")!.rect.height).toBeCloseTo(rects.find((item) => item.id === "c")!.rect.height, 12);
    expect(result.root.children[0].ratio).toBe(0.23);
  });

  it("distinguishes incompatible topology from ratio-limit failure", () => {
    const incompatible: CollageNode = { id: "h", type: "split", direction: "horizontal", ratio: 0.5, children: [
      { id: "a", type: "leaf" },
      { id: "v", type: "split", direction: "vertical", ratio: 0.5, children: [{ id: "b", type: "leaf" }, { id: "c", type: "leaf" }] },
    ] };
    expect(equalizeSelectedLeaves(incompatible, new Set(["a", "b", "c"]), "width")).toEqual({ ok: false, reason: "incompatible-topology" });

    let chain: CollageNode = { id: "g", type: "leaf" };
    const selected = new Set(["g"]);
    for (let index = 5; index >= 0; index -= 1) {
      const id = `l${index}`;
      selected.add(id);
      chain = { id: `s${index}`, type: "split", direction: "vertical", ratio: 0.5, children: [{ id, type: "leaf" }, chain] };
    }
    expect(equalizeSelectedLeaves(chain, selected, "width")).toEqual({ ok: false, reason: "ratio-limits" });
  });

  it("is deterministic for deep trees and orders changed split IDs by preservation priority", () => {
    const tree: CollageNode = {
      id: "outer", type: "split", direction: "vertical", ratio: 0.4,
      children: [
        { id: "a", type: "leaf" },
        { id: "inner", type: "split", direction: "vertical", ratio: 0.6, children: [
          { id: "b", type: "leaf" },
          { id: "deep", type: "split", direction: "vertical", ratio: 0.55, children: [{ id: "c", type: "leaf" }, { id: "d", type: "leaf" }] },
        ] },
      ],
    };
    const before = structuredClone(tree);
    const first = equalizeSelectedLeaves(tree, new Set(["a", "c"]), "width");
    const second = equalizeSelectedLeaves(tree, new Set(["a", "c"]), "width");
    expect(first).toEqual(second);
    expect(tree).toEqual(before);
    expect(first.ok).toBe(true);
    if (!first.ok) return;
    expect(first.changedSplitIds).toEqual([...new Set(first.changedSplitIds)]);
    expect(first.root.type).toBe("split");
    if (first.root.type !== "split") return;
    expect(first.root.ratio).toBe(0.4);
    expect(first.changedSplitIds).not.toContain("outer");
    expect(first.changedSplitIds.length).toBeGreaterThan(0);
    const ids = layoutNode(first.root, { x: 0, y: 0, width: 1, height: 1 }).map((item) => item.id);
    expect(ids).toEqual(["a", "b", "c", "d"]);
  });

  it("maps swipe direction to the divider line orientation", () => {
    const rect = { x: 0, y: 0, width: 200, height: 100 };

    expect(getSplitGesture({ x: 20, y: 40 }, { x: 180, y: 45 }, rect)).toEqual({
      direction: "horizontal",
      ratio: 0.425,
    });
    expect(getSplitGesture({ x: 90, y: 10 }, { x: 95, y: 90 }, rect)).toEqual({
      direction: "vertical",
      ratio: 0.4625,
    });
  });

  it("equalizes same-direction children under a split", () => {
    const tree: CollageNode = {
      id: "row",
      type: "split",
      direction: "vertical",
      ratio: 0.1,
      children: [
        { id: "a", type: "leaf" },
        {
          id: "row-b",
          type: "split",
          direction: "vertical",
          ratio: 0.7,
          children: [
            { id: "b", type: "leaf" },
            {
              id: "row-c",
              type: "split",
              direction: "vertical",
              ratio: 0.25,
              children: [
                { id: "c", type: "leaf" },
                {
                  id: "row-d",
                  type: "split",
                  direction: "vertical",
                  ratio: 0.8,
                  children: [
                    { id: "d", type: "leaf" },
                    { id: "e", type: "leaf" },
                  ],
                },
              ],
            },
          ],
        },
      ],
    };

    const equalized = equalizeSplitChildren(tree, "row");

    expect(layoutNode(equalized, { x: 0, y: 0, width: 100, height: 50 })).toEqual([
      { id: "a", rect: { x: 0, y: 0, width: 20, height: 50 } },
      { id: "b", rect: { x: 20, y: 0, width: 20, height: 50 } },
      { id: "c", rect: { x: 40, y: 0, width: 20, height: 50 } },
      { id: "d", rect: { x: 60, y: 0, width: 20, height: 50 } },
      { id: "e", rect: { x: 80, y: 0, width: 20, height: 50 } },
    ]);
  });

  it("clamps split handle drag positions and derives ratios for both axes", () => {
    const verticalTree: CollageNode = {
      id: "v",
      type: "split",
      direction: "vertical",
      ratio: 0.5,
      children: [{ id: "a", type: "leaf" }, { id: "b", type: "leaf" }],
    };
    const [vHandle] = getSplitHandles(verticalTree, { x: 10, y: 20, width: 200, height: 100 });
    expect(vHandle).toBeDefined();
    if (!vHandle) return;

    expect(clampSplitHandlePosition(vHandle, { x: -50, y: 999 })).toEqual({ x: 34, y: 20 });
    expect(clampSplitHandlePosition(vHandle, { x: 500, y: 999 })).toEqual({ x: 174, y: 20 });
    expect(getSplitHandleRatio(vHandle, { x: 104, y: 20 })).toBeCloseTo(0.5);
    expect(getSplitHandleRatio(vHandle, { x: 0, y: 20 })).toBe(0.15);

    const horizontalTree: CollageNode = {
      id: "h",
      type: "split",
      direction: "horizontal",
      ratio: 0.5,
      children: [{ id: "a", type: "leaf" }, { id: "b", type: "leaf" }],
    };
    const [hHandle] = getSplitHandles(horizontalTree, { x: 10, y: 20, width: 200, height: 100 });
    expect(hHandle).toBeDefined();
    if (!hHandle) return;

    expect(clampSplitHandlePosition(hHandle, { x: 999, y: 0 })).toEqual({ x: 10, y: 29 });
    expect(clampSplitHandlePosition(hHandle, { x: 999, y: 500 })).toEqual({ x: 10, y: 99 });
    expect(getSplitHandleRatio(hHandle, { x: 10, y: 64 })).toBeCloseTo(0.5);
    expect(getSplitHandleRatio({ ...hHandle, parentRect: { x: 0, y: 0, width: 0, height: 0 } }, { x: 0, y: 0 })).toBe(0.5);
  });

  it("formats and validates custom aspect ratios consistently", () => {
    expect(formatAspectValue(5.324999999999)).toBe("5.325");
    expect(formatAspectValue(1.23456789)).toBe("1.2346");
    expect(parseCustomAspectRatio("10", "1")).toEqual({ ok: true, width: 10, height: 1 });
    expect(parseCustomAspectRatio("1", "10")).toEqual({ ok: true, width: 1, height: 10 });
    expect(parseCustomAspectRatio("10.1", "1")).toEqual({ ok: false });
    expect(parseCustomAspectRatio("0", "1")).toEqual({ ok: false });
    expect(parseCustomAspectRatio("-2", "1")).toEqual({ ok: false });
    expect(parseCustomAspectRatio("abc", "1")).toEqual({ ok: false });
  });

  it("maps aspect ratios symmetrically across the 1:10 to 10:1 logarithmic slider", () => {
    expect(aspectRatioToSliderPosition({ kind: "preset", value: "1:1" })).toBeCloseTo(0);
    expect(aspectRatioToSliderPosition({ kind: "custom", width: 10, height: 1 })).toBeCloseTo(1);
    expect(aspectRatioToSliderPosition({ kind: "custom", width: 0.1, height: 1 })).toBeCloseTo(-1);
    expect(aspectRatioToSliderPosition({ kind: "preset", value: "4:5" })).toBeCloseTo(
      -aspectRatioToSliderPosition({ kind: "preset", value: "5:4" }),
    );

    expect(sliderPositionToAspectRatio(0)).toEqual({ kind: "preset", value: "1:1" });
    expect(sliderPositionToAspectRatio(0.002)).toEqual({ kind: "preset", value: "1:1" });
    expect(sliderPositionToAspectRatio(1)).toEqual({ kind: "custom", width: 10, height: 1 });
    expect(sliderPositionToAspectRatio(-1)).toEqual({ kind: "custom", width: 0.1, height: 1 });

    expect(formatAspectRatioLabel({ kind: "preset", value: "16:9" })).toBe("16:9");
    expect(formatAspectRatioLabel({ kind: "custom", width: 0.5917, height: 1 })).toBe("1:1.69");
    expect(formatAspectRatioLabel({ kind: "custom", width: 2, height: 1 })).toBe("2:1");
    expect(formatAspectRatioLabel({ kind: "custom", width: 1, height: 1 })).toBe("1:1");
  });
});
