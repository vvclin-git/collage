import { fireEvent, render, screen } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";
import type { AspectRatio, EditorTab } from "../types";
import { StudioDock, type StudioDockProps } from "./Toolbar";

function makeDockProps(overrides: Partial<StudioDockProps> = {}): StudioDockProps {
  return {
    activeTab: "photos",
    isExporting: false,
    photosSlot: <div>Tray slot</div>,
    photoCount: 2,
    hasSelectedCell: false,
    hasSelectedPhoto: false,
    hasCopiedView: false,
    zoomScale: 1,
    gap: 24,
    padding: 16,
    aspectRatio: { kind: "preset", value: "1:1" },
    canDeleteSplit: false,
    selectedCellCount: 0,
    onSelectTab: vi.fn(),
    onZoomChange: vi.fn(),
    onCenterPhoto: vi.fn(),
    onCopyView: vi.fn(),
    onPasteView: vi.fn(),
    onSpacingChange: vi.fn(),
    onAspectRatioChange: vi.fn(),
    onApplyAutoLayout: vi.fn(),
    onDeleteSplit: vi.fn(),
    onEqualize: vi.fn(),
    onResetLayout: vi.fn(),
    ...overrides,
  };
}

function AspectHarness() {
  const [aspectRatio, setAspectRatio] = useState<AspectRatio>({ kind: "preset", value: "1:1" });
  return <StudioDock {...makeDockProps({ activeTab: "layout", aspectRatio, onAspectRatioChange: setAspectRatio })} />;
}

