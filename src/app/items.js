// Items in the text (tables, equations, charts, flowcharts…): finding their lines, adding, changing and removing them,
// and turning them into something a form can edit, and back.
import{get,set,say}from"./store.js";
import{parseDoc}from"../engine/parse.js";
import{parseGraph,parseFlow}from"../engine/diagrams.js";
import{editText}from"./projects.js";
import{showItem,select}from"./select.js";
import{openInline}from"./inline.js";

const linesNow=()=>get().text.replace(/\r/g,"").split("\n");
// The source lines [from,to] of the item that starts at (or contains) a line
export function rangeOf(line,text=get().text){
  const n=text.replace(/\r/g,"").split("\n").length,starts=[...new Set(parseDoc(text).map(b=>b.line))];
  const k=starts.findLastIndex(s=>s<=line);return k<0?[line,line]:[starts[k],(starts[k+1]??n)-1];
}
// Equations that follow each other are edited together
function groupOf(line){
  const eq=new Set(parseDoc(get().text).filter(b=>b.t==="eq").map(b=>b.line));let[from,to]=rangeOf(line);
  if(!eq.has(from))return[from,to];
  while(from>0){const[a]=rangeOf(from-1);if(!eq.has(a))break;from=a}
  while(eq.has(to+1))to=rangeOf(to+1)[1];
  return[from,to];
}
// new items go below what is selected on the page, or else where the cursor is in the text box
let caret=null;
export const setCaret=el=>{caret={text:el.value,line:el.value.slice(0,el.selectionStart).split("\n").length-1}};
function place(){
  const{sel,text}=get(),ls=linesNow();
  if(sel){const l=Math.max(...sel.items.map(i=>i.line));return l<0?0:rangeOf(l)[1]+1}
  if(caret&&caret.text===text&&text){const[from,to]=rangeOf(caret.line);return ls[from].trim()?to+1:from}
  let n=ls.length;while(n>0&&!ls[n-1].trim())n--;return n;
}
export function insertLines(src,open){
  const ls=linesNow(),row=l=>/^\s*\|/.test(l||""),table=row(src);let at=place();
  if(table&&row(ls[at]))ls.splice(at,0,""); // two tables in a row need a gap
  if(table&&row(ls[at-1]))ls.splice(at++,0,"");
  ls.splice(at,0,...src.split("\n"));
  set({sel:null});editText(ls.join("\n"));caret=null;showItem(at,open);return at;
}
export function replaceLines([from,to],src){
  const ls=linesNow();ls.splice(from,to-from+1,...(src==null?[]:src.split("\n")));
  set({sel:null});editText(ls.join("\n"));if(src!=null)showItem(from);
}
export function removeSel(){
  const{sel}=get();if(!sel)return;
  if(sel.items.some(i=>i.words)){say("Double-click the line to change or remove its words.");return}
  const gone=new Set();for(const i of sel.items){if(i.line<0)continue;const[a,b]=rangeOf(i.line);for(let k=a;k<=b;k++)gone.add(k)}
  if(!gone.size)return;select(null);editText(linesNow().filter((_,i)=>!gone.has(i)).join("\n"));say("Removed. Undo brings it back.");
}

