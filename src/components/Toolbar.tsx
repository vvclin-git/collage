import type { ReactNode } from "react";
import { MAX_PHOTO_SCALE, MIN_PHOTO_SCALE } from "../lib/photos";
import type { AspectRatio, AutoLayoutKind, EditorTab } from "../types";
import { AspectRatioFields, useAspectRatioDraft } from "./AspectRatioFields";

type TabDefinition = {
  id: EditorTab;
  label: string;
  icon: ReactNode;
};

const STUDIO_TABS: readonly TabDefinition[] = [
  {
    id: "photos",
    label: "Photos",
    icon: (
      <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <rect x="3" y="4" width="18" height="16" rx="2" />
        <circle cx="8.5" cy="9.5" r="1.5" />
        <path d="M21 15l-5-5-8 8" />
      </svg>
    ),
  },
  {
    id: "tune",
    label: "Tune",
    icon: (
      <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <circle cx="11" cy="11" r="6" />
        <path d="M20 20l-3.5-3.5M11 8v6M8 11h6" />
      </svg>
    ),
  },
  {
    id: "layout",
    label: "Layout",
    icon: (
      <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <rect x="3" y="3" width="18" height="18" rx="2" />
        <line x1="12" y1="3" x2="12" y2="21" />
        <line x1="3" y1="12" x2="12" y2="12" />
      </svg>
    ),
  },
  {
    id: "spacing",
    label: "Spacing",
    icon: (
      <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <rect x="3" y="3" width="7" height="7" rx="1" />
        <rect x="14" y="3" width="7" height="7" rx="1" />
        <rect x="3" y="14" width="7" height="7" rx="1" />
        <rect x="14" y="14" width="7" height="7" rx="1" />
      </svg>
    ),
  },
];

export type StudioDockProps = {
  activeTab: EditorTab;
  isExporting: boolean;
  photosSlot: ReactNode;
  photoCount: number;
  hasSelectedCell: boolean;
  hasSelectedPhoto: boolean;
  hasCopiedView: boolean;
  zoomScale: number;
  gap: number;
  padding: number;
  aspectRatio: AspectRatio;
  canDeleteSplit: boolean;
  selectedCellCount: number;
  onSelectTab: (tab: EditorTab) => void;
  onZoomChange: (scale: number) => void;
  onCenterPhoto: (axis: "horizontal" | "vertical") => void;
  onCopyView: () => void;
  onPasteView: () => void;
  onSpacingChange: (gap: number, padding: number) => void;
  onAspectRatioChange: (aspectRatio: AspectRatio) => void;
  onApplyAutoLayout: (kind: AutoLayoutKind) => void;
  onDeleteSplit: () => void;
  onEqualize: (axis: "width" | "height") => void;
  onResetLayout: () => void;
};

function LayoutTabPanel({
  aspectRatio,
  photoCount,
  canDeleteSplit,
  selectedCellCount,
  disabled,
  onAspectRatioChange,
  onApplyAutoLayout,
  onDeleteSplit,
  onEqualize,
  onResetLayout,
}: {
  aspectRatio: AspectRatio;
  photoCount: number;
  canDeleteSplit: boolean;
  selectedCellCount: number;
  disabled: boolean;
  onAspectRatioChange: (aspectRatio: AspectRatio) => void;
  onApplyAutoLayout: (kind: AutoLayoutKind) => void;
  onDeleteSplit: () => void;
  onEqualize: (axis: "width" | "height") => void;
  onResetLayout: () => void;
}) {
  const {
    selectedValue,
    setSelectedValue,
    customWidth,
    setCustomWidth,
    customHeight,
    setCustomHeight,
    parsedCustom,
  } = useAspectRatioDraft(aspectRatio, true);

  const selectionSummary = canDeleteSplit
    ? "1 divider selected"
    : `${selectedCellCount} ${selectedCellCount === 1 ? "cell" : "cells"} selected`;

  return (
    <div className="studio-tab-content layout-tab-content" aria-label="Layout controls">
      <div className="layout-top-row">
        <div className="layout-presets" role="group" aria-label="Quick layouts">
          <button
            type="button"
            className="secondary"
            disabled={disabled || photoCount === 0}
            onClick={() => onApplyAutoLayout("horizontal")}
          >
            Horizontal
          </button>
          <button
            type="button"
            className="secondary"
            disabled={disabled || photoCount === 0}
            onClick={() => onApplyAutoLayout("vertical")}
          >
            Vertical
          </button>
        </div>
        <div className="layout-aspect-group">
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
                onAspectRatioChange({
                  kind: "custom",
                  width: parsedCustom.width,
                  height: parsedCustom.height,
                });
              }
            }}
          />
        </div>
      </div>

      <p className="selection-status" aria-live="polite">
        {selectionSummary}
      </p>

      <div className="layout-action-grid">
        <button type="button" className="secondary" disabled={disabled} onClick={onResetLayout}>
          Reset
        </button>
        <button
          type="button"
          className="secondary"
          disabled={disabled || !canDeleteSplit}
          onClick={onDeleteSplit}
        >
          Delete Line
        </button>
        <button
          type="button"
          className="secondary"
          disabled={disabled || selectedCellCount < 2}
          onClick={() => onEqualize("width")}
        >
          Equalize Widths
        </button>
        <button
          type="button"
          className="secondary"
          disabled={disabled || selectedCellCount < 2}
          onClick={() => onEqualize("height")}
        >
          Equalize Heights
        </button>
      </div>
    </div>
  );
}

