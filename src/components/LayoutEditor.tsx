import { Layer, Rect, Stage } from "react-konva";
import { useMemo } from "react";
import { SplitHandles } from "./SplitHandles";
import { LayoutControls } from "./Toolbar";
import { useElementSize } from "../hooks/useElementSize";
import { useLayoutStageGestures } from "../hooks/useLayoutStageGestures";
import {
  fitAspectRect,
  getEqualizeFailureMessage,
  getPreviewSpacingScale,
  getRenderableLeafRects,
  getSplitHandles,
  insetRect,
} from "../lib/layout";
import { useCollageStore } from "../store/useCollageStore";

export function LayoutEditor() {
  const { ref, size } = useElementSize<HTMLDivElement>();
  const layout = useCollageStore((state) => state.layout);
  const selectedSplitId = useCollageStore((state) => state.selectedSplitId);
  const selectedLayoutLeafIds = useCollageStore((state) => state.selectedLayoutLeafIds);
  const setAspectRatio = useCollageStore((state) => state.setAspectRatio);
  const splitLeaf = useCollageStore((state) => state.splitLeaf);
  const updateSplitRatio = useCollageStore((state) => state.updateSplitRatio);
  const selectSplit = useCollageStore((state) => state.selectSplit);
  const deleteSelectedSplit = useCollageStore((state) => state.deleteSelectedSplit);
  const toggleLayoutLeafSelection = useCollageStore((state) => state.toggleLayoutLeafSelection);
  const equalizeSelectedLeaves = useCollageStore((state) => state.equalizeSelectedLeaves);
  const resetLayout = useCollageStore((state) => state.resetLayout);
  const cancelManualLayout = useCollageStore((state) => state.cancelManualLayout);
  const finishManualLayout = useCollageStore((state) => state.finishManualLayout);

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

  const layoutGestures = useLayoutStageGestures({
    enabled: true,
    leafRects,
    onSelectSplit: selectSplit,
    onToggleLeafSelection: toggleLayoutLeafSelection,
    onSplitLeaf: splitLeaf,
  });

  return (
    <div className="workspace">
      <section className="canvas-shell">
        <div
          ref={ref}
          className="stage-host"
          data-testid="layout-stage"
          onMouseDown={(event) => event.preventDefault()}
          onDragStart={(event) => event.preventDefault()}
        >
          <Stage
            width={stageRect.width}
            height={stageRect.height}
            onPointerDown={layoutGestures.onPointerDown}
            onPointerUp={layoutGestures.onPointerUp}
          >
            <Layer>
              <Rect
                {...canvasRect}
                fill="#f4efe6"
                stroke="#d8cfc0"
                strokeWidth={2}
                cornerRadius={2}
              />
              {leafRects.map((leaf) => (
                <Rect
                  key={leaf.id}
                  {...leaf.rect}
                  fill="#fffaf1"
                  stroke={selectedLayoutLeafIds.includes(leaf.id) ? "#1b6ca8" : "#b8ad9b"}
                  strokeWidth={selectedLayoutLeafIds.includes(leaf.id) ? 4 : 1}
                  cornerRadius={3}
                />
              ))}
              <SplitHandles
                handles={splitHandles}
                selectedSplitId={selectedSplitId}
                onSelectSplit={selectSplit}
                onResizeSplit={updateSplitRatio}
              />
            </Layer>
          </Stage>
        </div>
      </section>

      <LayoutControls
        aspectRatio={layout.aspectRatio}
        canDeleteSplit={Boolean(selectedSplitId)}
        selectedCellCount={selectedLayoutLeafIds.length}
        onAspectRatioChange={setAspectRatio}
        onEqualize={(axis) => {
          const result = equalizeSelectedLeaves(axis);
          if (!result.ok) {
            window.alert(getEqualizeFailureMessage(result.reason));
          }
        }}
        onDeleteSplit={deleteSelectedSplit}
        onReset={() => {
          if (window.confirm("Reset the layout to one empty cell?")) {
            resetLayout();
          }
        }}
        onNext={finishManualLayout}
      />
      <button type="button" className="secondary" onClick={cancelManualLayout}>
        Back
      </button>
    </div>
  );
}
