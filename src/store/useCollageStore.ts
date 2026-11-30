import { create } from "zustand";
import type {
  AutoLayoutKind,
  AspectRatio,
  CopiedPhotoView,
  LayoutState,
  ManualAspectOrigin,
  PhotoAsset,
  PhotoPlacement,
  SplitDirection,
  WorkflowStep,
} from "../types";
import {
  collapseSplit,
  collectLeafIds,
  createRootLeaf,
  createWeightedLinearLayout,
  DEFAULT_EXPORT_SIZE,
  equalizeSelectedLeaves as solveEqualizeSelectedLeaves,
  type EqualizeAxis,
  type EqualizeLeavesResult,
  equalizeSplitChildren,
  getCanonicalCanvasRect,
  getRenderableLeafRects,
  MAX_CUSTOM_ASPECT_RATIO,
  MIN_CUSTOM_ASPECT_RATIO,
  splitLeaf,
  updateSplitRatio,
} from "../lib/layout";
import { createCoverPlacement } from "../lib/photos";

export type CollageStore = {
  workflowStep: WorkflowStep;
  manualAspectOrigin?: ManualAspectOrigin;
  layout: LayoutState;
  photos: PhotoAsset[];
  placements: Record<string, PhotoPlacement | undefined>;
  selectedSplitId?: string;
  selectedCellId?: string;
  selectedLayoutLeafIds: string[];
  copiedPhotoView?: CopiedPhotoView;
  setGap: (gap: number) => void;
  setPadding: (padding: number) => void;
  setSpacing: (gap: number, padding: number) => void;
  setAspectRatio: (aspectRatio: AspectRatio) => void;
  splitLeaf: (leafId: string, direction: SplitDirection, ratio: number) => void;
  updateSplitRatio: (splitId: string, ratio: number) => void;
  selectSplit: (splitId?: string) => void;
  deleteSelectedSplit: () => void;
  equalizeSelectedSplit: () => void;
  toggleLayoutLeafSelection: (leafId: string) => void;
  clearLayoutLeafSelection: () => void;
  clearLayoutSelections: () => void;
  equalizeSelectedLeaves: (axis: EqualizeAxis) => EqualizeLeavesResult;
  resetLayout: () => void;
  importPhotoAssets: (photos: PhotoAsset[]) => void;
  removePhotoAsset: (photoId: string) => void;
  openManualAspect: (origin: ManualAspectOrigin) => void;
  cancelManualAspect: () => void;
  startManualLayout: (aspectRatio: AspectRatio) => void;
  cancelManualLayout: () => void;
  finishManualLayout: () => void;
  applyAutoLayout: (kind: AutoLayoutKind) => void;
  invalidateLayoutForPhotoSetChange: () => void;
  clearAllAndReset: () => void;
  selectCell: (cellId?: string) => void;
  placePhoto: (cellId: string, photoId: string) => void;
  removePlacement: (cellId: string) => void;
  updatePlacement: (cellId: string, placement: PhotoPlacement) => void;
  setCopiedPhotoView: (view?: CopiedPhotoView) => void;
};

function initialLayout(): LayoutState {
  return {
    root: createRootLeaf(),
    gap: 24,
    padding: 16,
    aspectRatio: { kind: "preset", value: "1:1" },
  };
}

function createInitialPlacement(
  layout: LayoutState,
  photo: PhotoAsset | undefined,
  cellId: string,
  photoId: string,
): PhotoPlacement {
  if (!photo) {
    return { photoId, centerX: 0.5, centerY: 0.5, baseWidth: 1, scale: 1 };
  }

  const canonicalCanvas = getCanonicalCanvasRect(layout.aspectRatio);
  const leaf = getRenderableLeafRects(layout, canonicalCanvas, 1 / DEFAULT_EXPORT_SIZE).find(
    (item) => item.id === cellId,
  );
  if (!leaf) {
    return { photoId, centerX: 0.5, centerY: 0.5, baseWidth: 1, scale: 1 };
  }

  return createCoverPlacement(photo, leaf.rect, canonicalCanvas);
}