export function StudioDock({
  activeTab,
  isExporting,
  photosSlot,
  photoCount,
  hasSelectedCell,
  hasSelectedPhoto,
  hasCopiedView,
  zoomScale,
  gap,
  padding,
  aspectRatio,
  canDeleteSplit,
  selectedCellCount,
  onSelectTab,
  onZoomChange,
  onCenterPhoto,
  onCopyView,
  onPasteView,
  onSpacingChange,
  onAspectRatioChange,
  onApplyAutoLayout,
  onDeleteSplit,
  onEqualize,
  onResetLayout,
}: StudioDockProps) {
  return (
    <aside className="studio-dock" aria-label="Editor tools">
      <div className="studio-tab-bar" role="tablist" aria-label="Editor sections">
        {STUDIO_TABS.map((tab) => {
          const isSelected = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              id={`studio-tab-${tab.id}`}
              type="button"
              role="tab"
              aria-selected={isSelected}
              aria-controls={`studio-panel-${tab.id}`}
              className={isSelected ? "studio-tab is-active" : "studio-tab"}
              disabled={isExporting}
              onClick={() => onSelectTab(tab.id)}
            >
              {tab.icon}
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      <div
        id={`studio-panel-${activeTab}`}
        role="tabpanel"
        aria-labelledby={`studio-tab-${activeTab}`}
        className="studio-drawer"
      >
        {activeTab === "photos" ? photosSlot : null}

        {activeTab === "tune" ? (
          <div className="studio-tab-content tune-tab-content" aria-label="Photo tune controls">
            {hasSelectedPhoto ? (
              <>
                <label className="studio-slider-field">
                  <span className="slider-label-row">
                    <span>Zoom</span>
                    <strong>{zoomScale.toFixed(2)}x</strong>
                  </span>
                  <input
                    type="range"
                    min={MIN_PHOTO_SCALE}
                    max={MAX_PHOTO_SCALE}
                    step="0.01"
                    value={zoomScale}
                    disabled={isExporting}
                    onChange={(event) => onZoomChange(Number(event.target.value))}
                  />
                </label>
                <div className="photo-view-actions" aria-label="Photo view actions">
                  <button
                    type="button"
                    className="secondary"
                    disabled={isExporting}
                    title="Center photo horizontally"
                    onClick={() => onCenterPhoto("horizontal")}
                  >
                    Center H
                  </button>
                  <button
                    type="button"
                    className="secondary"
                    disabled={isExporting}
                    title="Center photo vertically"
                    onClick={() => onCenterPhoto("vertical")}
                  >
                    Center V
                  </button>
                  <button
                    type="button"
                    className="secondary"
                    disabled={isExporting}
                    title="Copy zoom and offset from selected cell"
                    onClick={onCopyView}
                  >
                    Copy View
                  </button>
                  <button
                    type="button"
                    className="secondary"
                    disabled={isExporting || !hasCopiedView}
                    title="Paste copied zoom and offset to selected cell"
                    onClick={onPasteView}
                  >
                    Paste View
                  </button>
                </div>
              </>
            ) : hasSelectedCell ? (
              <div className="tune-empty-state">
                <p>This cell is empty.</p>
                <button
                  type="button"
                  className="secondary"
                  disabled={isExporting}
                  onClick={() => onSelectTab("photos")}
                >
                  Choose photo
                </button>
              </div>
            ) : (
              <div className="tune-empty-state">
                <p>Tap a photo on the canvas to adjust zoom and alignment.</p>
              </div>
            )}
          </div>
        ) : null}

        {activeTab === "layout" ? (
          <LayoutTabPanel
            aspectRatio={aspectRatio}
            photoCount={photoCount}
            canDeleteSplit={canDeleteSplit}
            selectedCellCount={selectedCellCount}
            disabled={isExporting}
            onAspectRatioChange={onAspectRatioChange}
            onApplyAutoLayout={onApplyAutoLayout}
            onDeleteSplit={onDeleteSplit}
            onEqualize={onEqualize}
            onResetLayout={onResetLayout}
          />
        ) : null}

        {activeTab === "spacing" ? (
          <div className="studio-tab-content spacing-tab-content" aria-label="Spacing controls">
            <label className="studio-slider-field">
              <span className="slider-label-row">
                <span>Padding</span>
                <strong>{padding}px</strong>
              </span>
              <input
                type="range"
                min="0"
                max="128"
                value={padding}
                disabled={isExporting}
                onChange={(event) => onSpacingChange(gap, Number(event.target.value))}
              />
            </label>
            <label className="studio-slider-field">
              <span className="slider-label-row">
                <span>Gap</span>
                <strong>{gap}px</strong>
              </span>
              <input
                type="range"
                min="0"
                max="64"
                value={gap}
                disabled={isExporting}
                onChange={(event) => onSpacingChange(Number(event.target.value), padding)}
              />
            </label>
          </div>
        ) : null}
      </div>
    </aside>
  );
}
