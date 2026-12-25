// Automatic backup: after each save, a copy of everything goes to a folder the user picked (Chrome and Edge).
// One file per day, and the ten newest of the files written here are kept. Other browsers get a reminder instead.
import{get,set,say,ask,setPref}from"./store.js";
import DB from"./db.js";
import{bundle,today,bringIn,goodProjects,saveNow}from"./projects.js";
import{SAMPLE}from"./texts.js";
export const canPick=typeof window.showDirectoryPicker==="function"&&window.isSecureContext;
const KEEP=10,WAIT=15000,WEEK=7*864e5,NAME=/^LazyPen-backup-\d{4}-\d\d-\d\d(-\d{4,6})?\.json$/;
let dir=null,timer,busy=false,again=false,current=null; // current: today's file, once it is known to be safe to replace
const state=p=>set({backup:{...get().backup,...p}});
export const isLate=s=>s.projects.some(p=>p.text&&p.text!==SAMPLE)&&Date.now()-(s.prefs.backupAt||Date.now())>WEEK;

export async function startBackup(){
  if(!get().prefs.backupAt)setPref("backupAt",Date.now());
  navigator.storage?.persist?.().catch(()=>{}); // asks the browser not to clear LazyPen's data by itself
  if(!canPick)return;
  try{dir=await DB.kget("backupDir");if(!dir)return;
    const ok=await dir.queryPermission({mode:"readwrite"})==="granted";state({folder:dir.name,on:ok,paused:!ok,at:get().prefs.backupAt});
    if(ok)backupSoon();
    else{const first=async()=>{if(get().backup.paused)await resumeBackup()};window.addEventListener("click",first,{once:true})} // browsers only ask after a click
  }catch(e){console.warn("backup",e);dir=null}
}
export async function resumeBackup(){
  if(!dir)return;let ok=false;try{ok=await dir.requestPermission({mode:"readwrite"})==="granted"}catch(e){}
  state({on:ok,paused:!ok,error:false});if(ok)await writeBackup();
}
export async function pickFolder(){
  let d;try{d=await window.showDirectoryPicker({id:"lazypen-backup",mode:"readwrite",startIn:"documents"})}catch(e){if(e.name!=="AbortError")say("That folder can't be used. Pick another one.");return}
  dir=d;current=null;await DB.kset("backupDir",d);await DB.kset("backupFiles",[]);state({folder:d.name,on:true,paused:false,error:false});
  const old=await newestIn(d);
  if(old){const have=new Set(get().projects.map(p=>p.id)),n=goodProjects(old.data).filter(p=>!have.has(p.id)).length;
    if(n&&await ask(`Bring in ${n} project${n>1?"s":""} from this folder?`,null,`There is a LazyPen backup from ${new Date(old.at).toLocaleDateString()} with work that isn't here. Your projects here stay as they are.`)){await bringIn(old.data);say(`Added ${n} project${n>1?"s":""} from the backup.`)}}
  if(await writeBackup())say(`Automatic backup is on. Copies go to “${d.name}”.`);
}
export async function stopBackup(){clearTimeout(timer);dir=null;current=null;await DB.kset("backupDir",null);set({backup:{on:false}});say("Automatic backup is off. The files in the folder stay.")}
export function backupSoon(){if(!get().backup.on)return;clearTimeout(timer);timer=setTimeout(writeBackup,WAIT)}

async function newestIn(d){
  let best=null;for await(const[n,h]of d.entries())if(h.kind==="file"&&NAME.test(n)){const f=await h.getFile();if(!best||f.lastModified>best.at)best={f,at:f.lastModified}}
  if(!best)return null;try{return{data:JSON.parse(await best.f.text()),at:best.at}}catch(e){return null}
}
// Never replace a file that holds a project we don't have now (deleted here, or written by another computer)
async function safeName(){
  const day=`LazyPen-backup-${today()}`,plain=day+".json";if(current?.startsWith(day))return current;
  let f=null;try{f=await(await dir.getFileHandle(plain)).getFile()}catch(e){if(e.name!=="NotFoundError")throw e;return plain}
  try{const have=new Set(get().projects.map(p=>p.id));if(goodProjects(JSON.parse(await f.text())).every(p=>have.has(p.id)))return plain}catch(e){}
  return`${day}-${new Date().toTimeString().slice(0,8).replace(/:/g,"")}.json`;
}
let lastIds=[];
export async function writeBackup(){
  clearTimeout(timer);if(!dir||!get().backup.on)return false;if(busy){again=true;return false}
  busy=true;let ok=false;
  try{
    if(get().dirty)await saveNow();
    const ids=get().projects.map(p=>p.id);if(lastIds.some(i=>!ids.includes(i)))current=null; // something was deleted since: keep the file that has it
    lastIds=ids;
    const name=await safeName(),w=await(await dir.getFileHandle(name,{create:true})).createWritable();
    try{await w.write(await bundle());await w.close()}catch(e){await w.abort?.().catch(()=>{});throw e}
    current=name;const mine=[...((await DB.kget("backupFiles"))||[]).filter(n=>n!==name),name];
    while(mine.length>KEEP){const old=mine.shift();await dir.removeEntry(old).catch(()=>{})}
    await DB.kset("backupFiles",mine);setPref("backupAt",Date.now());state({at:Date.now(),error:false});ok=true;
  }catch(e){console.warn("backup",e);let q="";try{q=await dir.queryPermission({mode:"readwrite"})}catch(_){}state(q==="granted"?{error:true}:{on:false,paused:true})}
  busy=false;if(again){again=false;backupSoon()}return ok;
}
