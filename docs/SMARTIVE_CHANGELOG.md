# 1.0.51

## Priorytety wyświetlania i zaznaczania Entities

- Otwórz Project entities, wybierz typ Entity i przejdź do Editor priorities. Draw priority określa kolejność wyświetlania na tej samej warstwie, a Selection priority określa, który obiekt zostanie zaznaczony przy nakładaniu się Entities.
- Wyższa wartość ma pierwszeństwo (zakres od -1000 do 1000). Aby zaznaczyć zasłonięty obiekt, ustaw jego Selection priority wyżej niż pozostałych, niezależnie od Draw priority. Nie musisz przesuwać obiektów.
- Oba priorytety domyślnie wynoszą 0; przy równych wartościach zachowana jest dotychczasowa kolejność. Ustawienia są wspólne dla wszystkich instancji danego typu, zapisywane z projektem w pliku .ldtk-fork.json; standard LDtk 1.5.3 oraz kolejność warstw i danych eksportu pozostają bez zmian.
- Regresja natywnego edytora obejmuje niezależną kolejność rysowania i trafień, remisy, zapis i odczyt sidecar oraz brak zmian w danych LDtk.

# 1.0.50

## Ręczny eksport graficzny leveli i całych światów (PNG / SVG)

- Wejdź w Project settings → Extra files → Graphic export. W Export scope wybierz Current level lub Entire current world, zaznacz opcjonalnie Include Entities in graphic export i kliknij Export as PNG albo Export as SVG. Wybierz miejsce zapisu pliku.
- Eksport całego świata tworzy jeden obraz wszystkich leveli, zachowując ich układ, współrzędne i kolejność głębokości. PNG ma skalę 100%, 50%, 25% lub 12,5%; SVG zachowuje pełne wymiary i osadzone warstwy.
- SVG nie generuje się już przy Ctrl+S/Cmd+S, a ręczny eksport działa bez zapisu projektu, również dla niezapisanych zmian. Dotychczasowy automatyczny eksport PNG można wyłączyć przez Automatic PNG export on save → Do not export PNG on save.

### Technical details

- Native manual save dialogs, independent level/world selection, current-project data and optional Entities/backgrounds.
- Build world SVG by embedding level-sized layers with unique group IDs, without allocating a world-sized GPU texture. Composite world PNG on the CPU, using per-level renders, native dimensions or explicit downsampling, transparent gaps and depth-aware compositing. Guard oversized PNG allocations and offer SVG/smaller scale.
- Preserve the existing automatic PNG and Super simple export workflows and the LDtk 1.5.3 schema. Ignore the old automatic SVG sidecar flag without deleting older reports.
- Expand native regression coverage for manual export, world offsets, PNG scaling, optional Entities and no automatic SVG regeneration.

# 1.0.49

## Globalne ukrywanie i wyświetlanie notatek

- W sekcji Visuals, tuż przy Zen mode, użyj przycisku z ikoną notatki, aby jednym kliknięciem ukryć lub przywrócić wszystkie notatki w projekcie. Przekreślona ikona oznacza ukryte notatki, a podświetlona zwykła ikona oznacza włączoną widoczność.
- Ukrywanie nie zmienia treści, położenia, rozmiaru, kolorów ani stanu zwinięcia notatek; nie wymaga zapisu projektu. Przełącznik jest niezależny od Notes Mode, a ustawienie Visible in World View pozostaje bez zmian.
- Rozszerzono natywne testy regresji o 250 notatek i trzy cykle ukrywania/wyświetlania, sprawdzające stan ikony, niezmienność danych wielu światów i brak zmian w levelu.

# 1.0.48

## Eksport graficzny leveli z Entities (PNG / SVG)

- PNG: Project settings → Extra files → Export as PNG → One PNG per level (layers are merged down); zaznacz Include Entities in graphic export i zapisz projekt (Ctrl+S / Cmd+S). Pliki znajdziesz w folderze projektu: `nazwa_projektu/png/`.
- SVG: w Project settings → Extra files zaznacz Export as SVG (one per level) i Include Entities in graphic export; zapisz projekt. Pliki trafiają do `nazwa_projektu/svg/`. SVG zawiera osadzone warstwy PNG, bez zewnętrznych zależności; nie jest w pełni wektorowy.
- Entities są opcjonalne: ich sprite’y, kształty, kolory oraz nazwy (jeśli włączone w definicji) trafiają do eksportu razem z geometrią. Wyłączenie opcji zachowuje eksport bez Entities; format Super simple export pozostaje bez zmian.

### Technical details

- Extend per-layer and composite PNG rendering using native entity core visuals, fixed export scale, layer order, opacity, offsets and pivots. Exclude interactive overlays and notes.
- Add an independent, self-contained layered SVG per level; PNG and SVG can be enabled simultaneously or separately. Collision-only IntGrid layers retain their existing non-visual export behavior.
- Keep export options in the existing fork sidecar, with both options off by default. Keep the upstream LDtk 1.5.3 JSON schema unchanged.
- Composite PNG applies layer opacity once and includes the actual background image when enabled. Added a native Electron export regression to the Linux release gate.

# 1.0.47

## Dedicated Notes Mode and studio branding

- Reuse the existing Add note (+▤) button as a persistent Notes Mode toggle. In the default OFF state, visible notes are non-interactive and normal painting, single-click erasing, dragging and scene shortcuts work even with a note in the clipboard.
- In Notes Mode, left-click adds a note, right-click opens its clipboard actions, and note copy/cut/paste and Undo/Redo are isolated from scene editing. Preserve pan/zoom, opacity, compact notes, visibility and project compatibility.
- Add the original Smartive Games mark and wordmark beside Deepnight Games on the welcome screen. Bundle the SVGs locally; click the logo to open https://smartive.games/ in the default browser. Keep upstream credit and links.
- Extend native regressions to verify both input modes, note clipboard isolation, and the startup logo assets/link.

# 1.0.46

## Editor note clipboard reliability and context menus

- Fix repeated note Copy/Cut/Paste shortcuts becoming unresponsive until the window regains focus: use one DOM keyboard event source, current modifier flags and native auto-repeat detection rather than a persistent key-up latch. Refresh note payloads directly from the system clipboard.
- Right-click expanded or collapsed notes for Copy note, Cut note and Paste note here. With a valid copied note, right-click a map position and paste at that position, not at the menu button.
- Preserve existing text/scene clipboard handling, Single Layer Mode, hidden views and Undo/Redo; add native repeated-shortcut and right-click regressions.
- Separate secondary click from secondary drag: preserve native eraser strokes and their Undo even while a copied note is in the system clipboard.

# 1.0.45

## Editor note clipboard

- Copy, cut and paste world notes with Ctrl+C / Ctrl+X / Ctrl+V (Cmd on macOS). Paste directly at the cursor with a fresh IID, preserving content, dimensions, collapsed state, color and opacity.
- Support repeated pastes and copying between worlds/projects; Shift+click selects a collapsed note without expanding. Cut is transactional and each paste/cut has its own Undo/Redo entry.
- Use the existing system clipboard with a dedicated note payload, preserve text and scene clipboard behavior, respect hidden/read-only/Single Layer Mode restrictions, and add native keyboard regressions.
- Preserve native Cmd+C/X/V in macOS text fields even without standard Edit-menu accelerators, routing only focused text controls through Electron's native editing commands.

# 1.0.44

## Editor notes: compact controls and visibility

