# Photo Collage

Photo Collage is a browser-based editor for creating custom photo collages and exporting them as PNG files. It is built with React, TypeScript, Vite, React-Konva, and Zustand, and processes photos entirely on your device.

## What you can do

- Import JPG, PNG, and WebP photos from your device.
- Generate a horizontal or vertical collage whose cell proportions are based on the imported photos.
- Build a custom layout with swipe-based horizontal and vertical dividers.
- Choose a preset canvas aspect ratio or enter a custom ratio from 1:10 to 10:1.
- Fine-tune cell dividers, gap, padding, photo placement, pan, and zoom.
- Reuse imported photos, remove individual photos, or clear the entire project.
- Export a timestamped PNG locally.

## Create a collage

1. **Import photos.** Start by choosing one or more JPG, PNG, or WebP files. The app keeps them in the photo tray and does not upload them.
2. **Choose a layout.**
   - **Horizontal** places the photos left to right and opens the studio editor on the **Photos** tab.
   - **Vertical** places the photos top to bottom and opens the studio editor on the **Photos** tab.
   - **Manual** opens the studio editor directly on the **Layout** tab with a blank 1:1 canvas ready to split.
3. **Edit in the 4-tab studio (`Photos`, `Tune`, `Layout`, `Spacing`).**
   - **Photos:** Add or remove images, clear all, or tap photos to place them (tapping a photo with no cell selected automatically fills the next empty cell; tap any cell to replace it, or drag photos onto cells on desktop).
   - **Tune:** Drag a placed photo on the canvas to pan, use pinch zoom or the **Zoom** slider to scale, and use **Center H**, **Center V**, **Copy View**, and **Paste View**.
   - **Layout:** Automatically activates layout editing (locking photo pan/zoom). Swipe across any cell to split it, drag dividers to resize, select a divider to delete it, select cells to equalize widths or heights, switch to Horizontal/Vertical, reset to one cell, or change the preset/custom canvas aspect ratio.
   - **Spacing:** Adjust outer **Padding** and cell **Gap** live while previewing the collage.
4. **Export.** Select **Export** (**Export PNG** on desktop) in the top bar to download the finished collage.

## Layout and editing notes

Generated Horizontal and Vertical layouts automatically size cells from the aspect ratios of the imported photos and place those photos in import order. Both generated and Manual layouts remain fully editable in the **Layout** tab. Rebuilding with Horizontal or Vertical replaces the current layout adjustments (with confirmation when layout edits or placements already exist).

Manual layouts begin with one empty 1:1 canvas inside the **Layout** tab. Choose one of the aspect presets—1:1, 4:5, 5:4, 3:4, 4:3, 16:9, or 9:16—or drag the real-time **Ratio** slider across the full 1:10 to 10:1 range, swipe to create dividers, and switch to the **Photos** tab to fill the cells.

In **Photos**, **Tune**, and **Spacing**, you can select, pan, and zoom photos (double-click a placed photo to cover-fit it to its current cell). Switching to the **Layout** tab disables photo selection, placement, drag, pan, and zoom so layout gestures take precedence. Splitting an occupied cell keeps its photo in the first (top/left) child and leaves the second child empty; deleting a divider retains the first assigned photo in visual order (left before right, top before bottom) while keeping displaced photos available in the tray.

Layout, spacing, and canvas-aspect changes preserve each photo's canvas-relative size and focal position instead of cover-refitting automatically, so intentional blank areas remain visible and match between preview and PNG export.

## Photos, reset, and privacy

Imported photos are held as browser object URLs for the current session only. They are never uploaded or processed remotely. Adding more photos keeps your current layout and placements intact so you can place them right away; removing an imported photo clears only cells using that photo and releases its local object URL while keeping the rest of your collage intact. **Clear All** returns the app to its start screen and releases all local photo resources.

## Run locally

Install dependencies and start Vite:

```bash
pnpm install
pnpm dev
```

This starts the development server at `http://127.0.0.1:5173` by default. On Windows, you can instead double-click `start-collage.cmd`; it starts the app on port 4173 and opens `http://127.0.0.1:4173/collage/`.

## Verify changes

```bash
pnpm test
pnpm build
```

## Deployment

GitHub Pages deploys from `main` through [`.github/workflows/deploy.yml`](.github/workflows/deploy.yml). The Vite base path is `/collage/`; the published app is available at [vvclin-git.github.io/collage](https://vvclin-git.github.io/collage/).
