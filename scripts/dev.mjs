import './build.mjs';
import {spawnSync} from 'node:child_process';
function run(...args){
 const result=spawnSync(process.execPath,['node_modules/wrangler/bin/wrangler.js',...args],{stdio:'inherit'});
 if(result.status!==0)process.exit(result.status||1);
}
import fs from 'node:fs';
if(!fs.existsSync('.wrangler/demo-ready')){
run('d1','execute','DB','--local','--file=.local/bootstrap.sql');
fs.writeFileSync('.wrangler/demo-ready','1');
}
run('pages','dev','--ip','127.0.0.1','--port','8796','--show-interactive-dev-session=false');
