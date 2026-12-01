type EmptyCanvasPreviewProps = {
  message?: string;
  submessage?: string;
};

export function EmptyCanvasPreview({
  message = "Your collage will appear here",
  submessage,
}: EmptyCanvasPreviewProps) {
  return (
    <div className="empty-canvas-preview" role="img" aria-label={message}>
      <span className="empty-preview-icon" aria-hidden="true">
        <svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
          <rect x="3" y="3" width="18" height="18" rx="3" />
          <line x1="12" y1="3" x2="12" y2="21" />
          <line x1="3" y1="12" x2="12" y2="12" />
        </svg>
      </span>
      <p className="empty-preview-title">{message}</p>
      {submessage ? <p className="empty-preview-subtitle">{submessage}</p> : null}
    </div>
  );
}