- Add an independent 0–100% background-opacity slider and live color/opacity swatch. Text remains fully opaque; disabling the background retains the selected alpha. Existing notes without alpha remain opaque and compatible.
- Collapse notes to one 24 × 22 screen-pixel expand button. Keep the title in its tooltip and restore the original size/content when expanded. New expanded notes have smaller defaults and a lower maximum display scale.
- Make notes non-interactive in Single Layer Mode, clearing note selection and passing input through to the active layer.
- Hide notes in World View by default. Add a per-project, local Visible in World View toggle in Visuals; returning to Level View restores normal visibility.
- Extend model, native Electron and legacy compatibility regressions for alpha, compact geometry and view/input behavior.

# 1.0.43

## World editor notes

- Place text notes anywhere in the current world, including outside level boundaries. Edit the title and multiline content, drag to move, resize, collapse/expand, choose a background color or disable the background.
- Show or hide all notes independently of the level's native layers. Note anchors remain in world coordinates during panning and zoom; cards keep a readable size at extreme zoom levels.
- Undo/redo note edits independently of level editing, cancel an unfinished gesture with Escape, and preserve the saved note state in the project companion JSON. Notes do not become game entities or exported artwork.
- Preserve note metadata through save/reopen, Save As, project cloning, Last Chance snapshots and crash recovery. Preserve damaged/future note sections instead of silently clearing them.
- Gate release packaging on editor-note model tests and a native Electron integration regression. Keep the LDtk 1.5.3 native JSON format unchanged.

# 1.0.42

## 90° rotation for held tile brushes and spritesheet stamps

- Reuse Z / Shift+Z (or Alt+R / Alt+Shift+R with ZQSD navigation) to rotate the active Tiles-layer painting brush when no rotatable level selection is active. The two Editing sidebar actions work for either a scene selection or the painting brush.
- Rotate both single tiles and rectangular or sparse multi-tile stamps selected from a spritesheet. Their preview and placed cells use consistent per-tile artwork orientation and reflow as the stamp changes width/height.
- Allow changing brush orientation during an active painting stroke. Compose quarter turns with X/Y reflections without breaking normal selection rotation or Ctrl/Cmd+Z history.
- Extend native editor regression coverage for keyboard, cursor previews, sparse stamps, Undo/Redo, rectangle repetition, active strokes and existing scene selections.

## Optional Unity per-cell orientation integration

- Add the `com.rondei33.ldtk-smartive-unity-tile-rotation` package. When installed alongside Cammin/LDtkUnity, its post-import hook restores 90° orientation for each individual Tilemap cell using the project's `.ldtk-fork.json` metadata. It does not rotate the entire Tilemap, level or prefab.
- Validate layer IID/dimensions and every tile's ID, stack index and native X/Y flips before applying the cell's transpose matrix, skipping stale metadata.
- This new optional Unity package is **not automatically installed by the editor**: add the Git URL in Unity Package Manager, keep the sidecar beside your LDtk project, and reimport. Unity batchmode verification in the game's Unity project is still required for visual parity.
- Native `.ldtk` / `.ldtkl` JSON format and previous-editor compatibility remain unchanged.

# 1.0.41

## Selection rotation by 90 degrees

- Rotate a tile or IntGrid selection clockwise with Z and counterclockwise with Shift+Z; use Alt+R / Alt+Shift+R when ZQSD navigation is active. Keep X/Y mirroring shortcuts and add accessible toolbar rotation actions.
- Rotate rectangular and sparse selections without overwriting empty cells, including during move/copy dragging; reject out-of-bounds and misaligned placement without partial data loss.
- Rotate drawable shapes and directional facings. Keep regular entity positions and point fields unchanged during in-place selection rotation.
- Preserve tile artwork orientation, selection history, Undo/Redo, templates, and project reloads. Store additional quarter-turn orientation metadata in the existing .ldtk-fork.json companion file; the native LDtk JSON format remains unchanged.
- Extend selection regression coverage for rotation shortcuts, pixels, copy/move, cancellation, persistence, Undo/Redo and legacy compatibility. Run real Electron selection and editor regression gates before building Windows, universal macOS and Linux installers.

## Compatibility note

- Older LDtk editors can still read the native project JSON, but cannot reproduce quarter-turned artwork without the companion .ldtk-fork.json metadata. The Unity importer has not been changed to handle that companion orientation metadata.

# 1.0.40

## Selection flip crash fix

- Fix the crash when applying an X/Y flip to selected IntGrid or tile content. Keep affected layer references typed as LayerInstance so history resolves the owning level correctly after placement.
- Preserve selection flip behavior and Undo/Redo history, including repeated flips, moved or duplicated selections, and selections spanning multiple layers.
- Add native editor regressions for horizontal, vertical and combined flips followed by placement and history restoration. The existing selection and full editor regression gates run before installer packaging.
- Retain LDtk JSON format 1.5.3 and the existing project compatibility checks.

# 1.0.39

## Readable camera grid and older-editor compatibility

- Make the normal camera grid readable over both light and dark level art with bright lines and a dark outline, keeping their on-screen thickness stable while zooming and on Retina displays. The grid does not dim the map or block ordinary drawing, selection or Undo/Redo.
- Show the camera grid without placing Joshua. Choose the level origin (0, 0), or align grid cells to the actual camera frame at Joshua, including camera offsets and zone zoom. Switching to grid inspection cancels unfinished placement; committed per-level anchors and camera settings remain intact.
- Preserve unknown per-level sidecar metadata while updating contentShift. Keep camera grid settings out of .ldtk/.ldtkl files and retain the LDtk 1.5.3 JSON format.
- Add real previous-editor open/save/reopen compatibility coverage and native grid interaction, offset and pixel-contrast regressions to the release gates before Windows, universal macOS and Linux packaging.
- Retry transient busy-image errors while detaching the macOS DMG, with a bounded wait and unchanged failure handling for other packaging errors.

# 1.0.38

## Per-level contentShift sidecar for Unity-only decor anchors

- Track each level's exact accumulated pixel content shift when its bounds change at the left or top edge, including offsets smaller than a tile. Moving and snapping levels does not change the shift.
- Save only nonzero per-level contentShift.x/y values under a deterministic, IID-sorted levels object in the existing .ldtk-fork.json sidecar. No entity definitions, editor UI, or stock LDtk .ldtk/.ldtkl JSON keys change. Unchanged sidecars are not rewritten.
- Persist content shifts through full-level and partial history snapshots, Undo/Redo, level duplication, deletion and the Last Chance undo, project opening, external level loading, and the authenticated POST /reload editor endpoint.
- Add a native Electron regression suite for all twelve world-pixel test vectors, saved sidecar contents, undo byte-for-byte restoration, external levels and control reload. Run it as a Linux/macOS Intel release gate before Windows/macOS/Linux installer packaging.
- Optional duplicatedFrom metadata is not included; duplication only copies contentShift.

# 1.0.37

## Unity camera preview model revision 2 and Joshua editor workflow

