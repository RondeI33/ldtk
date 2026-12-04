# Graphic export — PNG and SVG

In LDTK-Smartive 1.0.50, open **Project settings → Extra files → Graphic export**.

1. Under **Export scope**, select **Current level** or **Entire current world** (the active world, not every world in a multi-world project).
2. Enable **Include Entities in graphic export** to include the native sprites, shapes, colors and configured names of placed entities. Disable it for geometry-only exports.
3. Optionally enable **Also export level backgrounds**. Empty space between levels stays transparent.
4. For PNG, choose **PNG scale** (100%, 50%, 25%, or 12.5%). SVG always uses native dimensions.
5. Click **Export as PNG** or **Export as SVG**, then choose the file's location in the native save dialog. No project save is required; the report reflects the current editor data.

A world export is a single file with all levels positioned relative to the world's minimum X/Y coordinates. Larger worldDepth values are drawn behind smaller ones; overlapping levels at the same depth use stable level-array order. PNG world reports are limited to 32,768 pixels per side and 64 Mi pixels total to avoid excessive memory allocation. Choose a smaller scale or SVG if the limit is exceeded. Individual levels remain subject to the renderer's texture limits. SVG is self-contained XML with one embedded raster PNG image per visual layer, grouped by level, not a conversion to vector paths. Collision-only IntGrid data remains non-visual in composite images; editor selections, transient overlays and notes are excluded.

SVG is never automatically exported on project save, even for projects with the old SVG flag enabled. Previous SVG files are not deleted. Existing **Automatic PNG export on save** and **Super simple export** workflows remain available for engine assets. Select **Do not export PNG on save** to use manual exports only. Save manual reports outside the auto-generated project `png/` folder, which is managed by the automatic exporter.
