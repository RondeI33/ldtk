# Editor notes

## Notes Mode

The existing **+▤** button in Editing toggles Notes Mode. It starts OFF in every new editor/project. When OFF, notes remain visible according to the Visuals settings but are read-only and completely pointer-transparent: ordinary left-click painting, right-click erasing (including single clicks), scene shortcuts and Undo/Redo work normally even if the OS clipboard contains a copied note.

When ON, the button stays highlighted. Left-click the map to create a note, edit existing notes through their controls, and right-click a note or map position for clipboard actions. Both primary and secondary note gestures are isolated from scene tools; use middle-button or Space panning and wheel zoom as usual. Click +▤ again to return to normal editing. Escape dismisses a menu/gesture/selection first, then exits Notes Mode. Note Undo/Redo remains available while the mode is active, even without a selected note. Hiding notes, entering Single Layer Mode, an unsupported/hidden world view, a conflicting tool or opening another project exits the mode; enable it again explicitly.

Enter a title and multiline content. Drag the expanded header, use the lower-right resize handle, and use the header buttons to collapse, edit or delete. Set the background color and opacity independently from 0 to 100%; the text remains opaque. Disabling the background preserves the chosen opacity. A collapsed note is just one 24 × 22 screen-pixel expand button with the title in its tooltip.

Notes can be shown/hidden using Visuals. **Visible in World View** is off by default. Visibility toggles are local to the user and project. Single Layer Mode leaves visible notes in place but prevents selecting or changing them. Notes belong to the world rather than a level and retain their absolute world position if a room moves or is removed. Expanded notes scale with zoom; collapsed notes keep their compact size.

Save the project to persist notes in the existing `.ldtk-fork.json` companion file. Commit that file along with the project when sharing notes. The native LDtk 1.5.3 schema, exported artwork and Unity importer are unchanged. Invalid or unsupported note sections are preserved without enabling edits.

## Clipboard shortcuts

In Notes Mode, select a note and use Ctrl+C to copy or Ctrl+X to cut (Cmd on macOS). For a collapsed note, Shift+click its expand button to select without expanding. Move the pointer to the map and press Ctrl+V to paste directly at the cursor. Every paste has a fresh IID and preserves the title, text, dimensions, collapsed state, background color, enabled state and alpha. Copies can be pasted repeatedly or into another world/project using the same editor version after enabling Notes Mode there. Cut removes the original only after the system clipboard accepts the data. Undo/redo operate on each cut or paste separately. Text fields retain normal clipboard shortcuts; note operations are disabled outside Notes Mode, in Single Layer Mode, hidden views and read-only projects. Clipboard payloads contain no native scene entities or project definition IDs.

Right-click an expanded or collapsed note to select it and open **Copy note**, **Cut note**, or **Paste note here**. Right-click a map position for **Paste note here**, using the position where the menu opened rather than where the action button was clicked. Paste is disabled if the clipboard contains no valid note. Escape or clicking outside dismisses the menu. Both keyboard and menu actions use the same validated clipboard and undoable model transactions. Repeated shortcuts do not depend on a window focus change or previous key-up. No note menu or shortcut can capture ordinary map editing while Notes Mode is OFF.
