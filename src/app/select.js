// Selecting on the page: drag over words, click a line, double-click to edit it,
// Shift+click to extend, Ctrl+click to add, drag from the margin to take whole lines, Ctrl+A for everything.
import{get,set,go}from"./store.js";
import{openItem,removeSel}from"./items.js";
import{openInline}from"./inline.js";
import{W}from"../engine/config.js";
import{undoFormat,redoFormat,formatSel,lookOfSel,fieldsOfSel}from"./format.js";

let el=null,atoms=[],total=new Map(),figs=[],boxes=[],anchor=null;
const keyOf=a=>a.kind+":"+a.line,EDITABLE="input,textarea,select,[contenteditable]";
// atoms: the smallest things that can be selected, in reading order. A word, or a table, equation, chart…
export function setHits(hits){
  atoms=[];figs=[];total=new Map();
  hits.forEach((list,p)=>{for(const h of list){
    if(h.kind==="fig"){figs.push({p,...h});continue}
    const base={p,kind:h.kind,line:h.line,bullet:h.bullet,key:keyOf(h),y:h.y,h:h.h};
    if(h.words)for(const w of h.words)atoms.push({...base,i:w.i,x:w.x,w:w.w});else atoms.push({...base,i:null,x:h.x,w:h.w})}});
  atoms.forEach((a,n)=>{a.n=n;total.set(a.key,(total.get(a.key)||0)+1)});
}
export const linesOf=kind=>[...new Set(atoms.filter(a=>a.kind===kind).map(a=>a.line))];
const selFrom=list=>{const m=new Map();for(const a of list){let it=m.get(a.key);if(!it)m.set(a.key,it={kind:a.kind,line:a.line,bullet:a.bullet,words:[]});if(a.i==null)it.words=null;else if(it.words&&!it.words.includes(a.i))it.words.push(a.i)}
  const items=[...m.values()];for(const it of items)if(it.words&&it.words.length===total.get(keyOf(it)))it.words=null;return items.length?{items,all:false}:null};
const holds=sel=>{const m=new Map(sel.items.map(i=>[keyOf(i),i])),kinds=new Set(sel.items.map(i=>i.kind));return a=>{if(sel.all)return kinds.has(a.kind);const i=m.get(a.key);return!!i&&(!i.words||a.i==null||i.words.includes(a.i))}};
// where an item starts: its page, and its place on it
export function placeOf(kind,line){
  const all=atoms.filter(a=>a.kind===kind&&a.line===line),l=all.filter(a=>a.p===all[0].p);if(!l.length||!el)return null;
  const x=Math.min(...l.map(a=>a.x)),y=Math.min(...l.map(a=>a.y));return{page:el.children[l[0].p],x,y,w:Math.max(...l.map(a=>a.x+a.w))-x,h:Math.max(...l.map(a=>a.y+a.h))-y};
}
// lines were added or removed below `line`, and the page isn't redrawn yet
export function shiftLines(line,by){if(!by)return;total=new Map();for(const a of atoms){if(a.line>line){a.line+=by;a.key=keyOf(a)}total.set(a.key,(total.get(a.key)||0)+1)}}
// select an item and bring it into view, once the page is redrawn. open: start typing in it
let wanted=null;
export const showItem=(line,open=false)=>{wanted={line,open}};
export function settle(){
  const w=wanted;wanted=null;if(!w||!el)return;const l=atoms.filter(a=>a.line===w.line);if(!l.length)return;
  anchor=l[0].n;select(selFrom(l));boxes[0]?.scrollIntoView({block:"nearest"});if(w.open)openInline(l[0].kind,w.line,true);else reveal();
}
const picked=()=>get().sel?atoms.filter(holds(get().sel)):[];
export function select(sel){set({sel});paint()}
export function selectSimilar(on=true){const{sel}=get();if(sel)select({...sel,all:on,...(on?{items:sel.items.map(i=>({...i,words:null}))}:{})})}

/* ---------- showing it ---------- */
export function paint(){
  for(const b of boxes)b.remove();boxes=[];if(!el)return;
  const list=picked();if(get().sel&&!list.length){set({sel:null});return}
  let r=null;const flush=()=>{const pg=r&&el.children[r.p];if(!pg)return;const b=document.createElement("div");b.className="pick";
    b.style.cssText=[["left",r.x-6],["top",r.y+1],["width",r.w+12],["height",r.h-2]].map(([k,v])=>`${k}:calc(var(--k)*${v}px)`).join(";");pg.append(b);boxes.push(b)};
  for(const a of list){if(r&&r.p===a.p&&r.key===a.key&&r.y===a.y&&a.i!=null&&a.n===r.n+1){r.w=a.x+a.w-r.x;r.n=a.n}else{flush();r={...a}}}
  flush();
}
/* ---------- finding what is under the pointer ---------- */
function where(cx,cy){
  let best=null;[...el.children].forEach((pg,p)=>{const r=pg.firstChild.getBoundingClientRect(),d=cy<r.top?r.top-cy:cy>r.bottom?cy-r.bottom:0;if(!best||d<best.d)best={d,p,r}});
  if(!best)return null;const k=W/best.r.width;return{p:best.p,x:(cx-best.r.left)*k,y:(cy-best.r.top)*k,off:best.d>0};
}
function nearest(pt){
  let best=null;for(const a of atoms){if(a.p!==pt.p)continue;const dy=pt.y<a.y?a.y-pt.y:pt.y>a.y+a.h?pt.y-a.y-a.h:0,dx=pt.x<a.x?a.x-pt.x:pt.x>a.x+a.w?pt.x-a.x-a.w:0;
    if(!best||dy<best.dy-.5||Math.abs(dy-best.dy)<=.5&&dx<best.dx)best={a,dy,dx}}
  return best;
}
const under=pt=>{const n=nearest(pt);return n&&n.dy<=8&&n.dx<=34?n.a:null};
const figAt=pt=>figs.find(f=>f.p===pt.p&&pt.x>=f.x&&pt.x<=f.x+f.w&&pt.y>=f.y&&pt.y<=f.y+f.h);
const between=(a,b,whole)=>{const[lo,hi]=a.n<b.n?[a.n,b.n]:[b.n,a.n];let l=atoms.slice(lo,hi+1);if(whole){const ks=new Set(l.map(x=>x.key));l=atoms.filter(x=>ks.has(x.key))}return l};

