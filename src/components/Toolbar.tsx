import type { ReactNode } from "react";
import { MAX_PHOTO_SCALE, MIN_PHOTO_SCALE } from "../lib/photos";
import type { AspectRatio } from "../types";
import { AdvancedSpacingControls } from "./AdvancedSpacingControls";
import { AspectRatioFields, useAspectRatioDraft } from "./AspectRatioFields";

export type CollageInteractionMode = "photo" | "adjust";

type LayoutStructureControlsProps = {
  aspectRatio: AspectRatio;
  canDeleteSplit: boolean;
  selectedCellCount: number;
  disabled?: boolean;
  onAspectRatioChange: (aspectRatio: AspectRatio) => void;
  onDeleteSplit: () => void;
  onEqualize: (axis: "width" | "height") => void;
  onReset: () => void;
  extraAction?: ReactNode;
};

function LayoutStructureControls({
  aspectRatio,
  canDeleteSplit,
  selectedCellCount,
  disabled = false,
  onAspectRatioChange,
  onDeleteSplit,
  onEqualize,
  onReset,
  extraAction,
}: LayoutStructureControlsProps) {
  const {
    selectedValue,
    setSelectedValue,
    customWidth,
    setCustomWidth,
    customHeight,
    setCustomHeight,
    parsedCustom,
  } = useAspectRatioDraft(aspectRatio, true);

  return (
    <>
      <AspectRatioFields
        selectLabel="Aspect"
        selectedValue={selectedValue}
        customWidth={customWidth}
        customHeight={customHeight}
        isCustomValid={parsedCustom.ok}
        disabled={disabled}
        onSelectionChange={(value) => {
          setSelectedValue(value);
          if (value === "custom") {
            return;
          }
          onAspectRatioChange({ kind: "preset", value });
        }}
        onCustomWidthChange={setCustomWidth}
        onCustomHeightChange={setCustomHeight}
        onApplyCustom={() => {
          if (parsedCustom.ok) {
            onAspectRatioChange({ kind: "custom", width: parsedCustom.width, height: parsedCustom.height });
          }
        }}
      />
      <p className="selection-status" aria-live="polite">{selectedCellCount} cells selected</p>
      <div className="button-row">
        <button type="button" className="secondary" disabled={disabled} onClick={onReset}>Reset</button>
        <button type="button" className="secondary" onClick={onDeleteSplit} disabled={disabled || !canDeleteSplit}>Delete Line</button>
        <button type="button" className="secondary" onClick={() => onEqualize("width")} disabled={disabled || selectedCellCount < 2}>Equalize Widths</button>
        <button type="button" className="secondary" onClick={() => onEqualize("height")} disabled={disabled || selectedCellCount < 2}>Equalize Heights</button>
        {extraAction}
      </div>
    </>
  );
}

type LayoutControlsProps = {
  aspectRatio: AspectRatio;
  canDeleteSplit: boolean;
  selectedCellCount: number;
  onAspectRatioChange: (aspectRatio: AspectRatio) => void;
  onDeleteSplit: () => void;
  onEqualize: (axis: "width" | "height") => void;
  onReset: () => void;
  onNext: () => void;
};

export function LayoutControls({ aspectRatio, canDeleteSplit, selectedCellCount, onAspectRatioChange, onDeleteSplit, onEqualize, onReset, onNext }: LayoutControlsProps) {
  return (
    <section className="control-panel" aria-label="Layout controls">
      <LayoutStructureControls
        aspectRatio={aspectRatio}
        canDeleteSplit={canDeleteSplit}
        selectedCellCount={selectedCellCount}
        onAspectRatioChange={onAspectRatioChange}
        onDeleteSplit={onDeleteSplit}
        onEqualize={onEqualize}
        onReset={onReset}
        extraAction={<button type="button" onClick={onNext}>Next</button>}
      />
    </section>
  );
}

