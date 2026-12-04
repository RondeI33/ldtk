'use strict';
const {app, nativeImage} = require('electron');
const fs = require('node:fs'), os = require('node:os'), path = require('node:path');
const assert = require('node:assert/strict');
const root = path.resolve(__dirname, '..');
const work = fs.mkdtempSync(path.join(os.tmpdir(), 'ldtk-graphic-export-'));
const file = path.join(work, 'Map.ldtk');
process.chdir(root);
app.setPath('userData', path.join(work,'user'));
if (app.setAppPath) app.setAppPath(root); else app.getAppPath = () => root;
app.commandLine.appendSwitch('no-sandbox');
if (process.platform === 'linux') {
  app.commandLine.appendSwitch('use-gl','angle');
  app.commandLine.appendSwitch('use-angle','swiftshader');
}
const delay = ms => new Promise(resolve => setTimeout(resolve,ms));
let running = false;
const timer = setTimeout(()=>{console.error('Graphic export test timed out');app.exit(1);},180000);
app.on('browser-window-created',(_,win)=>{
  win.webContents.on('did-finish-load',()=>{
    if(running || !win.webContents.getURL().endsWith('/assets/app.html'))return;
    running = true;
    test(win).then(()=>{
      clearTimeout(timer);
      console.log('SUCCESS: native PNG/SVG export, option persistence and legacy mode');
      app.exit(0);
    }).catch(error=>{
      clearTimeout(timer);
      console.error(error.stack || error);
      app.exit(1);
    });
  });
});
function pixel(img,x,y) {
  const size=img.getSize(), data=img.toBitmap(), i=(y*size.width+x)*4;
  return Array.from(data.subarray(i,i+4));
}
async function test(win) {
  const ev = async code => win.webContents.executeJavaScript(code,true);
  async function until(code) {
    for(let i=0;i<500;i++){if(await ev(code))return;await delay(40);}
    throw Error('Timed out: '+code);
  }
  await until('!!(globalThis.__ldtk && __ldtk.App.ME && document.querySelector("#page"))');
  win.setSize(1280,900);win.show();win.focus();win.webContents.setBackgroundThrottling(false);
  await delay(500);
  await ev(fs.readFileSync(path.join(__dirname,'project-compatibility-fixture.js'),'utf8'));
  const call=(name,...args)=>ev('projectCompatibilityFixture.'+name+'('+args.map(a=>JSON.stringify(a)).join(',')+')');
  const save=async()=>{
    await call('beginSave');await until('projectCompatibilityFixture.saveDone');
    assert.equal(await ev('projectCompatibilityFixture.saveError'),null);
  };
  // Actual imported atlas, not a synthetic layer renderer.
  const tile = Buffer.alloc(16*16*4);
  for(let i=0;i<tile.length;i+=4){tile[i]=0x20;tile[i+1]=0xdd;tile[i+2]=0x20;tile[i+3]=255;}
  fs.writeFileSync(path.join(work,'atlas.png'),nativeImage.createFromBitmap(tile,{width:16,height:16}).toPNG());
  await call('create',file,false,false);
  const info=await ev('(()=>{const p=projectCompatibilityFixture.editor().project,E=__ldtk.enums;const ed=p.defs.entities[0];ed.color=0xff2020;ed.fillOpacity=1;ed.hollow=false;ed.showName=false;const td=p.defs.createTilesetDef();td.tileGridSize=16;td.importAtlasImage("atlas.png");if(!td.isAtlasLoaded())throw Error("Fixture atlas not loaded");const layer=p.defs.createLayerDef(E["ldtk.LayerType"].Tiles,"Geometry");layer.gridSize=16;layer.tilesetDefUid=td.uid;p.tidy();const l=p.worlds[0].levels[0];l.getLayerInstance(layer.uid).addGridTile(2,2,0,0,false,false);p.exportLevelBg=true;p.backupOnSave=false;p.imageExportMode=E["ldtk.ImageExportMode"].OneImagePerLevel;return {entities:p.defs.layers.find(d=>d.identifier==="Objects").uid,geometry:layer.uid};})()');
  const pngPath=path.join(work,'Map','png','Room_A.png');
  const svgPath=path.join(work,'Map','svg','Room_A.svg');
  await save();
  const baseline=nativeImage.createFromPath(pngPath);
  assert.deepEqual(baseline.getSize(),{width:640,height:384});
  const geo=pixel(baseline,35,35), empty=pixel(baseline,128,135);
  assert(geo[1]>geo[2] && geo[1]>geo[0] && geo[3]===255,'Imported tile missing');
  assert(!fs.existsSync(svgPath),'SVG should be opt-in');
  await ev('(()=>{const p=projectCompatibilityFixture.editor().project;p.forkConfig.set_exportEntities(true);p.forkConfig.set_exportSvg(true);return true;})()');
  await save();
  const image=nativeImage.createFromPath(pngPath);
  assert.deepEqual(pixel(image,35,35),geo,'Geometry changed');
  const entity=pixel(image,128,135);
  assert.notDeepEqual(entity,empty,'Entity did not reach composite PNG');
  assert(entity[3]===255,'Entity should be opaque');
  const svg=fs.readFileSync(svgPath,'utf8');
  assert(svg.includes('viewBox="0 0 640 384"'));
  for(const uid of [info.geometry,info.entities]){
    const group=svg.match(new RegExp('<g id="layer-'+uid+'">[\\s\\S]*?data:image/png;base64,([^"]+)'));
    assert(group,'Missing SVG layer '+uid);
    const decoded=nativeImage.createFromBuffer(Buffer.from(group[1],'base64'));
    assert.deepEqual(decoded.getSize(),{width:640,height:384});
    const point=uid===info.geometry?[35,35]:[128,135];
    assert.deepEqual(pixel(decoded,...point),uid===info.geometry?geo:entity);
  }
  const config=JSON.parse(fs.readFileSync(file+'-fork.json','utf8'));
  assert.deepEqual(config.graphicExport,{includeEntities:true,svg:true});
  assert(!fs.readFileSync(file,'utf8').includes('"graphicExport"'));
  // Check persistence using the actual project loader.
  await call('beginOpen',file);await until('projectCompatibilityFixture.loadDone');
  assert.equal(await ev('projectCompatibilityFixture.loadError'),null);
  assert(await ev('projectCompatibilityFixture.editor().project.forkConfig.get_exportEntities() && projectCompatibilityFixture.editor().project.forkConfig.get_exportSvg()'));
  await ev("projectCompatibilityFixture.editor().project.imageExportMode=__ldtk.enums['ldtk.ImageExportMode'].LayersAndLevels");
  await save();
  const layerFile=path.join(work,'Map','png','Room_A__Objects.png');
  assert(fs.existsSync(layerFile),'Entity layer PNG missing');
  assert.deepEqual(pixel(nativeImage.createFromPath(layerFile),128,135),entity);
  assert.deepEqual(pixel(nativeImage.createFromPath(pngPath),128,135),entity);
  await ev("projectCompatibilityFixture.editor().project.forkConfig.set_exportEntities(false)");
  await save();
  assert(!fs.existsSync(layerFile),'Stale entity PNG remained');
  assert.deepEqual(pixel(nativeImage.createFromPath(pngPath),128,135),empty);
  assert(!fs.readFileSync(svgPath,'utf8').includes('<g id="layer-'+info.entities+'">'));
  // SVG-only export is independent of the PNG mode.
  await ev("projectCompatibilityFixture.editor().project.imageExportMode=__ldtk.enums['ldtk.ImageExportMode'].None");
  await save();
  assert(fs.existsSync(svgPath) && !fs.existsSync(pngPath));
}
require(path.join(root,'assets/main.js'));
