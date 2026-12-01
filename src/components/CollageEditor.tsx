import { Group, Image, Layer, Rect, Stage } from "react-konva";
import type Konva from "konva";
import { useMemo, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import { PhotoTray } from "./PhotoTray";
import { SplitHandles } from "./SplitHandles";
import { StudioDock } from "./Toolbar";
import { useElementSize, useLoadedImage } from "../hooks/useElementSize";
import { useLayoutStageGestures } from "../hooks/useLayoutStageGestures";
import { exportCollage } from "../lib/export";
import {
  fitAspectRect,
  getEqualizeFailureMessage,
  getPreviewSpacingScale,
  getRenderableLeafRects,
  getSplitHandles,
  hitTestLeaf,
  insetRect,
} from "../lib/layout";
import {
  applyCopiedPlacementView,
  centerPlacementAxis,
  clampImageRectPosition,
  copyPlacementView,
  createCoverPlacement,
  getPlacedImageRect,
  getTrayPhotos,
  panPlacement,
  zoomPlacement,
} from "../lib/photos";
import { snapshotAppState, useCollageStore } from "../store/useCollageStore";
import type { AutoLayoutKind, EditorTab, LeafRect, PhotoAsset, Point, Rect as GeometryRect } from "../types";

type CollageEditorProps = {
  onImportFiles: (files: FileList) => void;
};

type PlacedImageProps = {
  cell: LeafRect;
  canvasRect: GeometryRect;
  photo: PhotoAsset;
  isInteractionDisabled: boolean;
  isSelected: boolean;
  isLayoutSelected: boolean;
};

function PlacedImage({
  cell,
  canvasRect,
  photo,
  isInteractionDisabled,
  isSelected,
  isLayoutSelected,
}: PlacedImageProps) {
  const image = useLoadedImage(photo.src);
  const placement = useCollageStore((state) => state.placements[cell.id]);
  const selectCell = useCollageStore((state) => state.selectCell);
  const updatePlacement = useCollageStore((state) => state.updatePlacement);

  if (!image || !placement) {
    return null;
  }

  const imageRect = getPlacedImageRect(placement, photo, canvasRect);

  return (
    <Group
      clipX={cell.rect.x}
      clipY={cell.rect.y}
      clipWidth={cell.rect.width}
      clipHeight={cell.rect.height}
    >
      <Image
        image={image}
        x={imageRect.x}
        y={imageRect.y}
        width={imageRect.width}
        height={imageRect.height}
        draggable={!isInteractionDisabled}
        listening={!isInteractionDisabled}
        dragBoundFunc={(pos) => clampImageRectPosition(pos, imageRect, cell.rect)}
        onPointerDown={(event) => {
          if (isInteractionDisabled) {
            return;
          }

          event.cancelBubble = true;
          selectCell(cell.id);
        }}
        onDblClick={(event) => {
          if (isInteractionDisabled) {
            return;
          }

          event.cancelBubble = true;
          updatePlacement(cell.id, createCoverPlacement(photo, cell.rect, canvasRect));
        }}
        onDragMove={(event) => {
          if (isInteractionDisabled) {
            return;
          }

          updatePlacement(
            cell.id,
            panPlacement(
              placement,
              event.target.x(),
              event.target.y(),
              photo,
              cell.rect,
              canvasRect,
            ),
          );
        }}
      />
      {isLayoutSelected ? (
        <Rect
          {...cell.rect}
          listening={false}
          stroke="#1b6ca8"
          strokeWidth={4}
        />
      ) : isSelected ? (
        <Rect
          {...cell.rect}
          listening={false}
          stroke="#1b6ca8"
          strokeWidth={3}
          dash={[8, 6]}
        />
      ) : null}
    </Group>
  );
}

export function CollageEditor({ onImportFiles }: CollageEditorProps) {
  const { ref, size } = useElementSize<HTMLDivElement>();
  const editorTab = useCollageStore((state) => state.editorTab);
  const layout = useCollageStore((state) => state.layout);
  const photos = useCollageStore((state) => state.photos);
  const placements = useCollageStore((state) => state.placements);
  const selectedCellId = useCollageStore((state) => state.selectedCellId);
  const selectedSplitId = useCollageStore((state) => state.selectedSplitId);
  const selectedLayoutLeafIds = useCollageStore((state) => state.selectedLayoutLeafIds);
  const copiedPhotoView = useCollageStore((state) => state.copiedPhotoView);
  const setEditorTab = useCollageStore((state) => state.setEditorTab);
  const selectCell = useCollageStore((state) => state.selectCell);
  const selectSplit = useCollageStore((state) => state.selectSplit);
  const toggleLayoutLeafSelection = useCollageStore((state) => state.toggleLayoutLeafSelection);
  const splitLeaf = useCollageStore((state) => state.splitLeaf);
  const deleteSelectedSplit = useCollageStore((state) => state.deleteSelectedSplit);
  const equalizeSelectedLeaves = useCollageStore((state) => state.equalizeSelectedLeaves);
  const resetLayout = useCollageStore((state) => state.resetLayout);
  const setAspectRatio = useCollageStore((state) => state.setAspectRatio);
  const placePhoto = useCollageStore((state) => state.placePhoto);
  const removePhotoAsset = useCollageStore((state) => state.removePhotoAsset);
  const clearAllAndReset = useCollageStore((state) => state.clearAllAndReset);
  const applyAutoLayout = useCollageStore((state) => state.applyAutoLayout);
  const setSpacing = useCollageStore((state) => state.setSpacing);
  const updatePlacement = useCollageStore((state) => state.updatePlacement);
  const setCopiedPhotoView = useCollageStore((state) => state.setCopiedPhotoView);
  const updateSplitRatio = useCollageStore((state) => state.updateSplitRatio);
  const [isExporting, setIsExporting] = useState(false);
  const pinchRef = useRef<{ distance: number; cellId: string } | undefined>(undefined);
  const activePointersRef = useRef(new Map<number, Point>());

  const stageRect = useMemo(
    () => ({ x: 0, y: 0, width: Math.max(size.width, 1), height: Math.max(size.height, 1) }),
    [size.height, size.width],
  );
  const canvasRect = useMemo(
    () => fitAspectRect(stageRect, layout.aspectRatio),
    [layout.aspectRatio, stageRect],
  );
  const spacingScale = useMemo(
    () => getPreviewSpacingScale(stageRect, layout.aspectRatio),
    [layout.aspectRatio, stageRect],
  );
  const leafRects = useMemo(
    () => getRenderableLeafRects(layout, stageRect, spacingScale),
    [layout, spacingScale, stageRect],
  );
  const splitHandles = useMemo(
    () => getSplitHandles(layout.root, insetRect(canvasRect, layout.padding * spacingScale)),
    [canvasRect, layout.padding, layout.root, spacingScale],
  );
  const trayPhotos = useMemo(() => getTrayPhotos(photos, placements), [photos, placements]);
  const photosById = useMemo(() => new Map(photos.map((photo) => [photo.id, photo])), [photos]);
  const firstEmptyCellId = useMemo(
    () => leafRects.find((leaf) => !placements[leaf.id])?.id,
    [leafRects, placements],
  );

  const getPointer = (stage: Konva.Stage): Point | undefined => {
    const pointer = stage.getPointerPosition();
    return pointer ? { x: pointer.x, y: pointer.y } : undefined;
  };

  const selectedPlacement = selectedCellId ? placements[selectedCellId] : undefined;
  const isAdjustMode = editorTab === "layout";

  const layoutGestures = useLayoutStageGestures({
    enabled: isAdjustMode,
    leafRects,
    onSelectSplit: selectSplit,
    onToggleLeafSelection: toggleLayoutLeafSelection,
    onSplitLeaf: splitLeaf,
  });

  const handleTabChange = (nextTab: EditorTab) => {
    if (nextTab === editorTab) {
      return;
    }

    pinchRef.current = undefined;
    activePointersRef.current.clear();
    layoutGestures.resetGesture();
    setEditorTab(nextTab);
  };

  const handleApplyAutoLayout = (kind: AutoLayoutKind) => {
    const hasCustomLayoutOrPlacements =
      layout.root.type === "split" || Object.values(placements).some(Boolean);
    if (
      !hasCustomLayoutOrPlacements ||
      window.confirm(
        `Rebuild this collage as a ${kind} layout? Your current layout adjustments will be replaced.`,
      )
    ) {
      applyAutoLayout(kind);
    }
  };

  const handleDrop = (event: React.DragEvent<HTMLDivElement>) => {
    if (isAdjustMode) {
      return;
    }

    const photoId = event.dataTransfer.getData("application/x-photo-id");
    if (!photoId) {
      return;
    }

    event.preventDefault();
    const bounds = event.currentTarget.getBoundingClientRect();
    const point = {
      x: event.clientX - bounds.left,
      y: event.clientY - bounds.top,
    };
    const cellId = hitTestLeaf(point, leafRects);
    if (cellId) {
      placePhoto(cellId, photoId);
    }
  };

  const setSelectedCellZoom = (cellId: string, scale: number) => {
    const placement = placements[cellId];
    if (!placement) {
      return;
    }

    const photo = photosById.get(placement.photoId);
    const cell = leafRects.find((leaf) => leaf.id === cellId);
    if (!photo || !cell) {
      return;
    }

    updatePlacement(cellId, zoomPlacement(placement, photo, cell.rect, canvasRect, scale));
  };

  const centerSelectedCell = (axis: "horizontal" | "vertical") => {
    if (isAdjustMode || !selectedCellId) {
      return;
    }

    const placement = placements[selectedCellId];
    const cell = leafRects.find((leaf) => leaf.id === selectedCellId);
    if (!placement || !cell) {
      return;
    }

    updatePlacement(selectedCellId, centerPlacementAxis(placement, axis, cell.rect, canvasRect));
  };

  const copySelectedCellView = () => {
    if (isAdjustMode || !selectedCellId) {
      return;
    }

    const placement = placements[selectedCellId];
    if (!placement) {
      return;
    }

    const photo = photosById.get(placement.photoId);
    const cell = leafRects.find((leaf) => leaf.id === selectedCellId);
    if (!photo || !cell) {
      return;
    }

    setCopiedPhotoView(copyPlacementView(placement, photo, cell.rect, canvasRect));
  };

  const pasteSelectedCellView = () => {
    if (isAdjustMode || !selectedCellId || !copiedPhotoView) {
      return;
    }

    const placement = placements[selectedCellId];
    if (!placement) {
      return;
    }

    const photo = photosById.get(placement.photoId);
    const cell = leafRects.find((leaf) => leaf.id === selectedCellId);
    if (!photo || !cell) {
      return;
    }

    updatePlacement(
      selectedCellId,
      applyCopiedPlacementView(copiedPhotoView, photo, cell.rect, canvasRect),
    );
  };

  const updatePinchZoom = () => {
    if (isAdjustMode || !selectedCellId || activePointersRef.current.size !== 2) {
      pinchRef.current = undefined;
      return;
    }

    const placement = placements[selectedCellId];
    if (!placement) {
      pinchRef.current = undefined;
      return;
    }

    const [a, b] = Array.from(activePointersRef.current.values());
    if (!a || !b) {
      return;
    }

    const distance = Math.hypot(a.x - b.x, a.y - b.y);
    const current = pinchRef.current;
    if (!current || current.cellId !== selectedCellId) {
      pinchRef.current = { distance, cellId: selectedCellId };
      return;
    }

    setSelectedCellZoom(selectedCellId, placement.scale + (distance - current.distance) / 180);
    pinchRef.current = { distance, cellId: selectedCellId };
  };

  const onHostPointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (isAdjustMode || event.pointerType !== "touch") {
      return;
    }

    event.currentTarget.setPointerCapture(event.pointerId);
    activePointersRef.current.set(event.pointerId, { x: event.clientX, y: event.clientY });
    updatePinchZoom();
  };

  const onHostPointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (isAdjustMode || event.pointerType !== "touch" || !activePointersRef.current.has(event.pointerId)) {
      return;
    }

    activePointersRef.current.set(event.pointerId, { x: event.clientX, y: event.clientY });
    if (activePointersRef.current.size === 2) {
      event.preventDefault();
    }
    updatePinchZoom();
  };

  const onHostPointerEnd = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (event.pointerType !== "touch") {
      return;
    }

    activePointersRef.current.delete(event.pointerId);
    pinchRef.current = undefined;
  };

  const handleExport = () => {
    setIsExporting(true);
    exportCollage(snapshotAppState())
      .catch((error: unknown) => {
        window.alert(error instanceof Error ? error.message : "Export failed.");
      })
      .finally(() => setIsExporting(false));
  };

  const canvasHint = selectedSplitId
    ? "Divider selected · Drag to resize or delete"
    : selectedLayoutLeafIds.length > 0
      ? `${selectedLayoutLeafIds.length} ${selectedLayoutLeafIds.length === 1 ? "cell" : "cells"} selected`
      : "Swipe cell to split · Tap line to edit";

  return (
    <div className="studio-layout">
      <header className="topbar studio-topbar">
        <div className="studio-brand">
          <div>
            <h1>Photo Collage</h1>
            <p>Photos stay on your device.</p>
          </div>
          {isAdjustMode ? <span className="studio-mode-badge">Layout Editing</span> : null}
        </div>
        <button
          className="export-action"
          type="button"
          onClick={handleExport}
          disabled={isExporting}
        >
          {isExporting ? (
            "Exporting..."
          ) : (
            <>
              <span className="desktop-export-label">Export PNG</span>
              <span className="mobile-export-label">Export</span>
            </>
          )}
        </button>
      </header>

      <div className="workspace studio-workspace">
        <section className={isAdjustMode ? "canvas-shell has-status-pill" : "canvas-shell"}>
          <div
            ref={ref}
            className="stage-host"
            data-testid="collage-stage"
            onMouseDown={(event) => event.preventDefault()}
            onDragStart={(event) => event.preventDefault()}
            onPointerDown={onHostPointerDown}
            onPointerMove={onHostPointerMove}
            onPointerCancel={onHostPointerEnd}
            onPointerUp={onHostPointerEnd}
            onDragOver={(event) => {
              if (!isAdjustMode && event.dataTransfer.types.includes("application/x-photo-id")) {
                event.preventDefault();
              }
            }}
            onDrop={handleDrop}
          >
            <Stage
              width={stageRect.width}
              height={stageRect.height}
              onPointerDown={(event) => {
                if (isAdjustMode) {
                  layoutGestures.onPointerDown(event);
                  return;
                }

                const stage = event.target.getStage();
                if (!stage) {
                  return;
                }

                const point = getPointer(stage);
                if (!point) {
                  return;
                }

                selectCell(hitTestLeaf(point, leafRects));
              }}
              onPointerUp={(event) => {
                if (isAdjustMode) {
                  layoutGestures.onPointerUp(event);
                }
              }}
            >
              <Layer>
                <Rect {...canvasRect} fill="#f6f2ea" stroke="#d8cfc0" strokeWidth={2} />
                {leafRects.map((leaf) => {
                  const placement = placements[leaf.id];
                  const photo = placement ? photosById.get(placement.photoId) : undefined;
                  const isLayoutSelected = isAdjustMode && selectedLayoutLeafIds.includes(leaf.id);
                  const isPhotoSelected = !isAdjustMode && leaf.id === selectedCellId;

                  return (
                    <Group key={leaf.id}>
                      <Rect
                        {...leaf.rect}
                        fill="#fffaf1"
                        stroke={isLayoutSelected || isPhotoSelected ? "#1b6ca8" : "#b8ad9b"}
                        strokeWidth={isLayoutSelected ? 4 : isPhotoSelected ? 3 : 1}
                        cornerRadius={3}
                      />
                      {photo ? (
                        <PlacedImage
                          cell={leaf}
                          canvasRect={canvasRect}
                          photo={photo}
                          isInteractionDisabled={isAdjustMode}
                          isSelected={isPhotoSelected}
                          isLayoutSelected={isLayoutSelected}
                        />
                      ) : null}
                    </Group>
                  );
                })}
                {isAdjustMode ? (
                  <SplitHandles
                    handles={splitHandles}
                    selectedSplitId={selectedSplitId}
                    onSelectSplit={selectSplit}
                    onResizeSplit={updateSplitRatio}
                  />
                ) : null}
              </Layer>
            </Stage>
          </div>
          {isAdjustMode ? (
            <div className="canvas-status-pill" aria-hidden="true">
              {canvasHint}
            </div>
          ) : null}
        </section>

        <StudioDock
          activeTab={editorTab}
          isExporting={isExporting}
          photoCount={photos.length}
          hasSelectedCell={Boolean(selectedCellId)}
          hasSelectedPhoto={Boolean(selectedCellId && selectedPlacement) && !isAdjustMode}
          hasCopiedView={Boolean(copiedPhotoView)}
          zoomScale={selectedPlacement?.scale ?? 1}
          gap={layout.gap}
          padding={layout.padding}
          aspectRatio={layout.aspectRatio}
          canDeleteSplit={Boolean(selectedSplitId)}
          selectedCellCount={selectedLayoutLeafIds.length}
          onSelectTab={handleTabChange}
          onZoomChange={(scale) => {
            if (selectedCellId) {
              setSelectedCellZoom(selectedCellId, scale);
            }
          }}
          onCenterPhoto={centerSelectedCell}
          onCopyView={copySelectedCellView}
          onPasteView={pasteSelectedCellView}
          onSpacingChange={(gap, padding) => setSpacing(gap, padding)}
          onAspectRatioChange={setAspectRatio}
          onApplyAutoLayout={handleApplyAutoLayout}
          onDeleteSplit={deleteSelectedSplit}
          onEqualize={(axis) => {
            const result = equalizeSelectedLeaves(axis);
            if (!result.ok) {
              window.alert(getEqualizeFailureMessage(result.reason));
            }
          }}
          onResetLayout={() => {
            const hasPlacedPhotos = Object.values(placements).some(Boolean);
            const message = hasPlacedPhotos
              ? "Reset the layout to one empty cell? Placed photos will remain available in the tray."
              : "Reset the layout to one empty cell?";
            if (window.confirm(message)) {
              resetLayout();
            }
          }}
          photosSlot={(
            <PhotoTray
              photos={trayPhotos}
              photoCount={photos.length}
              isExporting={isExporting}
              isPickingDisabled={isAdjustMode}
              selectedCellId={selectedCellId}
              canAutoFillEmptyCell={Boolean(firstEmptyCellId)}
              onRemovePhoto={removePhotoAsset}
              onClearAll={() => {
                if (window.confirm(`Clear all ${photos.length} photos? The collage layout and placements will be reset.`)) {
                  clearAllAndReset();
                }
              }}
              onImportFiles={onImportFiles}
              onPickPhoto={(photoId) => {
                if (isAdjustMode) {
                  return;
                }
                if (selectedCellId) {
                  placePhoto(selectedCellId, photoId, { selectPlacedCell: true });
                } else if (firstEmptyCellId) {
                  placePhoto(firstEmptyCellId, photoId, { selectPlacedCell: false });
                }
              }}
            />
          )}
        />
      </div>
    </div>
  );
}
