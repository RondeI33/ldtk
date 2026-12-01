'use strict';
const {spawnSync}=require('node:child_process'),fs=require('node:fs'),path=require('node:path');
const appDir=path.resolve(__dirname,'..'),repo=path.resolve(appDir,'..'),renderer=path.join(appDir,'assets/js/renderer.js');
function run(command,args,cwd=repo){
 const result=spawnSync(command,args,{cwd,stdio:'inherit',env:process.env});
 if(result.error)throw result.error;
 if(result.status!==0)throw Error(command+' exited '+result.status);
}
let original=null,status=1;
try{
 run('haxe',['main.hxml']);run('haxe',['renderer.hxml']);
 original=fs.readFileSync(renderer,'utf8');
 const marker='\tBoot.main();';
 if(original.split(marker).length!==2)throw Error('Renderer bootstrap not found');
 const expose='\tglobalThis.__ldtk = {classes:$hxClasses,enums:$hxEnums,App:$hxClasses["App"],Editor:$hxClasses["page.Editor"],Project:$hxClasses["data.Project"],EntityTool:$hxClasses["tool.lt.EntityTool"]};\n';
 fs.writeFileSync(renderer,original.replace(marker,expose+marker));
 run(require('electron'),['--no-sandbox','scripts/editor-notes-ui-smoke.cjs'],appDir);
 status=0;
}catch(error){console.error(error.stack||error);}
finally{if(original!==null)fs.writeFileSync(renderer,original);}
process.exit(status);
