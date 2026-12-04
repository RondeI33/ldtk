'use strict';
const {app,Menu,clipboard}=require('electron'),fs=require('node:fs'),os=require('node:os'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..'),tmp=fs.mkdtempSync(path.join(os.tmpdir(),'smartive-notes-')),output=path.join(root,'test-results/editor-notes');
fs.mkdirSync(output,{recursive:true});process.chdir(root);
app.setPath('userData',tmp);app.setAppPath(root);process.env.LDTK_SMARTIVE_CONTROL_DIR=path.join(tmp,'control');
app.commandLine.appendSwitch('no-sandbox');
if(process.platform==='linux'){app.commandLine.appendSwitch('use-gl','angle');app.commandLine.appendSwitch('use-angle','swiftshader');}
const passed=[],delay=ms=>new Promise(r=>setTimeout(r,ms));
let running=false;
const timeout=setTimeout(()=>{console.error('Notes smoke timed out');app.exit(1);},process.platform==='darwin'?660000:360000);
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
 // Test the actual compiled Home page before opening a project.
 await until('!!document.querySelector("#page.home .footer .smartiveGames")','Smartive Games link missing on Home');
 await until('Array.from(document.querySelectorAll("#page.home .footer .studioLinks img")).length===4&&Array.from(document.querySelectorAll("#page.home .footer .studioLinks img")).every(i=>i.complete&&i.naturalWidth>0)','Local studio logo assets did not load');
 const brand=await ev('(()=>{const a=document.querySelector(".footer .studioLinks a"),b=document.querySelector(".footer .smartiveGames"),r=a.getBoundingClientRect(),s=b.getBoundingClientRect();return {deepnight:a.getAttribute("href"),smartive:b.getAttribute("href"),ordered:s.left>=r.right,aligned:Math.abs((s.top+s.bottom-r.top-r.bottom)/2)<2}})()');
 assert.equal(brand.deepnight,'https://deepnight.net');assert.equal(brand.smartive,'https://smartive.games/');assert(brand.ordered&&brand.aligned,'Studio links are not aligned side by side');
 const external=await ev('(()=>{const shell=require("electron").shell,old=shell.openExternal,calls=[];try{shell.openExternal=url=>{calls.push(url);return Promise.resolve()};document.querySelector(".footer .smartiveGames").click();return calls;}finally{shell.openExternal=old;}})()');
 assert.deepEqual(external,['https://smartive.games/'],'Home logo did not use the external browser handler');
 assert.equal(await ev('location.href.endsWith("/assets/app.html")'),true,'Home link navigated the editor');
 passed.push('Home: original local studio logos aligned; Smartive link uses Electron external browser');console.log('PASS: Home studio logo and external link');
 await win.webContents.executeJavaScript(fs.readFileSync(path.join(__dirname,'camera-preview-fixture.js'),'utf8'),true);
 const file=path.join(tmp,'notes.ldtk');
 await ev('cameraPreviewFixture.setup('+JSON.stringify(file)+')');
 const ed='cameraPreviewFixture.editor()',notes=()=>ev(ed+'.project.editorNotes.list('+ed+'.curWorldIid)');
 const point=async selector=>{
  try{
   return await until('(()=>{const e=document.querySelector('+JSON.stringify(selector)+');if(!e)return null;const r=e.getBoundingClientRect(),x=Math.round(r.left+r.width/2),y=Math.round(r.top+r.height/2);return r.width>0&&r.height>0&&e.contains(document.elementFromPoint(x,y))?{x,y}:null})()','Control not visible or covered: '+selector);
  }catch(error){
   const details=await ev('(()=>{const e=document.querySelector('+JSON.stringify(selector)+');if(!e)return {missing:true};const r=e.getBoundingClientRect(),hit=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2);return {rect:r.toJSON(),hit:hit?.outerHTML.slice(0,400),worldMode:'+ed+'.worldMode,panels:[...document.querySelectorAll(".worldPanel>.wrapper")].map(p=>({rect:p.getBoundingClientRect().toJSON(),display:getComputedStyle(p.parentElement).display})),toolbar:document.getElementById("editingOptions").getBoundingClientRect().toJSON()}})()');
   throw Error(error.message+' '+JSON.stringify(details));
  }
 };
 const move=async p=>{win.webContents.sendInputEvent({type:'mouseMove',...p});await frame();};
 const click=async p=>{await move(p);win.webContents.sendInputEvent({type:'mouseDown',...p,button:'left',clickCount:1});await frame(1);win.webContents.sendInputEvent({type:'mouseUp',...p,button:'left',clickCount:1});await frame(2);};
 const clickSelector=async s=>click(await point(s));
 const rightClick=async p=>{
  await move(p);win.webContents.sendInputEvent({type:'mouseDown',...p,button:'right',clickCount:1});await frame(1);
  win.webContents.sendInputEvent({type:'mouseUp',...p,button:'right',clickCount:1});await frame(2);
 };
 const menuAction=async action=>clickSelector('.editor-note-context-menu button[data-note-action="'+action+'"]');
 const menuVisible=()=>ev('!!document.querySelector(".editor-note-context-menu")');
 const primary=process.platform==='darwin'?'meta':'control',modifierKey=process.platform==='darwin'?'Meta':'Control';
 const key=async code=>{
  win.webContents.sendInputEvent({type:'keyDown',keyCode:modifierKey,modifiers:[primary]});await frame(1);
  win.webContents.sendInputEvent({type:'keyDown',keyCode:code,modifiers:[primary]});await frame(1);
  win.webContents.sendInputEvent({type:'keyUp',keyCode:code,modifiers:[primary]});
  win.webContents.sendInputEvent({type:'keyUp',keyCode:modifierKey});await frame(2);
 };
 const pastePoint=async(fx=.56,fy=.73)=>{
  const p=await ev('(()=>{const r=document.getElementById("webgl").getBoundingClientRect();return {x:Math.round(r.left+r.width*'+fx+'),y:Math.round(r.top+r.height*'+fy+')}})()');
  await move(p);
  await until('__ldtk.App.ME.lastKnownMouse.pageX==='+p.x+'&&__ldtk.App.ME.lastKnownMouse.pageY==='+p.y,'Native pointer position not delivered');
  return ev('(()=>{const m='+ed+'.getMouse();return {x:m.get_worldXf(),y:m.get_worldYf()}})()');
 };
 const command=async name=>{await ev('__ldtk.App.ME.executeAppCommand(__ldtk.enums.AppCommand.'+name+')');await frame();};
 const modeState=()=>ev('document.querySelector("li.addEditorNote").getAttribute("aria-pressed")==="true"');
 const setMode=async enabled=>{
  if(await modeState()!==enabled)await clickSelector('li.addEditorNote');
  assert.equal(await modeState(),enabled,'Existing add-note toggle did not switch Notes Mode');
 };
 const add=async(p,title,body)=>{
  await setMode(true);
  await until('document.querySelector("li.addEditorNote").classList.contains("active")','Notes Mode not armed');
  await click(p);
  await until('!!document.querySelector(".noteEditor .noteTitle")','Note editor did not open');
  await ev('(()=>{document.querySelector(".noteEditor .noteTitle").value='+JSON.stringify(title)+';document.querySelector(".noteEditor .noteBody").value='+JSON.stringify(body)+';return true})()');
  await clickSelector('.noteEditor .noteSave');await until('!document.querySelector(".noteEditor")','Note editor did not close');
  await frame();
 };
 const canvasPoint=()=>ev('(()=>{const r=document.getElementById("webgl").getBoundingClientRect();return {x:Math.round(r.left+r.width*.60),y:Math.round(r.top+r.height*.36)}})()');
 const pass=message=>{passed.push(message);console.log('PASS: '+message);};
 await frame();
 assert.equal(await modeState(),false,'New editor must start in ordinary map mode');
 const before=await ev('JSON.stringify('+ed+'.get_curLevel().toJson(true,true))');
 await add(await canvasPoint(),'First note','Zażółć\n<literal>');
 let all=await notes();assert.equal(all.length,1);const id=all[0].iid;
 assert.equal(all[0].text,'Zażółć\n<literal>');assert.equal(await ev(ed+'.needSaving'),true);
 assert.equal(await ev('JSON.stringify('+ed+'.get_curLevel().toJson(true,true))'),before,'Placing note changed level data');
 const card='[data-note-iid="'+id+'"]';
 assert.equal(await modeState(),true,'Mode must remain active after adding a note');
 const secondPos=await ev('(()=>{const r=document.getElementById("webgl").getBoundingClientRect();return {x:Math.round(r.left+r.width*.78),y:Math.round(r.top+r.height*.66)}})()');
 await add(secondPos,'Second note','No toggle needed');
 assert.equal((await notes()).length,2,'Cannot create consecutive notes in Notes Mode');
 await command('C_Undo');assert.equal((await notes()).length,1);
 assert.equal(await modeState(),true);
 const expandedBefore=(await notes())[0];
 await clickSelector(card+' button[aria-label="Collapse note"]');assert.equal((await notes())[0].collapsed,true);
 const compact=await ev('(()=>{const e=document.querySelector('+JSON.stringify(card)+'),r=e.getBoundingClientRect();return {width:r.width,height:r.height,buttons:[...e.querySelectorAll("button")].filter(b=>b.getBoundingClientRect().width>0).map(b=>b.getAttribute("aria-label")),titleVisible:e.querySelector(".editor-note-title").getBoundingClientRect().width>0}})()');
 assert(Math.abs(compact.width-24)<1&&Math.abs(compact.height-22)<1,'Collapsed note is not a compact screen-sized button');
 assert.deepEqual(compact.buttons,['Expand note']);assert.equal(compact.titleVisible,false);
 await clickSelector(card+' button[aria-label="Expand note"]');assert.deepEqual((await notes())[0],expandedBefore,'Expanded dimensions or content changed');
 await clickSelector(card+' button[aria-label="Edit note"]');
 await until('!!document.querySelector(".noteEditor .noteTitle")','Edit dialog unavailable');
 await ev('(()=>{document.querySelector(".noteEditor .noteTitle").value="Edited";const a=document.querySelector(".noteEditor .noteBackgroundOpacity");a.value="35";a.dispatchEvent(new Event("input",{bubbles:true}));return true})()');
 assert.equal(await ev('document.querySelector(".noteEditor .noteOpacityValue").textContent'),'35%');
 await clickSelector('.noteEditor .noteSave');await frame();assert.equal((await notes())[0].title,'Edited');assert.equal((await notes())[0].backgroundAlpha,.35);
 const fill=await ev('getComputedStyle(document.querySelector('+JSON.stringify(card)+')).backgroundColor');
 assert(/rgba\(255,\s*224,\s*138,\s*0\.35\)/.test(fill),'Background alpha not applied: '+fill);
 await clickSelector(card+' button[aria-label="Edit note"]');
 await until('!!document.querySelector(".noteEditor .noteTitle")','Edit dialog unavailable');
 assert.equal(await ev('document.querySelector(".noteEditor .noteBackgroundOpacity").value'),'35');
 await ev('(()=>{document.querySelector(".noteEditor .noteBackgroundEnabled").click();return true})()');
 assert.equal(await ev('document.querySelector(".noteEditor .noteBackgroundOpacity").disabled'),true);
 await clickSelector('.noteEditor .noteSave');await frame();assert.equal((await notes())[0].backgroundEnabled,false);assert.equal((await notes())[0].backgroundAlpha,.35);
 assert.equal(await ev('getComputedStyle(document.querySelector('+JSON.stringify(card)+')).backgroundColor'),'rgba(0, 0, 0, 0)');
 pass('Native placement, compact collapse, background alpha and transparent toggle; level data untouched');
 const from=await point(card+' .editor-note-title'),to={x:from.x+40,y:from.y+30},old=(await notes())[0];
 await move(from);win.webContents.sendInputEvent({type:'mouseDown',...from,button:'left',clickCount:1});await frame(1);
 win.webContents.sendInputEvent({type:'mouseMove',...to,modifiers:['leftButtonDown']});await frame();
 win.webContents.sendInputEvent({type:'mouseUp',...to,button:'left',clickCount:1});await frame();
 const moved=(await notes())[0];assert.notEqual(moved.x,old.x,'Drag did not change world position');
 await command('C_Undo');assert.deepEqual((await notes())[0],old);
 await command('C_Redo');assert.deepEqual((await notes())[0],moved);
 // Enter Single Layer Mode with an active note context. It must release
 // selection, block note actions and let pointer input reach the scene.
 await ev(ed+'.setSingleLayerMode(true)');await frame();
 assert.equal(await ev('getComputedStyle(document.querySelector('+JSON.stringify(card)+')).pointerEvents'),'none');
 assert.equal(await ev('document.querySelector('+JSON.stringify(card)+').classList.contains("selected")'),false);
 assert.equal(await ev('document.querySelector("li.addEditorNote").getAttribute("aria-disabled")'),'true');
 const lockedBefore=await notes();
 await ev('document.querySelector('+JSON.stringify(card+' button[aria-label="Collapse note"]')+').click()');
 await frame();assert.deepEqual(await notes(),lockedBefore);
 const clickThrough=await ev('(()=>{const r=document.querySelector('+JSON.stringify(card)+').getBoundingClientRect();return document.elementFromPoint(r.left+r.width/2,r.top+10)?.id})()');
 assert.equal(clickThrough,'webgl','Single Layer Mode note should not capture canvas clicks');
 await ev(ed+'.setSingleLayerMode(false)');await frame();
 assert.equal(await modeState(),false,'Single Layer Mode must exit Notes Mode');
 assert.equal(await ev('getComputedStyle(document.querySelector('+JSON.stringify(card)+')).pointerEvents'),'none');
 await setMode(true);
 assert.equal(await ev('getComputedStyle(document.querySelector('+JSON.stringify(card)+')).pointerEvents'),'auto');
 pass('Single Layer Mode blocks note selection/actions and restores normal canvas hit testing');
 await clickSelector('li.showEditorNotes');assert.equal(await ev('getComputedStyle(document.getElementById("editorNotesOverlay")).display'),'none');
 await clickSelector('li.showEditorNotes');assert.equal((await notes()).length,1);
 assert.equal(await modeState(),false,'Showing notes must not implicitly enter Notes Mode');
 await setMode(true);
 pass('Native drag, note history and local visibility');
 // Real OS clipboard, native keyboard and immediate world-coordinate paste.
 await clickSelector(card+' .editor-note-title');
 const original=(await notes())[0];
 const sceneBefore=await ev('JSON.stringify('+ed+'.get_curLevel().toJson(true,true))');
 await ev(ed+'.needSaving=false');await key('C');
 assert(clipboard.readText().includes('CEditorNote'),'Ctrl/Cmd+C did not write the OS clipboard');
 assert.equal((await notes()).length,1);assert.equal(await ev(ed+'.needSaving'),false,'Copy must not dirty the project');
 // Escape removes selection without modifying the level; clipboard type
 // rather than selected-note context must route the next paste.
 await command('C_Back');await frame();
 const expected=await pastePoint();await key('V');
 let copies=await notes();assert.equal(copies.length,2,'One keypress must create exactly one note');
 const pasted=copies.find(n=>n.iid!==id);
 assert(pasted);assert(Math.abs(pasted.x-expected.x)<.01&&Math.abs(pasted.y-expected.y)<.01,'Paste did not follow world cursor');
 assert.deepEqual({...pasted,iid:id,x:original.x,y:original.y},original);
 assert.equal(await ev('document.querySelector('+JSON.stringify('[data-note-iid="'+pasted.iid+'"]')+').classList.contains("selected")'),true);
 // Copy the just-pasted note, not the original, in the same window and
 // replace a stale external clipboard value. No blur/focus reset is allowed.
 await ev('(()=>{window.noteFocusChanges=0;window.addEventListener("blur",()=>window.noteFocusChanges++);return true})()');
 clipboard.writeText('repeated-copy-sentinel');await key('C');
 assert(clipboard.readText().includes('CEditorNote'),'Copy after first paste did not update clipboard');
 await key('V');copies=await notes();assert.equal(copies.length,3);assert.equal(new Set(copies.map(n=>n.iid)).size,3);
 // Model the lost Cmd+V key-up seen on macOS, with two distinct non-repeat
 // DOM keydowns and one true auto-repeat. The latter must not duplicate.
 const domV=async(repeat=false,up=false)=>{
  const opts={bubbles:true,cancelable:true,key:'v',code:'KeyV',keyCode:86,which:86,repeat,metaKey:!up&&process.platform==='darwin',ctrlKey:!up&&process.platform!=='darwin'};
  await ev('(()=>{const e=new KeyboardEvent('+JSON.stringify(up?'keyup':'keydown')+','+JSON.stringify(opts)+');Object.defineProperty(e,"keyCode",{value:86});Object.defineProperty(e,"which",{value:86});document.body.dispatchEvent(e);return true})()');
  await frame();
 };
 await domV();assert.equal((await notes()).length,4);
 await domV(true);assert.equal((await notes()).length,4,'Auto-repeat pasted more than once');
 await domV();assert.equal((await notes()).length,5,'Missing key-up blocked a new physical shortcut');
 await domV(false,true);
 assert.equal(await ev('window.noteFocusChanges'),0,'Regression unexpectedly changed window focus');
 await key('Z');assert.equal((await notes()).length,4);
 await key('Z');assert.equal((await notes()).length,3);
 await key('Z');assert.equal((await notes()).length,2);
 await key('Z');assert.deepEqual(await notes(),[original]);
 await key('Y');assert.equal((await notes()).length,2);
 await key('Z');assert.deepEqual(await notes(),[original]);
 // Select a collapsed note using its sole expand button, without expanding.
 await clickSelector(card+' button[aria-label="Collapse note"]');
 const cp=await point(card+' button[aria-label="Expand note"]');await move(cp);
 win.webContents.sendInputEvent({type:'keyDown',keyCode:'Shift',modifiers:['shift']});
 win.webContents.sendInputEvent({type:'mouseDown',...cp,button:'left',clickCount:1,modifiers:['shift']});await frame(1);
 win.webContents.sendInputEvent({type:'mouseUp',...cp,button:'left',clickCount:1,modifiers:['shift']});
 win.webContents.sendInputEvent({type:'keyUp',keyCode:'Shift'});await frame();
 assert.equal((await notes())[0].collapsed,true);assert.equal(await ev('document.querySelector('+JSON.stringify(card)+').classList.contains("selected")'),true);
 // A denied clipboard write must leave the selected source and history untouched.
 const beforeDeniedCut=await notes();
 await ev('(()=>{const c=__ldtk.App.ME.clipboard;window.savedNoteWriter=c.copyEditorNote;c.copyEditorNote=()=>false;return true})()');
 try{await key('X');assert.deepEqual(await notes(),beforeDeniedCut);}
 finally{await ev('(()=>{__ldtk.App.ME.clipboard.copyEditorNote=window.savedNoteWriter;delete window.savedNoteWriter;return true})()');}
 await key('X');assert.equal((await notes()).length,0,'Cut did not remove the selected note');
 await key('Z');assert.equal((await notes()).length,1);assert.equal((await notes())[0].collapsed,true);
 await key('Y');assert.equal((await notes()).length,0);
 await pastePoint(.63,.68);await key('V');
 const cutPaste=(await notes())[0];assert(cutPaste&&cutPaste.iid!==id&&cutPaste.collapsed);
 assert.equal(cutPaste.backgroundAlpha,original.backgroundAlpha);
 await key('Z');await key('Z');assert.equal((await notes())[0].iid,id);
 await clickSelector(card+' button[aria-label="Expand note"]');
 // Right-click the note itself, then paste at a separate map position.
 // Selecting a menu action moves the pointer, but placement must stay at
 // the saved right-click anchor. Context cut/undo use the same history.
 const menuBaseline=await notes();
 await rightClick(await point(card+' .editor-note-title'));
 assert(await menuVisible(),'Right-click expanded note did not open menu');
 await menuAction('copy');assert(clipboard.readText().includes('CEditorNote'));assert(!await menuVisible());
 const menuAnchor=await pastePoint(.72,.74);
 const mp=await ev('({x:__ldtk.App.ME.lastKnownMouse.pageX,y:__ldtk.App.ME.lastKnownMouse.pageY})');
 assert.equal(await ev('document.elementFromPoint('+mp.x+','+mp.y+')?.id'),'webgl','Paste menu test target is covered');
 // In the explicit note tool, secondary input belongs solely to notes.
 await rightClick({x:mp.x,y:mp.y});
 assert(await menuVisible(),'Map right-click did not offer note paste');
 await menuAction('paste');
 let menuCopies=await notes();assert.equal(menuCopies.length,2);
 const menuPasted=menuCopies.find(n=>n.iid!==id);
 assert(menuPasted&&Math.abs(menuPasted.x-menuAnchor.x)<.01&&Math.abs(menuPasted.y-menuAnchor.y)<.01,'Context paste moved to menu button instead of click position');
 assert.deepEqual({...menuPasted,iid:id,x:menuBaseline[0].x,y:menuBaseline[0].y},menuBaseline[0]);
 await key('Z');assert.deepEqual(await notes(),menuBaseline);
 await clickSelector(card+' button[aria-label="Collapse note"]');
 await rightClick(await point(card+' button[aria-label="Expand note"]'));
 assert(await menuVisible(),'Collapsed note did not offer context actions');
 await menuAction('cut');assert.equal((await notes()).length,0);
 await rightClick({x:mp.x,y:mp.y});await menuAction('paste');
 assert((await notes())[0].collapsed,'Cut/paste lost collapsed state');
 await key('Z');await key('Z');assert.equal((await notes())[0].iid,id);
 await clickSelector(card+' button[aria-label="Expand note"]');
 await rightClick(await point(card+' .editor-note-title'));assert(await menuVisible());
 await command('C_Back');assert(!await menuVisible(),'Escape did not dismiss note menu');
 assert.deepEqual(await notes(),menuBaseline);
 pass('Right-click copy/cut/paste for expanded and collapsed notes, fixed anchor and history');
 // Reject note paste in Single Layer Mode, under side panels, and from
 // ordinary clipboard text. Native clipboard text editing stays native.
 const clip=clipboard.readText(),baseline=await notes();
 await ev(ed+'.setSingleLayerMode(true)');await frame();await pastePoint();await key('V');assert.deepEqual(await notes(),baseline);
 await ev(ed+'.setSingleLayerMode(false)');await frame();
 await setMode(true);
 await move(await point('li.showEditorNotes'));await key('V');assert.deepEqual(await notes(),baseline);
 clipboard.writeText('ordinary text');await pastePoint();await key('V');assert.deepEqual(await notes(),baseline);
 const invalid=clip.split('\n----\n');invalid[2]=JSON.stringify({format:99,note:{}});
 clipboard.writeText(invalid.join('\n----\n'));await key('V');assert.deepEqual(await notes(),baseline,'Malformed note payload changed map');
 await clickSelector(card+' button[aria-label="Edit note"]');
 await until('!!document.querySelector(".noteEditor .noteTitle")','Text edit dialog unavailable');
 // Keep the actual Cmd/Ctrl shortcuts: no direct webContents.copy/cut/paste
 // test substitution. Native edit commands cross the renderer/main boundary
 // on macOS, so wait for their observable result, not a fixed frame count.
 const textRoundTrip=async(selector)=>{
  const quoted=JSON.stringify(selector);
  const originalText=await ev('(()=>{const e=document.querySelector('+quoted+');e.focus();e.select();return e.value})()');
  await until('(()=>{const e=document.querySelector('+quoted+');return document.activeElement===e&&e.selectionStart===0&&e.selectionEnd===e.value.length})()','Text field did not acquire full selection: '+selector);
  clipboard.writeText('native-text-clipboard-sentinel');
  await key('C');
  try{await until('require("electron").clipboard.readText()==='+JSON.stringify(originalText),'Text field copy did not remain native: '+selector);}
  catch(error){throw Error(error.message+'; clipboard='+JSON.stringify(clipboard.readText())+'; selection='+JSON.stringify(await ev('(()=>{const e=document.querySelector('+quoted+');return {active:document.activeElement===e,start:e.selectionStart,end:e.selectionEnd,value:e.value}})()')));}
  assert.equal(clipboard.readText(),originalText);
  await key('X');await until('document.querySelector('+quoted+').value===""','Native cut did not clear field: '+selector);
  assert.equal(clipboard.readText(),originalText);
  await key('V');await until('document.querySelector('+quoted+').value==='+JSON.stringify(originalText),'Native paste did not restore field: '+selector);
  assert.deepEqual(await notes(),baseline,'Text clipboard modified world notes');
 };
 await textRoundTrip(".noteEditor .noteTitle");
 await textRoundTrip(".noteEditor .noteBody");
 await clickSelector('.noteEditor button.cancel');await frame();assert.deepEqual(await notes(),baseline);
 clipboard.writeText(clip);
 assert.equal(await ev('JSON.stringify('+ed+'.get_curLevel().toJson(true,true))'),sceneBefore,'Note clipboard modified scene data');
 pass('Native copy/cut/paste, one-key transactions, collapsed selection, OS text clipboard and restrictions');
 // Leave a note payload in the OS clipboard. Toggle the existing button
 // off and verify even clicks over a visible note are native scene input.
 const noteScreen=await point(card+' .editor-note-title');
 await setMode(false);
 assert.equal(await ev('getComputedStyle(document.querySelector('+JSON.stringify(card)+')).pointerEvents'),'none');
 assert.equal(await ev('document.elementFromPoint('+noteScreen.x+','+noteScreen.y+')?.id'),'webgl','Inactive note intercepts canvas input');
 await rightClick({x:mp.x,y:mp.y});assert(!await menuVisible(),'Notes Mode OFF intercepted the scene eraser');
 await pastePoint();await key('V');assert.deepEqual(await notes(),baseline,'Notes Mode OFF pasted a note');
 assert(clipboard.readText().includes('CEditorNote'),'Leaving mode cleared the clipboard');
 await setMode(true);
 await clickSelector(card+' .editor-note-title');
 assert.equal(await ev('document.querySelector('+JSON.stringify(card)+').classList.contains("selected")'),true,'Re-entering Notes Mode did not restore selection');
 pass('Mode OFF passes pointer input through visible notes, disables note paste and preserves clipboard');
 assert.equal(await ev('document.querySelector("li.showEditorNotesInWorld").getAttribute("aria-pressed")'),'false');
 await ev('(()=>{const e='+ed+';e.setWorldMode(true,true);e.camera.setWorldPos(-800,-600);e.camera.setZoom(0.8);e.camera.cancelAllAutoMovements();return true})()');await frame();
 assert.equal(await ev('getComputedStyle(document.getElementById("editorNotesOverlay")).display'),'none','World notes should be hidden by default');
 assert.equal(await ev('document.querySelector("li.addEditorNote").getAttribute("aria-disabled")'),'true');
 await ev(ed+'.setWorldMode(false,true)');await frame(3);
 assert.notEqual(await ev('getComputedStyle(document.getElementById("editorNotesOverlay")).display'),'none','Notes should return in Level View');
 // Exercise the wheel-transition race without waiting for an old panel's
 // animation or next update. Every new World View must own one active panel.
 await ev('(()=>{const e='+ed+';for(let i=0;i<5;i++){e.setWorldMode(true,true);e.setWorldMode(false,true);}e.setWorldMode(true,true);e.camera.setWorldPos(-800,-600);e.camera.setZoom(0.8);e.camera.cancelAllAutoMovements();return true})()');await frame(3);
 assert.equal(await ev(ed+'.worldMode'),true,'Rapid re-entry closed the new World View');
 const panels=await ev('([...document.querySelectorAll(".worldPanel")].filter(p=>getComputedStyle(p).display!=="none").length)');
 assert.equal(panels,1,'Expected one visible WorldPanel after rapid transitions');
 const toolbarClear=await ev('(()=>{const t=document.getElementById("editingOptions").getBoundingClientRect();const p=[...document.querySelectorAll(".worldPanel>.wrapper")].find(p=>getComputedStyle(p.parentElement).display!=="none");return !!p&&t.left>=p.getBoundingClientRect().right-1})()');
 assert(toolbarClear,'World toolbar is under the active panel');
 await clickSelector('li.showEditorNotesInWorld');assert.equal(await ev('document.querySelector("li.showEditorNotesInWorld").getAttribute("aria-pressed")'),'true');
 assert.notEqual(await ev('getComputedStyle(document.getElementById("editorNotesOverlay")).display'),'none');
 await clickSelector('li.showEditorNotes');assert.equal(await ev('getComputedStyle(document.getElementById("editorNotesOverlay")).display'),'none');
 await clickSelector('li.showEditorNotes');assert.notEqual(await ev('getComputedStyle(document.getElementById("editorNotesOverlay")).display'),'none');
 pass('World View hides notes by default, Level View restores them and opt-in respects the global toggle');
 await add(await canvasPoint(),'Outside levels','World coordinates');
 all=await notes();assert.equal(all.length,2);const outside=all.find(n=>n.title==='Outside levels');assert(outside.x<0&&outside.y<0,'Expected negative world coordinates');assert.equal(await ev(ed+'.worldMode'),true);
 pass('World View placement outside level boundaries');
 const worldBefore=await notes();
 await pastePoint(.72,.72);await key('V');assert.equal((await notes()).length,3,'Notes should paste in opted-in World View');
 await key('Z');assert.deepEqual(await notes(),worldBefore);
 all=await notes();
 await ev('(()=>{const e='+ed+';window.notesSave=null;new __ldtk.classes["ui.ProjectSaver"](e,e.project,ok=>window.notesSave={ok});return true})()');
 await until('window.notesSave!==null','Native ProjectSaver did not finish');assert.equal(await ev('window.notesSave.ok'),true);
 const side=JSON.parse(fs.readFileSync(file+'-fork.json','utf8')),native=JSON.parse(fs.readFileSync(file,'utf8'));
 assert.equal(side.futureMetadata.keep.length,3);assert.equal(Object.keys(Object.values(side.editorNotes.worlds)[0].notes).length,2);
 assert(!JSON.stringify(native).includes('"editorNotes"'),'Notes leaked into native LDtk schema');
 await ev('(()=>{window.notesLoad=null;new __ldtk.classes["ui.ProjectLoader"]('+JSON.stringify(file)+',p=>{window.notesLoad={ok:true,notes:p.editorNotes.list(p.worlds[0].iid),native:p.toJson()}},e=>window.notesLoad={ok:false,error:String(e)},true);return true})()');
 await until('window.notesLoad!==null','Native ProjectLoader did not finish');assert.equal(await ev('window.notesLoad.ok'),true);
 assert.deepEqual((await ev('window.notesLoad.notes')).sort((a,b)=>a.iid.localeCompare(b.iid)),all.sort((a,b)=>a.iid.localeCompare(b.iid)));
 pass('Native ProjectSaver/ProjectLoader round trip, unknown metadata and native format isolation');
 // A fresh project uses different world and definition IDs. The OS payload
 // still works because note data is independent of native project definitions.
 const second=path.join(tmp,'notes-other.ldtk');
 await ev('cameraPreviewFixture.setup('+JSON.stringify(second)+')');await frame(3);
 assert.equal((await notes()).length,0);
 assert.equal(await modeState(),false,'Mode leaked to another project');
 await setMode(true);
 await pastePoint();await key('V');
 const cross=(await notes())[0];assert(cross&&cross.iid!==id&&cross.collapsed);
 assert.equal(cross.text,original.text);assert.equal(cross.backgroundAlpha,original.backgroundAlpha);
 pass('Cross-project note paste with a fresh IID');
 // Seed a large mixed collection through the real store. This is the last
 // fixture so the synthetic data cannot interfere with other history tests.
 await setMode(false);
 assert.equal(await ev('(()=>{const e='+ed+',s=e.project.editorNotes,world=e.curWorldIid,rows={};for(let i=0;i<250;i++){rows["bulk-"+i]={x:(i%20)*95,y:Math.floor(i/20)*65,width:160+i%40,height:80+i%30,title:"Bulk "+i,text:"Note content "+i,collapsed:i%3===0,backgroundEnabled:i%4!==0,backgroundColor:i%2?"#FFE08A":"#80CAFF",backgroundAlpha:(i%11)/10};}const ok=s.load(true,{version:1,worlds:{[world]:{notes:rows},"other-test-world":{notes:{"other-note":rows["bulk-0"]}}}});e.needSaving=false;return ok})()'),true);
 const overlayCount=()=>ev('document.querySelectorAll("#editorNotesOverlay .editor-note").length');
 const visibility=()=>ev('(()=>{const b=document.querySelector("li.showEditorNotes"),o=document.getElementById("editorNotesOverlay"),slash=b.querySelector(".noteVisibilitySlash");return {pressed:b.getAttribute("aria-pressed"),active:b.classList.contains("active"),hidden:getComputedStyle(o).display==="none",crossed:getComputedStyle(slash).display!=="none"}})()');
 await until('document.querySelectorAll("#editorNotesOverlay .editor-note").length===250','Bulk notes were not rendered');
 const snapshot=await ev('JSON.stringify('+ed+'.project.editorNotes.snapshot())');
 const revision=await ev(ed+'.project.editorNotes.revision()');
 const sceneSnapshot=await ev('JSON.stringify('+ed+'.get_curLevel().toJson(true,true))');
 assert.deepEqual(await visibility(),{pressed:'true',active:true,hidden:false,crossed:false});
 for(let i=0;i<3;i++){
  await clickSelector('li.showEditorNotes');
  assert.deepEqual(await visibility(),{pressed:'false',active:false,hidden:true,crossed:true},'Hide all notes must update the overlay and icon together');
  assert.equal(await modeState(),false);
  assert.equal(await overlayCount(),250,'Hiding should retain cached note cards');
  assert.equal(await ev('JSON.stringify('+ed+'.project.editorNotes.snapshot())'),snapshot);
  await clickSelector('li.showEditorNotes');
  assert.deepEqual(await visibility(),{pressed:'true',active:true,hidden:false,crossed:false},'Show all notes must update the overlay and icon together');
  assert.equal(await overlayCount(),250);
  assert.equal(await modeState(),false);
  assert.equal(await ev('JSON.stringify('+ed+'.project.editorNotes.snapshot())'),snapshot);
  assert.equal(await ev(ed+'.project.editorNotes.revision()'),revision);
  assert.equal(await ev(ed+'.needSaving'),false,'Visibility must not dirty the project');
  assert.equal(await ev('JSON.stringify('+ed+'.get_curLevel().toJson(true,true))'),sceneSnapshot);
 }
 pass('One-click global visibility: 250 mixed notes, three cycles, matching visual state, unchanged multi-world data and no project edits');
 fs.writeFileSync(path.join(output,'results.json'),JSON.stringify({status:'passed',passed,platform:process.platform},null,2));
}
require(path.join(root,'assets/main.js'));