/* ---------- mouse ---------- */
let drag=null,dragged=false,timer;
function down(e){
  dragged=false;if(e.button||e.pointerType==="touch"||e.target.tagName!=="CANVAS")return;
  const pt=where(e.clientX,e.clientY),n=nearest(pt);if(!n)return;
  if(document.activeElement?.matches?.(EDITABLE))document.activeElement.blur();
  const left=Math.min(...atoms.filter(a=>a.key===n.a.key).map(a=>a.x));
  drag={x:e.clientX,y:e.clientY,from:e.shiftKey&&anchor!=null&&atoms[anchor]||n.a,whole:pt.x<left-24,keep:e.ctrlKey||e.metaKey?picked():[],last:-1};
  window.addEventListener("pointermove",move);window.addEventListener("pointerup",up,{once:true});window.addEventListener("pointercancel",up,{once:true});
}
function move(e){
  if(!drag)return;drag.cx=e.clientX;drag.cy=e.clientY;
  if(!dragged){if(Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<5)return;dragged=true;anchor=drag.from.n;el.classList.add("dragging");timer=setInterval(roll,30)}
  extend();
}
function extend(){const n=nearest(where(drag.cx,drag.cy));if(!n||n.a.n===drag.last)return;drag.last=n.a.n;select(selFrom([...drag.keep,...between(drag.from,n.a,drag.whole)]))}
function roll(){const r=el.getBoundingClientRect(),d=drag.cy<r.top+50?drag.cy-r.top-50:drag.cy>r.bottom-90?drag.cy-r.bottom+90:0;if(d){el.scrollTop+=d*.35;extend()}} // keep going past the edge
// the tray must not cover what was just selected. After a click this waits, so a double-click finds the page where it was
let revealT;
function reveal(ms=70){clearTimeout(revealT);revealT=setTimeout(()=>{const last=boxes[boxes.length-1],tray=document.querySelector(".dock.on");if(!el||!last||!tray)return;
  const b=last.getBoundingClientRect(),over=b.bottom+14-tray.getBoundingClientRect().top,room=boxes[0].getBoundingClientRect().top-el.getBoundingClientRect().top-10;
  if(over>0&&room>0)el.scrollBy({top:Math.min(over,room),behavior:"smooth"})},ms)}
function up(){if(dragged)reveal();clearInterval(timer);el?.classList.remove("dragging");window.removeEventListener("pointermove",move);window.removeEventListener("pointerup",up);window.removeEventListener("pointercancel",up);drag=null}
function click(e){
  if(dragged){dragged=false;return}
  if(e.target.closest?.("button"))return;
  const pt=e.target.tagName==="CANVAS"?where(e.clientX,e.clientY):null,a=pt&&under(pt),f=pt&&!a&&figAt(pt);
  if(f){select(null);go("figs");set({figTarget:f.id});return}
  if(!a){if(!e.ctrlKey&&!e.shiftKey)select(null);return}
  const whole=atoms.filter(x=>x.key===a.key);
  if(e.shiftKey&&anchor!=null&&atoms[anchor]){select(selFrom(between(atoms[anchor],a,false)));return}
  if(e.ctrlKey||e.metaKey){const had=picked(),on=had.some(x=>x.key===a.key);select(selFrom(on?had.filter(x=>x.key!==a.key):[...had,...whole]));anchor=a.n;return}
  anchor=a.n;select(selFrom(whole));reveal(420);
}
function dbl(e){const pt=e.target.tagName==="CANVAS"&&where(e.clientX,e.clientY),a=pt&&under(pt);if(!a||e.ctrlKey||e.shiftKey)return;clearTimeout(revealT);openItem(a.kind,a.line)}

/* ---------- keyboard ---------- */
function keys(e){
  if(e.target.closest?.(EDITABLE+",.dlg")||document.querySelector(".dlg"))return;
  const{sel}=get(),k=e.key.toLowerCase(),mod=e.ctrlKey||e.metaKey;let done=true;
  if(k==="escape"&&sel)select(null);
  else if(sel&&(k==="delete"||k==="backspace"))removeSel();
  else if(sel&&k==="enter"&&!mod&&sel.items.length===1&&!e.target.closest?.("button"))openItem(sel.items[0].kind,sel.items[0].line);
  else if(mod&&k==="a"&&atoms.length)select(selFrom(atoms));
  else if(mod&&(k==="z"&&e.shiftKey||k==="y"))redoFormat();
  else if(mod&&k==="z")undoFormat();
  else if(mod&&sel&&(k==="b"||k==="u"||k==="h")){const f={b:"marker",u:"underline",h:"hl"}[k];if(fieldsOfSel(sel).has(f)){const v=lookOfSel(get())[f];formatSel(f,k==="u"?(v&&v!=="none"?"none":"single"):!v)}}
  else done=false;
  if(done)e.preventDefault();
}
export function mountSelect(node){
  el=node;el.addEventListener("pointerdown",down);el.addEventListener("click",click);el.addEventListener("dblclick",dbl);document.addEventListener("keydown",keys);
  return()=>{el=null;document.removeEventListener("keydown",keys)};
}
