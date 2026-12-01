import { EmptyCanvasPreview } from "./EmptyCanvasPreview";

export type WorkflowStartScreenProps = {
  onImport: () => void;
  isImporting?: boolean;
  errorMessage?: string;
};

export function WorkflowStartScreen({
  onImport,
  isImporting = false,
  errorMessage,
}: WorkflowStartScreenProps) {
  return (
    <section className="workflow-screen start-screen" aria-label="Start a collage">
      <EmptyCanvasPreview
        message="Start a photo collage"
        submessage="Select JPG, PNG, or WebP images — everything stays on your device."
      />
      <div className="start-actions">
        <button
          type="button"
          className="workflow-import-button"
          onClick={onImport}
          disabled={isImporting}
        >
          {isImporting ? "Importing…" : "Import photos"}
        </button>
        {errorMessage ? <p className="workflow-error" role="alert">{errorMessage}</p> : null}
      </div>
    </section>
  );
}
