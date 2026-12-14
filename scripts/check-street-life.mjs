import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';

const cwd=fileURLToPath(new URL('../',import.meta.url));
const loader=['--no-warnings','--experimental-loader','./scripts/three-loader.mjs'];
function run(program,args){
  const result=spawnSync(program,args,{cwd,stdio:'inherit'});
  if(result.error)throw result.error;
  if(result.status!==0)process.exit(result.status??1);
}

run(process.execPath,['--test',...['business','street-life','street-audio'].map(name=>'tests/'+name+'.test.mjs')]);
for(const name of ['old-town-streets','pedestrians','bike-traffic','original-ev','radar','tour-cart','tour-stations','supply-depot','west-meals','junction-life','school-crowd','school-interiors','street-character','weather','seasons']){
  run(process.execPath,[...loader,'tests/'+name+'.mjs']);
}
run('python3',['scripts/build_standalone.py']);
// The school scenes test imports the full boot test before checking gate clearance.
run(process.execPath,[...loader,'--experimental-loader','./tests/boot-loader.mjs',
  'tests/school-street-life.mjs','--standalone','--tour-check']);
