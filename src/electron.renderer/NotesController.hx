/**
 * Adapter between the editor's native event/command lifecycle and the
 * editor-only DOM notes controller. The project owns the model and history.
 */
class NotesController extends dn.Process {
	var owner : page.Editor;
	var bridge : Dynamic;
	var controlsSignature = "";
	var deferredMapClick:Null<Coords> = null;

	public function new(editor:page.Editor) {
		super(editor);
		owner = editor;
		var module:Dynamic = js.Node.require(JsTools.getAssetsDir()+"/js/editor-notes.cjs");
		bridge = module.createController({
			context: getContext,
			newId: ()->{
				var id=owner.project.generateUniqueId_UUID();
				while( owner.project.editorNotes.hasIid(id) )
					id=owner.project.generateUniqueId_UUID();
				return id;
			},
			clearSceneSelection: ()->owner.selectionTool.clear(),
			writeClipboard: (payload:Dynamic)->App.ME.clipboard.copyEditorNote(payload),
			readClipboard: ()->App.ME.clipboard.getEditorNotePayload(),
			shortcutPrefix: App.isMac() ? "Cmd+" : "Ctrl+",
			changed: ()->{
				ui.LastChance.end();
				owner.needSaving = true;
				owner.updateTitle();
				App.ME.requestCpu();
			},
			edit: (note:Dynamic, done:Dynamic)->{
				new ui.modal.dialog.NoteEditor(note,done);
			},
			showNotes: ()->setVisible(true),
			refreshControls: refreshControls,
			cancelCamera: ()->owner.camera.cancelAllAutoMovements(),
			pan: (x:Float,y:Float)->{
				owner.camera.setWorldPos(x,y);
				App.ME.requestCpu();
			},
			zoom: (delta:Float,x:Float,y:Float)->owner.deltaZoom(delta*App.ME.settings.v.mouseWheelSpeed,new Coords(x,y)),
			wake: ()->App.ME.requestCpu(),
		});
	}

	function hasBlockingModal():Bool {
		for( m in ui.Modal.ALL )
			if( !m.isClosing() && !Std.isOfType(m,ui.modal.panel.WorldPanel) )
				return true;
		return false;
	}

	function isVisible():Bool {
		return owner.project!=null && !App.ME.settings.getUiStateBool(Settings.UiState.HideEditorNotes,owner.project);
	}

	function showInWorld():Bool {
		return owner.project!=null && App.ME.settings.getUiStateBool(Settings.UiState.ShowEditorNotesInWorld,owner.project);
	}

	function viewAllowsNotes():Bool {
		return !owner.worldMode || showInWorld();
	}

	function notesLocked():Bool {
		return App.ME.settings.v.singleLayerMode;
	}

	function canInteract():Bool {
		return owner.project!=null && owner.curWorld!=null && owner.curLevel!=null
			&& viewAllowsNotes() && !notesLocked()
			&& !owner.isLocked() && App.ME.focused && App.ME.hasGlContext
			&& !nativeTextFocus() && !hasBlockingModal()
			&& !ui.ValuePicker.exists() && !ui.CommandPalette.exists()
			&& !owner.isCameraPreviewPlacing() && !owner.isSpecialToolActive()
			&& owner.canStartCameraPlacement();
	}

	function getContext():Dynamic {
		if( owner.project==null || owner.curWorld==null || owner.camera==null )
			return null;
		var canvas = js.Browser.document.getElementById("webgl");
		if( canvas==null ) return null;
		var r = canvas.getBoundingClientRect();
		var cam = owner.camera;
		var interactive = canInteract();
		var readOnly = owner.project.isBackup() || notesLocked();
		return {
			store:owner.project.editorNotes,
			world:owner.curWorldIid,
			visible:isVisible() && viewAllowsNotes() && !owner.gifMode,
			notesLocked:notesLocked(),
			readOnly:readOnly,
			interactive:interactive,
			editable:interactive && !readOnly,
			space:App.ME.isKeyDown(K.SPACE),
			view:{
				left:r.left,top:r.top,width:r.width,height:r.height,
				originX:owner.worldRender.root.x,originY:owner.worldRender.root.y,
				zoom:cam.adjustedZoom,ratio:cam.pixelRatio,scale:Const.SCALE,
				cameraX:cam.worldX,cameraY:cam.worldY,
			}
		};
	}

