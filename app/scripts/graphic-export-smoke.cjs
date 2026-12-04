'use strict';
const {app, nativeImage, ipcMain} = require('electron');
const fs = require('node:fs'), os = require('node:os'), path = require('node:path');
const assert = require('node:assert/strict');
const root = path.resolve(__dirname, '..');
const work = fs.mkdtempSync(path.join(os.tmpdir(), 'ldtk-graphic-export-'));
const file = path.join(work, 'Map.ldtk');
const report = path.join(root,'test-results','graphic-export');
fs.mkdirSync(report,{recursive:true});
function dumpDiagnostics() {
  const files = [];
  function walk(dir, relative='') {
    for(const entry of fs.readdirSync(dir,{withFileTypes:true})) {
      if(entry.name==='user') continue;
      const name=path.join(relative,entry.name), full=path.join(dir,entry.name);
      if(entry.isDirectory()) walk(full,name);
      else files.push({name,bytes:fs.statSync(full).size});
    }
  }
  walk(work);
  let project=null;
  if(fs.existsSync(file)) {
    const p=JSON.parse(fs.readFileSync(file,'utf8'));
    project={mode:p.imageExportMode,pattern:p.pngFilePattern,levels:p.levels.map(l=>({identifier:l.identifier,auto:l.useAutoIdentifier,width:l.pxWid,height:l.pxHei}))};
  }
  const diagnostics={files,project};
  console.log('Graphic export diagnostics: '+JSON.stringify(diagnostics));
  fs.writeFileSync(path.join(report,'diagnostics.json'),JSON.stringify(diagnostics,null,2));
  fs.cpSync(work,path.join(report,'fixture'),{recursive:true,filter:src=>src!==path.join(work,'user')});
}
function readPng(filename) {
  assert(fs.existsSync(filename),'Missing expected PNG: '+filename);
  const bytes=fs.readFileSync(filename);
  assert(bytes.length>24,'PNG is empty: '+filename);
  assert.equal(bytes.subarray(0,8).toString('hex'),'89504e470d0a1a0a','Invalid PNG signature: '+filename);
  assert.equal(bytes.readUInt32BE(16),640,'Unexpected PNG width: '+filename);
  assert.equal(bytes.readUInt32BE(20),384,'Unexpected PNG height: '+filename);
  const image=nativeImage.createFromBuffer(bytes);
  assert(!image.isEmpty(),'Electron could not decode PNG: '+filename);
  return image;
}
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
      try {dumpDiagnostics();} catch(err) {console.error('Could not collect diagnostics:',err);}
      app.exit(1);
    });
  });
});
function pixel(img,x,y) {
  const size=img.getSize(), data=img.toBitmap(), i=(y*size.width+x)*4;
  return Array.from(data.subarray(i,i+4));
}
async function test(win) {
  const ev = async code => {
    try {return await win.webContents.executeJavaScript(code,true);}
    catch(error) {throw Error('Renderer command failed: '+code.slice(0,240)+'\n'+String(error.stack||error));}
  };
  // Haxe enum values contain runtime methods and cannot cross Electron's
  // structured-clone IPC boundary. Mutations must return a plain primitive.
  const setPngMode=async mode=>{
    const command='(()=>{const p=projectCompatibilityFixture.editor().project;const value=__ldtk.enums["ldtk.ImageExportMode"]['+JSON.stringify(mode)+'];p.pngFilePattern=null;p.imageExportMode=value;return p.getImageExportMode()===value;})()';
    assert.equal(await ev(command),true,'Could not set PNG mode: '+mode);
  };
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
  const info=await ev('(()=>{const p=projectCompatibilityFixture.editor().project,E=__ldtk.enums;for(let i=0;i<p.worlds[0].levels.length;i++){const level=p.worlds[0].levels[i];level.useAutoIdentifier=false;level.set_identifier(i===0?"Room_A":"Room_B");} const ed=p.defs.entities[0];ed.color=0xff2020;ed.fillOpacity=1;ed.hollow=false;ed.showName=false;const td=p.defs.createTilesetDef();td.tileGridSize=16;td.importAtlasImage("atlas.png");if(!td.isAtlasLoaded())throw Error("Fixture atlas not loaded");const layer=p.defs.createLayerDef(E["ldtk.LayerType"].Tiles,"Geometry");layer.gridSize=16;layer.tilesetDefUid=td.uid;p.tidy();const l=p.worlds[0].levels[0];l.getLayerInstance(layer.uid).addGridTile(2,2,0,0,false,false);p.exportLevelBg=true;p.backupOnSave=false;p.pngFilePattern=null;p.imageExportMode=E["ldtk.ImageExportMode"].OneImagePerLevel;return {level:l.identifier,entities:p.defs.layers.find(d=>d.identifier==="Objects").uid,geometry:layer.uid};})()');
  assert.equal(info.level,'Room_A','Fixture must use a stable explicit level identifier');
  const pngPath=path.join(work,'Map','png','Room_A.png');
  const svgPath=path.join(work,'Map','svg','Room_A.svg');
  await save();
  const projectJson=JSON.parse(fs.readFileSync(file,'utf8'));
  assert.equal(projectJson.imageExportMode,'OneImagePerLevel','PNG mode did not survive saving');
  assert.equal(projectJson.levels[0].identifier,'Room_A','Level name changed during save');
  assert.equal(projectJson.levels[0].useAutoIdentifier,false);
  const baseline=readPng(pngPath);
  assert.deepEqual(baseline.getSize(),{width:640,height:384});
  const geo=pixel(baseline,35,35), empty=pixel(baseline,128,135);
  assert(geo[1]>geo[2] && geo[1]>geo[0] && geo[3]===255,'Imported tile missing: '+JSON.stringify(geo));
  console.log('PASS: baseline PNG has correct name, dimensions and tile geometry');
  assert(!fs.existsSync(svgPath),'SVG should be opt-in');
  await ev('(()=>{const p=projectCompatibilityFixture.editor().project;p.forkConfig.set_exportEntities(true);p.forkConfig.set_exportSvg(true);return true;})()');
  await save();
  assert(!fs.existsSync(svgPath),'Legacy SVG flag must not generate a file on save');
  fs.mkdirSync(path.dirname(svgPath),{recursive:true});
  // Directly invoke the same manual exporter used by the native UI buttons.
  const manual=async(destination,asSvg,wholeWorld=false,divisor=1)=>{
    const code='(()=>{const p=projectCompatibilityFixture.editor().project,w=p.worlds[0];__ldtk.classes["exporter.GraphicExport"].write(p,w,'+(wholeWorld?'null':'w.levels[0]')+','+JSON.stringify(destination)+','+asSvg+',p.forkConfig.get_exportEntities(),p.exportLevelBg,'+divisor+');return true;})()';
    assert.equal(await ev(code),true);
  };
  await manual(svgPath,true);
  const image=readPng(pngPath);
  assert.deepEqual(pixel(image,35,35),geo,'Geometry changed');
  const entity=pixel(image,128,135);
  assert.notDeepEqual(entity,empty,'Entity did not reach composite PNG');
  assert(entity[3]===255,'Entity should be opaque');
  console.log('PASS: entity and geometry in composite PNG');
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
  console.log('PASS: standalone SVG contains decodable geometry and entity layers');
  const config=JSON.parse(fs.readFileSync(file+'-fork.json','utf8'));
  assert.deepEqual(config.graphicExport,{includeEntities:true,svg:true});
  assert(!fs.readFileSync(file,'utf8').includes('"graphicExport"'));
  // Check persistence using the actual project loader.
  await call('beginOpen',file);await until('projectCompatibilityFixture.loadDone');
  assert.equal(await ev('projectCompatibilityFixture.loadError'),null);
  assert(await ev('projectCompatibilityFixture.editor().project.forkConfig.get_exportEntities() && projectCompatibilityFixture.editor().project.forkConfig.get_exportSvg()'));
  console.log('PASS: export settings persist after reopening');
  await setPngMode('LayersAndLevels');
  await save();
  const layerFile=path.join(work,'Map','png','Room_A__Objects.png');
  assert(fs.existsSync(layerFile),'Entity layer PNG missing');
  assert.deepEqual(pixel(readPng(layerFile),128,135),entity);
  assert.deepEqual(pixel(readPng(pngPath),128,135),entity);
  console.log('PASS: entity layer PNG and merged PNG agree');
  assert.equal(await ev("projectCompatibilityFixture.editor().project.forkConfig.set_exportEntities(false)"),false);
  await save();
  assert(!fs.existsSync(layerFile),'Stale entity PNG remained');
  assert.deepEqual(pixel(readPng(pngPath),128,135),empty);
  assert(fs.readFileSync(svgPath,'utf8').includes('<g id="layer-'+info.entities+'">'),'Save unexpectedly rewrote the manual SVG');
  await manual(svgPath,true);
  assert(!fs.readFileSync(svgPath,'utf8').includes('<g id="layer-'+info.entities+'">'));
  console.log('PASS: turning Entities off removes stale layer PNG and excludes entities from PNG/SVG');
  // SVG-only export is independent of PNG mode, including with Entities enabled.
  await setPngMode('None');
  assert.equal(await ev("projectCompatibilityFixture.editor().project.forkConfig.set_exportEntities(true)"),true);
  const beforeSvg=fs.readFileSync(svgPath,'utf8');
  await save();
  assert.equal(JSON.parse(fs.readFileSync(file,'utf8')).imageExportMode,'None');
  assert.equal(fs.readFileSync(svgPath,'utf8'),beforeSvg,'Project save must not overwrite manual SVG');
  await manual(svgPath,true);
  assert(fs.existsSync(svgPath),'Manual SVG-only mode did not generate SVG');
  assert(!fs.existsSync(pngPath) && !fs.existsSync(layerFile),'PNG files remained in SVG-only mode');
  const svgOnly=fs.readFileSync(svgPath,'utf8');
  for(const uid of [info.geometry,info.entities]){
    const group=svgOnly.match(new RegExp('<g id="layer-'+uid+'">[\\s\\S]*?data:image/png;base64,([^"]+)'));
    assert(group,'SVG-only mode missing layer '+uid);
    const decoded=nativeImage.createFromBuffer(Buffer.from(group[1],'base64'));
    assert.deepEqual(decoded.getSize(),{width:640,height:384});
    const point=uid===info.geometry?[35,35]:[128,135];
    assert.deepEqual(pixel(decoded,...point),uid===info.geometry?geo:entity);
  }
  console.log('PASS: SVG-only export with Entities and geometry, without PNG files');

  // Use real panel buttons, intercept only the system save dialog so CI can select
  // a filename without human interaction. Change level positions without saving.
  const beforeProject=fs.readFileSync(file,'utf8');
  const beforeSidecar=fs.readFileSync(file+'-fork.json','utf8');
  const bounds=await ev('(()=>{const p=projectCompatibilityFixture.editor().project,w=p.worlds[0];w.worldLayout=__ldtk.enums["ldtk.WorldLayout"].Free;w.levels[0].worldX=-320;w.levels[0].worldY=224;w.levels[1].worldX=480;w.levels[1].worldY=-96;return {a:w.levels[0].uid,b:w.levels[1].uid};})()');
  let chosen=null, requests=[];
  ipcMain.removeHandler('saveAsDialog');
  ipcMain.handle('saveAsDialog',(_event,options)=>{requests.push(options);return chosen;});
  await ev('(()=>{new __ldtk.classes["ui.modal.panel.EditProject"]();return true;})()');
  await until('!!document.querySelector(".exportGraphicPng") && !!document.querySelector(".exportGraphicSvg")');
  assert.equal(await ev('document.querySelector("#exportEntities").checked'),true,'Manual panel did not restore entity export setting');
  const clickExport=async(svg,scope,scale,filename)=>{
    chosen=filename;
    const before=requests.length;
    const code='(()=>{document.querySelector("#graphicExportScope").value='+JSON.stringify(scope)+';document.querySelector("#graphicExportScale").value='+JSON.stringify(String(scale))+';document.querySelector("'+(svg?'.exportGraphicSvg':'.exportGraphicPng')+'").click();return true;})()';
    await ev(code);
    for(let i=0;i<500 && !fs.existsSync(filename);i++) await delay(40);
    assert(fs.existsSync(filename),'Manual button did not write '+filename);
    assert.equal(requests.length,before+1,'Expected one native file save dialog');
    assert(requests.at(-1).filters[0].extensions.includes(svg?'svg':'png'),'Incorrect file dialog extension');
    await until('!__ldtk.classes["ui.modal.Progress"].hasAny()');
  };
  const manualLevel=path.join(work,'manual-level.png');
  await clickExport(false,'level',1,manualLevel);
  assert.deepEqual(pixel(readPng(manualLevel),128,135),entity);
  const worldPng=path.join(work,'manual-world.png');
  await clickExport(false,'world',1,worldPng);
  const whole=nativeImage.createFromPath(worldPng);
  assert.deepEqual(whole.getSize(),{width:1440,height:704});
  assert.deepEqual(pixel(whole,35,355),geo,'World PNG lost first level geometry');
  assert.deepEqual(pixel(whole,128,455),entity,'World PNG lost first level entity');
  assert.deepEqual(pixel(whole,992,135),entity,'World PNG lost second level entity');
  assert.equal(pixel(whole,700,200)[3],0,'Gap between levels should be transparent');
  const small=path.join(work,'manual-world-half.png');
  await clickExport(false,'world',2,small);
  const half=nativeImage.createFromPath(small);
  assert.deepEqual(half.getSize(),{width:720,height:352});
  assert.deepEqual(pixel(half,18,178),geo,'Downscaled world lost geometry');
  assert.deepEqual(pixel(half,64,228),entity,'Downscaled world lost entity');
  const worldSvg=path.join(work,'manual-world.svg');
  await clickExport(true,'world',1,worldSvg);
  const doc=fs.readFileSync(worldSvg,'utf8');
  assert(doc.includes('viewBox="0 0 1440 704"'));
  for(const [uid,x,y] of [[bounds.a,0,320],[bounds.b,800,0]]) {
    assert(doc.includes('<g id="level-'+uid+'">'),'World SVG level missing: '+uid);
    const group=doc.match(new RegExp('<g id="level-'+uid+'-layer-'+info.entities+'"><title>[^<]*</title><image x="'+x+'" y="'+y+'" width="640" height="384" xlink:href="data:image/png;base64,([^"]+)'));
    assert(group,'World SVG entity coordinates or layer missing: '+uid);
    const decoded=nativeImage.createFromBuffer(Buffer.from(group[1],'base64'));
    assert.deepEqual(pixel(decoded,uid===bounds.a?128:192,135),entity);
  }
  assert.equal(fs.readFileSync(file,'utf8'),beforeProject,'Manual export changed the project file');
  assert.equal(fs.readFileSync(file+'-fork.json','utf8'),beforeSidecar,'Manual export saved the sidecar');
  console.log('PASS: native PNG/SVG buttons, level/world scope, unsaved offsets, transparent gaps, scaled PNG and grouped SVG');
}
require(path.join(root,'assets/main.js'));
