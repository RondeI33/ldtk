'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {createStore,newNote,validSection,projectPoint,worldPoint,cardScale}=require('../assets/js/editor-notes.cjs');
test('world notes create, update, collapse, remove and round-trip without leaking between worlds',()=>{
 const s=createStore();assert(s.load(false,null));
 const n=newNote('note-1',-160,240);n.text='Zażółć\n<literal>';
 assert(s.commit('world-a',n.iid,n));assert.equal(s.list('world-b').length,0);
 const updated={...n,collapsed:true,width:340,height:190,backgroundEnabled:false,backgroundColor:'#123456'};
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
