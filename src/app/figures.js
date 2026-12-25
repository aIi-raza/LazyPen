// Figure images. They belong to their [[figure: ...]] line, not to its number:
// when lines are added, removed or moved, the images follow.
// Images whose line was removed wait in the stash (saved with the project) and return if the line comes back.
import{FIGS,FIGSIZE,FIGMODE,FIGORIG,matchFigs,figDescs,similarDesc,processFigure}from"../engine/figures.js";
import{parseDoc}from"../engine/parse.js";
import{get,set,say,go}from"./store.js";
import{changed}from"./projects.js";
import{insertLines}from"./items.js";

let figText="",stash=[];const STASH_MAX=10;
const bump=()=>set({figVer:get().figVer+1});
const take=id=>({im:FIGS[id],size:FIGSIZE[id],mode:FIGMODE[id],orig:FIGORIG[id]});
function put(id,f){FIGS[id]=f.im;FIGSIZE[id]=f.size??75;FIGMODE[id]=f.mode||{mode:"ink",str:1};if(f.orig)FIGORIG[id]=f.orig}
function clear(){for(const o of [FIGS,FIGSIZE,FIGMODE,FIGORIG])for(const k in o)delete o[k]}
export const figLines=text=>parseDoc(text).filter(b=>b.t==="fig");
export const pngOf=im=>im._png||(im._png=im.toDataURL("image/png"));

export function syncFigs(){
  const was=figText,now=get().text;if(was===now)return;figText=now;
  if(!was.includes("[[")&&!now.includes("[["))return;
  const old=figDescs(was),desc=figDescs(now),map=matchFigs(was,now);
  if(old.length===desc.length&&map.every((a,b)=>a===b))return;
  const figs=old.map((_,i)=>FIGS[i]?take(i):null),t=get().figTarget,target=t==null?-1:map.indexOf(t);
  clear();
  map.forEach((a,b)=>{if(a>=0&&figs[a])put(b,figs[a])});
  for(const same of [(x,y)=>x===y,similarDesc])map.forEach((a,b)=>{if(a>=0||FIGS[b])return;
    const i=stash.findLastIndex(f=>same(f.desc,desc[b]));if(i>=0)put(b,stash.splice(i,1)[0])});
  figs.forEach((f,a)=>{if(f&&!map.includes(a))stash.push({desc:old[a],...f})});
  stash=stash.slice(-STASH_MAX);
  set({figTarget:target<0?null:target,figVer:get().figVer+1});
}

/* ---------- saving and loading with the project ---------- */
const pack=f=>({png:pngOf(f.im),size:f.size??75,orig:f.orig||null,mode:f.mode?.mode||"ink",str:f.mode?.str??1});
export function packFigs(){const figs={};for(const id in FIGS)figs[id]=pack(take(id));return{figs,figStash:stash.map(f=>({desc:f.desc,...pack(f)}))}}
const loadImg=src=>new Promise(ok=>{const im=new Image();im.onload=()=>ok(im);im.onerror=()=>ok(null);im.src=src});
async function unpack(f){
  const im=await loadImg(f.png);if(!im)return null;
  const c=document.createElement("canvas");c.width=im.width;c.height=im.height;c.getContext("2d").drawImage(im,0,0);
  c._png=f.png;c._v=(f.mode||"ink")[0]+(f.str??1);
  return{im:c,size:f.size,mode:{mode:f.mode||"ink",str:f.str??1},orig:f.orig};
}
export async function unpackFigs(p){
  const figs={},st=[];
  for(const id in p.figs||{}){const f=await unpack(p.figs[id]);if(f)figs[id]=f}
  for(const s of p.figStash||[]){const f=await unpack(s);if(f)st.push({desc:s.desc,...f})}
  return{figs,stash:st};
}
export function useFigs(loaded,text){clear();for(const id in loaded.figs)put(id,loaded.figs[id]);stash=loaded.stash;figText=text;set({figTarget:null});bump()}

/* ---------- changing figures ---------- */
export function setFigure(id,file){
  if(!file||!file.type.startsWith("image/"))return;
  const im=new Image();im.onload=()=>{
    const s=Math.min(1,1600/im.naturalWidth),o=document.createElement("canvas");o.width=Math.round(im.naturalWidth*s);o.height=Math.round(im.naturalHeight*s);o.getContext("2d").drawImage(im,0,0,o.width,o.height);
    FIGORIG[id]=o.toDataURL("image/jpeg",.88);
    const m=FIGMODE[id]||(FIGMODE[id]={mode:"ink",str:1});FIGS[id]=processFigure(im,m.mode,m.str);URL.revokeObjectURL(im.src);if(FIGSIZE[id]==null)FIGSIZE[id]=75;
    say(`Figure ${id+1} added.`);bump();changed()};
  im.onerror=()=>{URL.revokeObjectURL(im.src);say("That image couldn't be opened.")};
  im.src=URL.createObjectURL(file);
}
export function sizeFigure(id,size){FIGSIZE[id]=size;bump();changed()}
export async function redoFigure(id,mode,str){
  const src=FIGORIG[id],im=src&&await loadImg(src);if(!im||FIGORIG[id]!==src)return;
  FIGMODE[id]={mode,str};FIGS[id]=processFigure(im,mode,str);bump();changed();
}
// a new figure line with this picture, below the cursor or the selection
export function addPicture(file,desc){
  const at=insertLines(`[[figure: ${(desc||"").replace(/[\[\]]/g,"").trim()||"picture"}]]`),f=figLines(get().text).find(f=>f.line===at);if(f&&file)setFigure(f.id,file);
}
export function pasteFigure(e){
  const file=[...(e.clipboardData?.items||[])].filter(i=>i.kind==="file"&&i.type.startsWith("image/")).map(i=>i.getAsFile())[0];
  if(!file||e.defaultPrevented||e.clipboardData.getData("text/plain").trim())return; // Word and Excel add a picture of the text
  e.preventDefault();if(e.target.id==="txt"){addPicture(file);return}
  const figs=figLines(get().text);
  if(!figs.length){addPicture(file);return}
  let id=get().figTarget;if(id==null||id>=figs.length){const empty=figs.find(f=>!FIGS[f.id]);id=empty?empty.id:figs[figs.length-1].id}
  setFigure(id,file);go("figs");
}