- Camera Preview no longer automatically re-enters Joshua placement when switching to a different, unplaced level. It stays idle and does not follow the mouse until **Ustaw Joshuę** is explicitly selected; **Anuluj** abandons uncommitted placement without replacing the last committed anchor. Level and World navigation, ordinary painting and Undo/Redo remain available.
- Added a renderer-side reader for the Unity `unityCameraModel` revision-2 settled-camera contract, with explicit facing direction, grounded/rising/apex/falling/clinging motion, ledge peek, selected camera (including preview-only CM_TallRoom) and zone-selection controls.
- Implemented Unity world/level coordinate conversion, camera-room assignment, zoom steps with midpoint-to-even rounding, focus/pan offsets, optional confiner clamping and camera pixel snapping. The receiver uses camera data exported by the game rather than changing the Unity scene.
- Added atomically written `.ldtk-camera-query.json` requests and matching Unity `.ldtk-camera-answer.json` replies. Matching authoritative Unity answers take priority. Stale, mismatched or malformed answers cannot override the preview.
- The offline revision-2 solver checks all `referenceCases` exported by Unity within a 0.02 LDtk-pixel tolerance and shows verified, unverified or dimension-only fallback status rather than silently claiming camera parity.
- Added regression tests for the documented normal/Tall Camera reference frames, camera states, zoom, overlapping zones, Unity query validation and native Electron mode-selection behavior. Full release regression gates run before installer creation.

## Integration limitations

- The new revision-2 features require a Unity project exporting `unityCameraModel.modelRevision: 2` and supporting the query/answer sidecars. The baseline Unity integration included with this fork still exports the older dimension-only camera snapshot unless updated with the Dither Paradox Unity camera-sync implementation.
- The Unity camera handoff reports 90 legacy and 37 CameraFromScratch reference cases, but the complete original `Tools/LDtkCameraSync/preview.cjs` and all exported fixture files were not available in this repository for independent verification. Local prediction is marked unverified or falls back on a mismatch; a matching live Unity answer remains authoritative.
- CM_TallRoom is an explicit preview choice in the current game setup and is not activated by any working gameplay trigger. Camera damping, blends, shake, landing bump and other runtime transitions are not simulated.

# 1.0.36

## Camera preview without editing interruptions

- Place Joshua once and keep drawing. Camera Preview now draws a camera-size outline only, without darkening any part of the level or blocking the normal editor grid, strokes, selection and entity placement.
- Persist Joshua's pinned point per level when changing modes, reopening Camera Preview, switching levels, or zooming out into World View and back. World View projects both the camera frame and a readable Joshua marker using the world's camera transform.
- Camera grid can be switched on and off without unlocking Joshua or interrupting normal editing. A small reposition button explicitly enables another placement.
- Removed sprite/prefab file selection, manual PPU/pivot/offset calibration, extra placement labels and verbose hints from the preview interface. The bundled Joshua marker remains editor-only and is never written to LDtk project data.
- Expanded real Electron regression coverage for World View projection, editing with both grids, state persistence, simple controls and clean project switching. Installer publication stays behind full regression gates.

# 1.0.35

## Joshua placement and locked editing

- Camera Preview now defaults to **Ustaw Joshuę**. Click once to anchor the hypothetical player in level coordinates. **Przestaw Joshuę** explicitly re-enters placement.
- Locked preview passes native drawing, erasing, selection, entity placement, clipboard and Undo/Redo to existing tools. The placement gesture itself never enters map history; changing levels/projects clears the anchor.
- Added a nearest-neighbor editor-only Joshua sprite. Choose `JoshuaIdle.png` with its adjacent Unity `.meta` to crop one frame and read its PPU and pivot. An optional text player prefab resolves renderer offsets, parent 2D transforms and flips while preserving 64-bit Unity fileIDs. Missing/ambiguous metadata and nested/variant prefabs are explicitly reported; manual settings remain available.
- Fixed sprite/frame transforms during pan, zoom and Retina scaling, and prevented overlapping placement controls. Unity snapshot reloads recompute the frame without moving the anchored player.
- Added native Electron interaction coverage, Unity sprite parser tests and camera geometry error cases. These tests gate packaging; compiler success alone is not a release gate.

## Camera model compatibility

- Existing top-level schemaVersion 1 snapshots remain supported and are labeled **dimensions only**. The optional version-1 camera model adapter handles the recognized level-IID, room-bound, offset and zone layout in settled-state preview; missing IIDs, malformed values and unrecognized coordinate mappings produce explicit diagnostics rather than a guessed frame.
- **Known limitation:** the game's original `Tools/LDtkCameraSync/preview.cjs` and 53 Unity-generated comparison vectors were not available for validation. Exact parity with that custom exporter is not claimed. The UI labels model parity unverified; runtime damping/transitions are not simulated. No replacement export format or Unity project data is written.

## macOS installer

- Use the supplied full-window Dither Paradox artwork in the drag-to-Applications DMG, including a Retina background, instead of the plain white window.

# 1.0.34

## Unity camera preview

- Added a camera toggle beside Zen and Single Layer in the Visuals toolbar. Preview the orthographic camera frame using camera-sized grid cells or a free point, optionally aligned to the active layer guide grid.
- The frame dims the area outside the camera, supports click-to-pin and keeps normal view panning and zoom. Canvas editing, selection transforms and scene clipboard shortcuts are paused while previewing; Escape returns to editing.
- Added opt-in Unity camera sync in the editor-only Smartive integration package. The active scene camera exports its orthographic size, actual aspect ratio and LDtk importer Pixels Per Unit to a separate camera snapshot; LDtk refreshes it without reloading or modifying the map.
- Missing, invalid, unsupported and stale camera data have explicit status messages. Level and project switches clear pinned coordinates; World view suspends the preview. Existing visual settings and LDtk 1.5.3 JSON remain unchanged.

## Verification

- Added pure Haxe camera projection/placement vectors and real Electron UI regressions for native pointer/keyboard safety, source updates, grid offsets, zoom, mode changes and unchanged project/history state.
- Added the camera suite to the local release preflight and the Linux/macOS release gates, before installer packaging.

# 1.0.33

## Drawable shape entity palette

- Fixed the Drawable shape controls expanding into the entire left-hand entity palette and pushing entity choices outside the viewport.
- The search bar and shape authoring controls now take only the height they need; the entity picker occupies the remaining space and scrolls independently at smaller window heights and after resizing.
- Switching between drawable and ordinary entity definitions restores the appropriate palette layout without preventing entity selection.

## Regression coverage

- Added real Electron UI regressions for 700px and 900px editor windows, long entity lists, scrolling to the last entry, and switching between regular and drawable entities.
- The drawable-shape test suite and the nonpublishing full release preflight passed on Linux and macOS Intel before preparing this release.

# 1.0.32

## Drawable entities and hazard presets

- Entity definitions can opt into **Drawable shape**. Paint, erase or rectangle-fill a connected grid mask as one entity with one IID, native fields and one undo step per stroke. Concave shapes, narrow bridges and holes retain their actual occupied-cell selection and rendering.
- Added Rectangle, Strip, LCorner, UShape, Staircase, Diamond and Ring presets, with width, height, thickness, orientation and minimum-size validation. Custom masks support row/column insertion and removal, mirroring and rotation; disconnected edits and unintended hole removal are rejected before committing.
- Added shape-aware SolidBarrier, Spikes and EnergyPool visuals, including exposed faces, safe sides, horizontal liquid surfaces, per-instance tint, live previews, drag ghosts and saved-template thumbnails.
- Saved configurations use the existing template library. Drop a compatible configuration onto a drawn shape to apply behavior and appearance while preserving its geometry, IID, point anchors and entity connections. Empty-space placement creates a new instance, and a saved configuration can also start a new brush-drawn shape.
- Added native Ctrl/Cmd+C and Ctrl/Cmd+V for scene selections, using the existing template serializer and placement preview. Copies receive fresh IIDs, preserve shape fields and remap connections within the copied selection, including between levels of the same project.
- The version 1 export contract uses ordinary LDtk fields, resolved local cells and standard position, bounds, pivot and Color serialization. The external-level example and Unity handoff fixtures include nonzero level origins and layer offsets; independently timed platform examples keep timing and color as separate native fields.

