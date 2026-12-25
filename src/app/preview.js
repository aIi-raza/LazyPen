// The page preview: light-weight, finishes only pages near the screen, reuses unchanged pages.
// Pages are canvases managed here directly; React only provides the empty scroll area.
import{get,set,say,ls}from"./store.js";
import{W,CFG,LAYOUT,configure}from"../engine/config.js";
import{seed}from"../engine/random.js";
import{render}from"../engine/render.js";
import{finish,draft,showThrough}from"../engine/scan.js";
import{exporting}from"./files.js";
import{redoPage}from"./projects.js";

export const frame=()=>new Promise(r=>requestAnimationFrame(()=>setTimeout(r,0)));
const PREVIEW_SC={fast:.4,balanced:.55,sharp:.75};
const cache=new Map(),pending=new Map(),visible=new Set();
let el=null,io=null,hits=[];

export function mountPreview(node){
  el=node;
  io=new IntersectionObserver(es=>{for(const e of es){if(e.isIntersecting)visible.add(e.target);else visible.delete(e.target)}kick()},{root:el,rootMargin:"900px 0px"});
  el.addEventListener("click",onClick);el.addEventListener("dblclick",onDouble);el.addEventListener("pointermove",onMove);el.addEventListener("pointerleave",()=>hover(null));
  const ro=new ResizeObserver(()=>{if(get().zoom==="fit")applyZoom()});ro.observe(el);
  return()=>{io.disconnect();ro.disconnect();el.replaceChildren();pending.clear();visible.clear();el=null};
}

function zoomW(){const z=get().zoom,avail=el.clientWidth-40;return z==="fit"?Math.min(avail,900):Math.round(794*W/1654*+z)}
function applyZoom(){const w=zoomW();el.style.setProperty("--k",w/W);for(const c of el.querySelectorAll("canvas"))c.style.width=w+"px"}
export function setZoom(zoom){set({zoom});ls.set("hs-zoom",zoom);applyZoom()}
function setCanvas(pg,c){c.style.width=zoomW()+"px";if(pg.firstChild!==c)pg.replaceChild(c,pg.firstChild)}

function showStats(){const n=el.children.length;set({stats:pending.size?`${n-pending.size} of ${n} pages finished · the rest finish as you scroll`:""})}
let qTok=0;
async function kick(){
  const tok=++qTok;
  while(tok===qTok&&el){
    const job=[...pending.entries()].find(([pg])=>visible.has(pg));
    if(!job)break;
    const[pg,j]=job;pending.delete(pg);
    const c=finish(j.inks[j.i],j.i,j.inks,j.sc);cache.set(j.key,c);if(cache.size>90)cache.delete(cache.keys().next().value);
    if(pg.isConnected)setCanvas(pg,c);
    showStats();await frame();
  }
  if(tok===qTok&&!exporting&&!drawing)set({status:"Ready.",progress:0});
}
export const clearCache=()=>cache.clear();

function newPage(){
  const pg=document.createElement("div");pg.className="page";const f=document.createElement("div");f.className="pfoot";
  const rb=document.createElement("button");rb.type="button";rb.className="btn sm ghost";rb.innerHTML='<svg class="i"><use href="#i-dices"/></svg>Redo this page';
  rb.addEventListener("click",()=>redoPage([...el.children].indexOf(pg)));
  f.append(document.createElement("small"),rb);pg.append(document.createElement("canvas"),f);el.append(pg);io.observe(pg);return pg;
}

let gen=0,drawing=false,timer;
export async function draw(){
  const my=++gen;clearTimeout(timer);if(!el)return;
  drawing=true;set({stale:false,status:"Writing…",progress:15});
  await frame();if(my!==gen||!el)return;
  const{settings,text,style,marks,prefs}=get(),sc=PREVIEW_SC[prefs.preview]||.55;
  configure(settings,text,style,marks);
  let inks;try{inks=render(sc)}catch(e){console.error(e);drawing=false;set({status:"Couldn't draw part of the text: "+e.message,progress:0});return}
  hits=inks.hits;el.style.setProperty("--k",zoomW()/W);
  const sk=JSON.stringify({...CFG,text:0,seed,sc,LAYOUT}),bm=showThrough();
  pending.clear();
  inks.forEach((ink,i)=>{
    const nb=bm==="back"?(inks.sig[i^1]??""):bm==="below"?(inks.sig[i+1]??""):"";
    const key=sk+"|"+i+"|"+inks.sig[i]+"|"+nb,pg=el.children[i]||newPage();
    pg.querySelector(".pfoot small").textContent=`Page ${i+1}`;pg.querySelector(".pfoot button").title=`Write page ${i+1} again with fresh natural variation. Other pages stay the same.`;
    if(cache.has(key))setCanvas(pg,cache.get(key));
    else{setCanvas(pg,draft(ink,i,sc));pending.set(pg,{inks,i,key,sc})}
  });
  while(el.children.length>inks.length){io.unobserve(el.lastChild);visible.delete(el.lastChild);el.lastChild.remove()}
  placeSelection();
  drawing=false;set({pageCount:inks.length,progress:60,status:pending.size?"Finishing visible pages…":"Ready."});showStats();
  kick();
}
// redraw shortly after the last change (or only on request, if automatic updates are off)
export function later(now){ // now: formatting, which should show at once
  clearTimeout(timer);if(now){timer=setTimeout(draw,80);return}
  if(!get().prefs.auto){set({stale:true});say("Preview is out of date. Press Update preview (Ctrl+Enter).");return}
  const n=el?el.children.length:0;timer=setTimeout(draw,n>12?900:n>5?600:420);
}

