import { fireEvent, render, screen } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";
import { describe, expect, it, vi } from "vitest";
import type { PhotoAsset } from "../types";
import { ChooseLayoutScreen } from "./ChooseLayoutScreen";
import { WorkflowStartScreen } from "./WorkflowStartScreen";

const photo: PhotoAsset = { id: "photo-1", src: "blob:test", fileName: "sunset.jpg", width: 800, height: 600, mimeType: "image/jpeg" };

describe("workflow presentation", () => {
  it("presents an accessible start import action and errors", () => {
    const onImport = vi.fn();
    render(<WorkflowStartScreen onImport={onImport} errorMessage="That image could not be read." />);
    fireEvent.click(screen.getByRole("button", { name: "Import photos" }));
    expect(onImport).toHaveBeenCalledOnce();
    expect(screen.getByRole("alert")).toHaveTextContent("could not be read");
  });

  it("renders photo-first layout choices, unified add tile, and delegates actions", () => {
    const onImport = vi.fn();
    const onRemovePhoto = vi.fn();
    const onClear = vi.fn();
    const onSelectHorizontal = vi.fn();
    const onSelectManual = vi.fn();
    render(
      <ChooseLayoutScreen
        photos={[photo]}
        onImport={onImport}
        onRemovePhoto={onRemovePhoto}
        onClear={onClear}
        onSelectHorizontal={onSelectHorizontal}
        onSelectVertical={vi.fn()}
        onSelectManual={onSelectManual}
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: "Add photos" }));
    fireEvent.click(screen.getByRole("button", { name: /Horizontal/ }));
    fireEvent.click(screen.getByRole("button", { name: /Manual/ }));
    fireEvent.click(screen.getByRole("button", { name: "Remove sunset.jpg" }));
    fireEvent.click(screen.getByRole("button", { name: "Clear" }));

    expect(onImport).toHaveBeenCalledOnce();
    expect(onSelectHorizontal).toHaveBeenCalledOnce();
    expect(onSelectManual).toHaveBeenCalledOnce();
    expect(onRemovePhoto).toHaveBeenCalledWith("photo-1");
    expect(onClear).toHaveBeenCalledOnce();
    expect(screen.queryByLabelText(/^Gap/)).not.toBeInTheDocument();
  });
});