## Native color picker

- Added a hue wheel, saturation/value square and editable RGB controls to the native advanced color dialog. The wheel, square, color well, hex, RGB and palette stay synchronized, with live per-instance shape tint and one confirmed undo operation.
- Preserved the existing dialog confirmation behavior, including Escape, Enter and clicking the surrounding mask. Colors continue to export as native `#RRGGBB` values.

## Verification and release preparation

- Added geometric, color-math and real Electron editor regressions covering drawing, connectivity, resizing, cancellation, native fields, copy identity, templates, offset layers, Undo/Redo and save/reopen. Existing point, history, chaining, multi-edit, selection and template checks remain release gates.
- Added a nonpublishing release preflight for Linux and macOS Intel, including PSD import, schema generation and production compilation. Installer packaging starts only after editor gates pass.
- Fixed documentation generation to retain the canonical LDtk JSON compatibility version instead of substituting the application release version.
- Release announcements now require the explicit notification option; the drawable-shapes release path leaves it disabled.

# 1.0.31

## Slack Flow

- Update Slack Flow.

# 1.0.30

## CargoLine path preview

- Added live editor-only previews for configurable entity paths, including block positions, indexed segments, spacing labels, loop seams, PingPong trains and warnings when geometry overlaps or exceeds its path.
- The preview uses the existing fork sidecar configuration and updates while editing fields, dragging path points, copying entities and saving/reloading projects without modifying exported LDtk level JSON.
- Added native Electron UI coverage and geometric regression vectors to test preview rendering, interactive point handles, Undo/Redo, layer visibility and sidecar persistence.

## Entity editing and Ctrl+Shift erasing

- **Ctrl+Shift + left-click or drag** erases entities on the active Entities layer, with rectangular erasing and single-step Undo/Redo. Other entity layers remain unchanged even when objects overlap. On macOS, the physical Control key is used.
- Fixed conflicting point-placement clicks over entity bodies, selection handles and other layers and stabilized related editor-history and reference-picking regression tests.
- Fixed stale entity IID lookup data immediately after Undo/Redo of edits spanning multiple Entities layers. History restores now update the entity and reverse-reference caches before any code can read an old detached entity.

## Builds and notifications

- Manual builds on **master** run the existing release pipeline, with real editor regressions required before platform packaging and publication.
- The successful build publishes Windows x64, universal macOS and Linux x64 assets as a versioned GitHub release and invokes the **existing** Slack release notification through `SLACK_WEBHOOK_URL`.

# 1.0.29

## Point placement over entities

- Fixed **Set point** selecting or deselecting an entity instead of placing the point when the destination overlaps its owner, another entity or the current selection. This includes cable endpoints such as `FromPoint` and `ToPoint`.
- The point/link preview remains visible while hovering over entities, selections and resize handles. Resize handles no longer intercept point-placement clicks.
- Point picking takes priority only while the point tool is active. Normal entity selection, dragging, template placement, panning and existing shortcuts keep their previous behavior.
- Added real Electron regressions for point placement, overlap, cancellation, arrays, Undo/Redo and save/reload. Linux and macOS point tests gate release packaging alongside the existing entity, selection and template suites.

### Builds

- Windows x64 installer.
- Universal macOS DMG.
- Linux x64 AppImage.

# 1.0.28

## Auto-chain return references

- EntityRef auto chaining can now set a separately configured return field on the target. For example, placing VeinCable segments creates both `previous.To = new` and `new.From = previous`.
- Configure `autoChainBackRefs` in the existing entity UID entry in `<project>.ldtk-fork.json`, using field identifiers: `[{ "chainField": "To", "backField": "From" }]`. Existing sidecar appearance overrides and other authoring settings are retained. See [the configuration guide](FORK_AUTO_CHAIN_BACK_REFS.md).
- Applies both when placing a new entity and when clicking an existing one. Both directions are saved in one link-history checkpoint, including entities on different layers of the same level, and both affected entities emit change events.
- Existing scalar return references are preserved and conflicts are logged. Array return fields append without removing earlier values or adding duplicate references, and respect their maximum length. Missing, incompatible or disallowed return fields leave the ordinary forward link intact.
- Cross-level chaining retains its existing history rule. Return-field restrictions are checked against the actual source entity and source level.
- Symmetrical return fields cannot overwrite an occupied counterpart. Retargeting a configured forward link also preserves the reverse-IID cache when another field still refers to the old target.
- Entity definitions without this optional configuration keep the original auto-chain behavior. No changes to the LDtk JSON schema or Unity importer are required.
- Added real Electron regressions for placement, existing targets, Undo/Redo, multiple layers and levels, scalar conflicts, arrays, symmetry, reference-cache integrity, sidecar persistence and legacy chaining. Both Linux and macOS regression gates run before release packaging.

### Builds

- Windows x64 installer.
- Universal macOS DMG.
- Linux x64 AppImage.

# 1.0.27

## Multi-entity field editing with mixed values

- Select two or more entities of the same type using the existing **Shift + Option** rectangle on macOS or **Shift + Alt** on Windows/Linux. A contextual multi-entity inspector opens automatically, including selections across entity layers in the same level.
- Fields with identical values show their common value. Different values show **—** instead of silently displaying the first entity's value; boolean fields use an indeterminate checkbox.
- Editing a field applies the entered value to every selected entity. Other fields, unselected entities, positions and entity IIDs are preserved.
- Focus, blur and cancelled edits do not apply the mixed-value placeholder as data. Invalid numbers, out-of-range values and invalid references are rejected before any selected entity changes.
- Supports numeric, string, multiline text, boolean, color, enum, point, file-path, tile and ordinary entity-reference fields through typed controls.
- Arrays expose their common indices without overwriting different unedited elements. Explicit array resizing preserves existing individual values and obeys configured limits.
- Batch edits, including conditional tile-stamp updates on other layers, are saved as one Undo/Redo transaction.
- Conditional field visibility and enum options use only fields and choices allowed for every selected entity.
- Mixed entity types retain the normal selection behavior. Symmetrical entity-reference fields explicitly require individual editing to avoid conflicting reverse links.
- The inspector closes safely on deselection, single-entity selection, deletion, Undo/Redo and level changes. Existing selection shortcuts and custom bindings are unchanged.
- Added real Electron regressions for Shift+Option/Alt selection, pointer reachability, mixed-value display, field edits, validation, arrays, references, tile stamps, Undo/Redo and save/reload. Release packaging is gated on these tests as well as the existing entity-history, selection and template suites.
- No LDtk JSON format changes or Unity importer changes are required.

### Builds

- Windows x64 installer.
- Universal macOS DMG.
- Linux x64 AppImage.

# 1.0.26

## Cross-level Entity editing and Undo/Redo history stability

- Fixed a stale selection-drop target that could switch the editor back to an earlier level when clicking an Entity to edit its fields after moving between levels.
- Only a currently running selection drag can activate its destination level. An ordinary click, repeated mouse-up or tool stop no longer replays an earlier drop.
- Fixed the `LevelTimeline.prolongatePreviousStates` crash when no previous history state was available to provide `layerJsons`.
- Uninitialized history now records a complete checkpoint; it does not invent a nonexistent pre-edit state.
- Empty or null layer-history saves are ignored rather than consuming an Undo entry or deleting the Redo tail.
- Added permanent real-Electron regression coverage for cross-level Entity selection, repeated click/navigation cycles, Entity field editing, Undo/Redo, history wraparound, cancellation, Entity reference preservation and save/reload.
- Release workflow gates Windows, macOS and Linux packaging on successful freshly compiled Entity regression tests on both Linux and macOS **and** the existing selection and template regressions.
- Compatible with the existing LDtk project JSON format; no project migration required.

