'use strict';
module.exports = (function notesModule(){
  'use strict';
  const VERSION=1, LIMIT=30, MIN_W=120, MIN_H=64, MAX_SIZE=4096, COLLAPSED_W=24, COLLAPSED_H=22;
  const clone=v=>v===undefined?undefined:JSON.parse(JSON.stringify(v));
  const object=v=>v!==null&&typeof v==='object'&&!Array.isArray(v);
  const own=(o,k)=>object(o)&&Object.prototype.hasOwnProperty.call(o,k);
  const key=k=>typeof k==='string'&&k.length>0&&k.length<=128&&!['__proto__','constructor','prototype'].includes(k);
  const color=v=>typeof v==='string'&&/^#[a-f0-9]{6}$/i.test(v);
  const clamp=(n,min,max)=>Math.max(min,Math.min(max,n));
  const validAlpha=v=>typeof v==='number'&&Number.isFinite(v)&&v>=0&&v<=1;
  const backgroundAlpha=n=>own(n,'backgroundAlpha')?n.backgroundAlpha:1;
  const withAlpha=(iid,n)=>({...clone(n),backgroundAlpha:backgroundAlpha(n),iid});
  const validNote=n=>object(n)&&Number.isFinite(n.x)&&Number.isFinite(n.y)&&
    Number.isFinite(n.width)&&n.width>0&&n.width<=MAX_SIZE&&Number.isFinite(n.height)&&n.height>0&&n.height<=MAX_SIZE&&
    typeof n.title==='string'&&typeof n.text==='string'&&typeof n.collapsed==='boolean'&&
    typeof n.backgroundEnabled==='boolean'&&color(n.backgroundColor)&&
    (!own(n,'backgroundAlpha')||validAlpha(n.backgroundAlpha));
  // Clipboard format is deliberately independent of the sidecar schema and
  // excludes IDs, positions and foreign/project-specific metadata.
  function validateClipboardNote(payload){
    if(!object(payload)||payload.format!==1||!object(payload.note))return null;
    const n=payload.note;
    if(!validNote({...n,x:0,y:0}))return null;
    return {title:n.title,text:n.text,width:n.width,height:n.height,collapsed:n.collapsed,
      backgroundEnabled:n.backgroundEnabled,backgroundColor:n.backgroundColor,backgroundAlpha:backgroundAlpha(n)};
  }
  function encodeClipboardNote(n){
    if(!validNote(n))return null;
    const note=validateClipboardNote({format:1,note:n});
    return note?{format:1,note}:null;
  }
  function pastedNote(payload,iid,x,y){
    const note=validateClipboardNote(payload);
    return note&&key(iid)&&Number.isFinite(x)&&Number.isFinite(y)?{...note,iid,x,y}:null;
  }
  function validSection(s){
    return object(s)&&s.version===VERSION&&object(s.worlds)&&Object.entries(s.worlds).every(([wid,w])=>
      key(wid)&&object(w)&&object(w.notes)&&Object.entries(w.notes).every(([id,n])=>key(id)&&validNote(n)));
  }
  function newNote(iid,x,y){
    return {iid,x,y,width:200,height:112,title:'Note',text:'',collapsed:false,backgroundEnabled:true,backgroundColor:'#FFE08A',backgroundAlpha:1};
  }
  function normalized(n){
    if(!validNote(n)||!key(n.iid))throw Error('Invalid editor note');
    const out=clone(n);delete out.iid;
    out.width=clamp(out.width,MIN_W,MAX_SIZE);out.height=clamp(out.height,MIN_H,MAX_SIZE);
    out.title=out.title.trim()||'Note';out.backgroundColor=out.backgroundColor.toUpperCase();
    return out;
  }
  function equal(a,b){
    if(a===b)return true;
    if(!object(a)||!object(b))return false;
    const keys=Object.keys(a);
    return keys.length===Object.keys(b).length&&keys.every(k=>own(b,k)&&
      (a[k]===b[k]||(object(a[k])&&object(b[k])?equal(a[k],b[k]):JSON.stringify(a[k])===JSON.stringify(b[k]))));
  }
  // The model belongs to the project, not the editor page or the active level.
  // Never deserialize a damaged/unknown format as an empty editable collection.
  function createStore(){
    let section=null,present=false,loaded=false,blocked=false,dirty=false,revision=0;
    const histories=new Map();
    const worldEntry=wid=>section&&object(section.worlds)&&own(section.worlds,wid)?section.worlds[wid]:null;
    const notes=wid=>worldEntry(wid)?.notes||{};
    const history=wid=>{if(!histories.has(wid))histories.set(wid,{past:[],future:[]});return histories.get(wid);};
    function setNotes(wid,value){
      if(!present){section={version:VERSION,worlds:{}};present=true;}
      const old=worldEntry(wid)||{};
      const ordered={};
      for(const id of Object.keys(value).sort())ordered[id]=clone(value[id]);
      section.worlds[wid]={...old,notes:ordered};
      dirty=true;revision++;
    }
    const api={
      load(has,value){
        present=!!has;section=has?clone(value):null;loaded=true;blocked=present&&!validSection(section);
        histories.clear();dirty=false;revision++;
        return !blocked;
      },
      snapshot(){return clone({section,present,loaded,blocked,dirty});},
      restore(state){
        section=clone(state.section);present=state.present;loaded=state.loaded;blocked=state.blocked;dirty=state.dirty;
        histories.clear();revision++;
      },
      // If a non-note configuration panel reloads/saves the sidecar, do not
      // replace staged notes. Unknown metadata stays attached to its own ID.
      exportSection(previousPresent,previous){
        if(!loaded)return {present:previousPresent,value:clone(previous)};
        return {present,value:clone(section)};
      },
      markSaved(){dirty=false;},
      isDirty(){return dirty;},
      isBlocked(){return blocked;},
      revision(){return revision;},
      hasIid(id){return !!(present&&!blocked&&Object.values(section.worlds).some(w=>own(w.notes,id)));},
      list(wid){return blocked?[]:Object.entries(notes(wid)).map(([iid,n])=>withAlpha(iid,n));},
      get(wid,id){return blocked||!own(notes(wid),id)?null:withAlpha(id,notes(wid)[id]);},
      commit(wid,id,next){
        if(blocked||!key(wid)||!key(id))return false;
        const before=clone(notes(wid)),after=clone(before);
        if(next===null){if(!own(after,id))return false;delete after[id];}
        else {
          if(next.iid!==id)return false;
          const n=normalized(next);
          // Version 1 notes without alpha remain byte-for-byte unchanged on
          // ordinary reads, saves and no-op edits. Missing alpha means opaque.
          if(own(before,id)&&!own(before[id],'backgroundAlpha')&&n.backgroundAlpha===1)
            delete n.backgroundAlpha;
          after[id]={...(own(before,id)?before[id]:{}),...n};
        }
        if(equal(before,after))return false;
        const h=history(wid);h.past.push(before);if(h.past.length>LIMIT)h.past.shift();h.future=[];
        setNotes(wid,after);loaded=true;return true;
      },
      undo(wid){
        if(blocked||!key(wid))return false;
        const h=history(wid);if(!h.past.length)return false;
        h.future.push(clone(notes(wid)));setNotes(wid,h.past.pop());return true;
      },
      redo(wid){
        if(blocked||!key(wid))return false;
        const h=history(wid);if(!h.future.length)return false;
        h.past.push(clone(notes(wid)));setNotes(wid,h.future.pop());return true;
      },
      removeWorld(wid){
        if(blocked||!present||!own(section.worlds,wid))return false;
        delete section.worlds[wid];histories.delete(wid);dirty=true;revision++;return true;
      }
    };
    return api;
  }
  // Positions are world pixels. Only card presentation is clamped at
  // extreme zoom so that the header/actions remain readable.
  function projectPoint(view,x,y){
    return {x:(view.originX+x*view.zoom)*view.scale/view.ratio,
      y:(view.originY+y*view.zoom)*view.scale/view.ratio};
  }
  function worldPoint(view,x,y){
    return {x:(x*view.ratio/view.scale-view.originX)/view.zoom,
      y:(y*view.ratio/view.scale-view.originY)/view.zoom};
  }
  function cardScale(view){return clamp(view.zoom*view.scale/view.ratio,0.65,1.75);}
  // The collapsed representation is a constant-size button, not a scaled header.
  function cardGeometry(view,n){
    if(n.collapsed)return {width:COLLAPSED_W,height:COLLAPSED_H,scale:1};
    return {width:Math.max(MIN_W,n.width),height:Math.max(MIN_H,n.height),scale:cardScale(view)};
  }
  function backgroundStyle(n){
    const a=n.backgroundEnabled?backgroundAlpha(n):0;
    const rgb=parseInt(n.backgroundColor.slice(1),16),r=rgb>>16&255,g=rgb>>8&255,b=rgb&255;
    return {css:'rgba('+r+','+g+','+b+','+a+')',alpha:a,
      darkText:a>=0.65&&((r*299+g*587+b*114)/1000>145)};
  }
  function createController(host){
    const layer=document.createElement('div');layer.id='editorNotesOverlay';
    document.querySelector('#page').prepend(layer);
    const cards=new Map();
    let store=null,world=null,selected=null,active=false,placing=false,editing=null,gesture=null,releasePlacement=false;
    let lastRevision=-1,lastView='',lastContext='',lastBounds='',disposed=false,menu=null;
    const canvas=()=>document.getElementById('webgl');
    const context=()=>host.context();
    const current=()=>{const c=context();return c&&c.store===store&&c.world===world?c:null;};
    const canEdit=()=>{const c=current();return !!(c&&c.visible&&c.editable&&!store.isBlocked());};
    function syncContext(){
      const c=context();
      const nextStore=c?.store||null,nextWorld=c?.world||null;
      if(store!==nextStore||world!==nextWorld){
        cancel();editing=null;releasePlacement=false;selected=null;active=false;
        store=nextStore;world=nextWorld;lastRevision=-1;lastView='';lastContext='';
        clearCards();
      }
      return c;
    }
    function clearCards(){for(const card of cards.values())card.el.remove();cards.clear();}
    function finishChange(changed){
      if(changed){host.changed();lastRevision=-1;refresh();}
      return changed;
    }
    function commit(id,n){return store&&world&&finishChange(store.commit(world,id,n));}
    function select(id){
      selected=id;active=true;host.clearSceneSelection();
      // A focused collapse/edit button can survive a mouse gesture. Return
      // keyboard ownership to the map, never steal focus from a text dialog.
      const focused=document.activeElement;
      if(focused?.closest('#editorNotesOverlay'))focused.blur();
      for(const [k,c] of cards)c.el.classList.toggle('selected',k===id);
    }
    function clearSelection(){selected=null;active=false;for(const c of cards.values())c.el.classList.remove('selected');}
    function edit(note,isNew=false){
      if(!canEdit()||editing)return;
      const token={store,world,id:note.iid};editing=token;
      host.edit(clone(note),result=>{
        if(disposed||editing!==token)return;
        editing=null;
        const c=syncContext();
        if(!c||store!==token.store||world!==token.world||c.readOnly||!c.visible)return;
        if(result!==null&&result!==undefined){select(note.iid);commit(note.iid,result);}
        else if(isNew)clearSelection();
        host.refreshControls();
      });
    }
    function remove(id){
      if(!canEdit()||!store.get(world,id))return;
      selected=null;active=true;commit(id,null);
    }
    function toggleCollapsed(id){
      if(!canEdit())return;
      const note=store.get(world,id);if(!note)return;select(id);
      note.collapsed=!note.collapsed;
      if(note.collapsed){selected=null;for(const c of cards.values())c.el.classList.remove('selected');}
      commit(id,note);
    }
    function button(label,title,action){
      const b=document.createElement('button');b.type='button';b.textContent=label;b.title=title;b.setAttribute('aria-label',title);
      b.addEventListener('pointerdown',e=>e.stopPropagation());
      b.addEventListener('click',e=>{e.preventDefault();e.stopPropagation();action(e);});
      return b;
    }
    function cardIsCollapsed(id){return !!cards.get(id)?.note?.collapsed;}
    function makeCard(id){
      const el=document.createElement('article');el.className='editor-note';el.dataset.noteIid=id;
      const head=document.createElement('div');head.className='editor-note-header';
      const title=document.createElement('span');title.className='editor-note-title';head.append(title);
      const collapse=button('−','Collapse note',e=>{
        if(e.shiftKey&&cardIsCollapsed(id)){if(canEdit())select(id);return;}
        toggleCollapsed(id);
      });collapse.className='editor-note-collapse';
      const pencil=button('✎','Edit note',()=>{if(canEdit()){select(id);const n=store.get(world,id);if(n)edit(n);}});
      const del=button('×','Delete note',()=>remove(id));
      head.append(collapse,pencil,del);
      const body=document.createElement('div');body.className='editor-note-text';
      const resize=document.createElement('div');resize.className='editor-note-resize';resize.title='Resize note';
      el.append(head,body,resize);layer.append(el);
      head.addEventListener('pointerdown',e=>{if(!cardIsCollapsed(id))startGesture(e,id,'drag',head);});
      resize.addEventListener('pointerdown',e=>startGesture(e,id,'resize',resize));
      body.addEventListener('pointerdown',e=>{
        if(e.button===1){startGesture(e,id,'pan',body);return;}
        if(e.button===0&&canEdit()){select(id);e.stopPropagation();}
      });
      head.addEventListener('dblclick',e=>{if(!cardIsCollapsed(id)&&!e.target.closest('button')&&canEdit()){const n=store.get(world,id);if(n)edit(n);}});
      function noteContext(e){
        e.preventDefault();e.stopPropagation();
        const c=syncContext();
        if(menu?.id===id)return;
        if(!clipboardReady()||!c?.view||!store.get(world,id))return;
        const p=worldPoint(c.view,e.clientX-c.view.left,e.clientY-c.view.top);
        openClipboardMenu(id,e.clientX,e.clientY,p.x,p.y);
      }
      // Pointerdown makes secondary clicks work even if the embedded
      // browser does not deliver contextmenu (e.g. some native input paths).
      el.addEventListener('pointerdown',e=>{
        if(e.button===2 || host.shortcutPrefix==='Cmd+'&&e.button===0&&e.ctrlKey&&!e.metaKey&&!e.shiftKey&&!e.altKey)
          noteContext(e);
      },true);
      el.addEventListener('contextmenu',noteContext);
      el.addEventListener('wheel',e=>{
        if(e.target.closest('.editor-note-text')&&body.scrollHeight>body.clientHeight&&!e.ctrlKey)return;
        const c=current();if(!c||!c.view||gesture||editing||!c.interactive)return;
        e.preventDefault();e.stopPropagation();host.zoom((e.ctrlKey?0.20:0.01)*-e.deltaY,e.pageX,e.pageY);
      },{passive:false});
      for(const target of [head,resize,body]){
        target.addEventListener('pointermove',moveGesture);
        target.addEventListener('pointerup',endGesture);
        target.addEventListener('pointercancel',cancelGesture);
        target.addEventListener('lostpointercapture',cancelGesture);
      }
      return {el,head,title,collapse,pencil,del,body,resize,note:null};
    }
    function appearance(card,n,readOnly){
      card.note=n;
      card.title.textContent=n.title||'Note';card.title.title=n.title||'Note';card.body.textContent=n.text;
      card.el.classList.toggle('collapsed',n.collapsed);
      const bg=backgroundStyle(n);
      card.el.classList.toggle('no-background',bg.alpha===0);
      card.el.classList.toggle('translucent',bg.alpha<0.65);
      card.el.classList.toggle('selected',selected===n.iid);
      card.el.style.setProperty('--note-bg',bg.css);
      card.el.style.setProperty('--note-fg',bg.darkText?'#151922':'#fff');
      card.el.style.setProperty('--note-header-alpha',String(bg.alpha*0.12));
      const g=cardGeometry({zoom:1,scale:1,ratio:1},n);
      card.el.style.width=g.width+'px';
      card.el.style.height=g.height+'px';
      card.collapse.textContent=n.collapsed?'+':'−';
      card.collapse.title=n.collapsed?(n.title||'Note')+' — Expand note (Shift+click to select)':'Collapse note';
      card.collapse.setAttribute('aria-label',n.collapsed?'Expand note':'Collapse note');
      card.title.hidden=n.collapsed;card.pencil.hidden=n.collapsed;card.del.hidden=n.collapsed;
      for(const b of [card.collapse,card.pencil,card.del])b.disabled=readOnly;
      card.resize.hidden=readOnly||n.collapsed;
    }
    function position(card,n,c){
      const p=projectPoint(c.view,n.x,n.y),g=cardGeometry(c.view,n),s=g.scale;
      const w=g.width*s,h=g.height*s;
      card.el.style.display=p.x+w<0||p.y+h<0||p.x>c.view.width||p.y>c.view.height?'none':'';
      card.el.style.transform='translate('+p.x+'px,'+p.y+'px) scale('+s+')';
    }
    function closeMenu(){
      if(!menu)return false;
      const previous=menu;menu=null;
      document.removeEventListener('pointerdown',previous.outside,true);
      previous.root.remove();
      host.wake();return true;
    }
    function openClipboardMenu(id,clientX,clientY,x,y,payload){
      if(!clipboardReady()||![clientX,clientY,x,y].every(Number.isFinite))return false;
      const note=id==null?null:store.get(world,id);
      if(id!=null&&!note)return false;
      const canPaste=!!validateClipboardNote(payload===undefined?host.readClipboard():payload);
      if(!note&&!canPaste)return false;
      closeMenu();
      if(note)select(id);
      host.cancelCamera();
      const root=document.createElement('div');root.className='editor-note-context-root';
      const backdrop=document.createElement('div');backdrop.className='editor-note-context-backdrop';
      const panel=document.createElement('div');panel.className='editor-note-context-menu';panel.setAttribute('role','menu');panel.setAttribute('aria-label','Editor note actions');
      panel.tabIndex=-1;
      const token={root,panel,store,world,id,x,y,outside:null};
      token.outside=e=>{if(menu===token&&!root.contains(e.target))closeMenu();};
      const allowed=()=>menu===token&&store===token.store&&world===token.world&&clipboardReady();
      function item(action,label,shortcut,enabled,cb){
        const b=document.createElement('button');b.type='button';b.dataset.noteAction=action;b.setAttribute('role','menuitem');b.disabled=!enabled;
        const text=document.createElement('span');text.textContent=label;b.append(text);
        const key=document.createElement('span');key.className='note-context-shortcut';key.textContent=host.shortcutPrefix+shortcut;b.append(key);
        b.addEventListener('pointerdown',e=>e.stopPropagation());
        b.addEventListener('click',e=>{
          e.preventDefault();e.stopPropagation();
          if(!allowed()){closeMenu();return;}
          closeMenu();cb();
        });
        panel.append(b);
      }
      if(note){
        item('copy','Copy note','C',true,()=>{select(id);api.copySelected(false);});
        item('cut','Cut note','X',true,()=>{select(id);api.copySelected(true);});
      }
      item('paste','Paste note here','V',canPaste,()=>api.pasteNote(host.readClipboard(),token.x,token.y));
      backdrop.addEventListener('pointerdown',e=>{e.preventDefault();e.stopPropagation();closeMenu();});
      root.addEventListener('contextmenu',e=>{e.preventDefault();e.stopPropagation();});
      panel.addEventListener('keydown',e=>{
        if(e.key==='Escape'){e.preventDefault();e.stopPropagation();closeMenu();}
        else if(e.key==='ArrowDown'||e.key==='ArrowUp'){
          e.preventDefault();e.stopPropagation();
          const enabled=[...panel.querySelectorAll('button:not(:disabled)')],idx=enabled.indexOf(document.activeElement);
          if(enabled.length){
            const next=idx<0?(e.key==='ArrowDown'?0:enabled.length-1):(idx+(e.key==='ArrowDown'?1:-1)+enabled.length)%enabled.length;
            enabled[next].focus();
          }
        }
      });
      root.append(backdrop,panel);document.querySelector('#page').append(root);menu=token;
      const rect=panel.getBoundingClientRect();
      panel.style.left=clamp(clientX,4,Math.max(4,window.innerWidth-rect.width-4))+'px';
      panel.style.top=clamp(clientY,4,Math.max(4,window.innerHeight-rect.height-4))+'px';
      document.addEventListener('pointerdown',token.outside,true);
      panel.focus({preventScroll:true});host.wake();return true;
    }
    function refresh(){
      if(disposed)return;
      const c=syncContext(),v=c?.view;
      const visible=!!(c&&store&&world&&v&&c.visible&&v.zoom>0&&v.width>0&&v.height>0);
      const display=visible?'':'none';if(layer.style.display!==display)layer.style.display=display;
      if(menu&&(!visible||!c.editable||c.space||store!==menu.store||world!==menu.world))closeMenu();
      if(!visible||c.notesLocked){
        if(gesture||placing)cancel();
        if(active)clearSelection();
        if(!visible)return;
      }
      const bounds=[v.left,v.top,v.width,v.height].join(':');
      if(bounds!==lastBounds){
        layer.style.left=v.left+'px';layer.style.top=v.top+'px';layer.style.width=v.width+'px';layer.style.height=v.height+'px';lastBounds=bounds;
      }
      layer.classList.toggle('passthrough',!c.interactive||c.notesLocked||c.space||placing);
      const rev=store.revision(),flag=String(c.readOnly||store.isBlocked());
      const changed=rev!==lastRevision||flag!==lastContext;
      if(changed){
        const all=store.list(world),ids=new Set(all.map(n=>n.iid));
        for(const [id,card] of cards)if(!ids.has(id)){card.el.remove();cards.delete(id);}
        for(const n of all){
          let card=cards.get(n.iid);if(!card){card=makeCard(n.iid);cards.set(n.iid,card);}
          appearance(card,n,c.readOnly||store.isBlocked());
        }
        if(selected&&!ids.has(selected))selected=null;
        lastRevision=rev;lastContext=flag;
      }
      const signature=[v.originX,v.originY,v.zoom,v.ratio,v.scale,v.width,v.height].join(':');
      if(changed||signature!==lastView||gesture){
        for(const [id,card] of cards)position(card,gesture?.id===id&&gesture.draft?gesture.draft:card.note,c);
        lastView=signature;
      }
    }
    function startGesture(e,id,kind,target){
      const c=current();
      if(!c||!c.interactive||gesture||editing||placing||e.target.closest('button'))return;
      if(e.button===1||e.button===0&&c.space)kind='pan';
      else if(e.button!==0||!canEdit())return;
      const note=store.get(world,id);if(!note||kind==='resize'&&note.collapsed)return;
      e.preventDefault();e.stopPropagation();
      if(kind!=='pan')select(id);
      const r=canvas().getBoundingClientRect();
      gesture={id,kind,target,pointer:e.pointerId,x:e.clientX,y:e.clientY,
        origin:worldPoint(c.view,e.clientX-r.left,e.clientY-r.top),displayScale:cardGeometry(c.view,note).scale,note,draft:clone(note),
        cameraX:c.view.cameraX,cameraY:c.view.cameraY,worldScale:c.view.zoom*c.view.scale/c.view.ratio};
      try{target.setPointerCapture(e.pointerId);}catch(_){gesture=null;return;}
      host.cancelCamera();host.refreshControls();
    }
    function moveGesture(e){
      const g=gesture,c=current();if(!g||g.pointer!==e.pointerId||!c)return;
      e.preventDefault();e.stopPropagation();
      if(!c.visible||c.notesLocked){cancel();return;}
      if(g.kind==='pan'){host.pan(g.cameraX-(e.clientX-g.x)/g.worldScale,g.cameraY-(e.clientY-g.y)/g.worldScale);return;}
      if(!canEdit()){cancel();return;}
      if(g.kind==='drag'){
        const r=canvas().getBoundingClientRect(),p=worldPoint(c.view,e.clientX-r.left,e.clientY-r.top);
        g.draft.x=g.note.x+p.x-g.origin.x;g.draft.y=g.note.y+p.y-g.origin.y;
      }else{
        g.draft.width=clamp(g.note.width+(e.clientX-g.x)/g.displayScale,MIN_W,MAX_SIZE);
        g.draft.height=clamp(g.note.height+(e.clientY-g.y)/g.displayScale,MIN_H,MAX_SIZE);
      }
      const card=cards.get(g.id);if(card){appearance(card,g.draft,false);position(card,g.draft,c);}
      host.wake();
    }
    function release(g){
      try{if(g.target.hasPointerCapture(g.pointer))g.target.releasePointerCapture(g.pointer);}catch(_){}
    }
    function endGesture(e){
      const g=gesture;if(!g||g.pointer!==e.pointerId)return;
      moveGesture(e);if(gesture!==g)return;
      gesture=null;release(g);
      if(g.kind!=='pan'&&canEdit())commit(g.id,g.draft);
      lastRevision=-1;refresh();host.refreshControls();
    }
    function cancelGesture(e){if(gesture&&gesture.pointer===e.pointerId)cancel();}
    function cancel(){
      const g=gesture;gesture=null;
      if(g){release(g);lastRevision=-1;}
      closeMenu();placing=false;host.refreshControls();
    }
    function clipboardReady(){return canEdit()&&!placing&&!editing&&!gesture;}
    function getSelectedNote(){return api.hasContext()&&selected&&store?store.get(world,selected):null;}
    const api={
      refresh,
      getSelectedNote,
      hasSelectedNote(){return getSelectedNote()!==null;},
      isMenuOpen(){return menu!==null;},
      closeMenu,
      pasteFromMenu(){
        if(!menu)return false;
        const token=menu;closeMenu();
        return store===token.store&&world===token.world&&api.pasteNote(host.readClipboard(),token.x,token.y);
      },
      clearSelection,
      copySelected(cut=false){
        closeMenu();
        if(!clipboardReady())return false;
        const note=getSelectedNote();
        if(!note)return false;
        const payload=encodeClipboardNote(note);
        if(!payload||!host.writeClipboard(payload))return false;
        // Never delete source on failed/unsupported clipboard write.
        if(cut){
          if(!commit(note.iid,null))return false;
          selected=null;active=true;
        }
        return true;
      },
      pasteNote(payload,x,y){
        closeMenu();syncContext();
        if(!clipboardReady()||!validateClipboardNote(payload)||!Number.isFinite(x)||!Number.isFinite(y))return false;
        const id=host.newId();
        if(store.hasIid(id))return false;
        const note=pastedNote(payload,id,x,y);
        if(!note||!commit(id,note))return false;
        select(id);host.wake();return true;
      },
      arm(){
        const c=syncContext();
        if(!c||!c.editable||store.isBlocked()||editing||gesture)return false;
        if(placing){cancel();refresh();return false;}
        if(!c.visible)host.showNotes();
        clearSelection();placing=true;host.cancelCamera();host.refreshControls();refresh();return true;
      },
      isPlacing(){return placing;},
      isGesturing(){return !!gesture;},
      hasContext(){const c=current();return !!(active&&c&&c.visible&&!c.notesLocked);},
      onCanvasDown(button,x,y,panning,clientX,clientY,menuAllowed=true){
        syncContext();
        if(menu)closeMenu();
        if(panning)return false;
        if(placing&&button===0&&canEdit()){
          placing=false;releasePlacement=true;
          const n=newNote(host.newId(),x,y);host.refreshControls();refresh();edit(n,true);return true;
        }
        if(placing){if(button===0||button===1){releasePlacement=true;cancel();refresh();return true;}return false;}
        // Unmodified right-click on the map is a note action only when
        // a usable note is in the clipboard. Otherwise existing tools
        // (including erase and modified gestures) keep their normal input.
        if(button===1&&menuAllowed&&clipboardReady()){
          const payload=host.readClipboard();
          if(validateClipboardNote(payload)&&openClipboardMenu(null,clientX,clientY,x,y,payload)){
            releasePlacement=true;return true;
          }
        }
        clearSelection();return false;
      },
      consumeRelease(){const r=releasePlacement;releasePlacement=false;return r;},
      cancel(){cancel();refresh();},
      reset(){cancel();editing=null;releasePlacement=false;clearSelection();lastRevision=-1;refresh();},
      escape(){
        if(closeMenu())return true;
        if(placing||gesture){cancel();refresh();return true;}
        if(active&&!editing){clearSelection();return true;}
        return false;
      },
      deleteSelected(){if(api.hasContext()){if(selected)remove(selected);return true;}return false;},
      undo(){if(!api.hasContext())return false;if(canEdit()&&!gesture&&!editing)finishChange(store.undo(world));return true;},
      redo(){if(!api.hasContext())return false;if(canEdit()&&!gesture&&!editing)finishChange(store.redo(world));return true;},
      worldRemoved(wid){if(store&&store.removeWorld(wid)){lastRevision=-1;refresh();}},
      isEditing(){return !!editing;},
      dispose(){disposed=true;closeMenu();const g=gesture;gesture=null;if(g)release(g);clearCards();layer.remove();editing=null;}
    };
    return api;
  }
  return {createStore,newNote,validSection,projectPoint,worldPoint,cardScale,cardGeometry,backgroundStyle,encodeClipboardNote,validateClipboardNote,pastedNote,createController};
})();
