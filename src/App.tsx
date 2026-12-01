import { useCallback, useRef, useState } from "react";
import { ChooseLayoutScreen } from "./components/ChooseLayoutScreen";
import { CollageEditor } from "./components/CollageEditor";
import { WorkflowStartScreen } from "./components/WorkflowStartScreen";
import { createPhotoAssets, type PhotoImportRejection } from "./lib/photoAssets";
import { useCollageStore } from "./store/useCollageStore";

function describeRejections(rejections: PhotoImportRejection[]): string | undefined {
  if (rejections.length === 0) return undefined;
  const names = rejections.map(({ file }) => file.name).join(", ");
  return `${rejections.length === 1 ? "One file was not imported" : `${rejections.length} files were not imported`}: ${names}. Use valid JPG, PNG, or WebP images.`;
}

export function App() {
  const workflowStep = useCollageStore((state) => state.workflowStep);
  const photos = useCollageStore((state) => state.photos);
  const importPhotoAssets = useCollageStore((state) => state.importPhotoAssets);
  const removePhotoAsset = useCollageStore((state) => state.removePhotoAsset);
  const clearAllAndReset = useCollageStore((state) => state.clearAllAndReset);
  const applyAutoLayout = useCollageStore((state) => state.applyAutoLayout);
  const startManualLayout = useCollageStore((state) => state.startManualLayout);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isDraggingFiles, setIsDraggingFiles] = useState(false);
  const [isImporting, setIsImporting] = useState(false);
  const [importError, setImportError] = useState<string>();

  const importFiles = useCallback(async (files: FileList | File[]) => {
    if (files.length === 0) return;
    setIsImporting(true);
    try {
      const result = await createPhotoAssets(Array.from(files));
      setImportError(describeRejections(result.rejections));
      if (result.assets.length > 0) importPhotoAssets(result.assets);
    } finally {
      setIsImporting(false);
    }
  }, [importPhotoAssets]);

  const openFilePicker = () => fileInputRef.current?.click();
  const isStudio = workflowStep === "edit-collage";

  let content;
  switch (workflowStep) {
    case "start":
      content = <WorkflowStartScreen onImport={openFilePicker} isImporting={isImporting} />;
      break;
    case "choose-layout":
      content = (
        <ChooseLayoutScreen
          photos={photos}
          onImport={openFilePicker}
          onRemovePhoto={removePhotoAsset}
          onClear={clearAllAndReset}
          onSelectHorizontal={() => applyAutoLayout("horizontal")}
          onSelectVertical={() => applyAutoLayout("vertical")}
          onSelectManual={() => startManualLayout()}
        />
      );
      break;
    case "edit-collage":
      content = <CollageEditor onImportFiles={importFiles} />;
      break;
  }

  const appClasses = [
    "app",
    isStudio ? "is-studio" : "",
    isDraggingFiles ? "is-file-dragging" : "",
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <main
      className={appClasses}
      onDragOver={(event) => {
        if (Array.from(event.dataTransfer.types).includes("Files")) {
          event.preventDefault();
          setIsDraggingFiles(true);
        }
      }}
      onDragLeave={(event) => {
        if (event.currentTarget === event.target) setIsDraggingFiles(false);
      }}
      onDrop={(event) => {
        if (event.dataTransfer.files.length > 0) {
          event.preventDefault();
          setIsDraggingFiles(false);
          void importFiles(event.dataTransfer.files);
        }
      }}
    >
      {!isStudio ? (
        <header className="topbar">
          <div>
            <h1>Photo Collage</h1>
            <p>Photos stay on your device.</p>
          </div>
        </header>
      ) : null}

      <input
        ref={fileInputRef}
        hidden
        className="visually-hidden"
        type="file"
        accept="image/jpeg,image/png,image/webp"
        multiple
        aria-label="Choose photos"
        onChange={(event) => {
          if (event.target.files) void importFiles(event.target.files);
          event.target.value = "";
        }}
      />
      {content}
      {importError ? <p className="workflow-error" role="alert">{importError}</p> : null}
      {isDraggingFiles ? <div className="drop-overlay">Drop photos to import</div> : null}
    </main>
  );
}
