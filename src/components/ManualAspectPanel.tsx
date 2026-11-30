import type { AspectRatio } from "../types";
import { AspectRatioFields, useAspectRatioDraft } from "./AspectRatioFields";

export type ManualAspectPanelProps = {
  initialValue: AspectRatio;
  onApply: (aspect: AspectRatio) => void;
  onClose: () => void;
};

export function ManualAspectPanel({ initialValue, onApply, onClose }: ManualAspectPanelProps) {
  const {
    selectedValue,
    setSelectedValue,
    customWidth,
    setCustomWidth,
    customHeight,
    setCustomHeight,
    parsedCustom,
    resolvedAspectRatio,
  } = useAspectRatioDraft(initialValue);

  const apply = () => {
    if (resolvedAspectRatio) {
      onApply(resolvedAspectRatio);
    }
  };

  return (
    <section className="manual-aspect-panel workflow-panel" aria-labelledby="manual-aspect-heading">
      <div className="workflow-panel-header">
        <h2 id="manual-aspect-heading">Canvas Aspect Ratio</h2>
        <button type="button" className="icon-button" onClick={onClose} aria-label="Close aspect ratio panel">×</button>
      </div>
      <AspectRatioFields
        selectLabel="Aspect ratio"
        selectedValue={selectedValue}
        customWidth={customWidth}
        customHeight={customHeight}
        isCustomValid={parsedCustom.ok}
        onSelectionChange={setSelectedValue}
        onCustomWidthChange={setCustomWidth}
        onCustomHeightChange={setCustomHeight}
      />
      <button type="button" onClick={apply} disabled={!resolvedAspectRatio}>Apply</button>
    </section>
  );
}