	function setVisible(v:Bool) {
		if( owner.project==null ) return;
		App.ME.settings.setUiStateBool(Settings.UiState.HideEditorNotes,!v,owner.project);
		if( !v ) {
			cancelDeferredMapClick();
			if( bridge!=null ) bridge.reset();
		}
		refreshControls();
		if( bridge!=null ) bridge.refresh();
		App.ME.requestCpu();
	}

	function setWorldVisible(v:Bool) {
		if( owner.project==null ) return;
		App.ME.settings.setUiStateBool(Settings.UiState.ShowEditorNotesInWorld,v,owner.project);
		if( !v && owner.worldMode ) {
			cancelDeferredMapClick();
			if( bridge!=null ) bridge.reset();
		}
		refreshControls();
		if( bridge!=null ) bridge.refresh();
		App.ME.requestCpu();
	}

	public function installControls() {
		var add = owner.jEditOptions.find("li.addEditorNote");
		var show = owner.jEditOptions.find("li.showEditorNotes");
		var showWorld = owner.jEditOptions.find("li.showEditorNotesInWorld");
		function bind(j:J, action:Void->Void) {
			j.off(".notes").on("click.notes",(ev:js.jquery.Event)->{
				ev.preventDefault();ev.stopPropagation();action();
			}).on("keydown.notes",(ev:js.jquery.Event)->{
				if( ev.keyCode==K.ENTER || ev.keyCode==K.SPACE ) {
					ev.preventDefault();ev.stopPropagation();action();
				}
			});
		}
		bind(add,()->{
			if( owner.project!=null && owner.project.editorNotes.isBlocked() ) {
				N.error("Editor notes use an unsupported or damaged format.");
				return;
			}
			if( notesLocked() ) {
				N.quick("Disable Single Layer Mode to edit notes.");
				return;
			}
			if( !viewAllowsNotes() ) {
				N.quick("Enable Visible in World View to add notes here.");
				return;
			}
			if( bridge.arm() ) N.quick("Click anywhere on the map to add a note. Escape cancels.");
		});
		bind(show,()->setVisible(!isVisible()));
		bind(showWorld,()->setWorldVisible(!showInWorld()));
		controlsSignature = "";
		refreshControls();
	}

	function refreshControls() {
		if( bridge==null || owner.project==null ) return;
		var placing:Bool = bridge.isPlacing();
		var allowed = canInteract() && !owner.project.isBackup() && !owner.project.editorNotes.isBlocked();
		var signature = Std.string(placing)+":"+Std.string(allowed)+":"+Std.string(isVisible())+":"+Std.string(showInWorld());
		if( signature==controlsSignature ) return;
		controlsSignature=signature;
		owner.jEditOptions.find("li.addEditorNote").toggleClass("active",placing)
			.toggleClass("unsupported",!allowed && !placing)
			.attr("aria-pressed",Std.string(placing)).attr("aria-disabled",Std.string(!allowed && !placing));
		owner.jEditOptions.find("li.showEditorNotes").toggleClass("active",isVisible())
			.attr("aria-pressed",Std.string(isVisible()));
		owner.jEditOptions.find("li.showEditorNotesInWorld").toggleClass("active",showInWorld())
			.attr("aria-pressed",Std.string(showInWorld()));
	}

	/** An unmodified secondary press with a note clipboard is ambiguous:
	    a click opens Paste, a drag belongs to the existing scene tool.
	    Defer only that press, never the ordinary mouse input lifecycle. */
	public function deferMapPasteClick(ev:hxd.Event,m:Coords):Bool {
		deferredMapClick = null;
		if( bridge==null || ev.button!=1 || App.ME.pointerHasModifiers
			|| App.ME.isKeyDown(K.SPACE) || !bridge.canOpenMapPasteMenu() )
			return false;
		deferredMapClick = m.clone();
		owner.camera.cancelAllAutoMovements();
		App.ME.requestCpu();
		ev.cancel = true;
		return true;
	}