export const useCollageStore = create<CollageStore>((set) => ({
  workflowStep: "start",
  manualAspectOrigin: undefined,
  layout: initialLayout(),
  photos: [],
  placements: {},
  selectedLayoutLeafIds: [],
  copiedPhotoView: undefined,
  setGap: (gap) =>
    set((state) => ({
      layout: { ...state.layout, gap },
    })),
  setPadding: (padding) =>
    set((state) => ({
      layout: { ...state.layout, padding },
    })),
  setSpacing: (gap, padding) =>
    set((state) => ({
      layout: { ...state.layout, gap, padding },
    })),
  setAspectRatio: (aspectRatio) =>
    set((state) => ({
      layout: { ...state.layout, aspectRatio },
    })),
  splitLeaf: (leafId, direction, ratio) =>
    set((state) => {
      const nextRoot = splitLeaf(state.layout.root, leafId, direction, ratio);
      if (nextRoot === state.layout.root) {
        return state;
      }

      const validLeafIds = new Set(collectLeafIds(nextRoot));
      return {
        layout: {
          ...state.layout,
          root: nextRoot,
        },
        selectedSplitId: undefined,
        selectedCellId: state.selectedCellId && validLeafIds.has(state.selectedCellId)
          ? state.selectedCellId
          : undefined,
        selectedLayoutLeafIds: [],
      };
    }),
  updateSplitRatio: (splitId, ratio) =>
    set((state) => ({
      layout: {
        ...state.layout,
        root: updateSplitRatio(state.layout.root, splitId, ratio),
      },
    })),
  selectSplit: (splitId) => set({
    selectedSplitId: splitId,
    selectedCellId: undefined,
    selectedLayoutLeafIds: [],
  }),
  deleteSelectedSplit: () =>
    set((state) => {
      if (!state.selectedSplitId) {
        return state;
      }

      const occupiedLeafIds = new Set(
        Object.entries(state.placements)
          .filter(([, placement]) => Boolean(placement))
          .map(([cellId]) => cellId),
      );
      const collapsed = collapseSplit(state.layout.root, state.selectedSplitId, occupiedLeafIds);
      if (collapsed.retainedLeafId === undefined) {
        return {
          selectedSplitId: undefined,
        };
      }

      const removedLeafIdSet = new Set(collapsed.removedLeafIds);
      const placements = Object.fromEntries(
        Object.entries(state.placements).filter(
          ([cellId, placement]) => placement !== undefined && !removedLeafIdSet.has(cellId),
        ),
      );
      const validLeafIds = new Set(collectLeafIds(collapsed.root));

      return {
        layout: {
          ...state.layout,
          root: collapsed.root,
        },
        placements,
        selectedSplitId: undefined,
        selectedCellId: state.selectedCellId && validLeafIds.has(state.selectedCellId)
          ? state.selectedCellId
          : undefined,
        selectedLayoutLeafIds: state.selectedLayoutLeafIds.filter((id) => validLeafIds.has(id)),
      };
    }),
  equalizeSelectedSplit: () =>
    set((state) => {
      if (!state.selectedSplitId) {
        return state;
      }

      return {
        layout: {
          ...state.layout,
          root: equalizeSplitChildren(state.layout.root, state.selectedSplitId),
        },
      };
    }),
  toggleLayoutLeafSelection: (leafId) => set((state) => ({
    selectedSplitId: undefined,
    selectedCellId: undefined,
    selectedLayoutLeafIds: state.selectedLayoutLeafIds.includes(leafId)
      ? state.selectedLayoutLeafIds.filter((id) => id !== leafId)
      : [...state.selectedLayoutLeafIds, leafId],
  })),
  clearLayoutLeafSelection: () => set({ selectedLayoutLeafIds: [] }),
  clearLayoutSelections: () => set({ selectedSplitId: undefined, selectedLayoutLeafIds: [] }),
  equalizeSelectedLeaves: (axis) => {
    const state = useCollageStore.getState();
    const result = solveEqualizeSelectedLeaves(state.layout.root, new Set(state.selectedLayoutLeafIds), axis);
    if (result.ok) set({ layout: { ...state.layout, root: result.root } });
    return result;
  },
  resetLayout: () =>
    set((state) => ({
      layout: {
        ...state.layout,
        root: createRootLeaf(),
      },
      placements: {},
      selectedSplitId: undefined,
      selectedCellId: undefined,
      selectedLayoutLeafIds: [],
    })),
  importPhotoAssets: (photos) =>
    set((state) => {
      if (photos.length === 0) return state;
      const nextPhotos = [...state.photos, ...photos];
      if (state.workflowStep === "start") {
        return {
          photos: nextPhotos,
          workflowStep: "choose-layout",
          manualAspectOrigin: undefined,
        };
      }
      return {
        photos: nextPhotos,
      };
    }),
  removePhotoAsset: (photoId) =>
    set((state) => {
      const removedSources = new Set(
        state.photos.filter((photo) => photo.id === photoId).map((photo) => photo.src),
      );
      if (removedSources.size === 0) return state;
      const photos = state.photos.filter((photo) => photo.id !== photoId);
      const retainedSources = new Set(photos.map((photo) => photo.src));
      for (const src of removedSources) {
        if (!retainedSources.has(src)) URL.revokeObjectURL(src);
      }

      const placements = Object.fromEntries(
        Object.entries(state.placements).filter(
          ([, placement]) => placement !== undefined && placement.photoId !== photoId,
        ),
      );

      return {
        photos,
        placements,
      };
    }),
  openManualAspect: (origin) => set({ workflowStep: "manual-aspect", manualAspectOrigin: origin }),
  cancelManualAspect: () =>
    set((state) => ({
      workflowStep: state.manualAspectOrigin ?? "choose-layout",
      manualAspectOrigin: undefined,
    })),
  startManualLayout: (aspectRatio) =>
    set((state) => ({
      layout: { ...state.layout, root: createRootLeaf(), aspectRatio },
      placements: {},
      selectedSplitId: undefined,
      selectedCellId: undefined,
      selectedLayoutLeafIds: [],
      workflowStep: "manual-layout",
      manualAspectOrigin: undefined,
    })),
  cancelManualLayout: () =>
    set((state) => ({
      layout: { ...state.layout, root: createRootLeaf() },
      placements: {},
      selectedSplitId: undefined,
      selectedCellId: undefined,
      selectedLayoutLeafIds: [],
      workflowStep: "choose-layout",
      manualAspectOrigin: undefined,
    })),
  finishManualLayout: () => set({
    workflowStep: "edit-collage",
    manualAspectOrigin: undefined,
    selectedSplitId: undefined,
    selectedCellId: undefined,
    selectedLayoutLeafIds: [],
  }),
  applyAutoLayout: (kind) =>
    set((state) => {
      const weights = state.photos.map((photo) =>
        kind === "horizontal" ? photo.width / photo.height : photo.height / photo.width,
      );
      const generated = createWeightedLinearLayout(
        weights,
        kind === "horizontal" ? "vertical" : "horizontal",
      );
      if (!generated.ok) return state;

      const rawAspect = kind === "horizontal"
        ? weights.reduce((sum, weight) => sum + weight, 0)
        : 1 / weights.reduce((sum, weight) => sum + weight, 0);
      const canvasAspect = Math.min(MAX_CUSTOM_ASPECT_RATIO, Math.max(MIN_CUSTOM_ASPECT_RATIO, rawAspect));
      if (!Number.isFinite(canvasAspect)) return state;

      if (generated.leafIds.length !== state.photos.length) return state;
      const nextLayout: LayoutState = {
        ...state.layout,
        root: generated.root,
        aspectRatio: { kind: "custom", width: canvasAspect, height: 1 },
      };
      const canonicalCanvas = getCanonicalCanvasRect(nextLayout.aspectRatio);
      const leafRectsById = new Map(
        getRenderableLeafRects(nextLayout, canonicalCanvas, 1 / DEFAULT_EXPORT_SIZE).map(({ id, rect }) => [id, rect]),
      );
      const placements: Record<string, PhotoPlacement> = {};
      for (let index = 0; index < state.photos.length; index += 1) {
        const photo = state.photos[index];
        const leafId = generated.leafIds[index];
        const cellRect = leafId ? leafRectsById.get(leafId) : undefined;
        if (!photo || !leafId || !cellRect) return state;
        placements[leafId] = createCoverPlacement(photo, cellRect, canonicalCanvas);
      }
      return {
        layout: nextLayout,
        placements,
        selectedSplitId: undefined,
        selectedCellId: undefined,
        selectedLayoutLeafIds: [],
        workflowStep: "edit-collage",
        manualAspectOrigin: undefined,
      };
    }),
  invalidateLayoutForPhotoSetChange: () =>
    set((state) => ({
      layout: { ...state.layout, root: createRootLeaf() },
      placements: {},
      selectedSplitId: undefined,
      selectedCellId: undefined,
      selectedLayoutLeafIds: [],
      workflowStep: "choose-layout",
      manualAspectOrigin: undefined,
    })),
  clearAllAndReset: () =>
    set((state) => {
      for (const src of new Set(state.photos.map((photo) => photo.src))) URL.revokeObjectURL(src);
      return {
        workflowStep: "start",
        manualAspectOrigin: undefined,
        layout: initialLayout(),
        photos: [],
        placements: {},
        selectedSplitId: undefined,
        selectedCellId: undefined,
        selectedLayoutLeafIds: [],
        copiedPhotoView: undefined,
      };
    }),
  selectCell: (cellId) => set({
    selectedCellId: cellId,
    selectedSplitId: undefined,
    selectedLayoutLeafIds: [],
  }),
  placePhoto: (cellId, photoId) =>
    set((state) => {
      const photo = state.photos.find((item) => item.id === photoId);
      return {
        placements: {
          ...state.placements,
          [cellId]: createInitialPlacement(state.layout, photo, cellId, photoId),
        },
        selectedCellId: cellId,
        selectedSplitId: undefined,
        selectedLayoutLeafIds: [],
      };
    }),
  removePlacement: (cellId) =>
    set((state) => ({
      placements: {
        ...state.placements,
        [cellId]: undefined,
      },
    })),
  updatePlacement: (cellId, placement) =>
    set((state) => ({
      placements: {
        ...state.placements,
        [cellId]: placement,
      },
    })),
  setCopiedPhotoView: (copiedPhotoView) => set({ copiedPhotoView }),
}));

export function snapshotAppState() {
  const state = useCollageStore.getState();
  return {
    workflowStep: state.workflowStep,
    manualAspectOrigin: state.manualAspectOrigin,
    layout: state.layout,
    photos: state.photos,
    placements: state.placements,
  };
}
