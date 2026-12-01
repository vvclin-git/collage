import {
  ASPECT_RATIO_PRESETS,
  ASPECT_SLIDER_MAX,
  ASPECT_SLIDER_MIN,
  aspectRatioToSliderPosition,
  aspectRatioValue,
  formatAspectRatioLabel,
  sliderPositionToAspectRatio,
} from "../lib/layout";
import type { AspectRatio, AspectRatioPreset } from "../types";

export type AspectSelection = AspectRatioPreset | "custom";

export type AspectRatioFieldsProps = {
  selectLabel: string;
  aspectRatio: AspectRatio;
  disabled?: boolean;
  onAspectRatioChange: (aspectRatio: AspectRatio) => void;
};

export function AspectRatioFields({
  selectLabel,
  aspectRatio,
  disabled = false,
  onAspectRatioChange,
}: AspectRatioFieldsProps) {
  const selectedValue: AspectSelection =
    aspectRatio.kind === "preset" ? aspectRatio.value : "custom";
  const sliderValue = aspectRatioToSliderPosition(aspectRatio);
  const ratioLabel = formatAspectRatioLabel(aspectRatio);

  return (
    <>
      <label className="aspect-select-field">
        <span>{selectLabel}</span>
        <select
          value={selectedValue}
          disabled={disabled}
          onChange={(event) => {
            const next = event.target.value as AspectSelection;
            if (next === "custom") {
              const current = aspectRatioValue(aspectRatio);
              onAspectRatioChange({
                kind: "custom",
                width: Number(current.toFixed(4)),
                height: 1,
              });
              return;
            }
            onAspectRatioChange({ kind: "preset", value: next });
          }}
        >
          {ASPECT_RATIO_PRESETS.map((preset) => (
            <option key={preset} value={preset}>
              {preset}
            </option>
          ))}
          <option value="custom">Custom</option>
        </select>
      </label>

      <label className="studio-slider-field aspect-slider-field">
        <span className="slider-label-row">
          <span>Ratio</span>
          <strong>{ratioLabel}</strong>
        </span>
        <input
          type="range"
          min={ASPECT_SLIDER_MIN}
          max={ASPECT_SLIDER_MAX}
          step="0.005"
          value={sliderValue}
          disabled={disabled}
          onChange={(event) => onAspectRatioChange(sliderPositionToAspectRatio(Number(event.target.value)))}
        />
        <span className="aspect-slider-scale" aria-hidden="true">
          <span>Tall</span>
          <span>1:1</span>
          <span>Wide</span>
        </span>
      </label>
    </>
  );
}
