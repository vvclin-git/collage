import type { ReactNode } from "react";

export type LayoutOptionKind = "horizontal" | "vertical" | "manual";

export type LayoutOptionCardProps = {
  kind: LayoutOptionKind;
  title: string;
  description?: string;
  disabled?: boolean;
  onSelect: () => void;
};

const LAYOUT_OPTION_ICONS: Record<LayoutOptionKind, ReactNode> = {
  horizontal: (
    <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="3" y="4" width="18" height="16" rx="2.5" />
      <line x1="9" y1="4" x2="9" y2="20" />
      <line x1="15" y1="4" x2="15" y2="20" />
    </svg>
  ),
  vertical: (
    <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="4" y="3" width="16" height="18" rx="2.5" />
      <line x1="4" y1="9" x2="20" y2="9" />
      <line x1="4" y1="15" x2="20" y2="15" />
    </svg>
  ),
  manual: (
    <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="3" y="3" width="18" height="18" rx="2.5" />
      <line x1="12" y1="3" x2="12" y2="21" />
      <line x1="12" y1="12" x2="21" y2="12" />
    </svg>
  ),
};

export function LayoutOptionCard({
  kind,
  title,
  description,
  disabled = false,
  onSelect,
}: LayoutOptionCardProps) {
  return (
    <button type="button" className="layout-option-card" disabled={disabled} onClick={onSelect}>
      <span className="layout-option-icon" aria-hidden="true">
        {LAYOUT_OPTION_ICONS[kind]}
      </span>
      <strong>{title}</strong>
      {description ? <span>{description}</span> : null}
    </button>
  );
}
