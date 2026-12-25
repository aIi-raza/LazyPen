// The page preview: light-weight, finishes only pages near the screen, reuses unchanged pages.
// Pages are canvases managed here directly; React only provides the empty scroll area.
import{get,set,say,ls}from"./store.js";
import{W,CFG,LAYOUT,configure}from"../engine/config.js";
import{seed}from"../engine/random.js";
import{render}from"../engine/render.js";
import{finish,draft,showThrough}from"../engine/scan.js";
import{exporting}from"./files.js";
import{redoPage}from"./projects.js";
import{setHits,paint,settle,mountSelect}from"./select.js";
export{linesOf}from"./select.js";

export const frame=()=>new Promise(r=>requestAnimationFrame(()=>setTimeout(r,0)));
const PREVIEW_SC={fast:.4,balanced:.55,sharp:.75};
const cache=new Map(),pending=new Map(),visible=new Set();
let el=null,io=null;

export function mountPreview(node){
  el=node;
  io=new IntersectionObserver(es=>{for(const e of es){if(e.isIntersecting)visible.add(e.target);else visible.delete(e.target)}kick()},{root:el,rootMargin:"900px 0px"});
  const unselect=mountSelect(el);
  const ro=new ResizeObserver(()=>{if(get().zoom==="fit")applyZoom()});ro.observe(el);
  return()=>{unselect();io.disconnect();ro.disconnect();el.replaceChildren();pending.clear();visible.clear();el=null};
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

// While the opening animation plays, only the first two pages are written, so it runs smoothly. The rest follows.
let partly=false;
const opening=()=>{const s=document.getElementById("splash");return!!s&&!s.classList.contains("out")};
export const drawRest=()=>{if(partly)draw()};
let gen=0,drawing=false,timer;
export async function draw(){
  const my=++gen;clearTimeout(timer);if(!el)return;
  drawing=true;set({stale:false,status:"Writing…",progress:15});
  await frame();if(my!==gen||!el)return;
  const{settings,text,style,marks,prefs}=get(),sc=PREVIEW_SC[prefs.preview]||.55;
  configure(settings,text,style,marks);
  let inks;try{partly=opening();inks=render(sc,partly?2:undefined)}catch(e){console.error(e);drawing=false;set({status:"Couldn't draw part of the text: "+e.message,progress:0});return}
  setHits(inks.hits);el.style.setProperty("--k",zoomW()/W);
  const sk=JSON.stringify({...CFG,text:0,seed,sc,LAYOUT}),bm=showThrough();
  pending.clear();const rough=[];
  inks.forEach((ink,i)=>{
    const nb=bm==="back"?(inks.sig[i^1]??""):bm==="below"?(inks.sig[i+1]??""):"";
    const key=sk+"|"+i+"|"+inks.sig[i]+"|"+nb,pg=el.children[i]||newPage();
    pg.querySelector(".pfoot small").textContent=`Page ${i+1}`;pg.querySelector(".pfoot button").title=`Write page ${i+1} again with fresh natural variation. Other pages stay the same.`;
    if(cache.has(key))setCanvas(pg,cache.get(key));
    else{pending.set(pg,{inks,i,key,sc});
      if(visible.has(pg)||!visible.size&&i<1)setCanvas(pg,draft(ink,i,sc)); // pages further down follow one by one, so the window stays responsive
      else{rough.push(pg);const c=pg.firstChild,w=Math.round(W*sc),h=Math.round(H*sc);if(c.width!==w||c.height!==h){const e=document.createElement("canvas");e.width=w;e.height=h;setCanvas(pg,e)}}}
  });
  while(el.children.length>inks.length){io.unobserve(el.lastChild);visible.delete(el.lastChild);el.lastChild.remove()}
  paint();settle();
  drawing=false;set({pageCount:inks.length,progress:60,status:pending.size?"Finishing visible pages…":"Ready."});showStats();
  kick();
  for(const pg of rough){await frame();if(my!==gen||!el)return;const j=pending.get(pg);if(j)setCanvas(pg,draft(j.inks[j.i],j.i,j.sc))}
}
// redraw shortly after the last change (or only on request, if automatic updates are off)
export function later(now){ // now: formatting, which should show at once
  clearTimeout(timer);if(now){timer=setTimeout(draw,80);return}
  if(!get().prefs.auto){set({stale:true});say("Preview is out of date. Press Update preview (Ctrl+Enter).");return}
  const n=el?el.children.length:0;timer=setTimeout(draw,n>12?900:n>5?600:420);
}

