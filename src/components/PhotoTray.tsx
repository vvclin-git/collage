import type { PhotoAsset } from "../types";

type PhotoTrayProps = {
  photos: PhotoAsset[];
  photoCount: number;
  isPickingDisabled: boolean;
  selectedCellId?: string;
  canAutoFillEmptyCell?: boolean;
  isExporting: boolean;
  onClearAll: () => void;
  onImportFiles: (files: FileList) => void;
  onPickPhoto: (photoId: string) => void;
  onRemovePhoto: (photoId: string) => void;
};

export function PhotoTray({
  photos,
  photoCount,
  isPickingDisabled,
  selectedCellId,
  canAutoFillEmptyCell = false,
  isExporting,
  onClearAll,
  onImportFiles,
  onPickPhoto,
  onRemovePhoto,
}: PhotoTrayProps) {
  const canPickPhoto = !isPickingDisabled && (Boolean(selectedCellId) || canAutoFillEmptyCell);

  const statusText = isPickingDisabled
    ? "Switch to Photos to place images"
    : selectedCellId
      ? "Tap a photo for the selected cell"
      : canAutoFillEmptyCell
        ? "Tap a photo to fill the next empty cell"
        : "Tap a cell on the canvas to replace its photo";

  return (
    <section className="photo-tray" aria-label="Photo tray">
      <div className="tray-header">
        <div className="tray-heading-group">
          <h2>
            Photo Tray <span className="tray-count">({photoCount})</span>
          </h2>
          <span className="tray-hint">{statusText}</span>
        </div>
        <button
          type="button"
          className="secondary tray-clear"
          disabled={photoCount === 0 || isExporting}
          onClick={onClearAll}
        >
          Clear All
        </button>
      </div>
      <div className="tray-list">
        {photos.length === 0 ? (
          <div className="empty-tray">Imported photos appear here.</div>
        ) : (
          photos.map((photo) => (
            <div
              key={photo.id}
              className={canPickPhoto ? "tray-photo" : "tray-photo is-pick-disabled"}
              draggable={!isPickingDisabled}
              onDragStart={(event) => {
                event.dataTransfer.setData("application/x-photo-id", photo.id);
                event.dataTransfer.effectAllowed = "move";
              }}
              title={photo.fileName}
            >
              <button
                type="button"
                className="tray-pick"
                onClick={() => {
                  if (canPickPhoto) {
                    onPickPhoto(photo.id);
                  }
                }}
                disabled={!canPickPhoto}
                aria-label={`Use ${photo.fileName}`}
              >
                <img src={photo.src} alt="" />
              </button>
              <button
                type="button"
                className="tray-remove"
                disabled={isExporting}
                onClick={() => onRemovePhoto(photo.id)}
                aria-label={`Remove ${photo.fileName}`}
                title="Remove image"
              >
                ×
              </button>
              <span>{photo.fileName}</span>
            </div>
          ))
        )}
        <label className={isExporting ? "tray-add is-disabled" : "tray-add"} title="Add photos">
          <span aria-hidden="true">+</span>
          <span className="visually-hidden">Add photos</span>
          <input
            type="file"
            aria-label="Add photos"
            accept="image/jpeg,image/png,image/webp"
            multiple
            disabled={isExporting}
            onChange={(event) => {
              if (event.target.files) onImportFiles(event.target.files);
              event.target.value = "";
            }}
          />
        </label>
      </div>
    </section>
  );
}
