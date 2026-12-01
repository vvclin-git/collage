# Changelog

## Unreleased

- Replaced manual width/height custom aspect ratio inputs with an always-visible real-time logarithmic **Ratio** slider (`1:10` to `10:1`, centered at `1:1`) synced with the **Aspect** preset selector, and refreshed the `Choose Layout` option icons with rounded SVGs matching the bottom toolbar.
- Redesigned the editor into a full-viewport (`100dvh`) responsive Studio UI with a compact top bar (`Export`), maximized matte canvas stage, and a unified 4-tab toolset (**Photos**, **Tune**, **Layout**, **Spacing**) anchored as a bottom dock on mobile and a right-hand inspector on desktop.
- Streamlined the workflow into 3 steps (`Start` → `Choose Layout` → `Studio Editor`), removing the redundant Manual Aspect and separate Manual Layout setup screens by routing **Manual** directly into the Studio's **Layout** tab.
- Coupled Adjust Layout mode directly to the **Layout** tab (automatically locking photo pan/zoom on entry and clearing layout selections on exit) and added smart sequential auto-fill for empty cells when tapping tray photos without an explicit cell selection.
- Added **Center H** and **Center V** buttons in Photo Editing mode to center the selected photo horizontally or vertically while preserving its current zoom level.
- Added **Copy View** and **Paste View** buttons in Photo Editing mode to copy a cell's zoom level and cell-relative pan offset and apply it across other photo cells.
- Allowed full layout editing in the collage editor's **Adjust Layout** mode for Horizontal, Vertical, and Manual layouts: swipe-splitting occupied or empty cells, divider selection and dragging, divider deletion, selected-cell width/height equalization, layout reset confirmation, gap/padding, and preset/custom canvas aspect ratio controls.
- Preserved leaf IDs and photo transforms when splitting cells (retaining the original photo in the first/top-left child) and deterministically collapsed subtrees on divider deletion (retaining the first assigned photo in visual order while keeping displaced photos in the tray).
- Replaced preview-pixel photo offsets with canonical canvas-normalized image frames (`centerX`, `centerY`, `baseWidth`, `scale`) shared by preview and PNG export, fixing preview/export drift, non-default export spacing scale, and distortion on canvas aspect-ratio changes while allowing intentional blank cell backgrounds.
- Preserved the active collage layout and unaffected placements when importing additional photos or removing an individual photo.
- Extracted shared split-handle, layout-gesture, and aspect-ratio controls and fixed a nested `<main>` landmark in the manual aspect step.

## 0.3.0

- Reworked the app into a photo-first workflow: import photos, choose a generated or Manual layout, then fine-tune the collage.
- Added photo-aspect-weighted Horizontal and Vertical layout generation with automatic photo placement.
- Added a Manual aspect-selection step with common presets and validated custom ratios before layout drawing.
- Added Horizontal, Vertical, and Manual rebuild options to the fine-tuning screen.
- Reset stale layout structure and placements whenever the imported photo set changes.
- Added a full Clear action that revokes local photo resources and returns the app to its start state.
- Improved import validation and kept all imported-photo handling local to the browser.

## 0.2.0

- Fixed pinch zoom by tracking native touch pointers on the canvas host instead of relying on Konva stage touch events.
- Added Collage Editor Adjust Layout mode for moving existing dividers after photos are placed.
- Kept photos in the tray after placement so the same image can be reused across cells.
- Added GitHub Pages deployment workflow.
- Added landscape aspect ratios: 5:4 and 4:3.
- Added 9:16 as a portrait counterpart to 16:9.
- Added Equalize Cells for selected layout dividers, making same-direction children share the parent width or height evenly.
- Lowered split gesture sensitivity so divider creation needs a more intentional swipe.
- Added a selected-cell zoom slider and restored pinch zoom for placed photos.
- Set the default layout gap and padding to 16px.
- Scaled editor spacing previews so padding and gap better match the exported image.
- Removed confirmations for divider deletion and returning to layout editing.
- Added image removal from the photo tray.
- Fixed split gestures so horizontal swipes create horizontal dividers and vertical swipes create vertical dividers.

## 0.1.0

- Built the initial client-side photo collage MVP.
- Added layout editor, collage editor, photo tray, per-cell placement, local PNG export, and focused unit tests.
