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
		var alpha:Float = draft.backgroundAlpha==null ? 1. : draft.backgroundAlpha;
		var alphaRow = new J('<div class="noteOpacityRow"/>').appendTo(jForm);
		var alphaLabel = new J('<label/>').text("Background opacity").appendTo(alphaRow);
		var opacity = new J('<input type="range" min="0" max="100" step="1" class="noteBackgroundOpacity" aria-label="Background opacity"/>').val(Std.string(Math.round(alpha*100))).appendTo(alphaLabel);
		var percentage = new J('<output class="noteOpacityValue"/>').appendTo(alphaRow);
		var swatch = new J('<div class="noteOpacitySwatch"><span/></div>').appendTo(alphaRow).find("span");
		function updateBackground() {
			var enabled:Bool = background.prop("checked");
			color.prop("disabled",!enabled);
			opacity.prop("disabled",!enabled);
			var pct = Std.parseInt(Std.string(opacity.val()));
			if( pct==null ) pct=100;
			percentage.text(pct+"%");
			swatch.css("background-color",enabled ? Std.string(color.val())+StringTools.hex(Math.round(pct*255/100),2) : "transparent");
		}
		background.on("change",_->updateBackground());
		color.on("input change",_->updateBackground());
		opacity.on("input change",_->updateBackground());
		updateBackground();
		addButton("Save","confirm noteSave",()->{
			draft.title = Std.string(title.val());
			draft.text = Std.string(body.val());
			draft.backgroundEnabled = background.prop("checked");
			draft.backgroundColor = Std.string(color.val());
			var pct = Std.parseInt(Std.string(opacity.val()));
			draft.backgroundAlpha = pct==null ? alpha : pct/100.;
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