### Build targets

- Windows x64 installer.
- Universal macOS DMG.
- Linux x64 AppImage.

# 1.0.25

## Move selected tiles between compatible layers

- Added a fast layer-transfer shortcut for normal scene selections on manual Tiles layers.
- On macOS, use **Control + Option + Up/Down**. On Windows and Linux, use **Ctrl + Alt + Up/Down**.
- The selection moves to the nearest visible Tiles layer in that direction that uses the same tileset and compatible grid size.
- Transfer preserves tile coordinates, complete tile stacks, and per-tile X/Y flip flags while switching the active editor layer to the destination.
- Empty cells inside the visual selection rectangle remain transparent and never erase content on the destination layer.
- If any destination cell is already occupied, the whole transfer is rejected before mutation so no source or destination data is partially changed.
- Mixed-layer selections, non-Tiles selections, incompatible grids, and unsafe mappings are rejected without modifying the level.
- Layer transfer is stored as one atomic history operation, so Undo/Redo restores both source and destination layers together.
- Extended the real Electron selection regression suite with Up/Down layer transfer, stack/flip preservation, occupied-target rejection, mixed/non-Tiles rejection, incompatible-grid rejection, and Undo/Redo coverage.
- Existing selection regressions still pass all **450 move/copy matrix variants** plus the new grouped transfer scenarios.

### Builds

- Windows x64 installer.
- Universal macOS DMG.
- Linux x64 AppImage.

# 1.0.24

## Cross-project template definition remapping

- Fixed imported templates retaining source-project layer, entity and field definition UIDs, which caused imported templates to fail with the "entity or layer definition ... no longer exists" error.
- Import now reads the source LDtk project's definitions and remaps matching layers, entity definitions and entity fields to the destination project's UIDs by identifier before the template is staged.
- Tiles-backed layers also resolve through a matching tileset identifier when the source layer name differs, but only when the destination layer match is unambiguous.
- Imported grid cells adopt the destination layer grid size, and excluded-layer UIDs are remapped instead of carrying stale source IDs.
- Unsafe imports with missing required definitions are rejected with a clear error rather than saving a template that cannot be edited or placed.
- Extended the real Electron template regression with a second LDtk project whose layer, entity, field and tileset UIDs are deliberately different. The test also renames the source Tiles layer to verify tileset-based matching and places the imported template after remapping.

### Builds

- Windows x64 installer.
- Universal macOS DMG.
- Linux x64 AppImage.

# 1.0.23

## Selection copy/move grid alignment and transparent empty cells

- Fixed normal scene selection move/copy dropping one tile above or below the live preview in some grab/release positions.
- Drop commit no longer uses the raw mouse pixel delta. It derives movement from the same snapped cell delta as the live selection ghost, then converts that delta to LDtk logical coordinates.
- This removes cursor-within-cell rounding differences that could shift copied/moved Tiles, IntGrid cells, entities, and selected Point fields by one grid cell.
- Empty cells inside a rectangular selection are now **transparent** during normal move/copy/duplicate operations.
- Moving or duplicating a sparse selection no longer erases destination Tiles or IntGrid data that sits under empty parts of the selection rectangle.
- The selection rectangle is still retained for selection visuals, hit testing, and movement feedback; it simply no longer represents destructive empty data.
- Source cutting for a true move still affects only actually selected, non-empty cells/entities, and cancelling a move restores that source exactly.
- Added a dedicated real-Electron Selection regression suite with **450 copy/move variants** covering different X/Y deltas and multiple grab/drop points inside grid cells.
- The regression also verifies same-layer and unrelated-layer empty-space sentinels, entity + Point-field alignment, preview/drop equality, move cancellation, and Undo/Redo.
- Stable releases are now blocked if the normal Selection move/copy regression fails.

### Builds

- Windows x64 installer.
- Universal macOS DMG.
- Linux x64 AppImage.

# 1.0.22

## Grid replacement, save-bound template persistence and selective import

- Template placement now allows occupied IntGrid and Tiles cells.
- IntGrid placement replaces the existing destination value at that coordinate.
- Tiles placement clears the existing destination stack first, then writes the complete saved template stack, so old destination tiles are not merged into the template.
- Grid replacement remains part of the normal placement Undo/Redo transaction.
- Template create, edit, rename, duplicate, delete and import are now staged in memory instead of writing the template companion immediately.
- Any staged template-library change marks the LDtk project dirty and participates in the normal unsaved-changes flow.
- The template companion is written only by the normal LDtk project save pipeline. Leaving/discarding without saving keeps the previously saved template library intact.
- Save As carries the staged template library to the new project path.
- Smartive project backups now include the saved template companion when it exists.
- Added **Import from LDtk…** to the Templates panel.
- Importing another LDtk project reads its saved templates and opens a checkbox picker with **Select all** and **Select none**.
- Only checked templates are cloned into the current project; imported templates receive fresh template IDs.
- Imported templates remain staged until the destination LDtk project is saved.
- Extended the real Electron regression to verify occupied IntGrid/Tiles replacement, unsaved create/edit/delete behavior, project-save persistence, selective template import, fresh imported IDs and destination-save persistence.

### Builds

- Windows x64 installer.
- Universal macOS DMG.
- Linux x64 AppImage.

# 1.0.21

## Native Templates tab switching and real placement ghost

- Replaced the custom absolute Templates overlay with a real LDtk **Panel**, matching the lifecycle used by Layers, Entities, Enums and Tilesets.
- Templates can now be opened directly while another editor panel is open; the previous panel closes automatically and Templates opens in the same click.
- Switching from Templates to any other native editor panel works the same way without manually closing Templates first.
- The Templates panel uniquely preserves the current scene selection when opened so an existing selection can still be saved as a template.
- Added the normal LDtk hover tooltip to the compact Templates toolbar icon, matching the hover text behavior of the surrounding native toolbar buttons.
- Replaced the old size-only placement boxes with a real layered placement ghost.
- Entity previews now use the same `EntityRender.renderCore` path as real scene entities, preserving configured appearance and entity tiles.
- Explicit Tiles cells now render their actual tileset sprites with saved flip flags and template X/Y flips applied.
- IntGrid cells keep their authored IntGrid colors, and point/path handles remain visible above the rendered content.
- Preview content respects layer depth and opacity so multi-layer templates are visually representative before placement.
- The real Electron regression now verifies native tab swapping, Templates tooltip behavior and the real rendered placement ghost in addition to the existing creation/editing/placement workflow.

### Builds

- Windows x64 installer.
- Universal macOS DMG.
- Linux x64 AppImage.

# 1.0.20

## Template preview navigation and post-placement selection

