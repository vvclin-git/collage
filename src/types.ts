export type WorkflowStep =
  | "start"
  | "choose-layout"
  | "edit-collage";

export type EditorTab = "photos" | "tune" | "layout" | "spacing";

export type AutoLayoutKind = "horizontal" | "vertical";

export type AspectRatioPreset = "1:1" | "4:5" | "5:4" | "3:4" | "4:3" | "16:9" | "9:16";

export type AspectRatio =
  | { kind: "preset"; value: AspectRatioPreset }
  | { kind: "custom"; width: number; height: number };

export type CollageNode =
  | {
      id: string;
      type: "leaf";
    }
  | {
      id: string;
      type: "split";
      direction: "vertical" | "horizontal";
      ratio: number;
      children: [CollageNode, CollageNode];
    };

export type LayoutState = {
  root: CollageNode;
  gap: number;
  padding: number;
  aspectRatio: AspectRatio;
};

export type PhotoAsset = {
  id: string;
  src: string;
  fileName: string;
  width: number;
  height: number;
  mimeType: string;
};

export type PhotoPlacement = {
  photoId: string;
  centerX: number;
  centerY: number;
  baseWidth: number;
  scale: number;
};

export type CopiedPhotoView = {
  scale: number;
  offsetXRatio: number;
  offsetYRatio: number;
};

export type AppState = {
  workflowStep: WorkflowStep;
  layout: LayoutState;
  photos: PhotoAsset[];
  placements: Record<string, PhotoPlacement | undefined>;
};

export type Rect = {
  x: number;
  y: number;
  width: number;
  height: number;
};

export type LeafRect = {
  id: string;
  rect: Rect;
};

export type Point = {
  x: number;
  y: number;
};

export type SplitDirection = "vertical" | "horizontal";
