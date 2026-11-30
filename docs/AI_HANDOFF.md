# AI Handoff

## Current focus

Completed GitHub issue #3 ("allow layout edit after horizontal/vertical layout selected"), cleanup fixes (non-destructive photo import/removal, shared controls, canvas drag/gesture fixes), and new Photo Editing view actions (**Center H**, **Center V**, **Copy View**, **Paste View**).

## Current state

- Committed on `main` with all automated tests (`93/93`), production build, and live desktop/mobile browser checks passing.
- Layout engine, Zustand store, normalized photo placement math, Adjust Layout UI, Center H/V + Copy/Paste View actions, export pipeline, unit/component tests, `README.md`, and `CHANGELOG.md` are all updated.

## Files recently changed

- Layout & photo math: `src/types.ts`, `src/lib/layout.ts`, `src/lib/photos.ts`, `src/lib/export.ts`
- State: `src/store/useCollageStore.ts`
- Components & hooks: `src/App.tsx`, `src/components/CollageEditor.tsx`, `src/components/LayoutEditor.tsx`, `src/components/Toolbar.tsx`, `src/components/ManualAspectPanel.tsx`, `src/components/PhotoTray.tsx`, `src/components/SplitHandles.tsx`, `src/components/AspectRatioFields.tsx`, `src/hooks/useLayoutStageGestures.ts`, `src/styles.css`
- Tests: `src/lib/layout.test.ts`, `src/lib/photos.test.ts`, `src/lib/export.test.ts`, `src/store/useCollageStore.test.ts`, `src/components/CollageEditor.test.tsx`, `src/components/LayoutEditor.test.tsx`, `src/components/Toolbar.test.tsx`, `src/App.test.tsx`
- Docs: `README.md`, `CHANGELOG.md`, `docs/AI_HANDOFF.md`

## Important decisions

- `PhotoPlacement` now uses canonical canvas-normalized geometry (`photoId`, `centerX`, `centerY`, `baseWidth`, `scale`) where `baseWidth` is normalized by `max(canvasWidth, canvasHeight)` so photo aspect ratio never distorts when canvas aspect changes and preview/export parity holds at any viewport or export size.
- `splitLeaf` retains the original leaf node (and its ID/placement) as `children[0]` (left/top) and adds a new empty leaf as `children[1]`.
- `collapseSplit` deterministically retains the first occupied leaf ID in visual order (or the first visual leaf ID if empty) and returns `removedLeafIds` / `removedSplitIds` for atomic store migration.
- `CollageEditor` disables Konva image `listening` and touch pinch pointer capture while `Adjust Layout` mode is active so mouse and touch layout gestures never compete with photo pan/zoom.
- `importPhotoAssets` and `removePhotoAsset` preserve the active layout and unaffected placements instead of wiping the collage.

## Tests run

- `pnpm.cmd test`: **11/11 test files passed (93/93 tests)**.
- `pnpm.cmd build` (`tsc -b && vite build`): passed (`dist/` built cleanly in 2.81s).
- `git diff --check`: passed.
- Live browser checks on `http://127.0.0.1:5173/collage/` (desktop `1280x800` and mobile `390x844`): verified Issue #3 Adjust Layout editing, PNG export, non-destructive photo removal, and the new **Center H / Center V / Copy View / Paste View** controls on both desktop and mobile viewports.

## Known issues

- None currently known.

## Next recommended step

- Monitor the GitHub Pages deployment workflow on `main` and begin the next requested enhancement or bug fix.

## Suggested scope for next thread

Verification, any test or visual polish fixes surfaced by browser testing, and branch/PR preparation if requested.
