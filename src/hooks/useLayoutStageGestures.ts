import type Konva from "konva";
import { useCallback, useEffect, useRef } from "react";
import { getSplitGesture, hitTestLeaf, MIN_SPLIT_DRAG } from "../lib/layout";
import type { LeafRect, Point, SplitDirection } from "../types";

type UseLayoutStageGesturesOptions = {
  enabled: boolean;
  leafRects: LeafRect[];
  onSelectSplit: (splitId?: string) => void;
  onToggleLeafSelection: (leafId: string) => void;
  onSplitLeaf: (leafId: string, direction: SplitDirection, ratio: number) => void;
};

type ActiveDragGesture = {
  leafId: string;
  point: Point;
  stage: Konva.Stage;
  pointerId: number;
};

export function useLayoutStageGestures({
  enabled,
  leafRects,
  onSelectSplit,
  onToggleLeafSelection,
  onSplitLeaf,
}: UseLayoutStageGesturesOptions) {
  const dragStartRef = useRef<ActiveDragGesture | undefined>(undefined);
  const latestOptionsRef = useRef({ enabled, leafRects, onToggleLeafSelection, onSplitLeaf });
  latestOptionsRef.current = { enabled, leafRects, onToggleLeafSelection, onSplitLeaf };

  const completeGesture = useCallback((endPoint: Point) => {
    const start = dragStartRef.current;
    dragStartRef.current = undefined;
    const {
      enabled: isEnabled,
      leafRects: currentLeafRects,
      onToggleLeafSelection: toggleLeaf,
      onSplitLeaf: split,
    } = latestOptionsRef.current;

    if (!isEnabled || !start) {
      return;
    }

    const distance = Math.hypot(endPoint.x - start.point.x, endPoint.y - start.point.y);
    if (distance < MIN_SPLIT_DRAG) {
      toggleLeaf(start.leafId);
      return;
    }

    const leafRect = currentLeafRects.find((leaf) => leaf.id === start.leafId)?.rect;
    if (!leafRect) {
      return;
    }

    const gesture = getSplitGesture(start.point, endPoint, leafRect);
    split(start.leafId, gesture.direction, gesture.ratio);
  }, []);

  useEffect(() => {
    if (!enabled) {
      dragStartRef.current = undefined;
      return;
    }

    const onWindowPointerUp = (event: PointerEvent) => {
      const start = dragStartRef.current;
      if (!start || event.pointerId !== start.pointerId) {
        return;
      }

      const bounds = start.stage.container().getBoundingClientRect();
      completeGesture({
        x: event.clientX - bounds.left,
        y: event.clientY - bounds.top,
      });
    };

    const onWindowPointerCancel = (event: PointerEvent) => {
      const start = dragStartRef.current;
      if (start && event.pointerId === start.pointerId) {
        dragStartRef.current = undefined;
      }
    };

    window.addEventListener("pointerup", onWindowPointerUp);
    window.addEventListener("pointercancel", onWindowPointerCancel);
    return () => {
      window.removeEventListener("pointerup", onWindowPointerUp);
      window.removeEventListener("pointercancel", onWindowPointerCancel);
    };
  }, [completeGesture, enabled]);

  const resetGesture = useCallback(() => {
    dragStartRef.current = undefined;
  }, []);

  const onPointerDown = (event: Konva.KonvaEventObject<PointerEvent>) => {
    if (!enabled) {
      return;
    }

    const stage = event.target.getStage();
    const pointer = stage?.getPointerPosition();
    if (!stage || !pointer) {
      return;
    }

    const point = { x: pointer.x, y: pointer.y };
    const leafId = hitTestLeaf(point, leafRects);
    if (!leafId) {
      onSelectSplit(undefined);
      return;
    }

    dragStartRef.current = {
      leafId,
      point,
      stage,
      pointerId: event.evt.pointerId,
    };
  };

  const onPointerUp = (event: Konva.KonvaEventObject<PointerEvent>) => {
    const start = dragStartRef.current;
    if (!enabled || !start || event.evt.pointerId !== start.pointerId) {
      return;
    }

    const stage = event.target.getStage();
    const pointer = stage?.getPointerPosition();
    if (!pointer) {
      dragStartRef.current = undefined;
      return;
    }

    completeGesture({ x: pointer.x, y: pointer.y });
  };

  return {
    onPointerDown,
    onPointerUp,
    resetGesture,
  };
}