	public function hasDeferredMapClick():Bool return deferredMapClick!=null;

	public function cancelDeferredMapClick() {
		deferredMapClick = null;
	}

	/** Once motion crosses four CSS pixels, replay the original press through
	    the normal scene path. The brush still starts at its original cell. */
	public function takeDeferredDrag(m:Coords):Null<Coords> {
		var start = deferredMapClick;
		if( start==null ) return null;
		var dx = m.pageX-start.pageX;
		var dy = m.pageY-start.pageY;
		if( dx*dx+dy*dy<16 ) return null;
		deferredMapClick = null;
		return canInteract() && isVisible() && !owner.project.isBackup() ? start : null;
	}

	public function finishDeferredMapClick() {
		var start = deferredMapClick;
		deferredMapClick = null;
		if( start!=null && bridge!=null && pointerOnMap() )
			bridge.openMapPasteMenu(start.pageX-js.Browser.window.pageXOffset,
				start.pageY-js.Browser.window.pageYOffset,start.worldXf,start.worldYf);
	}

	public function onCanvasDown(ev:hxd.Event,m:Coords):Bool {
		if( bridge==null ) return false;
		var consumed:Bool = bridge.onCanvasDown(ev.button,m.worldXf,m.worldYf,
			ev.button==2 || App.ME.isKeyDown(K.SPACE));
		if( consumed ) ev.cancel=true;
		return consumed;
	}

	public function consumeRelease():Bool return bridge!=null && bridge.consumeRelease();
	public function isPlacing():Bool return bridge!=null && bridge.isPlacing();
	public function cancel() { cancelDeferredMapClick(); if( bridge!=null ) bridge.cancel(); }
	public function reset() { cancelDeferredMapClick(); if( bridge!=null ) bridge.reset(); }
	public function worldRemoved(iid:String) { if( bridge!=null ) bridge.worldRemoved(iid); }

	public function handleKeyPress(key:Int):Bool {
		if( bridge==null || notesLocked() || !viewAllowsNotes() || !isVisible() || nativeTextFocus() || hasBlockingModal() ) return false;
		if( bridge.isMenuOpen() ) return true;
		if( key==K.DELETE && bridge.hasContext() ) return bridge.deleteSelected();
		return bridge.hasContext() || bridge.isPlacing() || bridge.isGesturing();
	}

	/** Notes are DOM overlays, so App.overCanvas is false over a note card. */
	function pointerOnMap():Bool {
		var m=owner.getMouse();
		var target=js.Browser.document.elementFromPoint(
			m.pageX-js.Browser.window.pageXOffset,m.pageY-js.Browser.window.pageYOffset);
		if( target==null ) return false;
		var j=new J(target);
		return j.is("#webgl") || j.closest("#editorNotesOverlay .editor-note").length>0;
	}

	function nativeTextFocus():Bool {
		var focused=new J(js.Browser.document.activeElement);
		return focused.is("input,textarea,select") ||
			focused.closest('[contenteditable]:not([contenteditable="false"])').length>0;
	}

	function clipboardContext():Bool {
		return bridge!=null && owner.project!=null && !nativeTextFocus()
			&& !hasBlockingModal() && !ui.ValuePicker.exists() && !ui.CommandPalette.exists();
	}

