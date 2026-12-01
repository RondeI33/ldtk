# Editor notes

Use the **Add note** action in Editing, then click anywhere on the canvas in Level View or World View. Enter a title and multiline content. Drag the header, use the lower-right resize handle, and use the header buttons to collapse, edit or delete. A transparent background is supported. Notes can be shown/hidden using the Visuals toolbar; visibility is local to each user and project.

Notes belong to the world rather than a level and retain their absolute world position if a room moves or is removed. They are shared across world depths. Their display scales with zoom, with a readability clamp at extreme zoom. Ctrl/Cmd+Z and Ctrl/Cmd+Y undo/redo note edits when a note is selected or after deleting a note; click the map to return to level history. Escape cancels a placement or drag.

Save the project to persist notes in the existing `.ldtk-fork.json` companion file. Commit that file along with the project when sharing notes. The native LDtk 1.5.3 project and external-level schema, exported artwork and Unity importer are unchanged. Invalid or unsupported note sections are preserved without enabling edits.
