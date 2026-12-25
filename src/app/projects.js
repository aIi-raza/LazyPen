// Projects: open, edit, save. Every change goes through changed(), which saves and redraws a moment later.
import{get,set,ls,ask,say,setPref}from"./store.js";
import{addPapers,clearPapers}from"./papers.js";
import{backupSoon}from"./backup.js";
import DB from"./db.js";
import{DEFAULTS,SETTINGS,SALT,setSalt}from"../engine/config.js";
import{seed,setSeed}from"../engine/random.js";
import{cleanSettings,migrate}from"./options.js";
import{syncFigs,packFigs,unpackFigs,useFigs}from"./figures.js";
import{draw,later}from"./preview.js";
import{moveMarks}from"./marks.js";
import{remember,forgetPast}from"./format.js";
import{validProfile,applyProfile,freshProfile}from"./profile.js";
import{saveFile}from"./files.js";
import{SAMPLE}from"./texts.js";

const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,7);
const newSeed=()=>(Math.random()*1e9)|0;
const newest=list=>[...list].sort((a,b)=>b.updated-a.updated)[0];
export const newProject=(name,text,settings)=>({id:uid(),name,text,settings:settings||{...DEFAULTS,...migrate(get().profile?.defaults)},seed:newSeed(),figs:{},updated:Date.now()});

/* ---------- editing ---------- */
let saveT,markText="";const lostMarks=new Map();
function syncMarks(){
  const{text,marks}=get();if(text===markText)return;
  const moved=moveMarks(marks,markText,text,lostMarks);markText=text;set({marks:moved,sel:null});forgetPast();
}
export const swapText=text=>{markText=text;set({text})}; // a change that keeps line numbers, so formatting stays put
// a change made on the page or in a form; formatting moves along and Undo takes it back
export function editText(text){
  if(text===get().text)return;remember("edit"+Date.now()+Math.random());
  const marks=moveMarks(get().marks,markText,text,lostMarks);swapText(text);set({marks});changed(true);
}
export function changed(now){syncMarks();syncFigs();if(!get().dirty)set({dirty:true});clearTimeout(saveT);saveT=setTimeout(saveNow,900);later(now===true)}
export function setText(text){set({text});changed()}
export function setSetting(k,v){remember("set "+k);set({settings:{...get().settings,[k]:v}});changed()}
export function shuffle(){setSeed(newSeed());setSalt({});changed()}
export function redoPage(n){setSalt({...SALT,[n]:newSeed()});say(`Rewriting page ${n+1}…`);changed()}
export async function loadSample(){
  const t=get().text;if(t.trim()&&t!==SAMPLE&&!await ask("Replace your text with the sample?",null,"Your current text in this project will be replaced."))return;
  setText(SAMPLE);
}

/* ---------- saving ---------- */
const snapshot=()=>({...get().project,text:get().text,settings:get().settings,style:get().style,marks:get().marks,seed,salts:{...SALT},...packFigs(),updated:Date.now()});
export async function saveNow(){
  clearTimeout(saveT);if(!get().project)return;
  const p=snapshot(),{projects}=get();
  set({project:p,projects:projects.some(x=>x.id===p.id)?projects.map(x=>x.id===p.id?p:x):[...projects,p],dirty:false});
  if(!await DB.put(p)){set({dirty:true});say("Couldn't save. The disk or browser storage may be full. Back up your projects in Settings.")}
  else backupSoon();
}
let opening=0;
export async function openProject(p){
  const my=++opening,figs=await unpackFigs(p);if(my!==opening)return; // load everything first, then switch at once
  clearTimeout(saveT);ls.set("hs-current",p.id);
  setSalt({...(p.salts||{})});setSeed(p.seed||20240611);
  const text=p.text||"";
  set({project:p,text,settings:cleanSettings(p.settings),style:p.style||{},marks:p.marks||{},sel:null,dirty:false,ready:true});
  markText=text;lostMarks.clear();forgetPast();useFigs(figs,text);draw();
}
async function addAndOpen(p){set({projects:[...get().projects,p]});await DB.put(p);await openProject(p)}
export async function switchProject(p){if(p.id===get().project?.id)return;await saveNow();await openProject(get().projects.find(x=>x.id===p.id)||p)}