- Added **middle-mouse panning** to the Selection Template editor preview. Hold the middle mouse button and drag to move around the preview without changing template contents.
- Added **mouse-wheel zoom** in the template editor. Zoom is centered around the cursor position so the area under the pointer stays under the pointer while zooming.
- Updated the template editor help text to document middle-mouse pan and wheel zoom.
- A successful template placement now immediately selects every newly placed supported template element: entities, entity point/path handles, and explicit Tiles/IntGrid cells.
- Template placement now exits stamp mode after one successful placement and hands control back to the normal multi-layer Selection tool.
- The freshly placed template can therefore be dragged immediately as one group instead of requiring manual cancellation and re-selection.
- Generated entity tile-stamp output is intentionally not double-selected because it already follows its owning entity through the existing fork stamp-sync logic.
- Moving the auto-selected template creates its own normal history entry; Undo first reverts the movement and a second Undo removes the placement.
- Extended the real Electron regression to cover cursor-centered wheel zoom, middle-mouse panning, automatic selection after placement, immediate grouped dragging, and separate movement/placement Undo history.

### Builds

- Windows x64 installer.
- Universal macOS DMG.
- Linux x64 AppImage.

# 1.0.19

## Native template dialogs, live selection and editable template contents

- Fixed the Electron `prompt() is and will not be supported` crash when creating or renaming templates. Creation now uses an LDtk-hosted template editor, Rename uses LDtk's InputDialog, and Delete uses LDtk's Confirm dialog.
- The save icon now enables and disables as the selection changes while Templates remains open, without rebuilding the panel or losing search focus.
- Added an isolated visual template editor, available during creation and from **Edit** in the saved-template library.
- Select an entity, grid cell or connection in the preview, use Shift-click or a selection rectangle, and press Delete to remove it from the draft only.
- Edit field values, reset fields to defaults, remove individual array entries, and disconnect or reassign references using an inspector. Required empty links are reported before placement.
- Layer inclusion checkboxes work before or after saving. Excluded layers are omitted from placement, including entity tile stamps on those layers. Generated AutoLayer exclusions also exclude the driving source rather than freezing derived output.
- Templates have their own draft Undo/Redo. Cancel leaves both the source map and the saved library unchanged.
- Entity previews use the editor's actual entity rendering; tile previews use the active project's atlases.
- Registered newly copied entity IDs before resolving their references, preventing valid copied links from being discarded during tidy.
- Fixed template placement saving a second, redundant history entry. One map Undo now removes the complete placement.
- Library writes use atomic replacement and report errors without displaying a false success message.
- Added template-model checks and a real Electron UI regression workflow covering creation, live save-button state, Alt/Option + Shift selection, renaming, draft editing, exclusions, placement, reference resolution, persistence and Undo/Redo.
- Kept the compact Templates icon immediately after Tilesets and preserved existing shortcut bindings.

### Builds

- Windows x64 installer.
- Universal macOS DMG.
- Linux x64 AppImage.

# 1.0.18

## Selection Templates input and toolbar hotfix

- Removed the **Save to template** action from right-click so template creation no longer conflicts with the existing selection controls.
- Templates are now created from a dedicated save button inside the Templates panel while the current scene selection stays intact.
- The save button is disabled when nothing is selected and gives a clear message if saving is attempted without a selection.
- Replaced the wide **Templates** text button with a compact icon-only toolbar button.
- Moved the Templates toolbar button directly after **Tilesets**, matching the footprint of the surrounding editor buttons.
- Updated the empty-library instructions to describe the new workflow.

### Builds

- Windows x64 installer.
- Universal macOS DMG.
- Linux x64 AppImage.

# 1.0.17

## Selection Templates

- Added project-local reusable templates for multi-layer scene selections.
- Right-click an existing selection and choose **Save to template...** to snapshot configured entities and selected Tiles/IntGrid cells.
- Added a dedicated **Templates** panel that stays out of the way during normal editing and only exposes the template library when opened.
- Template copies create fresh entity IIDs and remap internal EntityRef fields so each placed copy links to its own entities rather than the source selection.
- Point fields are translated with the placed template, including multi-entity layouts.
- Templates preserve entity field editor values through the normal LDtk entity JSON representation.
- Tile stacks preserve tile IDs and flip flags; IntGrid values preserve their source values.
- Template placement maps content back to matching layer definition UIDs instead of collapsing everything onto the active layer.
- Existing occupied grid cells are protected by default instead of being erased by empty template space.
- X/Y flip commands are supported while placing a template without changing user shortcut mappings.
- Template libraries are stored beside the project as a sidecar JSON file and survive editor restarts without modifying the stock LDtk JSON schema.
- Library UI includes search, Place, Rename, Duplicate and Delete.

### Builds

- Windows x64 installer.
- Universal macOS DMG.
- Linux x64 AppImage.

# 1.0.16

## Multi-layer PSD import and gap-free LDtk atlases

- PSD import now supports selecting **one or multiple renderable Photoshop layers** with checkboxes, matching the multi-layer selection workflow used by the Aseprite importer.
- Visible renderable PSD layers are pre-selected; **Select all** and **Select none** controls are available.
- Selected PSD layers are flattened together in Photoshop document order into one LDtk display atlas.
- Fixed PSD tilesets appearing offset, smaller than the selected tile cells, or producing transparent gaps when placing a selected fragment.
- The cause was the previous LDtk atlas using full PSD document dimensions, including transparent document-space margins and layer offsets.
- LDtk now receives a dedicated atlas cropped to the **union bounds of the selected PSD layers**, with all selected pixels rebased to the cropped origin.
- The cropped atlas uses nearest/pixel-preserving canvas rendering with image smoothing disabled.
- Full-document, pixel-aligned PNG exports for **every renderable PSD leaf layer** are still preserved separately under `.ldtk-psd/.../layers/` for the future Unity color/normal/emission material importer.
- PSD metadata format v2 stores each selected layer key/path plus the generated display atlas path and its document-space crop bounds, while retaining all per-layer metadata.
- Multiple different layer selections from the same PSD can coexist as deterministic display variants under `.ldtk-psd/.../display/`.
- Existing PSD imports created by 1.0.14/1.0.15 remain readable and hot-reloadable. Re-import the PSD once to move an old full-document LDtk atlas to the new cropped display format.
- Expanded the Electron PSD runtime regression test with a synthetic two-layer 16x16 tileset case that must crop to 32x16 with no transparent seam between tiles.
- CI also fails if the PSD picker regresses to single-layer radio buttons or if the LDtk atlas stops using cropped bounds.

### Builds

- Windows x64 installer.
- Universal macOS DMG.
- Linux x64 AppImage.

# 1.0.15

## PSD import runtime crash hotfix and regression tests

- Fixed the packaged Electron PSD import crash `Cannot read properties of undefined (reading 'from')` by resolving `Buffer` explicitly through Node's `require('buffer').Buffer` instead of assuming a renderer-global `Buffer`.
- Added an Electron PSD runtime smoke test using the real `art/miscAssets/skyBg.psd` fixture.
- The smoke test parses the PSD through `ag-psd`, validates document dimensions and layer hierarchy, finds a renderable leaf layer, draws it to a browser canvas, encodes PNG output, converts the PNG through `require('buffer').Buffer.from(...)`, verifies the PNG signature, and validates metadata JSON round-tripping.
- The smoke test also rejects any future regression that reintroduces the renderer-global `Buffer` dependency.
- Windows CI and macOS packaging now run the PSD runtime smoke test.
- The stable Windows/macOS release jobs are blocked on the PSD smoke test, so a release cannot be published from those platforms if PSD import runtime validation fails.
- PSD layer selection, aligned layer exports, metadata preservation, source hot-reload, and the future-Unity-importer data layout from 1.0.14 remain unchanged.

### Builds

- Windows x64 installer.
- Universal macOS DMG.
- Linux x64 AppImage.

# 1.0.14

## Photoshop PSD layer import