	/** Same routing predicate used by App to suppress browser defaults and
	    auto-repeat, even when the note action is rejected. */
	public function ownsClipboardCommand(cmd:AppCommand):Bool {
		if( !clipboardContext() ) return false;
		switch cmd {
			case C_CopySelection, C_CutSelection:
				return bridge.hasContext() || bridge.isPlacing() || bridge.isGesturing() || bridge.isMenuOpen();
			case C_PasteSelection:
				if( bridge.isPlacing() || bridge.isGesturing() || bridge.isMenuOpen() ) return true;
				if( App.ME.clipboard.is(CEditorNote) )
					return pointerOnMap() || bridge.hasContext();
				if( App.ME.clipboard.is(CSelection) && owner.canUseSelectionClipboard() )
					return false;
				return bridge.hasContext() || bridge.isPlacing() || bridge.isGesturing();
			case _:
				return false;
		}
	}

	public function ownsHistoryCommand(cmd:AppCommand):Bool {
		return (cmd==C_Undo || cmd==C_Redo) && clipboardContext() && bridge.hasContext();
	}

	function handleClipboardCommand(cmd:AppCommand):Bool {
		if( !clipboardContext() ) return false;
		if( cmd==C_PasteSelection && App.ME.clipboard.is(CSelection) && owner.canUseSelectionClipboard()
			&& !bridge.isPlacing() && !bridge.isGesturing() && !bridge.isMenuOpen() ) {
			bridge.clearSelection();
			return false; // Existing scene/template paste.
		}
		if( !ownsClipboardCommand(cmd) ) return false;
		if( !canInteract() || !isVisible() || owner.project.isBackup() || owner.project.editorNotes.isBlocked()
			|| bridge.isPlacing() || bridge.isGesturing() || bridge.isEditing() )
			return true;
		switch cmd {
			case C_CopySelection:
				bridge.copySelected(false);
			case C_CutSelection:
				bridge.copySelected(true);
			case C_PasteSelection:
				if( bridge.isMenuOpen() )
					bridge.pasteFromMenu();
				else if( App.ME.clipboard.is(CEditorNote) && pointerOnMap() ) {
					var m=owner.getMouse();
					if( !bridge.pasteNote(App.ME.clipboard.getEditorNotePayload(),m.worldXf,m.worldYf) )
						N.error("The copied editor note is invalid.");
				}
			case _:
		}
		return true;
	}

	public function handleCommand(cmd:AppCommand):Bool {
		if( bridge==null ) return false;
		if( cmd==C_CopySelection || cmd==C_CutSelection || cmd==C_PasteSelection )
			return handleClipboardCommand(cmd);
		if( cmd==C_SaveProject || cmd==C_SaveProjectAs ) {
			if( bridge.isEditing() ) {
				N.quick("Finish editing the note before saving the project.");
				return true;
			}
			cancel();
			return false;
		}
		if( notesLocked() || !viewAllowsNotes() || !isVisible() || nativeTextFocus() || hasBlockingModal() ) return false;
		if( cmd==C_Back ) {
			if( hasDeferredMapClick() ) {
				cancelDeferredMapClick();
				return true;
			}
			return bridge.escape();
		}
		if( bridge.isMenuOpen() ) return true;
		if( !bridge.hasContext() && !bridge.isPlacing() && !bridge.isGesturing() ) return false;
		switch cmd {
			case C_Undo: if( !bridge.isPlacing() ) bridge.undo(); return true;
			case C_Redo: if( !bridge.isPlacing() ) bridge.redo(); return true;
			case C_SelectAll, C_FlipX, C_FlipY,
				C_RotateSelectionClockwise, C_RotateSelectionCounterClockwise,
				C_MoveLevelToPreviousWorldLayer, C_MoveLevelToNextWorldLayer,
				C_SaveTileSelection, C_LoadTileSelection, C_NavUp, C_NavDown, C_NavLeft, C_NavRight:
				return true;
			case _:
				return false;
		}
	}

	override function postUpdate() {
		super.postUpdate();
		if( bridge!=null ) {
			if( hasDeferredMapClick() && (!canInteract() || !isVisible() || owner.project.isBackup()) )
				cancelDeferredMapClick();
			bridge.refresh();
			refreshControls();
		}
	}

	override function onDispose() {
		if( bridge!=null ) bridge.dispose();
		bridge=null;
		super.onDispose();
	}
}
