'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {createStore,newNote,validSection,projectPoint,worldPoint,cardScale,cardGeometry,backgroundStyle,encodeClipboardNote,validateClipboardNote,pastedNote}=require('../assets/js/editor-notes.cjs');
test('world notes create, update, collapse, remove and round-trip without leaking between worlds',()=>{
 const s=createStore();assert(s.load(false,null));
 const n=newNote('note-1',-160,240);n.text='Zażółć\n<literal>';
 assert(s.commit('world-a',n.iid,n));assert.equal(s.list('world-b').length,0);
 const updated={...n,collapsed:true,width:340,height:190,backgroundEnabled:false,backgroundColor:'#123456',backgroundAlpha:0.35};
 assert(s.commit('world-a',n.iid,updated));assert.deepEqual(s.get('world-a',n.iid),updated);
 assert(s.undo('world-a'));assert.deepEqual(s.get('world-a',n.iid),n);
 assert(s.redo('world-a'));assert(s.commit('world-a',n.iid,null));assert(s.undo('world-a'));
 const saved=s.exportSection(false,null);assert(validSection(saved.value));
 const restored=createStore();assert(restored.load(saved.present,saved.value));assert.deepEqual(restored.list('world-a'),[updated]);
 assert(restored.removeWorld('world-a'));assert.equal(restored.list('world-a').length,0);
});
test('unknown metadata and malformed or future formats survive saves',()=>{
 const s=createStore(),n=newNote('n',1,2),{iid,...fields}=n;
 const section={version:1,future:{a:42},worlds:{w:{extra:9,notes:{n:{...fields,unknown:'keep'}}}}};
 assert(s.load(true,section));assert(s.commit('w','n',{...n,title:'Updated'}));
 const result=s.exportSection(true,section).value;assert.equal(result.future.a,42);assert.equal(result.worlds.w.extra,9);assert.equal(result.worlds.w.notes.n.unknown,'keep');
 assert(s.commit('w','n',null));assert.deepEqual(s.exportSection(true,section).value.worlds.w.notes,{});
 for(const bad of [{version:8,worlds:{}},{version:1,worlds:{w:{notes:{n:{x:1}}}}},null]){
  assert.equal(s.load(true,bad),false);assert.equal(s.commit('w','n',n),false);assert.deepEqual(s.exportSection(true,bad).value,bad);
 }
});
test('no-op preserves redo and snapshots carry staged changes',()=>{
 const s=createStore();s.load(false,null);const n=newNote('n',10,20);s.commit('w','n',n);s.commit('w','n',{...n,x:30});s.undo('w');
 assert.equal(s.commit('w','n',n),false);assert(s.redo('w'));assert.equal(s.get('w','n').x,30);
 const c=createStore();c.restore(s.snapshot());assert(c.isDirty());assert.equal(c.get('w','n').x,30);
 s.markSaved();assert.equal(s.isDirty(),false);assert(c.isDirty());
});
test('world projection round-trips at negative coordinates and HiDPI zoom',()=>{
 for(const ratio of [1,2,3])for(const zoom of [.03,.5,1,6,32]){
  const view={originX:271,originY:-19,zoom,ratio,scale:1};
  const p=projectPoint(view,-41.25,92.75),w=worldPoint(view,p.x,p.y);
  assert(Math.abs(w.x+41.25)<1e-8);assert(Math.abs(w.y-92.75)<1e-8);
  assert(cardScale(view)>=.65&&cardScale(view)<=2.5);
 }
});