describe("StudioDock controls", () => {
  it("switches across all 4 tabs with accessible tab roles", () => {
    const onSelectTab = vi.fn();
    render(<StudioDock {...makeDockProps({ activeTab: "photos", onSelectTab })} />);

    const tabs: EditorTab[] = ["photos", "tune", "layout", "spacing"];
    const labels = ["Photos", "Tune", "Layout", "Spacing"];
    expect(screen.getByRole("tab", { name: "Photos" })).toHaveAttribute("aria-selected", "true");
    expect(screen.getByText("Tray slot")).toBeInTheDocument();

    labels.forEach((label, index) => {
      fireEvent.click(screen.getByRole("tab", { name: label }));
      expect(onSelectTab).toHaveBeenLastCalledWith(tabs[index]);
    });
  });

  it("syncs preset dropdown and real-time aspect ratio slider both ways", () => {
    render(<AspectHarness />);
    const select = screen.getByLabelText("Aspect");
    const slider = screen.getByLabelText(/^Ratio/);

    expect(select).toHaveValue("1:1");
    expect(Number((slider as HTMLInputElement).value)).toBeCloseTo(0);

    fireEvent.change(select, { target: { value: "16:9" } });
    expect(Number((slider as HTMLInputElement).value)).toBeCloseTo(Math.log10(16 / 9), 2);
    expect(screen.getByText("16:9", { selector: "strong" })).toBeInTheDocument();

    fireEvent.change(slider, { target: { value: "-0.301" } });
    expect(select).toHaveValue("custom");
    expect(screen.getByText("1:2", { selector: "strong" })).toBeInTheDocument();

    fireEvent.change(slider, { target: { value: "0" } });
    expect(select).toHaveValue("1:1");
    expect(screen.getByText("1:1", { selector: "strong" })).toBeInTheDocument();
  });

  it("displays symmetric ratio labels for custom aspect ratios", () => {
    render(
      <StudioDock
        {...makeDockProps({
          activeTab: "layout",
          aspectRatio: { kind: "custom", width: 0.5917, height: 1 },
        })}
      />,
    );
    expect(screen.getByLabelText("Aspect")).toHaveValue("custom");
    expect(screen.getByText("1:1.69", { selector: "strong" })).toBeInTheDocument();
  });

  it("exposes live Padding and Gap sliders inside the Spacing tab", () => {
    const onSpacingChange = vi.fn();
    render(<StudioDock {...makeDockProps({ activeTab: "spacing", gap: 24, padding: 16, onSpacingChange })} />);
    expect(screen.getByLabelText(/^Padding/)).toHaveValue("16");
    expect(screen.getByLabelText(/^Gap/)).toHaveValue("24");
    fireEvent.change(screen.getByLabelText(/^Padding/), { target: { value: "32" } });
    expect(onSpacingChange).toHaveBeenCalledWith(24, 32);
    fireEvent.change(screen.getByLabelText(/^Gap/), { target: { value: "12" } });
    expect(onSpacingChange).toHaveBeenCalledWith(12, 16);
  });

  it("shows empty prompts or zoom/view actions appropriately in the Tune tab", () => {
    const onSelectTab = vi.fn();
    const onCenterPhoto = vi.fn();
    const onCopyView = vi.fn();
    const onPasteView = vi.fn();

    const { rerender } = render(
      <StudioDock
        {...makeDockProps({
          activeTab: "tune",
          hasSelectedCell: false,
          hasSelectedPhoto: false,
          onSelectTab,
        })}
      />,
    );
    expect(screen.queryByLabelText(/^Zoom/)).not.toBeInTheDocument();
    expect(screen.getByText(/Tap a photo on the canvas/i)).toBeInTheDocument();

    rerender(
      <StudioDock
        {...makeDockProps({
          activeTab: "tune",
          hasSelectedCell: true,
          hasSelectedPhoto: false,
          onSelectTab,
        })}
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: "Choose photo" }));
    expect(onSelectTab).toHaveBeenCalledWith("photos");

    rerender(
      <StudioDock
        {...makeDockProps({
          activeTab: "tune",
          hasSelectedCell: true,
          hasSelectedPhoto: true,
          hasCopiedView: false,
          zoomScale: 1.5,
          onCenterPhoto,
          onCopyView,
          onPasteView,
        })}
      />,
    );
    expect(screen.getByLabelText(/^Zoom/)).toHaveValue("1.5");
    expect(screen.getByRole("button", { name: "Center H" })).toBeEnabled();
    expect(screen.getByRole("button", { name: "Center V" })).toBeEnabled();
    expect(screen.getByRole("button", { name: "Copy View" })).toBeEnabled();
    expect(screen.getByRole("button", { name: "Paste View" })).toBeDisabled();

    fireEvent.click(screen.getByRole("button", { name: "Center H" }));
    fireEvent.click(screen.getByRole("button", { name: "Center V" }));
    fireEvent.click(screen.getByRole("button", { name: "Copy View" }));
    expect(onCenterPhoto).toHaveBeenNthCalledWith(1, "horizontal");
    expect(onCenterPhoto).toHaveBeenNthCalledWith(2, "vertical");
    expect(onCopyView).toHaveBeenCalledOnce();

    rerender(
      <StudioDock
        {...makeDockProps({
          activeTab: "tune",
          hasSelectedCell: true,
          hasSelectedPhoto: true,
          hasCopiedView: true,
          zoomScale: 1.5,
          onPasteView,
        })}
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: "Paste View" }));
    expect(onPasteView).toHaveBeenCalledOnce();
  });

  it("enables equalize actions only after two cells are selected and disables controls while exporting", () => {
    const onEqualize = vi.fn();
    const { rerender } = render(
      <StudioDock
        {...makeDockProps({
          activeTab: "layout",
          canDeleteSplit: true,
          selectedCellCount: 1,
          onEqualize,
        })}
      />,
    );
    expect(screen.getByRole("button", { name: "Equalize Widths" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Equalize Heights" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Delete Line" })).toBeEnabled();

    rerender(
      <StudioDock
        {...makeDockProps({
          activeTab: "layout",
          canDeleteSplit: true,
          selectedCellCount: 2,
          onEqualize,
        })}
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: "Equalize Widths" }));
    fireEvent.click(screen.getByRole("button", { name: "Equalize Heights" }));
    expect(onEqualize).toHaveBeenNthCalledWith(1, "width");
    expect(onEqualize).toHaveBeenNthCalledWith(2, "height");

    rerender(
      <StudioDock
        {...makeDockProps({
          activeTab: "layout",
          canDeleteSplit: true,
          selectedCellCount: 2,
          isExporting: true,
        })}
      />,
    );
    expect(screen.getByRole("tab", { name: "Photos" })).toBeDisabled();
    expect(screen.getByLabelText("Aspect")).toBeDisabled();
    expect(screen.getByRole("button", { name: "Delete Line" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Reset" })).toBeDisabled();
  });
});
