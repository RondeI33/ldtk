package ui.modal.dialog;

/** Transactional form: no mutation occurs until the user presses Save. */
class NoteEditor extends ui.modal.Dialog {
	public function new(note:Dynamic, done:Dynamic) {
		super(null,"noteEditor");
		addTitle(L.t._("Editor note"),true);
		var draft:Dynamic = haxe.Json.parse(haxe.Json.stringify(note));
		var result:Dynamic = null;
		var jForm = new J('<div class="noteEditorForm"/>').appendTo(jContent);
		var title = new J('<input type="text" class="noteTitle" maxlength="160" aria-label="Note title"/>').val(draft.title);
		new J('<label/>').text("Title").append(title).appendTo(jForm);
		var body = new J('<textarea class="noteBody" rows="8" aria-label="Note text"/>').val(draft.text);
		new J('<label/>').text("Text").append(body).appendTo(jForm);
		var row = new J('<div class="noteBackgroundRow"/>').appendTo(jForm);
		var background = new J('<input class="noteBackgroundEnabled" type="checkbox"/>').prop("checked",draft.backgroundEnabled);
		new J('<label/>').text("Background").prepend(background).appendTo(row);
		var color = new J('<input class="noteBackgroundColor" type="color" aria-label="Background color"/>').val(draft.backgroundColor).appendTo(row);
		color.prop("disabled",!draft.backgroundEnabled);
		background.on("change",_->color.prop("disabled",!background.prop("checked")));
		addButton("Save","confirm noteSave",()->{
			draft.title = Std.string(title.val());
			draft.text = Std.string(body.val());
			draft.backgroundEnabled = background.prop("checked");
			draft.backgroundColor = Std.string(color.val());
			result = draft;
			close();
		});
		addCancel();
		onCloseCb = ()->done(result);
		title.focus().select();
	}

	override function onKeyPress(keyCode:Int) {
		super.onKeyPress(keyCode);
		if( keyCode==K.ESCAPE && isLast() ) close();
	}
}