test('opacity is backwards compatible, independent of color and preserved through history',()=>{
 const s=createStore(),n=newNote('n',-4,9),{iid,backgroundAlpha,...legacy}=n;
 const section={version:1,worlds:{w:{notes:{n:legacy}}}};
 assert(s.load(true,section));assert.equal(s.get('w','n').backgroundAlpha,1);
 assert.equal(s.commit('w','n',s.get('w','n')),false);
 assert.deepEqual(s.exportSection(true,section).value,section);
 assert(s.commit('w','n',{...n,backgroundAlpha:.35}));
 assert.equal(s.get('w','n').backgroundAlpha,.35);
 assert.deepEqual(backgroundStyle(s.get('w','n')),{css:'rgba(255,224,138,0.35)',alpha:.35,darkText:false});
 assert(s.undo('w'));assert.equal(s.get('w','n').backgroundAlpha,1);
 assert(s.redo('w'));assert.equal(s.get('w','n').backgroundAlpha,.35);
 assert.equal(backgroundStyle({...n,backgroundAlpha:0}).alpha,0);
 assert.equal(backgroundStyle({...n,backgroundEnabled:false,backgroundAlpha:.6}).alpha,0);
 assert.equal(backgroundStyle({...n,backgroundEnabled:true,backgroundAlpha:.6}).alpha,.6);
 for(const bad of [-.01,1.01,'0.5',null]){
  const broken={version:1,worlds:{w:{notes:{n:{...legacy,backgroundAlpha:bad}}}}};
  assert.equal(s.load(true,broken),false);assert.deepEqual(s.exportSection(true,broken).value,broken);
 }
});
test('collapsed notes occupy only a 24 x 22 screen-pixel expand button at every zoom',()=>{
 const n=newNote('n',0,0),expanded={...n,width:680,height:400};
 for(const ratio of [1,2,3])for(const zoom of [.03,.5,1,6,32]){
  const v={originX:0,originY:0,ratio,zoom,scale:1};
  assert.deepEqual(cardGeometry(v,{...expanded,collapsed:true}),{width:24,height:22,scale:1});
  assert.equal(cardGeometry(v,expanded).width,680);assert.equal(cardGeometry(v,expanded).height,400);
  assert(cardGeometry(v,expanded).scale<=1.75);
 }
});

test('clipboard copies only portable properties and gives every paste independent coordinates and IID',()=>{
 const original={...newNote('source',-90,44),title:'Title',text:'multiline\nZażółć <literal>',width:340,height:220,collapsed:true,backgroundEnabled:false,backgroundColor:'#001122',backgroundAlpha:.35,foreign:{keep:1}};
 const payload=encodeClipboardNote(original);
 assert.equal(payload.format,1);
 for(const k of ['iid','x','y','foreign'])assert.equal(Object.hasOwn(payload.note,k),false);
 const a=pastedNote(payload,'a',-3,72),b=pastedNote(payload,'b',33,44);
 assert.deepEqual(a,{...payload.note,iid:'a',x:-3,y:72});
 assert.deepEqual(b,{...payload.note,iid:'b',x:33,y:44});
 a.text='changed';assert.equal(b.text,original.text);
 assert.equal(payload.note.backgroundAlpha,.35);assert.equal(payload.note.collapsed,true);
 const s=createStore();s.load(false,null);assert(s.commit('one','source',original));
 assert(s.hasIid('source'));assert(s.commit('one','source',null));
 assert(s.commit('two','a',a));assert(s.undo('two'));assert.equal(s.list('two').length,0);
 assert(s.undo('one'));assert(s.hasIid('source'));assert(s.redo('two'));assert(s.hasIid('a'));
});
test('clipboard rejects unsupported or invalid notes and defaults old alpha to opaque',()=>{
 const payload=encodeClipboardNote(newNote('n',0,0));
 for(const bad of [null,{}, {format:2,note:payload.note},{format:1,note:{...payload.note,width:-2}},
  {format:1,note:{...payload.note,text:[]}}, {format:1,note:{...payload.note,backgroundAlpha:1.5}}]){
  assert.equal(validateClipboardNote(bad),null);assert.equal(pastedNote(bad,'n',1,2),null);
 }
 const {backgroundAlpha,...legacy}=payload.note;
 assert.equal(validateClipboardNote({format:1,note:legacy}).backgroundAlpha,1);
 assert.equal(pastedNote(payload,'n',NaN,2),null);
 assert.equal(pastedNote(payload,'__proto__',1,2),null);
});
