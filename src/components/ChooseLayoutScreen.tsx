import type { PhotoAsset } from "../types";
import { EmptyCanvasPreview } from "./EmptyCanvasPreview";
import { LayoutOptionCard } from "./LayoutOptionCard";

export type ChooseLayoutScreenProps = {
  photos: readonly PhotoAsset[];
  onImport: () => void;
  onRemovePhoto: (id: string) => void;
  onClear: () => void;
  onSelectHorizontal: () => void;
  onSelectVertical: () => void;
  onSelectManual: () => void;
};

export function ChooseLayoutScreen({
  photos,
  onImport,
  onRemovePhoto,
  onClear,
  onSelectHorizontal,
  onSelectVertical,
  onSelectManual,
}: ChooseLayoutScreenProps) {
  const noPhotos = photos.length === 0;
  return (
    <section className="workflow-screen choose-layout-screen" aria-label="Choose a collage layout">
      <EmptyCanvasPreview
        message="Choose a layout to build your collage"
        submessage={noPhotos ? "Add at least one photo to get started." : `${photos.length} ${photos.length === 1 ? "photo" : "photos"} ready`}
      />
      <div className="choose-layout-controls">
        <section className="workflow-panel workflow-photo-tray" aria-labelledby="choose-photo-heading">
          <div className="workflow-panel-header">
            <h2 id="choose-photo-heading">
              Photo Tray <span className="tray-count">({photos.length})</span>
            </h2>
            <button
              type="button"
              className="secondary tray-clear"
              onClick={onClear}
              disabled={noPhotos}
            >
              Clear
            </button>
          </div>
          <div className="workflow-photo-list">
            {photos.map((photo) => (
              <figure key={photo.id} className="workflow-photo">
                <img src={photo.src} alt={photo.fileName} />
                <figcaption>{photo.fileName}</figcaption>
                <button
                  type="button"
                  className="tray-remove"
                  onClick={() => onRemovePhoto(photo.id)}
                  aria-label={`Remove ${photo.fileName}`}
                  title="Remove image"
                >
                  ×
                </button>
              </figure>
            ))}
            <button
              type="button"
              className="tray-add tray-add-button"
              onClick={onImport}
              aria-label="Add photos"
              title="Add photos"
            >
              <span aria-hidden="true">+</span>
            </button>
          </div>
        </section>
        <section className="workflow-panel" aria-labelledby="layout-options-heading">
          <h2 id="layout-options-heading">Layout Options</h2>
          <div className="layout-option-grid">
            <LayoutOptionCard kind="horizontal" title="Horizontal" disabled={noPhotos} onSelect={onSelectHorizontal} />
            <LayoutOptionCard kind="vertical" title="Vertical" disabled={noPhotos} onSelect={onSelectVertical} />
            <LayoutOptionCard kind="manual" title="Manual" disabled={noPhotos} onSelect={onSelectManual} />
          </div>
        </section>
      </div>
    </section>
  );
}
