package exporter;

/** On-demand reports. Only individual levels need a GPU render target;
    even a large, sparse world can be exported as a single SVG. */
class GraphicExport {
	static inline var MAX_PNG_PIXELS : Float = 67108864.0;
	static inline var MAX_PNG_SIDE = 32768;

	public static function write(p:data.Project, world:data.World, level:Null<data.Level>, destination:String, asSvg:Bool, includeEntities:Bool, includeBg:Bool, divisor=1) {
		if( world==null || p.worlds.indexOf(world)<0 || world.levels.length==0 )
			throw "There is no world to export.";
		if( level!=null && world.levels.indexOf(level)<0 )
			throw "The selected level does not belong to this world.";
		if( divisor!=1 && divisor!=2 && divisor!=4 && divisor!=8 )
			throw "Invalid PNG export scale.";

		var levels : Array<data.Level> = level!=null ? [level] : world.levels.copy();
		// In the editor, smaller worldDepth values appear in front.
		levels.sort((a,b)-> a.worldDepth!=b.worldDepth ? b.worldDepth-a.worldDepth : world.levels.indexOf(a)-world.levels.indexOf(b));
		var left = levels[0].worldX;
		var top = levels[0].worldY;
		var right = left + levels[0].pxWid;
		var bottom = top + levels[0].pxHei;
		for(l in levels) {
			if( l.pxWid<=0 || l.pxHei<=0 ) throw 'Invalid dimensions for level "${l.identifier}".';
			left = M.imin(left,l.worldX);
			top = M.imin(top,l.worldY);
			right = M.imax(right,l.worldX+l.pxWid);
			bottom = M.imax(bottom,l.worldY+l.pxHei);
		}
		var width = right-left;
		var height = bottom-top;
		var title = level==null ? world.identifier : level.identifier;
		if( width<=0 || height<=0 ) throw "Invalid world bounds.";

		var lr = new display.LayerRender();
		try {
			if( asSvg ) {
				var svg = new GraphicSvg(width,height,title);
				for(l in levels) {
					var prefix = level==null ? "level-"+l.uid+"-" : "";
					if( level==null ) svg.beginGroup("level-"+l.uid,l.identifier);
					if( !lr.appendLevelSvg(p,l,svg,includeEntities,includeBg,prefix,l.worldX-left,l.worldY-top) )
						throw 'Could not render SVG layer in "${l.identifier}".';
					if( level==null ) svg.endGroup();
				}
				NT.writeFileString(destination,svg.finish());
			}
			else {
				var w = Math.ceil(width/divisor);
				var h = Math.ceil(height/divisor);
				if( w>MAX_PNG_SIDE || h>MAX_PNG_SIDE || w*1.0*h>MAX_PNG_PIXELS )
					throw 'PNG is too large (${w} x ${h}). Choose a smaller PNG scale or export SVG.';
				var output = hxd.Pixels.alloc(w,h,BGRA);
				try {
					output.clear(0);
					for(l in levels) {
						var pixels = lr.createLevelPixels(p,l,includeEntities,includeBg);
						try {
							composite(output,pixels,l.worldX-left,l.worldY-top,divisor,includeBg);
						} catch(err:Dynamic) {
							pixels.dispose();
							throw err;
						}
						pixels.dispose();
					}
					NT.writeFileBytes(destination,output.toPNG(3));
				} catch(err:Dynamic) {
					output.dispose();
					throw err;
				}
				output.dispose();
			}
		} catch(err:Dynamic) {
			if( lr.root!=null ) lr.dispose();
			throw err;
		}
		if( lr.root!=null ) lr.dispose();
	}

	/** Sample on a single world-aligned pixel grid; retain transparent gaps and
	    support depth-overlap with source-over alpha compositing. */
	static function composite(dst:hxd.Pixels, src:hxd.Pixels, offX:Int, offY:Int, divisor:Int, opaque:Bool) {
		if( divisor==1 && opaque ) {
			dst.blit(offX,offY,src,0,0,src.width,src.height);
			return;
		}
		src.convert(BGRA);
		var x0 = Math.ceil(offX/divisor);
		var y0 = Math.ceil(offY/divisor);
		var x1 = Math.ceil((offX+src.width)/divisor);
		var y1 = Math.ceil((offY+src.height)/divisor);
		for(y in y0...y1)
		for(x in x0...x1) {
			var color = src.getPixel(x*divisor-offX,y*divisor-offY);
			var sa = color>>>24;
			if( sa==0 ) continue;
			if( sa==255 ) {
				dst.setPixel(x,y,color);
				continue;
			}
			var old = dst.getPixel(x,y);
			var da = old>>>24;
			if( da==0 ) {
				dst.setPixel(x,y,color);
				continue;
			}
			var denom = sa*255 + da*(255-sa);
			var a = Std.int((denom+127)/255);
			var r = channel(color>>16&255,old>>16&255,sa,da,denom);
			var g = channel(color>>8&255,old>>8&255,sa,da,denom);
			var b = channel(color&255,old&255,sa,da,denom);
			dst.setPixel(x,y,(a<<24)|(r<<16)|(g<<8)|b);
		}
	}

	static inline function channel(s:Int,d:Int,sa:Int,da:Int,denom:Int) : Int {
		return Std.int((s*sa*255+d*da*(255-sa)+denom*0.5)/denom);
	}
}