type CollageControlsProps = {
  canZoomPhoto: boolean;
  hasCopiedView?: boolean;
  interactionMode: CollageInteractionMode;
  isExporting: boolean;
  zoomScale: number;
  gap: number;
  padding: number;
  aspectRatio?: AspectRatio;
  canDeleteSplit?: boolean;
  selectedCellCount?: number;
  onImportFiles: (files: FileList) => void;
  onToggleInteractionMode: () => void;
  onZoomChange: (scale: number) => void;
  onCenterPhoto?: (axis: "horizontal" | "vertical") => void;
  onCopyView?: () => void;
  onPasteView?: () => void;
  onSpacingChange: (gap: number, padding: number) => void;
  onAspectRatioChange?: (aspectRatio: AspectRatio) => void;
  onDeleteSplit?: () => void;
  onEqualize?: (axis: "width" | "height") => void;
  onResetLayout?: () => void;
  onExport: () => void;
};

export function CollageControls({
  canZoomPhoto,
  hasCopiedView = false,
  interactionMode,
  isExporting,
  zoomScale,
  gap,
  padding,
  aspectRatio,
  canDeleteSplit = false,
  selectedCellCount = 0,
  onImportFiles,
  onToggleInteractionMode,
  onZoomChange,
  onCenterPhoto,
  onCopyView,
  onPasteView,
  onSpacingChange,
  onAspectRatioChange,
  onDeleteSplit,
  onEqualize,
  onResetLayout,
  onExport,
}: CollageControlsProps) {
  const showAdjustControls =
    interactionMode === "adjust" &&
    aspectRatio !== undefined &&
    onAspectRatioChange !== undefined &&
    onDeleteSplit !== undefined &&
    onEqualize !== undefined &&
    onResetLayout !== undefined;
  const showPhotoViewActions =
    canZoomPhoto &&
    onCenterPhoto !== undefined &&
    onCopyView !== undefined &&
    onPasteView !== undefined;

  return <section className="control-panel compact fine-tune-tools" aria-label="Collage controls">
    <label className={isExporting ? "file-button desktop-import-action is-disabled" : "file-button desktop-import-action"}>Import Photos<input type="file" accept="image/jpeg,image/png,image/webp" multiple disabled={isExporting} onChange={(event) => { if (event.target.files) onImportFiles(event.target.files); event.target.value = ""; }} /></label>
    <button type="button" disabled={isExporting} className={interactionMode === "adjust" ? "mode-toggle is-active" : "mode-toggle"} onClick={onToggleInteractionMode}>{interactionMode === "adjust" ? "Photo Editing" : "Adjust Layout"}</button>
    <AdvancedSpacingControls gap={gap} padding={padding} onChange={onSpacingChange} disabled={isExporting} />
    {showAdjustControls ? (
      <div className="adjust-layout-tools" aria-label="Adjust layout controls">
        <LayoutStructureControls
          aspectRatio={aspectRatio}
          canDeleteSplit={canDeleteSplit}
          selectedCellCount={selectedCellCount}
          disabled={isExporting}
          onAspectRatioChange={onAspectRatioChange}
          onDeleteSplit={onDeleteSplit}
          onEqualize={onEqualize}
          onReset={onResetLayout}
        />
      </div>
    ) : null}
    {canZoomPhoto ? <label>Zoom <strong>{zoomScale.toFixed(2)}x</strong><input type="range" min={MIN_PHOTO_SCALE} max={MAX_PHOTO_SCALE} step="0.01" value={zoomScale} disabled={isExporting || interactionMode === "adjust"} onChange={(e) => onZoomChange(Number(e.target.value))} /></label> : null}
    {showPhotoViewActions ? (
      <div className="photo-view-actions" aria-label="Photo view actions">
        <button type="button" className="secondary" disabled={isExporting} title="Center photo horizontally" onClick={() => onCenterPhoto("horizontal")}>Center H</button>
        <button type="button" className="secondary" disabled={isExporting} title="Center photo vertically" onClick={() => onCenterPhoto("vertical")}>Center V</button>
        <button type="button" className="secondary" disabled={isExporting} title="Copy zoom and offset from selected cell" onClick={onCopyView}>Copy View</button>
        <button type="button" className="secondary" disabled={isExporting || !hasCopiedView} title="Paste copied zoom and offset to selected cell" onClick={onPasteView}>Paste View</button>
      </div>
    ) : null}
    <div className="button-row export-row"><button className="export-action" type="button" onClick={onExport} disabled={isExporting}>{isExporting ? "Exporting..." : <><span className="desktop-export-label">Export PNG</span><span className="mobile-export-label">Export</span></>}</button></div>
  </section>;
}