/* ---------- project menu ---------- */
export async function createProject(){
  const n=await ask("New project","Assignment "+(get().projects.length+1));if(!n)return;
  await saveNow();const s={...get().settings},nb=get().profile?.defaults?.nameblock;if(nb)s.nameblock=nb;
  await addAndOpen({...newProject(n,"",s),style:get().style});document.getElementById("txt")?.focus();
}
export async function renameProject(){
  const n=await ask("Rename project",get().project.name);if(!n)return;
  set({project:{...get().project,name:n}});saveNow();
}
export async function duplicateProject(){await saveNow();const p=get().project;await addAndOpen({...p,id:uid(),name:p.name+" (copy)",updated:Date.now()})}
export async function deleteProject(){
  const p=get().project;if(!await ask(`Delete “${p.name}”?`,null,"This removes the project's text, settings and figures from this computer."))return;
  clearTimeout(saveT);await DB.del(p.id);const rest=get().projects.filter(x=>x.id!==p.id);set({projects:rest,project:null});
  if(rest.length)await openProject(newest(rest));else await addAndOpen(newProject("Assignment 1",SAMPLE));
}

/* ---------- backup ---------- */
export const today=()=>{const d=new Date();return[d.getFullYear(),d.getMonth()+1,d.getDate()].map(n=>String(n).padStart(2,"0")).join("-")};
export const bundle=async()=>JSON.stringify({app:"LazyPen",version:4,projects:await DB.all(),profile:get().profile,papers:get().papers});
export const goodProjects=data=>(Array.isArray(data?.projects)?data.projects:[]).filter(p=>p&&p.id&&typeof p.text==="string");
// bring in what is in a backup but not here; nothing here changes
export async function bringIn(data){
  const have=new Set((await DB.all()).map(p=>p.id)),list=goodProjects(data).filter(p=>!have.has(p.id));
  for(const p of list)await DB.put(p);await addPapers(data.papers);
  if(validProfile(data.profile)&&!get().profile.fonts?.length)await applyProfile(data.profile,{redraw:false});
  set({projects:await DB.all()});if(list.length)await openProject(newest(list));return list.length;
}
export async function backup(){
  await saveNow();const all=await DB.all();
  await saveFile(new Blob([await bundle()],{type:"application/json"}),`LazyPen-backup-${today()}.json`);setPref("backupAt",Date.now());
  say(`Backed up ${all.length} project${all.length>1?"s":""} and your profile.`);
}
export async function restore(file){
  if(!file)return;
  try{const data=JSON.parse(await file.text()),list=goodProjects(data);if(!list.length)throw new Error("no projects");
    await saveNow();
    for(const p of list)await DB.put(p);await addPapers(data.papers);if(validProfile(data.profile))await applyProfile(data.profile,{redraw:false});
    set({projects:await DB.all(),settingsOpen:false});await openProject(list[0]);say(`Restored ${list.length} project${list.length>1?"s":""}.`);
  }catch(e){console.error(e);say("That file isn't a LazyPen backup.")}
}
export async function wipe(){
  if(!await ask("Delete all LazyPen data?",null,"Every project, figure, setting and your profile on this computer will be removed. Back up first if unsure."))return;
  clearTimeout(saveT);for(const p of await DB.all())await DB.del(p.id);await clearPapers();
  await applyProfile(freshProfile(),{redraw:false});set({projects:[],project:null,settingsOpen:false});await addAndOpen(newProject("Assignment 1",SAMPLE));
}

/* ---------- start ---------- */
export async function openLast(){
  let projects=await DB.all();
  if(!projects.length){ // first run: bring over the old single-document version if present
    let old={};try{old=JSON.parse(ls.get("hs-settings")||"{}")}catch(e){}
    const p=newProject("Assignment 1",ls.get("hs-text")??SAMPLE,{...DEFAULTS,...migrate(get().profile.defaults),...migrate(Object.fromEntries(Object.entries(old).filter(([k])=>SETTINGS.includes(k))))});
    projects=[p];await DB.put(p);
  }
  set({projects});const want=ls.get("hs-current");await openProject(projects.find(p=>p.id===want)||newest(projects));
}
