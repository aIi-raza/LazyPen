// Your own paper: a photo of an empty page that LazyPen writes on. Kept in this browser and in backups.
import{get,set,say,ask}from"./store.js";
import DB from"./db.js";
import{PAPERS}from"../engine/config.js";
import{clearCache,draw}from"./preview.js";
import{setSetting}from"./projects.js";
import{backupSoon}from"./backup.js";
const num=v=>typeof v==="number"&&isFinite(v),good=p=>p&&/^\w+$/.test(p.id||"")&&/^data:image\//.test(p.img||"")&&["gap","top","bottom","left","right"].every(k=>num(p[k]))&&p.gap>=20&&p.right-p.left>200&&p.bottom-p.top>p.gap;
const load=src=>new Promise(ok=>{const im=new Image();im.onload=()=>ok(im);im.onerror=()=>ok(null);im.src=src});
async function use(list){PAPERS.clear();const out=[];for(const p of list){const im=good(p)&&await load(p.img);if(im){PAPERS.set(p.id,{...p,im});out.push(p)}}set({papers:out});return out}
export async function loadPapers(){try{await use(await DB.kget("papers")||[])}catch(e){console.warn("papers",e)}}
export async function addPapers(list){if(!Array.isArray(list))return;const have=new Set(get().papers.map(p=>p.id)),add=list.filter(p=>good(p)&&!have.has(p.id));if(add.length)await DB.kset("papers",await use([...get().papers,...add]))}
export async function clearPapers(){await use([]);await DB.kset("papers",[])}
export async function newPaper(file){
  const url=URL.createObjectURL(file),im=await load(url);URL.revokeObjectURL(url);
  if(!im){say("That photo couldn't be opened. Use a JPG or PNG picture.");return}
  set({paperEdit:{photo:im}});
}
export async function editPaper(id){const paper=get().papers.find(p=>p.id===id),im=await load(paper.img);if(im)set({paperEdit:{paper,flat:im}})}
export async function savePaper(p){
  const id=p.id||"p"+Date.now().toString(36),name=p.name.trim()||"My paper",item={...p,id,name},had=get().papers.some(x=>x.id===id);
  const list=await use(had?get().papers.map(x=>x.id===id?item:x):[...get().papers,item]);
  set({paperEdit:null});clearCache();if(!await DB.kset("papers",list))say("Couldn't save the paper. The browser storage may be full.");
  if(get().settings.paper==="own:"+id)draw();else setSetting("paper","own:"+id);backupSoon();
}
export async function removePaper(id){
  const p=get().papers.find(x=>x.id===id);if(!await ask(`Remove “${p.name}”?`,null,"Projects that use it change to plain paper."))return;
  await DB.kset("papers",await use(get().papers.filter(x=>x.id!==id)));clearCache();if(get().settings.paper==="own:"+id)setSetting("paper","plain");
}
