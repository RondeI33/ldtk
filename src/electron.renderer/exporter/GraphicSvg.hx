package exporter;

/** Self-contained SVG with separately addressable raster layers. Pixel art stays pixel art. */
class GraphicSvg {
	var width : Int;
	var height : Int;
	var content : StringBuf = new StringBuf();

	public function new(width:Int, height:Int, title:String) {
		this.width = width;
		this.height = height;
		content.add('<?xml version="1.0" encoding="UTF-8"?>\n');
		content.add('<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="$width" height="$height" viewBox="0 0 $width $height" style="image-rendering:pixelated">\n');
		content.add('<title>'+StringTools.htmlEscape(title,true)+'</title>\n');
	}

	public function beginGroup(id:String, title:String) {
		var safeId = StringTools.htmlEscape(id,true);
		var safeTitle = StringTools.htmlEscape(title,true);
		content.add('<g id="$safeId"><title>$safeTitle</title>\n');
	}

	public function endGroup() {
		content.add('</g>\n');
	}

	public function addImage(id:String, title:String, bytes:haxe.io.Bytes) {
		addImageAt(id, title, bytes, 0, 0, width, height);
	}

	public function addImageAt(id:String, title:String, bytes:haxe.io.Bytes, x:Int, y:Int, w:Int, h:Int) {
		var safeId = StringTools.htmlEscape(id,true);
		var safeTitle = StringTools.htmlEscape(title,true);
		var png = haxe.crypto.Base64.encode(bytes);
		content.add('<g id="$safeId"><title>$safeTitle</title><image x="$x" y="$y" width="$w" height="$h" xlink:href="data:image/png;base64,$png"/></g>\n');
	}

	public function finish() : String {
		return content.toString()+"</svg>\n";
	}
}
