import { useEffect, useState } from "react";
import {
  ASPECT_RATIO_PRESETS,
  formatAspectValue,
  parseCustomAspectRatio,
} from "../lib/layout";
import type { AspectRatio, AspectRatioPreset } from "../types";

export type AspectSelection = AspectRatioPreset | "custom";

export function useAspectRatioDraft(aspectRatio: AspectRatio, syncFromProp = false) {
  const [selectedValue, setSelectedValue] = useState<AspectSelection>(
    aspectRatio.kind === "preset" ? aspectRatio.value : "custom",
  );
  const [customWidth, setCustomWidth] = useState(
    aspectRatio.kind === "custom" ? formatAspectValue(aspectRatio.width) : "1",
  );
  const [customHeight, setCustomHeight] = useState(
    aspectRatio.kind === "custom" ? formatAspectValue(aspectRatio.height) : "1",
  );

  useEffect(() => {
    if (!syncFromProp) return;
    setSelectedValue(aspectRatio.kind === "preset" ? aspectRatio.value : "custom");
    if (aspectRatio.kind === "custom") {
      setCustomWidth(formatAspectValue(aspectRatio.width));
      setCustomHeight(formatAspectValue(aspectRatio.height));
    }
  }, [aspectRatio, syncFromProp]);

  const parsedCustom = parseCustomAspectRatio(customWidth, customHeight);
  const resolvedAspectRatio: AspectRatio | undefined =
    selectedValue === "custom"
      ? parsedCustom.ok
        ? { kind: "custom", width: parsedCustom.width, height: parsedCustom.height }
        : undefined
      : { kind: "preset", value: selectedValue };

  return {
    selectedValue,
    setSelectedValue,
    customWidth,
    setCustomWidth,
    customHeight,
    setCustomHeight,
    parsedCustom,
    resolvedAspectRatio,
  };
}

export type AspectRatioFieldsProps = {
  selectLabel: string;
  selectedValue: AspectSelection;
  customWidth: string;
  customHeight: string;
  isCustomValid: boolean;
  disabled?: boolean;
  onSelectionChange: (value: AspectSelection) => void;
  onCustomWidthChange: (value: string) => void;
  onCustomHeightChange: (value: string) => void;
  onApplyCustom?: () => void;
};

export function AspectRatioFields({
  selectLabel,
  selectedValue,
  customWidth,
  customHeight,
  isCustomValid,
  disabled = false,
  onSelectionChange,
  onCustomWidthChange,
  onCustomHeightChange,
  onApplyCustom,
}: AspectRatioFieldsProps) {
  return (
    <>
      <label>
        {selectLabel}
        <select
          value={selectedValue}
          disabled={disabled}
          onChange={(event) => onSelectionChange(event.target.value as AspectSelection)}
        >
          {ASPECT_RATIO_PRESETS.map((preset) => (
            <option key={preset} value={preset}>
              {preset}
            </option>
          ))}
          <option value="custom">Custom</option>
        </select>
      </label>
      {selectedValue === "custom" ? (
        <div className="custom-aspect" aria-label="Custom aspect ratio">
          <label>
            Width
            <input
              type="number"
              min="0"
              step="any"
              value={customWidth}
              disabled={disabled}
              onChange={(event) => onCustomWidthChange(event.target.value)}
            />
          </label>
          <label>
            Height
            <input
              type="number"
              min="0"
              step="any"
              value={customHeight}
              disabled={disabled}
              onChange={(event) => onCustomHeightChange(event.target.value)}
            />
          </label>
          {onApplyCustom ? (
            <button
              type="button"
              className="secondary"
              disabled={disabled || !isCustomValid}
              onClick={onApplyCustom}
            >
              Apply
            </button>
          ) : null}
          {!isCustomValid ? (
            <span className="field-error" role="alert">
              Use positive values with a ratio from 1:10 through 10:1.
            </span>
          ) : null}
        </div>
      ) : null}
    </>
  );
}