/* ---------- the Insert menu ---------- */
const QUICK={h1:"# New question",h2:"## New part",h3:"### Label:",body:"New text",bullet:"- New point"};
export function insertItem(type,data){
  if(QUICK[type])return void insertLines(QUICK[type],true);
  if(type==="page"){insertLines("---");say("Whatever comes next starts on a new page.");return}
  set({item:{type,data:data||blank(type),range:null}});
}
// double-click, or Edit
export function openItem(kind,line){
  if(!["tables","equations","code","diagrams"].includes(kind))return openInline(kind,line);
  const range=kind==="equations"?groupOf(line):rangeOf(line),src=linesNow().slice(range[0],range[1]+1);
  const type={tables:"table",equations:"eq",code:"code"}[kind]||(/^\s*```\s*(graph|chart|plot)\s*$/i.test(src[0])?"chart":"flow");
  set({item:{type,data:read[type](src),range}});
}
export function saveItem({type,range},data){
  const src=write[type](data);if(!src)return "There is nothing in it yet.";
  if(range)replaceLines(range,src);else insertLines(src);
  set({item:null});
}

/* ---------- text <-> form ---------- */
const cell=s=>s.replace(/\s*\n\s*/g," ").replace(/\|/g,"/").trim(),name=s=>s.replace(/[\[\](){}|]/g," ").replace(/-->|->|==>|=>|→/g," to ").replace(/--+/g,"-").replace(/\s+/g," ").trim();
export const table=(r,c)=>({rows:Array.from({length:r},()=>Array(c).fill(""))});
export const blank=type=>({table:()=>table(3,3),figure:()=>({}),eq:()=>({steps:""}),code:()=>({code:""}),
  chart:()=>({type:"line",title:"",x:"",y:"",series:[""],rows:[["",""],["",""],["",""]]}),
  flow:()=>({dir:"TD",steps:[{id:1,shape:"round",text:"Start",next:[{to:2,label:""}]},{id:2,shape:"rect",text:"",next:[]}]})})[type]();
export const read={
  table:src=>{const b=parseDoc(src.join("\n")).find(b=>b.t==="table"),rows=(b?.rows||[[""]]).map(r=>r.map(c=>c.replace(/\u200b/g,""))),n=Math.max(...rows.map(r=>r.length));return{rows:rows.map(r=>[...r,...Array(n-r.length).fill("")])}},
  eq:src=>({steps:parseDoc(src.join("\n")).filter(b=>b.t==="eq").map(b=>b.tex).join("\n")}),
  code:src=>({code:src.slice(1).join("\n").replace(/\n?\s*```\s*$/,""),lang:src[0].trim().slice(3).trim()}),
  chart:src=>{const G=parseGraph(src.slice(1)),n=Math.max(1,...G.rows.map(r=>r.length-1));return{type:G.type,title:G.title,x:G.x,y:G.y,series:Array.from({length:n},(_,i)=>G.series[i]||""),rows:G.rows.map(r=>Array.from({length:n+1},(_,i)=>r[i]==null?"":String(r[i])))}},
  flow:src=>{const F=parseFlow(src.slice(1).filter(l=>!/^\s*```/.test(l))),ids=new Map(F.nodes.map((n,i)=>[n.id,i+1]));
    return{dir:F.dir,steps:F.nodes.map(n=>({id:ids.get(n.id),shape:n.shape,text:n.label,next:F.edges.filter(e=>e.a===n.id).map(e=>({to:ids.get(e.b),label:e.label||""}))}))}}
};
const SHAPE={rect:["[","]"],round:["(",")"],circle:["((","))"],diamond:["{","}"]};
export const write={
  table:({rows})=>{const r=rows.map(r=>r.map(cell));if(!r.some(r=>r.some(Boolean)))return"";const line=r=>"| "+r.join(" | ")+" |";
    // an empty row would be read as the line below the header, so it gets a space that shows as nothing
    const body=r.map(x=>x.some(Boolean)?line(x):line(x.map(()=>"\u200b")));return[body[0],"|"+r[0].map(()=>"---").join("|")+"|",...body.slice(1)].join("\n")},
  eq:({steps})=>steps.split("\n").map(s=>s.replace(/\$/g,"").trim()).filter(Boolean).map(s=>`$$ ${s} $$`).join("\n"),
  code:({code,lang})=>code.trim()?"```"+(lang||"")+"\n"+code.replace(/```/g,"'''").replace(/\s+$/,"")+"\n```":"",
  chart:({type,title,x,y,series,rows})=>{const label=s=>s.replace(/[:|,]/g," ").replace(/\s+/g," ").trim(),num=v=>{const n=parseFloat(String(v).replace(/[^\d.\-eE]/g,""));return isNaN(n)?null:n};
    const good=rows.map(r=>[label(r[0]),...r.slice(1).map(num)]).filter(r=>r[0]&&r.slice(1).every(v=>v!=null));if(!good.length)return"";
    return["```graph","type: "+type,...(title.trim()?["title: "+title.trim()]:[]),...(x.trim()?["x: "+x.trim()]:[]),...(y.trim()?["y: "+y.trim()]:[]),...(series.length>1||series[0]?.trim()?["series: "+series.map((s,i)=>s.replace(/,/g," ").trim()||"Line "+(i+1)).join(", ")]:[]),
      ...good.map(([l,...v])=>`${/^(type|title|x|y|xlabel|ylabel|series)$/i.test(l)?l+".":l}: ${v.join(", ")}`),"```"].join("\n")},
  flow:({dir,steps})=>{const S=steps.map(s=>({...s,text:name(s.text)})).filter(s=>s.text);if(!S.length)return"";
    const twice=t=>S.filter(s=>s.text===t).length>1,known=new Map(S.map(s=>[s.id,s])),seen=new Set();
    const node=s=>{const id=twice(s.text)?"s"+s.id:"";if(id&&seen.has(s.id))return id;seen.add(s.id);const[a,b]=SHAPE[s.shape]||SHAPE.rect;return id+a+s.text+b};
    const out=[];for(const s of S){const next=s.next.filter(n=>known.has(n.to));if(!next.length){if(!seen.has(s.id)&&!S.some(o=>o.next.some(n=>n.to===s.id)))out.push(node(s));continue}
      for(const n of next){const l=n.label.replace(/\|/g," ").trim();out.push(`${node(s)} ->${l?`|${l}|`:""} ${node(known.get(n.to))}`)}}
    return["```flow",...(dir==="LR"?["direction: LR"]:[]),...out,"```"].join("\n")}
};
