import { Rect } from "react-konva";
import {
  clampSplitHandlePosition,
  getSplitHandleRatio,
  type SplitHandle,
} from "../lib/layout";

export type SplitHandlesProps = {
  handles: SplitHandle[];
  selectedSplitId?: string;
  highlightAll?: boolean;
  onSelectSplit?: (splitId: string) => void;
  onResizeSplit: (splitId: string, ratio: number) => void;
};

export function SplitHandles({
  handles,
  selectedSplitId,
  highlightAll = false,
  onSelectSplit,
  onResizeSplit,
}: SplitHandlesProps) {
  return (
    <>
      {handles.map((handle) => {
        const isHighlighted = highlightAll || handle.id === selectedSplitId;

        return (
          <Rect
            key={handle.id}
            {...handle.lineRect}
            fill={isHighlighted ? "#1b6ca8" : "#56606b"}
            opacity={isHighlighted ? 0.85 : 0.45}
            draggable
            dragBoundFunc={(pos) => clampSplitHandlePosition(handle, pos)}
            onPointerDown={(event) => {
              event.cancelBubble = true;
              onSelectSplit?.(handle.id);
            }}
            onPointerUp={(event) => {
              event.cancelBubble = true;
            }}
            onDragMove={(event) => {
              onResizeSplit(
                handle.id,
                getSplitHandleRatio(handle, {
                  x: event.target.x(),
                  y: event.target.y(),
                }),
              );
            }}
          />
        );
      })}
    </>
  );
}