/* ---------- clicking on the page ---------- */
export const pickbar=document.createElement("div");pickbar.className="pickbar"; // the format toolbar is shown in here
const hoverBox=document.createElement("div");hoverBox.className="pick hover";
let boxes=[];
const at=(box,h)=>{box.style.cssText=["left","top","width","height"].map((k,i)=>`${k}:calc(var(--k)*${[h.x-8,h.y-4,h.w+16,h.h+8][i]}px)`).join(";");return box};
const same=(h,s)=>h.kind===s.kind&&h.line===s.line&&h.id===s.id;
function find(e){
  if(e.target.tagName!=="CANVAS")return null;const pg=e.target.parentNode,page=[...el.children].indexOf(pg),r=e.target.getBoundingClientRect(),x=(e.clientX-r.left)*W/r.width,y=(e.clientY-r.top)*W/r.width;
  const h=(hits[page]||[]).filter(h=>x>h.x-14&&x<h.x+h.w+14&&y>h.y-6&&y<h.y+h.h+6).sort((a,b)=>a.w*a.h-b.w*b.h)[0];
  return h?{h,page,pg}:null;
}
let hovered=null;
function hover(f){const h=f?.h||null;if(h===hovered)return;hovered=h;if(h)f.pg.append(at(hoverBox,h));else hoverBox.remove();el?.classList.toggle("over",!!h)}
const onMove=e=>hover(find(e));
export function select(sel){set({sel});placeSelection()}
function onClick(e){
  if(pickbar.contains(e.target)||e.target.closest?.("button"))return;
  const f=find(e);if(!f){if(get().sel)select(null);return}
  if(f.h.kind==="fig"){select(null);set({tab:"figs",figTarget:f.h.id});return}
  const top=f.pg.getBoundingClientRect().top+f.h.y*zoomW()/W-el.getBoundingClientRect().top;
  select({kind:f.h.kind,line:f.h.line,id:f.h.id,bullet:f.h.bullet,page:f.page,below:top<300});
}
function onDouble(e){const f=find(e);if(f&&f.h.line>=0)editLine(f.h.line)}
export function editLine(line){ // jump to the item's text
  set({tab:"content"});
  setTimeout(()=>{const t=document.getElementById("txt"),ls=t.value.split("\n"),from=ls.slice(0,line).join("\n").length+(line?1:0);
    t.focus();t.setSelectionRange(from,from+ls[line].length);t.scrollTop=Math.max(0,t.scrollHeight*line/ls.length-t.clientHeight/3)},0);
}
// outline the selected item and put the toolbar next to it (again after every redraw, since things move)
function placeSelection(){
  hoverBox.remove();hovered=null;for(const b of boxes)b.remove();boxes=[];const sel=get().sel;if(!sel||!el){pickbar.remove();return}
  let page=hits[sel.page]?.some(h=>same(h,sel))?sel.page:hits.findIndex(p=>p.some(h=>same(h,sel)));
  if(page<0){pickbar.remove();set({sel:null});return}
  hits.forEach((p,i)=>p.filter(h=>same(h,sel)).forEach(h=>{const b=at(document.createElement("div"),h);b.className="pick";el.children[i]?.append(b);boxes.push(b)}));
  const hs=hits[page].filter(h=>same(h,sel)),x=Math.min(...hs.map(h=>h.x)),y0=hs[0].y,y1=Math.max(...hs.map(h=>h.y+h.h));
  pickbar.className="pickbar"+(sel.below?" below":"");pickbar.style.setProperty("--x",x-8);pickbar.style.setProperty("--y",sel.below?y1+14:y0-14);
  if(pickbar.parentNode!==el.children[page])el.children[page].append(pickbar);
}
