import { act, fireEvent, render, screen } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { ReactNode } from "react";

vi.mock("react-konva", () => ({
  Stage: ({ children }: { children?: ReactNode }) => <div>{children}</div>,
  Layer: ({ children }: { children?: ReactNode }) => <div>{children}</div>,
  Group: ({ children }: { children?: ReactNode }) => <div>{children}</div>,
  Rect: () => null,
  Image: () => null,
}));
vi.mock("../hooks/useElementSize", () => ({
  useElementSize: () => ({ ref: { current: null }, size: { width: 800, height: 600 } }),
  useLoadedImage: () => undefined,
}));
vi.mock("../lib/export", () => ({ exportCollage: vi.fn(() => Promise.resolve()) }));

import { CollageEditor } from "./CollageEditor";
import { useCollageStore } from "../store/useCollageStore";

const photos = [
  { id: "a", src: "blob:a", fileName: "a.jpg", width: 10, height: 10, mimeType: "image/jpeg" },
  { id: "b", src: "blob:b", fileName: "b.jpg", width: 10, height: 10, mimeType: "image/jpeg" },
];

describe("CollageEditor photo clearing", () => {
  beforeEach(() => {
    useCollageStore.setState({ workflowStep: "edit-collage", photos, placements: {} });
    Object.defineProperty(URL, "revokeObjectURL", { configurable: true, value: vi.fn() });
  });

  it("includes the count and placements warning, and cancellation preserves photos", () => {
    const confirm = vi.spyOn(window, "confirm").mockReturnValue(false);
    render(<CollageEditor onImportFiles={vi.fn()} />);
    fireEvent.click(screen.getByRole("button", { name: "Clear All" }));
    expect(confirm).toHaveBeenCalledWith("Clear all 2 photos? The collage layout and placements will be reset.");
    expect(useCollageStore.getState().photos).toHaveLength(2);
  });

  it("clears all photos after confirmation", () => {
    vi.spyOn(window, "confirm").mockReturnValue(true);
    render(<CollageEditor onImportFiles={vi.fn()} />);
    fireEvent.click(screen.getByRole("button", { name: "Clear All" }));
    expect(useCollageStore.getState().photos).toEqual([]);
    expect(useCollageStore.getState().workflowStep).toBe("start");
  });

  it("keeps layout replacement controls folded until requested", () => {
    render(<CollageEditor onImportFiles={vi.fn()} />);
    const disclosure = screen.getByRole("button", { name: "Layout Options" });
    expect(disclosure).toHaveAttribute("aria-expanded", "false");
    expect(screen.queryByRole("button", { name: "Horizontal" })).not.toBeInTheDocument();
    fireEvent.click(disclosure);
    expect(screen.getByRole("button", { name: "Horizontal" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Vertical" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Manual" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Edit Layout" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Remove Photo" })).not.toBeInTheDocument();
  });

  it("removing a photo preserves the layout and clears only cells using that photo", () => {
    useCollageStore.setState({
      placements: {
        cellA: { photoId: "a", centerX: 0.25, centerY: 0.5, baseWidth: 0.5, scale: 1 },
        cellB: { photoId: "b", centerX: 0.75, centerY: 0.5, baseWidth: 0.5, scale: 1.5 },
      },
    });
    render(<CollageEditor onImportFiles={vi.fn()} />);
    fireEvent.click(screen.getByRole("button", { name: "Remove a.jpg" }));
    expect(useCollageStore.getState()).toMatchObject({
      workflowStep: "edit-collage",
      photos: [photos[1]],
      placements: { cellB: { photoId: "b", centerX: 0.75, centerY: 0.5, baseWidth: 0.5, scale: 1.5 } },
    });
    expect(useCollageStore.getState().placements.cellA).toBeUndefined();
  });

  it("exposes full Adjust Layout controls while preserving placements and disabling photo editing", () => {
    const placementA = { photoId: "a", centerX: 0.25, centerY: 0.5, baseWidth: 0.5, scale: 1.4 };
    const placementB = { photoId: "b", centerX: 0.75, centerY: 0.5, baseWidth: 0.5, scale: 1 };
    useCollageStore.setState({
      layout: {
        root: {
          id: "split-1",
          type: "split",
          direction: "vertical",
          ratio: 0.5,
          children: [
            { id: "cellA", type: "leaf" },
            { id: "cellB", type: "leaf" },
          ],
        },
        gap: 24,
        padding: 16,
        aspectRatio: { kind: "preset", value: "1:1" },
      },
      placements: { cellA: placementA, cellB: placementB },
      selectedCellId: "cellA",
      selectedSplitId: undefined,
      selectedLayoutLeafIds: [],
    });

    render(<CollageEditor onImportFiles={vi.fn()} />);
    expect(screen.getByLabelText(/^Zoom/)).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Adjust Layout" }));

    expect(screen.queryByLabelText(/^Zoom/)).not.toBeInTheDocument();
    expect(screen.getByLabelText("Aspect")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Delete Line" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Equalize Widths" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Equalize Heights" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Reset" })).toBeEnabled();
    expect(screen.getByRole("button", { name: "Use a.jpg" })).toBeDisabled();
    expect(useCollageStore.getState().placements).toEqual({ cellA: placementA, cellB: placementB });

    fireEvent.change(screen.getByLabelText("Aspect"), { target: { value: "16:9" } });
    expect(useCollageStore.getState().layout.aspectRatio).toEqual({ kind: "preset", value: "16:9" });
    expect(useCollageStore.getState().placements).toEqual({ cellA: placementA, cellB: placementB });

    act(() => {
      useCollageStore.getState().selectSplit("split-1");
    });
    fireEvent.click(screen.getByRole("button", { name: "Delete Line" }));
    expect(useCollageStore.getState().layout.root).toEqual({ id: "cellA", type: "leaf" });
    expect(useCollageStore.getState().placements).toEqual({ cellA: placementA });
    expect(useCollageStore.getState().photos).toEqual(photos);

    const confirm = vi.spyOn(window, "confirm").mockReturnValue(false);
    fireEvent.click(screen.getByRole("button", { name: "Reset" }));
    expect(confirm).toHaveBeenCalledWith(
      "Reset the layout to one empty cell? Placed photos will remain available in the tray.",
    );
    expect(useCollageStore.getState().placements).toEqual({ cellA: placementA });

    confirm.mockReturnValue(true);
    fireEvent.click(screen.getByRole("button", { name: "Reset" }));
    expect(useCollageStore.getState().placements).toEqual({});
    expect(useCollageStore.getState().photos).toEqual(photos);

    fireEvent.click(screen.getByRole("button", { name: "Photo Editing" }));
    expect(screen.queryByLabelText("Aspect")).not.toBeInTheDocument();
    confirm.mockRestore();
  });

  it("centers a selected photo by axis and copies/pastes zoom and offset to another cell", () => {
    useCollageStore.setState({
      layout: {
        root: {
          id: "split-1",
          type: "split",
          direction: "vertical",
          ratio: 0.5,
          children: [
            { id: "cellA", type: "leaf" },
            { id: "cellB", type: "leaf" },
          ],
        },
        gap: 0,
        padding: 0,
        aspectRatio: { kind: "preset", value: "1:1" },
      },
      placements: {
        cellA: { photoId: "a", centerX: 0.35, centerY: 0.4, baseWidth: 1, scale: 2 },
        cellB: { photoId: "b", centerX: 0.75, centerY: 0.5, baseWidth: 1, scale: 1 },
      },
      selectedCellId: "cellA",
      copiedPhotoView: undefined,
    });

    render(<CollageEditor onImportFiles={vi.fn()} />);

    expect(screen.getByRole("button", { name: "Paste View" })).toBeDisabled();
    fireEvent.click(screen.getByRole("button", { name: "Copy View" }));
    expect(screen.getByRole("button", { name: "Paste View" })).toBeEnabled();

    fireEvent.click(screen.getByRole("button", { name: "Center H" }));
    expect(useCollageStore.getState().placements.cellA?.centerX).toBeCloseTo(0.25);
    expect(useCollageStore.getState().placements.cellA?.centerY).toBeCloseTo(0.4);
    expect(useCollageStore.getState().placements.cellA?.scale).toBe(2);

    fireEvent.click(screen.getByRole("button", { name: "Center V" }));
    expect(useCollageStore.getState().placements.cellA?.centerY).toBeCloseTo(0.5);
    expect(useCollageStore.getState().placements.cellA?.scale).toBe(2);

    act(() => {
      useCollageStore.getState().selectCell("cellB");
    });
    fireEvent.click(screen.getByRole("button", { name: "Paste View" }));
    const pastedB = useCollageStore.getState().placements.cellB;
    expect(pastedB?.photoId).toBe("b");
    expect(pastedB?.scale).toBeCloseTo(2);
    expect(pastedB?.centerX).toBeCloseTo(0.85);
    expect(pastedB?.centerY).toBeCloseTo(0.4);
  });
});
