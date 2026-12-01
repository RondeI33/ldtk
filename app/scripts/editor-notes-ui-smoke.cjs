'use strict';
const {app,Menu}=require('electron'),fs=require('node:fs'),os=require('node:os'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..'),tmp=fs.mkdtempSync(path.join(os.tmpdir(),'smartive-notes-')),output=path.join(root,'test-results/editor-notes');
fs.mkdirSync(output,{recursive:true});process.chdir(root);
app.setPath('userData',tmp);app.setAppPath(root);process.env.LDTK_SMARTIVE_CONTROL_DIR=path.join(tmp,'control');
app.commandLine.appendSwitch('no-sandbox');
if(process.platform==='linux'){app.commandLine.appendSwitch('use-gl','angle');app.commandLine.appendSwitch('use-angle','swiftshader');}
const passed=[],delay=ms=>new Promise(r=>setTimeout(r,ms));
let running=false;
const timeout=setTimeout(()=>{console.error('Notes smoke timed out');app.exit(1);},process.platform==='darwin'?300000:180000);
app.on('browser-window-created',(_,win)=>win.webContents.on('did-finish-load',()=>{
 if(running||!win.webContents.getURL().endsWith('/assets/app.html'))return;running=true;
 run(win).then(()=>{clearTimeout(timeout);app.exit(0);}).catch(async e=>{
  console.error(e.stack||e);fs.writeFileSync(path.join(output,'results.json'),JSON.stringify({status:'failed',passed,error:String(e.stack||e)},null,2));
  try{fs.writeFileSync(path.join(output,'failure.png'),(await win.webContents.capturePage()).toPNG());}catch(_){}
  clearTimeout(timeout);app.exit(1);
 });
}));
async function run(win){
 const ev=async code=>{
  const result=await win.webContents.executeJavaScript('(()=>{try{return {ok:true,value:('+code+')}}catch(e){return {ok:false,error:String(e.stack||e)}}})()',true);
  if(!result||!result.ok)throw Error(code+'\n'+String(result&&result.error));return result.value;
 };
 const until=async(code,message)=>{for(let i=0;i<320;i++){const value=await ev(code);if(value)return value;await delay(40);}throw Error(message);};
 const frame=(count=2)=>win.webContents.executeJavaScript('new Promise((resolve,reject)=>{const P=__ldtk.classes["dn.Process"];let n='+count+';const next=()=>{const t=setTimeout(()=>reject(Error("Editor frame timeout")),15000);P.callAtTheBeginningOfNextFrame(()=>P.callAtTheEndOfCurrentFrame(()=>{clearTimeout(t);if(--n>0)next();else resolve(true)}))};next()})',true);
 await until('!!(globalThis.__ldtk&&__ldtk.App.ME&&document.querySelector("#page"))','Renderer bootstrap unavailable');
 win.setSize(1600,1000);win.show();win.focus();win.webContents.focus();win.webContents.setBackgroundThrottling(false);Menu.setApplicationMenu(null);await delay(750);
 await win.webContents.executeJavaScript(fs.readFileSync(path.join(__dirname,'camera-preview-fixture.js'),'utf8'),true);
 const file=path.join(tmp,'notes.ldtk');
 await ev('cameraPreviewFixture.setup('+JSON.stringify(file)+')');
 const ed='cameraPreviewFixture.editor()',notes=()=>ev(ed+'.project.editorNotes.list('+ed+'.curWorldIid)');
 const point=selector=>until('(()=>{const e=document.querySelector('+JSON.stringify(selector)+');if(!e)return null;const r=e.getBoundingClientRect(),x=Math.round(r.left+r.width/2),y=Math.round(r.top+r.height/2);return r.width>0&&r.height>0&&e.contains(document.elementFromPoint(x,y))?{x,y}:null})()','Control not visible or covered: '+selector);
 const move=async p=>{win.webContents.sendInputEvent({type:'mouseMove',...p});await frame();};
 const click=async p=>{await move(p);win.webContents.sendInputEvent({type:'mouseDown',...p,button:'left',clickCount:1});await frame(1);win.webContents.sendInputEvent({type:'mouseUp',...p,button:'left',clickCount:1});await frame(2);};
 const clickSelector=async s=>click(await point(s));
 const command=async name=>{await ev('__ldtk.App.ME.executeAppCommand(__ldtk.enums.AppCommand.'+name+')');await frame();};
 const add=async(p,title,body)=>{
  await clickSelector('li.addEditorNote');
  await until('document.querySelector("li.addEditorNote").classList.contains("active")','Placement not armed');
  await click(p);
  await until('!!document.querySelector(".noteEditor .noteTitle")','Note editor did not open');
  await ev('(()=>{document.querySelector(".noteEditor .noteTitle").value='+JSON.stringify(title)+';document.querySelector(".noteEditor .noteBody").value='+JSON.stringify(body)+';return true})()');
  await clickSelector('.noteEditor .noteSave');await until('!document.querySelector(".noteEditor")','Note editor did not close');
  await frame();
 };
 const canvasPoint=()=>ev('(()=>{const r=document.getElementById("webgl").getBoundingClientRect();return {x:Math.round(r.left+r.width*.60),y:Math.round(r.top+r.height*.36)}})()');
 const pass=message=>{passed.push(message);console.log('PASS: '+message);};
 await frame();
 const before=await ev('JSON.stringify('+ed+'.get_curLevel().toJson(true,true))');
 await add(await canvasPoint(),'First note','Zażółć\n<literal>');
 let all=await notes();assert.equal(all.length,1);const id=all[0].iid;
 assert.equal(all[0].text,'Zażółć\n<literal>');assert.equal(await ev(ed+'.needSaving'),true);
 assert.equal(await ev('JSON.stringify('+ed+'.get_curLevel().toJson(true,true))'),before,'Placing note changed level data');
 const card='[data-note-iid="'+id+'"]';
 await clickSelector(card+' button[aria-label="Collapse note"]');assert.equal((await notes())[0].collapsed,true);
 await clickSelector(card+' button[aria-label="Expand note"]');assert.equal((await notes())[0].collapsed,false);
 await clickSelector(card+' button[aria-label="Edit note"]');
 await until('!!document.querySelector(".noteEditor .noteTitle")','Edit dialog unavailable');
 await ev('(()=>{document.querySelector(".noteEditor .noteTitle").value="Edited";document.querySelector(".noteEditor .noteBackgroundEnabled").click();return true})()');
 await clickSelector('.noteEditor .noteSave');await frame();assert.equal((await notes())[0].title,'Edited');assert.equal((await notes())[0].backgroundEnabled,false);
 pass('Native placement, title/text, collapse/expand and background edit; level data untouched');
 const from=await point(card+' .editor-note-title'),to={x:from.x+40,y:from.y+30},old=(await notes())[0];
 await move(from);win.webContents.sendInputEvent({type:'mouseDown',...from,button:'left',clickCount:1});await frame(1);
 win.webContents.sendInputEvent({type:'mouseMove',...to,modifiers:['leftButtonDown']});await frame();
 win.webContents.sendInputEvent({type:'mouseUp',...to,button:'left',clickCount:1});await frame();
 const moved=(await notes())[0];assert.notEqual(moved.x,old.x,'Drag did not change world position');
 await command('C_Undo');assert.deepEqual((await notes())[0],old);
 await command('C_Redo');assert.deepEqual((await notes())[0],moved);
 await clickSelector('li.showEditorNotes');assert.equal(await ev('getComputedStyle(document.getElementById("editorNotesOverlay")).display'),'none');
 await clickSelector('li.showEditorNotes');assert.equal((await notes()).length,1);
 pass('Native drag, note history and local visibility');
 await ev('(()=>{const e='+ed+';e.setWorldMode(true,true);e.camera.setWorldPos(-800,-600);e.camera.setZoom(0.8);e.camera.cancelAllAutoMovements();return true})()');await frame();
 await add(await canvasPoint(),'Outside levels','World coordinates');
 all=await notes();assert.equal(all.length,2);const outside=all.find(n=>n.title==='Outside levels');assert(outside.x<0&&outside.y<0,'Expected negative world coordinates');assert.equal(await ev(ed+'.worldMode'),true);
 pass('World View placement outside level boundaries');
 await ev('(()=>{const e='+ed+';window.notesSave=null;new __ldtk.classes["ui.ProjectSaver"](e,e.project,ok=>window.notesSave={ok});return true})()');
 await until('window.notesSave!==null','Native ProjectSaver did not finish');assert.equal(await ev('window.notesSave.ok'),true);
 const side=JSON.parse(fs.readFileSync(file+'-fork.json','utf8')),native=JSON.parse(fs.readFileSync(file,'utf8'));
 assert.equal(side.futureMetadata.keep.length,3);assert.equal(Object.keys(Object.values(side.editorNotes.worlds)[0].notes).length,2);
 assert(!JSON.stringify(native).includes('"editorNotes"'),'Notes leaked into native LDtk schema');
 await ev('(()=>{window.notesLoad=null;new __ldtk.classes["ui.ProjectLoader"]('+JSON.stringify(file)+',p=>{window.notesLoad={ok:true,notes:p.editorNotes.list(p.worlds[0].iid),native:p.toJson()}},e=>window.notesLoad={ok:false,error:String(e)},true);return true})()');
 await until('window.notesLoad!==null','Native ProjectLoader did not finish');assert.equal(await ev('window.notesLoad.ok'),true);
 assert.deepEqual((await ev('window.notesLoad.notes')).sort((a,b)=>a.iid.localeCompare(b.iid)),all.sort((a,b)=>a.iid.localeCompare(b.iid)));
 pass('Native ProjectSaver/ProjectLoader round trip, unknown metadata and native format isolation');
 fs.writeFileSync(path.join(output,'results.json'),JSON.stringify({status:'passed',passed,platform:process.platform},null,2));
}
require(path.join(root,'assets/main.js'));
