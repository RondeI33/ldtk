# Graphic export — PNG and SVG

In LDTK-Smartive 1.0.48, open **Project settings → Extra files**.

1. For a merged PNG of each level, choose **Export as PNG → One PNG per level (layers are merged down)**. For separate layers plus the composite, choose **One PNG per layer and one per level**.
2. To produce an SVG, enable **Export as SVG (one per level)**. This is independent of the PNG mode.
3. Enable **Include Entities in graphic export** to include the native sprites, shapes, colors and configured names of placed entities. Disable it for geometry-only exports.
4. Optionally enable **Also export level backgrounds**.
5. Save the project (Ctrl+S / Cmd+S). Find the exported images in the project companion directory: `<project>/png/` and `<project>/svg/`.

SVG files are self-contained XML with one embedded raster PNG image per visual layer. They retain separate layer groups and native pixel dimensions but do not turn pixel art into vector paths. Each file corresponds to a level, not the entire world. The native Super simple export format is unchanged. Collision-only IntGrid data remains non-visual in composite images. The editor's selection handles, transient field overlays and notes are excluded. SVGs already written to disk are retained when SVG export is disabled.
