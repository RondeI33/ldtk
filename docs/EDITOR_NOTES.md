# Editor notes

Use the **Add note** action in Editing, then click anywhere on the canvas in Level View (or World View with **Visible in World View** enabled). Enter a title and multiline content. Drag the expanded header, use the lower-right resize handle, and use the header buttons to collapse, edit or delete. Set the background color and opacity independently from 0 to 100%; the text remains opaque. Disabling the background preserves the chosen opacity for later use. A collapsed note is just one 24 × 22 screen-pixel expand button with the title in its tooltip; expanding restores the saved size and text.

Notes can be shown/hidden using the Visuals toolbar. **Visible in World View** is off by default; zooming out into World View hides notes until returning to Level View, unless this option is enabled. Both toggles are local to each user and project. Single Layer Mode leaves visible notes in place but prevents selecting, moving, editing, expanding or deleting them, and mouse input passes through to the active layer.

Notes belong to the world rather than a level and retain their absolute world position if a room moves or is removed. They are shared across world depths. Expanded notes scale with zoom, with a smaller maximum scale and smaller defaults for new notes. Collapsed notes keep their compact screen size at every zoom. Ctrl/Cmd+Z and Ctrl/Cmd+Y undo/redo note edits when a note is selected or after deleting a note; click the map to return to level history. Escape cancels a placement or drag.

Save the project to persist notes in the existing `.ldtk-fork.json` companion file. Commit that file along with the project when sharing notes. The native LDtk 1.5.3 project and external-level schema, exported artwork and Unity importer are unchanged. Invalid or unsupported note sections are preserved without enabling edits.

## Clipboard shortcuts

Select a note and use Ctrl+C to copy or Ctrl+X to cut (Cmd on macOS). For a collapsed note, Shift+click its expand button to select without expanding. Move the pointer to the map and press Ctrl+V to paste immediately at the cursor. Every paste has a fresh IID and preserves the title, text, dimensions, collapsed state, background color, enabled state and alpha. Copies can be pasted repeatedly or into another world/project using the same editor version. Cut removes the original only after the system clipboard accepts the data. Undo/redo operate on each cut or paste separately. Text fields retain normal clipboard shortcuts; note operations are disabled in Single Layer Mode, hidden views and read-only projects. Clipboard payloads contain no native scene entities or project definition IDs.

### Context menu and repeated clipboard operations

Right-click an expanded or collapsed note to select it and open **Copy note**, **Cut note**, or **Paste note here**. With a valid note in the system clipboard, an unmodified right-click on the map offers **Paste note here**, using the position where the menu opened rather than where the action button was clicked. When there is no note payload, normal scene right-click behavior is unchanged; modified mouse gestures remain available. Escape or clicking outside dismisses the menu. Both keyboard and menu actions use the same validated clipboard and undoable model transactions. Repeated shortcuts no longer depend on a window focus change or a previous key-up event.

A map right-click with a note in the clipboard opens the paste menu on release; moving at least four screen pixels while holding the secondary button instead starts the normal scene drag/eraser from the original press. A click does not modify scene data, and an eraser drag remains one native undoable stroke even with a note on the clipboard.