- Added `.psd` support to the normal LDtk image/tileset picker, alongside PNG/GIF/JPEG and Aseprite sources.
- Choosing a PSD opens a Photoshop-style layer picker and lets you choose the single layer LDtk should display as the spritesheet.
- Photoshop group hierarchy is preserved in the picker so nested layer paths remain understandable.
- The original PSD is never modified and remains the source of truth.
- Every renderable PSD leaf layer is exported as its own **full-document-size, pixel-aligned PNG** under `.ldtk-psd/`, even when that layer is not selected for display in LDtk.
- `.ldtk-psd/.../import.json` preserves the PSD source path, document dimensions, complete layer/group list, hierarchy path, Photoshop layer ID when available, visibility, opacity, blend mode, clipping state, bounds, detected layer kind, and generated PNG path for each renderable layer.
- This retained data is intentionally structured for future external importers, such as a Unity importer that combines color/normal/emission layers into materials. Unity material generation itself is **not implemented in this release**.
- PSD source files are watched for changes. Editing the PSD regenerates all exported layer PNGs and metadata while keeping the originally selected display layer.
- PSD parsing is powered by `ag-psd`.

### Builds

- Windows x64 installer.
- Universal macOS DMG.
- Linux x64 AppImage.

# 1.0.13

## Cross-level selection moves and live cut preview

- Fixed a crash when dragging a multi-layer selection from one level into another level.
- Selection drag now snapshots the source content before movement, so source and destination `LayerInstance` objects are never mixed inside one move operation.
- Dropping over another level resolves the matching destination layers by `layerDefUid` and converts positions through world coordinates.
- Moved entities keep their existing IID and entity references when crossing levels; copied entities still receive a new IID.
- Selection contents are explicitly deduplicated before movement, preventing repeated remove/transfer attempts for the same entity or grid cell.
- True move drags now temporarily cut selected **Tiles**, **IntGrid** cells, and selected entities from the source render as soon as dragging begins, so the source hole is visible immediately instead of appearing only after drop.
- A cancelled/uncommitted drag restores the temporary source cut.
- Cross-level changed layers are saved to the correct per-level timelines rather than mixing source/target layers in `curLevelTimeline`.
- The destination level is activated only after `SelectionTool.stopUsing()` has fully completed.
- Live X/Y flipping while dragging and the multi-layer ghost sorting fixes remain enabled.

### Builds

- Windows x64 installer.
- Universal macOS DMG.
- Linux x64 AppImage.

# 1.0.12

## Flip scene selections while dragging

- `X` and `Y` can now be used while a scene selection is actively being held and dragged.
- Pressing a flip command updates the live multi-layer ghost immediately without mutating the level underneath the cursor.
- Releasing the mouse first moves/copies the selection and then commits the same queued horizontal/vertical flips to the dropped selection.
- Copy-drag + flip transforms only the new copy; the original selection remains unchanged.
- Move/copy plus any live X/Y flips are stored as one Undo/Redo history operation.
- Pressing the same axis again while still dragging toggles that temporary flip back off.
- Existing `C_FlipX` / `C_FlipY` commands are reused, so default and user-customized shortcut mappings are unchanged.
- Retains the 1.0.11 multi-layer ghost sorting, overlay suppression, and inactive-atlas loading fixes.

### Builds

- Windows x64 installer.
- Universal macOS DMG.
- Linux x64 AppImage.

# 1.0.11

## Multi-layer selection ghost sorting fix

- Reworked the scene selection ghost to use an internal `h2d.Layers` stack with the same layer depth values as the real level renderer.
- Multi-layer preview no longer depends on selection iteration order, so stacked tile/auto-layer content keeps the same visual order as the scene.
- The normal selection overlay is now suppressed for the entire drag lifecycle, preventing its filled selection rectangles from reappearing in `postUpdate()` and covering the real ghost.
- Non-active selected layer atlases are explicitly loaded before ghost construction, preventing inactive layers from falling back to a solid gray placeholder just because their texture had not been touched by the active tool yet.
- IntGrid/AutoLayer fallback graphics are attached to their own sorted layer roots instead of being painted globally over the full ghost.
- Retains the existing multi-layer flip behavior for **Tiles + IntGrid** and keeps all existing/custom `C_FlipX` / `C_FlipY` shortcut mappings unchanged.

### Builds

- Windows x64 installer.
- Universal macOS DMG.
- Linux x64 AppImage.

# 1.0.10

## Linked AutoLayer selection preview

- Completed multi-layer drag preview for projects where an **IntGrid** layer drives one or more separate **AutoLayer** layers.
- Dragging a selection now renders the linked AutoLayer tiles from their existing auto-tile cache instead of showing only the IntGrid cell-color/gray rectangle.
- Linked AutoLayer preview respects normal layer visibility and uses the same `LayerRender` auto-tile rendering helper as the scene.
- Retains the 1.0.9 multi-layer flip behavior: selected manual **Tiles** and **IntGrid** cells are mirrored together around one shared selection axis.
- Existing `C_FlipX` / `C_FlipY` commands and all user-customized shortcut mappings remain unchanged.

### Builds

- Windows x64 installer.
- Universal macOS DMG.
- Linux x64 AppImage.

# 1.0.9

## Full multi-layer scene flip and visual drag preview

- Scene-selection X/Y flip now transforms both manual **Tiles** cells and selected **IntGrid** cells, so chunks spanning tile layers and auto-layer source layers flip as one selection.
- IntGrid values are mirrored spatially and their auto-layer output is regenerated through the normal LDtk layer invalidation path.
- Manual tile cells continue to toggle their native horizontal/vertical flip bits while moving to their mirrored positions.
- Drag preview for IntGrid-backed auto-layers now renders the actual cached auto-tiles instead of the old solid cell-color/gray rectangle.
- Manual tile drag preview now uses the same `LayerRender` tile rendering helper as the scene for consistent pivots, flips, and layer scaling.
- The existing immediate drag-preview fix from 1.0.8 remains in place.
- Existing `C_FlipX` and `C_FlipY` commands are reused; shortcut mappings and user customizations are not changed.

### Builds

- Windows x64 installer.
- Universal macOS DMG.
- Linux x64 AppImage.

# 1.0.8

## Multi-layer selection flip and drag preview fixes

- Fixed scene-selection flipping so all selected tile layers are mirrored around one shared level-space axis instead of each layer using its own bounds.
- Preserved the authored selection rectangle as the flip axis when empty-space selection is enabled, keeping multi-layer arrangements aligned.
- Restored immediate drag ghost/preview rendering: the preview now appears on the same mouse-move event that crosses the movement threshold.
- Kept the existing selection, movement, copy, Undo/Redo, and tile-stack behavior intact.
- Existing `C_FlipX` and `C_FlipY` commands and user-customized shortcut mappings remain unchanged.

### Builds

- Windows x64 installer.
- Universal macOS DMG.
- Linux x64 AppImage.

# 1.0.7

## Flip copied scene selections

- Tile groups selected directly in the level scene can now use the existing horizontal and vertical flip commands, matching the workflow available for tiles picked from a tileset.
- Scene-selection flips mirror the selected tile layout in place and toggle the corresponding per-tile flip bits, so copied arrangements keep the expected visual orientation.
- Tile stacks are preserved and the flipped selection remains selected after the operation.
- Selection flips are recorded in the normal level history, so Undo/Redo continues to work.
- Existing `C_FlipX` and `C_FlipY` commands are reused without changing their bindings, preserving user-customized shortcuts.
- When no flippable scene selection is active, the existing tileset/spritesheet flip behavior is unchanged.

