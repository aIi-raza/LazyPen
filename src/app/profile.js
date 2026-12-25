// The handwriting profile: fonts, page layout, LLM prompt and format guide in one importable file.
import{get,set,say,ask}from"./store.js";
import DB from"./db.js";
import{hash}from"../engine/random.js";
import{setLayout}from"../engine/config.js";
import{setFonts,setForceHand}from"../engine/glyphs.js";
import{b64ToBuf,bufToB64,fontChars}from"../engine/fontfile.js";
import{LLM_PROMPT,DEFAULT_GUIDE}from"./texts.js";
import{draw,clearCache}from"./preview.js";
import{setSetting}from"./projects.js";
import{saveFile}from"./files.js";
import{readProfileFiles}from"./profilefile.js";

export const MAXF=3,ROLES=["body","marker"];
const DEFAULT_PROFILE={lazypen:1,name:"LazyPen default",author:"",layout:{},defaults:{nameblock:"Your Name\nClass - Section\nRoll No."},handDrawn:"",fonts:[],prompt:LLM_PROMPT,guide:DEFAULT_GUIDE};
export const freshProfile=()=>structuredClone(DEFAULT_PROFILE);
export const validProfile=d=>!!d&&typeof d==="object"&&!!(d.lazypen||d.layout||d.prompt||d.fonts)&&(!d.fonts||Array.isArray(d.fonts)&&d.fonts.every(f=>f&&typeof f.data==="string"));

/* ---------- fonts ---------- */
let faces=[];export let LOADED=[];
const roleOf=f=>f.role==="marker"?"marker":"body";
export const fontsOf=(p,role)=>(p.fonts||[]).filter(f=>roleOf(f)===role);
// Main fonts of a role (fonts limited to a few characters are "extras" and always used alongside)
export const mainFonts=(p,role)=>fontsOf(p,role).filter(f=>!f.only);
export function selectedId(p,role){const m=mainFonts(p,role);if(!m.length)return null;const s=p.use?.[role]?.sel;return m.some(f=>f.id===s)?s:m[m.length-1].id}
// Saved styles stay when another profile is imported or the profile is reset
function keepStyles(add){const ok=(Array.isArray(add)?add:[]).filter(s=>s&&typeof s.name==="string"&&s.settings&&typeof s.settings==="object");return[...(get().profile?.styles||[]).filter(s=>!ok.some(o=>o.name===s.name)),...ok]}
export const useAll=(p,role)=>!!p.use?.[role]?.all;
const withIds=p=>({...p,fonts:(p.fonts||[]).map((f,i)=>f.id?f:{...f,id:"f"+hash(f.data.slice(0,4000)+i).toString(36)})});
async function loadFonts(p){
  for(const f of faces)document.fonts.delete(f);faces=[];LOADED=[];
  for(const[i,fd]of p.fonts.entries()){
    try{const buf=b64ToBuf(fd.data),family="LPF"+i+"_"+(hash(fd.data.slice(0,4000))%1e6);
      const face=new FontFace(family,buf);await face.load();document.fonts.add(face);faces.push(face);
      let cover;try{cover=fontChars(buf)}catch(e){cover=new Set("ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789")}
      LOADED.push({id:fd.id,role:roleOf(fd),extra:!!fd.only,family,cover,only:fd.only?new Set(fd.only):null,exclude:fd.exclude?new Set(fd.exclude):null,spacing:+fd.spacing||.9,scale:+fd.scale||1,stroke:fd.stroke!=null?+fd.stroke:.022,name:fd.name||"font"});
    }catch(e){console.warn("font failed",fd.name,e)}}
  pickFonts(p);set({fontsVer:get().fontsVer+1});
}
function pickFonts(p){
  const out={};for(const role of ROLES){const sel=selectedId(p,role),all=useAll(p,role);out[role]=LOADED.filter(f=>f.role===role&&(f.extra||all||f.id===sel))}
  setFonts(out);
}
export function setUse(role,patch){
  const p=get().profile,next={...p,use:{...p.use,[role]:{...p.use?.[role],...patch}}};
  set({profile:next});pickFonts(next);clearCache();draw();DB.kset("profile",next);
}
export async function addFonts(role,files){
  let p=get().profile,added=null,skipped=0,bad=null;
  for(const f of files){
    if(mainFonts(p,role).length>=MAXF){skipped++;continue}
    const buf=await f.arrayBuffer();try{fontChars(buf)}catch(e){bad=f.name;continue}
    added={id:"f"+Date.now().toString(36)+Math.random().toString(36).slice(2,6),name:f.name.replace(/\.[^.]+$/,""),role,format:f.name.split(".").pop().toLowerCase(),data:bufToB64(buf),spacing:.9,scale:1,stroke:.022};
    p={...p,fonts:[...(p.fonts||[]),added]}}
  if(added){p={...p,use:{...p.use,[role]:{...p.use?.[role],sel:added.id}}};if(p.name==="LazyPen default")p.name="My profile";await applyProfile(p)}
  if(skipped)say(`You can keep up to ${MAXF} ${role==="marker"?"marker":"pen"} fonts. Remove one to add another.`);
  else if(bad)say(`${bad} isn't a TTF or OTF font.`);
  else if(added)say(`Added ${added.name}. LazyPen is writing with it now.`);
}
export async function removeFont(fd){
  if(!await ask(`Remove ${fd.name}?`,null,"The font is removed from this profile. Export the profile first if you might want it back."))return;
  const p=get().profile;await applyProfile({...p,fonts:p.fonts.filter(f=>f.id!==fd.id)});say(`Removed ${fd.name}.`);
}

