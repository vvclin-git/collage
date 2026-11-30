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
   - **Horizontal** places the photos left to right.
   - **Vertical** places the photos top to bottom.
   - **Manual** lets you choose the canvas aspect before drawing your own layout.
3. **Fine-tune the result.** Select a cell and choose a tray photo, or drag a photo into the cell. Drag a placed photo to pan it; use pinch zoom or the zoom control to scale it.
4. **Adjust the structure when needed.** In a Manual layout or in the collage editor's **Adjust Layout** mode, swipe across any cell to split it, drag dividers to resize, select a divider to delete it, select cells to equalize widths or heights, adjust gap/padding, or change the canvas aspect ratio without losing your placed photos.
5. **Export.** Select **Export PNG** to download the finished collage.

## Layout and editing notes

Generated Horizontal and Vertical layouts automatically size cells from the aspect ratios of the imported photos and place those photos in import order. Both generated and Manual layouts remain fully editable in **Adjust Layout** mode. Rebuilding with any layout option replaces the current layout adjustments.

Manual layouts begin with one empty canvas. Choose one of these presets—1:1, 4:5, 5:4, 3:4, 4:3, 16:9, or 9:16—or provide a valid custom width-to-height ratio. Create, resize, or delete dividers before selecting **Next** to continue to the collage editor.

In **Photo Editing** mode, you can place, pan, and zoom photos (double-click a placed photo to cover-fit it to its current cell). When a placed photo cell is selected, use **Center H** / **Center V** to center the photo horizontally or vertically at its current zoom level, and **Copy View** / **Paste View** to reuse the zoom and cell-relative offset across other cells. In **Adjust Layout** mode, photo selection, placement, drag, pan, and zoom controls are disabled so layout gestures take precedence. Splitting an occupied cell keeps its photo in the first (top/left) child and leaves the second child empty; deleting a divider retains the first assigned photo in visual order (left before right, top before bottom) while keeping displaced photos available in the tray.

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
