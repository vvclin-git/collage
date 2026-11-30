import { beforeEach, describe, expect, it, vi } from "vitest";
import { useCollageStore } from "./useCollageStore";

describe("collage store", () => {
  beforeEach(() => {
    useCollageStore.setState({
      workflowStep: "start",
      manualAspectOrigin: undefined,
      layout: {
        root: { id: "root", type: "leaf" },
        gap: 24,
        padding: 16,
        aspectRatio: { kind: "preset", value: "1:1" },
      },
      photos: [],
      placements: {},
      selectedSplitId: undefined,
      selectedCellId: undefined,
      selectedLayoutLeafIds: [],
      copiedPhotoView: undefined,
    });
  });

  it("transitions from start to choose-layout when importing initial photos", () => {
    useCollageStore.getState().importPhotoAssets([
      { id: "photo-1", src: "blob:one", fileName: "one.jpg", width: 100, height: 100, mimeType: "image/jpeg" },
    ]);

    expect(useCollageStore.getState()).toMatchObject({
      workflowStep: "choose-layout",
      photos: [{ id: "photo-1" }],
    });
  });

  it("preserves layout, placements, and selections when importing more photos during editing", () => {
    const splitRoot = {
      id: "split",
      type: "split" as const,
      direction: "vertical" as const,
      ratio: 0.5,
      children: [{ id: "a", type: "leaf" as const }, { id: "b", type: "leaf" as const }] as [
        { id: string; type: "leaf" },
        { id: string; type: "leaf" },
      ],
    };
    useCollageStore.setState({
      workflowStep: "edit-collage",
      layout: {
        ...useCollageStore.getState().layout,
        root: splitRoot,
      },
      photos: [
        {
          id: "photo-1",
          src: "blob:test",
          fileName: "test.jpg",
          width: 100,
          height: 100,
          mimeType: "image/jpeg",
        },
      ],
      placements: { a: { photoId: "photo-1", centerX: 0.25, centerY: 0.5, baseWidth: 0.5, scale: 2 } },
      selectedSplitId: "split",
      selectedCellId: "a",
      selectedLayoutLeafIds: ["a"],
    });

    useCollageStore.getState().importPhotoAssets([{ id: "photo-2", src: "blob:two", fileName: "two.jpg", width: 200, height: 100, mimeType: "image/jpeg" }]);

    expect(useCollageStore.getState()).toMatchObject({
      workflowStep: "edit-collage",
      photos: [{ id: "photo-1" }, { id: "photo-2" }],
      placements: { a: { photoId: "photo-1", centerX: 0.25, centerY: 0.5, baseWidth: 0.5, scale: 2 } },
      selectedSplitId: "split",
      selectedCellId: "a",
      selectedLayoutLeafIds: ["a"],
      layout: { root: splitRoot, gap: 24, padding: 16 },
    });
  });

  it("opens and cancels manual aspect without mutating the collage", () => {
    useCollageStore.setState({ workflowStep: "edit-collage", placements: { root: { photoId: "photo-1", centerX: 0.5, centerY: 0.5, baseWidth: 1, scale: 2 } } });
    const layout = useCollageStore.getState().layout;
    useCollageStore.getState().openManualAspect("edit-collage");
    expect(useCollageStore.getState()).toMatchObject({ workflowStep: "manual-aspect", manualAspectOrigin: "edit-collage", layout, placements: { root: { photoId: "photo-1" } } });
    useCollageStore.getState().cancelManualAspect();
    expect(useCollageStore.getState()).toMatchObject({ workflowStep: "edit-collage", layout, placements: { root: { photoId: "photo-1" } } });
    expect(useCollageStore.getState().manualAspectOrigin).toBeUndefined();
  });

  it("starts manual layout destructively and finishes without clearing placements", () => {
    const aspectRatio = { kind: "preset", value: "4:5" } as const;
    useCollageStore.setState({ workflowStep: "manual-aspect", placements: { stale: { photoId: "photo-1", centerX: 0.5, centerY: 0.5, baseWidth: 1, scale: 1 } } });
    useCollageStore.getState().startManualLayout(aspectRatio);
    expect(useCollageStore.getState()).toMatchObject({ workflowStep: "manual-layout", placements: {}, layout: { aspectRatio, root: { type: "leaf" } } });
    useCollageStore.getState().placePhoto("root", "photo-1");
    useCollageStore.getState().finishManualLayout();
    expect(useCollageStore.getState()).toMatchObject({ workflowStep: "edit-collage", placements: { root: { photoId: "photo-1" } } });
  });

  it("invalidates topology and selections while preserving photos, spacing, and aspect", () => {
    const photos = [{ id: "photo-1", src: "blob:one", fileName: "one.jpg", width: 100, height: 200, mimeType: "image/jpeg" }];
    useCollageStore.setState({
      workflowStep: "edit-collage",
      photos,
      layout: { root: { id: "split", type: "split", direction: "horizontal", ratio: 0.5, children: [{ id: "a", type: "leaf" }, { id: "b", type: "leaf" }] }, gap: 7, padding: 9, aspectRatio: { kind: "preset", value: "9:16" } },
      placements: { a: { photoId: "photo-1", centerX: 0.5, centerY: 0.25, baseWidth: 1, scale: 1 } },
      selectedSplitId: "split",
      selectedCellId: "a",
      selectedLayoutLeafIds: ["a"],
    });
    useCollageStore.getState().invalidateLayoutForPhotoSetChange();
    const state = useCollageStore.getState();
    expect(state).toMatchObject({ workflowStep: "choose-layout", photos, placements: {}, selectedLayoutLeafIds: [], layout: { root: { type: "leaf" }, gap: 7, padding: 9, aspectRatio: { kind: "preset", value: "9:16" } } });
    expect(state.selectedSplitId).toBeUndefined();
    expect(state.selectedCellId).toBeUndefined();
  });

  it("applies a horizontal layout with proportional widths and ordered normalized placements", () => {
    useCollageStore.setState({
      workflowStep: "choose-layout",
      photos: [
        { id: "wide", src: "blob:wide", fileName: "wide.jpg", width: 1600, height: 900, mimeType: "image/jpeg" },
        { id: "square", src: "blob:square", fileName: "square.jpg", width: 1000, height: 1000, mimeType: "image/jpeg" },
        { id: "tall", src: "blob:tall", fileName: "tall.jpg", width: 900, height: 1600, mimeType: "image/jpeg" },
      ],
      selectedSplitId: "old-split",
      selectedCellId: "old-cell",
      selectedLayoutLeafIds: ["old-cell"],
    });
    useCollageStore.getState().applyAutoLayout("horizontal");
    const state = useCollageStore.getState();
    expect(state.workflowStep).toBe("edit-collage");
    expect(state.layout.aspectRatio).toEqual({ kind: "custom", width: 1600 / 900 + 1 + 900 / 1600, height: 1 });
    expect(state.layout.root).toMatchObject({ type: "split", direction: "vertical" });
    const placementList = Object.values(state.placements);
    expect(placementList.map((placement) => placement?.photoId)).toEqual(["wide", "square", "tall"]);
    for (const placement of placementList) {
      expect(placement?.scale).toBe(1);
      expect(placement?.baseWidth).toBeGreaterThan(0);
      expect(placement?.centerX).toBeGreaterThan(0);
      expect(placement?.centerX).toBeLessThan(1);
      expect(placement?.centerY).toBeCloseTo(0.5);
    }
    expect(state.selectedSplitId).toBeUndefined();
    expect(state.selectedCellId).toBeUndefined();
    expect(state.selectedLayoutLeafIds).toEqual([]);
  });

  it("applies a vertical layout and clamps generated canvas aspect to the supported range", () => {
    useCollageStore.setState({
      workflowStep: "choose-layout",
      photos: [
        { id: "one", src: "blob:one", fileName: "one.jpg", width: 1000, height: 100, mimeType: "image/jpeg" },
        { id: "two", src: "blob:two", fileName: "two.jpg", width: 1000, height: 100, mimeType: "image/jpeg" },
      ],
    });
    useCollageStore.getState().applyAutoLayout("vertical");
    expect(useCollageStore.getState().layout).toMatchObject({
      aspectRatio: { kind: "custom", width: 5, height: 1 },
      root: { type: "split", direction: "horizontal", ratio: 0.5 },
    });

    useCollageStore.setState({ photos: [{ id: "extreme", src: "blob:extreme", fileName: "extreme.jpg", width: 1, height: 1000, mimeType: "image/jpeg" }] });
    useCollageStore.getState().applyAutoLayout("vertical");
    expect(useCollageStore.getState().layout.aspectRatio).toEqual({ kind: "custom", width: 0.1, height: 1 });

    useCollageStore.getState().applyAutoLayout("horizontal");
    expect(useCollageStore.getState().layout.aspectRatio).toEqual({ kind: "custom", width: 0.1, height: 1 });

    useCollageStore.setState({ photos: [{ id: "panorama", src: "blob:panorama", fileName: "panorama.jpg", width: 1000, height: 1, mimeType: "image/jpeg" }] });
    useCollageStore.getState().applyAutoLayout("horizontal");
    expect(useCollageStore.getState().layout.aspectRatio).toEqual({ kind: "custom", width: 10, height: 1 });
  });

  it("leaves state unchanged when auto-layout input is empty or invalid", () => {
    const beforeEmpty = useCollageStore.getState();
    useCollageStore.getState().applyAutoLayout("horizontal");
    expect(useCollageStore.getState()).toBe(beforeEmpty);

    useCollageStore.setState({ photos: [{ id: "bad", src: "blob:bad", fileName: "bad.jpg", width: 100, height: 0, mimeType: "image/jpeg" }] });
    const beforeInvalid = useCollageStore.getState();
    useCollageStore.getState().applyAutoLayout("horizontal");
    expect(useCollageStore.getState()).toBe(beforeInvalid);
  });

  it("allows the same photo to be placed in multiple cells", () => {
    useCollageStore.setState({
      placements: { old: { photoId: "photo-1", centerX: 0.5, centerY: 0.5, baseWidth: 1, scale: 1 } },
    });

    useCollageStore.getState().placePhoto("new", "photo-1");

    expect(useCollageStore.getState().placements).toEqual({
      old: { photoId: "photo-1", centerX: 0.5, centerY: 0.5, baseWidth: 1, scale: 1 },
      new: { photoId: "photo-1", centerX: 0.5, centerY: 0.5, baseWidth: 1, scale: 1 },
    });
  });

  it("revokes object URLs and clears only matching placements when removing a photo", () => {
    const revoke = vi.spyOn(URL, "revokeObjectURL").mockImplementation(() => undefined);
    const splitRoot = {
      id: "split",
      type: "split" as const,
      direction: "vertical" as const,
      ratio: 0.5,
      children: [{ id: "a", type: "leaf" as const }, { id: "b", type: "leaf" as const }] as [
        { id: string; type: "leaf" },
        { id: string; type: "leaf" },
      ],
    };
    useCollageStore.setState({
      workflowStep: "edit-collage",
      layout: { ...useCollageStore.getState().layout, root: splitRoot },
      photos: [
        {
          id: "photo-1",
          src: "blob:test",
          fileName: "test.jpg",
          width: 100,
          height: 100,
          mimeType: "image/jpeg",
        },
        {
          id: "photo-2",
          src: "blob:keep",
          fileName: "keep.jpg",
          width: 100,
          height: 100,
          mimeType: "image/jpeg",
        },
      ],
      placements: {
        a: { photoId: "photo-1", centerX: 0.25, centerY: 0.5, baseWidth: 0.5, scale: 1 },
        b: { photoId: "photo-2", centerX: 0.75, centerY: 0.5, baseWidth: 0.5, scale: 1.5 },
      },
    });

    useCollageStore.getState().removePhotoAsset("photo-1");

    expect(revoke).toHaveBeenCalledWith("blob:test");
    expect(useCollageStore.getState().photos).toHaveLength(1);
    expect(useCollageStore.getState().photos[0]?.id).toBe("photo-2");
    expect(useCollageStore.getState()).toMatchObject({
      workflowStep: "edit-collage",
      layout: { root: splitRoot },
      placements: { b: { photoId: "photo-2", centerX: 0.75, centerY: 0.5, baseWidth: 0.5, scale: 1.5 } },
    });
    expect(useCollageStore.getState().placements.a).toBeUndefined();
    revoke.mockRestore();
  });

  it("removes unplaced tray photos without disturbing the active collage", () => {
    const revoke = vi.spyOn(URL, "revokeObjectURL").mockImplementation(() => undefined);
    const keepPlacement = { photoId: "photo-2", centerX: 0.5, centerY: 0.5, baseWidth: 1, scale: 1 };
    useCollageStore.setState({
      workflowStep: "edit-collage",
      photos: [
        {
          id: "photo-1",
          src: "blob:tray",
          fileName: "tray.jpg",
          width: 100,
          height: 100,
          mimeType: "image/jpeg",
        },
        {
          id: "photo-2",
          src: "blob:placed",
          fileName: "placed.jpg",
          width: 100,
          height: 100,
          mimeType: "image/jpeg",
        },
      ],
      placements: { root: keepPlacement },
    });

    useCollageStore.getState().removePhotoAsset("photo-1");

    expect(revoke).toHaveBeenCalledWith("blob:tray");
    expect(useCollageStore.getState().photos.map((photo) => photo.id)).toEqual(["photo-2"]);
    expect(useCollageStore.getState().workflowStep).toBe("edit-collage");
    expect(useCollageStore.getState().placements).toEqual({ root: keepPlacement });
    revoke.mockRestore();
  });

  it("equalizes the selected split", () => {
    useCollageStore.setState({
      selectedSplitId: "split",
      layout: {
        root: {
          id: "split",
          type: "split",
          direction: "horizontal",
          ratio: 0.2,
          children: [
            { id: "top", type: "leaf" },
            {
              id: "bottom-split",
              type: "split",
              direction: "horizontal",
              ratio: 0.8,
              children: [
                { id: "middle", type: "leaf" },
                { id: "bottom", type: "leaf" },
              ],
            },
          ],
        },
        gap: 16,
        padding: 16,
        aspectRatio: { kind: "preset", value: "1:1" },
      },
    });

    useCollageStore.getState().equalizeSelectedSplit();

    const root = useCollageStore.getState().layout.root;
    expect(root.type).toBe("split");
    if (root.type === "split") {
      expect(root.ratio).toBe(1 / 3);
    }
  });

  it("uses a 24px default gap", () => {
    useCollageStore.getState().resetLayout();
    expect(useCollageStore.getState().layout.gap).toBe(24);
  });

  it("keeps layout-cell and divider selections exclusive and clears cell selection on structural edits", () => {
    useCollageStore.getState().toggleLayoutLeafSelection("root");
    expect(useCollageStore.getState().selectedLayoutLeafIds).toEqual(["root"]);
    useCollageStore.getState().selectSplit("split");
    expect(useCollageStore.getState().selectedLayoutLeafIds).toEqual([]);
    useCollageStore.getState().toggleLayoutLeafSelection("root");
    expect(useCollageStore.getState().selectedSplitId).toBeUndefined();
    useCollageStore.getState().splitLeaf("root", "vertical", 0.5);
    expect(useCollageStore.getState().selectedLayoutLeafIds).toEqual([]);
  });

  it("returns equalization failures unchanged and preserves selection", () => {
    useCollageStore.setState({ selectedLayoutLeafIds: ["root", "missing"] });
    const before = useCollageStore.getState().layout.root;
    expect(useCollageStore.getState().equalizeSelectedLeaves("width")).toEqual({ ok: false, reason: "stale-leaf-ids" });
    expect(useCollageStore.getState().layout.root).toBe(before);
    expect(useCollageStore.getState().selectedLayoutLeafIds).toEqual(["root", "missing"]);
  });

  it("commits successful selected-leaf equalization while preserving selection", () => {
    useCollageStore.setState({
      selectedLayoutLeafIds: ["a", "b"],
      layout: {
        ...useCollageStore.getState().layout,
        root: { id: "split", type: "split", direction: "vertical", ratio: 0.25, children: [{ id: "a", type: "leaf" }, { id: "b", type: "leaf" }] },
      },
    });
    const result = useCollageStore.getState().equalizeSelectedLeaves("width");
    expect(result.ok).toBe(true);
    expect(useCollageStore.getState().selectedLayoutLeafIds).toEqual(["a", "b"]);
    expect(useCollageStore.getState().layout.root).toMatchObject({ ratio: 0.5 });
  });

  it("updates spacing while preserving normalized photo placements unchanged", () => {
    const placement = { photoId: "photo-1", centerX: 0.42, centerY: 0.58, baseWidth: 0.9, scale: 2 };
    useCollageStore.setState({
      photos: [{ id: "photo-1", src: "blob:spacing", fileName: "wide.jpg", width: 400, height: 200, mimeType: "image/jpeg" }],
      placements: { root: placement },
    });
    useCollageStore.getState().setSpacing(200, 100);
    const state = useCollageStore.getState();
    expect(state.layout).toMatchObject({ gap: 200, padding: 100 });
    expect(state.placements.root).toEqual(placement);
  });

  it("splits an occupied cell while keeping its placement on the first child", () => {
    const placement = { photoId: "photo-1", centerX: 0.5, centerY: 0.5, baseWidth: 1, scale: 1.3 };
    useCollageStore.setState({
      workflowStep: "edit-collage",
      photos: [{ id: "photo-1", src: "blob:one", fileName: "one.jpg", width: 400, height: 400, mimeType: "image/jpeg" }],
      placements: { root: placement },
    });

    useCollageStore.getState().splitLeaf("root", "vertical", 0.4);
    const state = useCollageStore.getState();
    expect(state.layout.root.type).toBe("split");
    if (state.layout.root.type !== "split") return;
    expect(state.layout.root.children[0]).toEqual({ id: "root", type: "leaf" });
    expect(state.placements.root).toEqual(placement);
    expect(state.placements[state.layout.root.children[1].id]).toBeUndefined();
  });

  it("deletes a divider, retains the first visually occupied placement, and keeps displaced photos imported", () => {
    const revoke = vi.spyOn(URL, "revokeObjectURL").mockImplementation(() => undefined);
    const keepOutside = { photoId: "photo-1", centerX: 0.2, centerY: 0.5, baseWidth: 0.4, scale: 1.2 };
    const keepInSubtree = { photoId: "photo-2", centerX: 0.7, centerY: 0.25, baseWidth: 0.5, scale: 1.4 };
    const displaced = { photoId: "photo-3", centerX: 0.7, centerY: 0.75, baseWidth: 0.5, scale: 1 };
    const photos = [
      { id: "photo-1", src: "blob:1", fileName: "1.jpg", width: 200, height: 200, mimeType: "image/jpeg" },
      { id: "photo-2", src: "blob:2", fileName: "2.jpg", width: 200, height: 200, mimeType: "image/jpeg" },
      { id: "photo-3", src: "blob:3", fileName: "3.jpg", width: 200, height: 200, mimeType: "image/jpeg" },
    ];
    useCollageStore.setState({
      workflowStep: "edit-collage",
      photos,
      layout: {
        ...useCollageStore.getState().layout,
        root: {
          id: "outer",
          type: "split",
          direction: "vertical",
          ratio: 0.5,
          children: [
            { id: "left", type: "leaf" },
            {
              id: "inner",
              type: "split",
              direction: "horizontal",
              ratio: 0.5,
              children: [
                { id: "top-right", type: "leaf" },
                { id: "bottom-right", type: "leaf" },
              ],
            },
          ],
        },
      },
      placements: {
        left: keepOutside,
        "top-right": keepInSubtree,
        "bottom-right": displaced,
      },
      selectedSplitId: "inner",
      selectedCellId: "bottom-right",
    });

    useCollageStore.getState().deleteSelectedSplit();
    const state = useCollageStore.getState();

    expect(revoke).not.toHaveBeenCalled();
    expect(state.photos).toEqual(photos);
    expect(state.layout.root).toEqual({
      id: "outer",
      type: "split",
      direction: "vertical",
      ratio: 0.5,
      children: [
        { id: "left", type: "leaf" },
        { id: "top-right", type: "leaf" },
      ],
    });
    expect(state.placements).toEqual({
      left: keepOutside,
      "top-right": keepInSubtree,
    });
    expect(state.selectedSplitId).toBeUndefined();
    expect(state.selectedCellId).toBeUndefined();
    revoke.mockRestore();
  });

  it("preserves normalized placements when canvas aspect ratio changes", () => {
    const placement = { photoId: "photo-1", centerX: 0.4, centerY: 0.6, baseWidth: 0.8, scale: 1.5 };
    useCollageStore.setState({ placements: { root: placement } });
    useCollageStore.getState().setAspectRatio({ kind: "preset", value: "16:9" });
    expect(useCollageStore.getState().layout.aspectRatio).toEqual({ kind: "preset", value: "16:9" });
    expect(useCollageStore.getState().placements.root).toEqual(placement);
  });

  it("clears all assets atomically, revoking each distinct URL once and restoring defaults", () => {
    const revoke = vi.spyOn(URL, "revokeObjectURL").mockImplementation(() => undefined);
    const base = { fileName: "photo.jpg", width: 100, height: 100, mimeType: "image/jpeg" };
    useCollageStore.setState({
      photos: [{ ...base, id: "one", src: "blob:shared" }, { ...base, id: "two", src: "blob:shared" }],
      placements: { root: { photoId: "one", centerX: 0.5, centerY: 0.5, baseWidth: 1, scale: 1 } },
      selectedCellId: "root",
    });
    useCollageStore.setState({ workflowStep: "edit-collage", layout: { ...useCollageStore.getState().layout, gap: 2, padding: 3, aspectRatio: { kind: "preset", value: "16:9" } } });
    useCollageStore.getState().setCopiedPhotoView({ scale: 1.5, offsetXRatio: 0.1, offsetYRatio: -0.05 });
    useCollageStore.getState().setAspectRatio({ kind: "preset", value: "4:3" });
    expect(useCollageStore.getState().copiedPhotoView).toEqual({ scale: 1.5, offsetXRatio: 0.1, offsetYRatio: -0.05 });
    useCollageStore.getState().clearAllAndReset();
    expect(revoke).toHaveBeenCalledTimes(1);
    expect(revoke).toHaveBeenCalledWith("blob:shared");
    expect(useCollageStore.getState()).toMatchObject({ workflowStep: "start", photos: [], placements: {}, selectedLayoutLeafIds: [], layout: { root: { type: "leaf" }, gap: 24, padding: 16, aspectRatio: { kind: "preset", value: "1:1" } } });
    expect(useCollageStore.getState().selectedCellId).toBeUndefined();
    expect(useCollageStore.getState().copiedPhotoView).toBeUndefined();
    revoke.mockRestore();
  });
});