/* ---------- the profile itself ---------- */
export async function applyProfile(p,{save=true,redraw=true}={}){
  p=withIds(p);set({profile:p});setLayout(p.layout);setForceHand(p.handDrawn);
  await loadFonts(p);
  if(save)await DB.kset("profile",p);
  if(redraw){clearCache();draw()}
}
let timer,needDraw=false;
export function editProfile(patch,redraw=false){
  set({profile:{...get().profile,...patch}});needDraw=needDraw||redraw;
  clearTimeout(timer);timer=setTimeout(async()=>{const p=get().profile;
    if(needDraw){needDraw=false;setLayout(p.layout);setForceHand(p.handDrawn);clearCache();draw()}
    await DB.kset("profile",p)},300);
}
// A profile file on top of the standard one (or, for loose fonts, on top of the current one)
export function mergeProfile(d,fontsOnly){
  const base=fontsOnly?structuredClone(get().profile):freshProfile(),fonts=fontsOnly?[...d.fonts,...base.fonts.filter(f=>roleOf(f)==="marker"&&!d.fonts.some(n=>roleOf(n)==="marker"))]:d.fonts;
  const p={...base,...d,fonts,layout:d.layout||base.layout||{},defaults:{...base.defaults,...d.defaults},styles:keepStyles(d.styles)};
  if(fontsOnly&&p.name==="LazyPen default")p.name="My handwriting";return p;
}
export async function importProfile(file){
  if(!file)return;
  try{const{profile,fontsOnly,notes}=await readProfileFiles([file]);
    if(!profile){say(notes.find(n=>n.level==="bad").text);return}
    const p=mergeProfile(profile,fontsOnly);await applyProfile(p);
    const nb=get().settings.nameblock;if(p.defaults.nameblock&&(!nb||/^Your Name/.test(nb)))setSetting("nameblock",p.defaults.nameblock);
    say(`Profile “${p.name||"imported"}” is active.`);
  }catch(e){console.error(e);say("That file isn't a LazyPen profile.")}
}
// Change settings of the loaded fonts; patch(font) returns the change or null
let fontTimer;
export function updateFonts(patch){
  const p=get().profile;set({profile:{...p,fonts:p.fonts.map(f=>{const c=patch(f);return c?{...f,...c}:f})}});
  clearTimeout(fontTimer);fontTimer=setTimeout(()=>applyProfile(get().profile),200);
}
export async function exportProfile(){
  const p=get().profile,nm=(p.name||"my").replace(/[^\w\s-]/g,"").trim().replace(/\s+/g,"-").toLowerCase()||"my";
  await saveFile(new Blob([JSON.stringify(p,null,1)],{type:"application/json"}),`${nm}-lazypen-profile.json`);say("Profile exported.");
}
export async function resetProfile(){
  if(!await ask("Reset to the LazyPen default profile?",null,"Your fonts, layout, prompt and guide go back to the defaults. Saved styles stay. Export your profile first if you want to keep it."))return;
  await applyProfile({...freshProfile(),styles:keepStyles()});say("Default profile restored.");
}
export async function resetPrompt(){
  if(await ask("Reset the LLM prompt?",null,"It goes back to the LazyPen default prompt."))editProfile({prompt:LLM_PROMPT});
}
export async function loadProfile(){const p=await DB.kget("profile");await applyProfile(validProfile(p)?p:freshProfile(),{save:false,redraw:false})}

/* ---------- copying text ---------- */
export async function copyText(s,msg){try{await navigator.clipboard.writeText(s);say(msg)}catch(e){say("Select the text and copy it.")}}
export async function copyPrompt(){
  try{await navigator.clipboard.writeText(get().profile?.prompt||LLM_PROMPT);say("Prompt copied. Paste it into ChatGPT/Claude, then add your assignment.")}
  catch(e){set({tab:"prompt"});setTimeout(()=>{const t=document.getElementById("promptText");t.focus();t.select();
    let ok=false;try{ok=document.execCommand("copy")}catch(_){}say(ok?"Prompt copied.":"Select the prompt text and copy it.")},0)}
}