### Builds

- Windows x64 installer.
- Universal macOS DMG.
- Linux x64 AppImage.

# 1.0.6

## Neighbour-driven entity appearance

- Added structured **Auto orientation from IntGrid neighbours** controls for existing appearance rules; no raw sidecar JSON is required.
- Appearance rules can now resolve from **Floor**, **Ceiling**, **Left wall**, **Right wall**, **Background wall**, or **Air**.
- Added deterministic priority when multiple surfaces are valid: **Floor → Ceiling → Left → Right → Background → Air**.
- Neighbour checks can target a chosen IntGrid layer and either any non-empty value or one specific IntGrid value.
- The winning rule writes its normal field/value condition into the entity instance, so exported `.ldtk` data and Unity importers can read the resolved orientation without understanding Smartive-only metadata.
- Entity position is never snapped or moved by this system. Moving an entity away from a surface leaves it where it was placed and allows an optional **Air** rule to become active.
- Neighbour probes use the authored entity rectangle rather than appearance-overridden size/pivot values, preventing sprite variants from feeding back into their own attachment detection.
- Resolution is limited to the active level and uses cached per-entity results; appearance layers are invalidated only when the resolved rule changes.
- Existing field-driven appearance rules remain compatible and continue to use the same Smartive sidecar format.

### Builds

- Windows x64 installer.
- Universal macOS DMG.
- Linux x64 AppImage.

# 1.0.5

## Reload project from disk

- Added a per-process HTTP control server bound only to `127.0.0.1` on an ephemeral port, with a random 32-byte token and per-PID control file under `~/.ldtk-smartive/control/`.
- Added the `GET /status` and `POST /reload` contract used by `ldtk-mcp`. Dirty projects still return `refused: "unsavedChanges"`; an MCP `force:true` request can no longer silently discard editor state and instead triggers the in-editor **Save and reload / Discard and reload / Cancel** dialog.
- Added atomic project reload using the normal project loader, including external `.ldtkl` levels and the Smartive `.ldtk-fork.json` sidecar.
- Added strict reload validation so a missing or malformed external level/sidecar aborts the reload without replacing the project currently open in the editor.
- Reload preserves the selected world/level, layer, world depth, camera position/zoom, world-view mode, and existing layer-tool/palette state when those objects still exist.
- Reload clears stale level undo/redo timelines by going through the normal project-selection initialization path.
- Added **File > Reload project from disk** with `Ctrl/Cmd + Shift + R`; `Ctrl/Cmd + R` remains the Electron window reload shortcut.
- Added a three-way unsaved-changes dialog: **Save and reload / Discard and reload / Cancel**, with Cancel focused by default.
- Added debounced project-file watching for `.ldtk`, external `.ldtkl`, and `.ldtk-fork.json`, with own-save suppression and a non-invasive Reload/Ignore warning banner.
- Added `LDTK_SMARTIVE_CONTROL_DIR` support for isolated control-server tests.

### Builds

- Windows x64 installer.
- Universal macOS DMG.
- Linux x64 AppImage.

# 1.0.4

## Smartive Unity asset icons

- Added an editor-only Unity package in this repository that applies the LDTK-Smartive logo to `.ldtk`, `.ldtkl`, and `.ldtka` assets in the Unity Project window.
- The integration runs after asset imports so it replaces the old LDtkUnity/Cammin project-file artwork without replacing or modifying the importer itself.
- Existing LDtk assets are refreshed automatically when the Unity editor package loads.
- Added a manual **Tools > LDTK-Smartive > Refresh LDtk asset icons** command.
- Added a Unity Package Manager Git install path and package documentation to the repository README.
- Replaced the old desktop `.ldtk` project and `.ldtkl` level file-association artwork with the same Smartive application logo on Windows and macOS.
- The Unity icon package uses the same Smartive logo as the desktop builds.
- LDtk project JSON compatibility remains `1.5.3`; Smartive application/release versioning remains independent.

### Builds

- Windows x64 installer.
- Universal macOS DMG.
- Linux x64 AppImage.
- LDTK-Smartive Unity icon integration package.

# 1.0.3

## Restore LDtk JSON compatibility

- Fixed the regression where the Smartive application version `1.0.2` could be written into LDtk project `jsonVersion`.
- Smartive release version and LDtk JSON compatibility version are now guarded as separate version tracks.
- `.ldtk` and `.ldtkl` compatibility stays on LDtk JSON version `1.5.3` while the application release moves to `1.0.3`.
- Added a lower-bound guard so a Smartive `1.0.x` value cannot silently become the LDtk project schema version again.
- Opening and saving a project with a poisoned Smartive-era `jsonVersion` restores the canonical LDtk compatibility version through the existing project load normalization.
- Restores compatibility with LDtkUnity and other importers requiring LDtk JSON `1.5.x`.

### Builds

- Windows x64 installer.
- Universal macOS DMG.
- Linux x64 AppImage.

# 1.0.2

## Smartive branding

- Replaced the upstream LDtk logo in the repository README with the supplied LDTK-Smartive artwork.
- Replaced the in-app application icon with the Smartive logo.
- Replaced the Windows executable, installer, and uninstaller icons with the Smartive logo.
- Replaced the macOS application icon with the Smartive logo.
- Added an explicit Smartive PNG icon for Linux AppImage builds.
- Updated Electron Builder configuration so Windows, macOS, and Linux packages consistently use the fork branding.
- Fixed the stale macOS test-package workflow so it recognizes current LDTK-Smartive DMG filenames.

### Builds

- Windows x64 installer.
- Universal macOS DMG.
- Linux x64 AppImage.

# 1.0.1

## Intuitive fork authoring UI

- Replaced the normal raw-JSON workflow for fork-only entity appearance overrides with structured editor controls.
- Added visual replacement tile/sprite picking with field/value conditions, optional width/height overrides, pivot controls, and color overrides.
- Added structured tile-stamp authoring with target tile-layer selection, field/value conditions, visual tile pickers, grid offsets, and flip controls.
- Added structured conditional field-visibility rules with typed trigger values.
- Added structured conditional enum filtering with selectable allowed enum values.
- Kept the existing Auto Children editor unchanged.
- Kept `<project>.ldtk-fork.json` fully compatible with existing projects and retained the raw JSON editor as an Advanced JSON fallback.

### Builds

- Windows x64 installer.
- Universal macOS DMG.
- Linux x64 AppImage.

# 1.0.0

## First LDTK-Smartive release

### Smartive versioning

- Started an independent LDTK-Smartive release line at `1.0.0`.
- The application, installers, release titles, and update metadata now use the Smartive version.
- Kept the LDtk project JSON compatibility version independent at `1.5.3`, so opening and saving existing LDtk projects does not trigger false migrations or downgrade their format version.
- Added stable SemVer release tags in the form `v1.0.0`, `v1.0.1`, `v1.1.0`, and so on.
- Added Windows update metadata so installed Windows builds can detect and install later Smartive releases.
- macOS and Linux builds check the Smartive GitHub releases page for later versions.

### Fork features included

- Auto-place configured child entities when a parent entity is created.
- Apply configured child offsets and automatically populate compatible parent `EntityRef` fields.
- Import `.aseprite` tilesets with a layer picker so gameplay art can be selected without normal-map, emission, or other auxiliary layers.
- Include the cumulative editor-preview, animated-tile, atlas-composer, and authoring-tool changes currently present in the fork branch.

### Builds

- Windows x64 installer.
- Universal macOS DMG.
- Linux x64 AppImage.
