// Formatting: ready-made styles, how each kind of item looks in this project, and whatever is selected on the page.
// A selection is {items:[{kind,line,bullet,words}],all}. words: the selected word numbers, or null for the whole item.
// all: every item of those kinds, also ones written later.
import{get,set,ask,say}from"./store.js";
import{mergeLayout}from"../engine/config.js";
import{changed,swapText}from"./projects.js";
import{editProfile}from"./profile.js";
import{cleanSettings}from"./options.js";
import{linesOf}from"./preview.js";

export const HEADINGS=["title","h1","h2","h3"];
export const KINDS={title:["Title","titles"],h1:["Question heading","question headings"],h2:["Part heading","part headings"],h3:["Label","labels"],body:["Text","text lines"],
  equations:["Equation","equations"],tables:["Table","tables"],code:["Code","code blocks"],diagrams:["Chart","charts"],nameBlock:["Name block","name block"]};
const HF=["marker","color","weight","size","underline","hl","strike","align","case"];
// what can be changed for each kind
export const FIELDS={title:HF,h1:HF,h2:HF,h3:HF,body:HF.slice(0,8),equations:["color","weight","size","align"],tables:["color","header","weight","size"],code:["color","weight","size"],diagrams:["color","weight"],nameBlock:["color","weight","size","position"]};
const WORDY=new Set(["marker","color","weight","size","underline","hl","strike"]); // possible on single words
const LIMITS={size:[.6,1.8],weight:[.4,2.4]};

/* ---------- undo and redo ---------- */
let past=[],next=[],lastKey="",lastAt=0;
const shot=()=>{const{settings,style,marks,text}=get();return{settings,style,marks,text}};
const flags=()=>({canUndo:past.length>0,canRedo:next.length>0});
export function remember(key){
  const now=Date.now();if(key!==lastKey||now-lastAt>900){past=[...past.slice(-60),shot()];next=[];set(flags())}
  lastKey=key;lastAt=now;
}
export function forgetPast(){if(past.length||next.length){past=[];next=[];lastKey="";set(flags())}}
function travel(from,to){const p=from.pop();if(!p)return;to.push(shot());lastKey="";if(p.text!==get().text){swapText(p.text);set({sel:null})}const{settings,style,marks}=p;set({settings,style,marks,...flags()});changed(true)}
export const undoFormat=()=>travel(past,next),redoFormat=()=>travel(next,past);

/* ---------- reading ---------- */
export const layoutNow=s=>mergeLayout(s.profile?.layout,s.style);
const markerOf=(s,kind,st)=>s.settings.marker==="1"&&(kind==="body"?!!st.marker:st.marker!==false);
const plain=(s,kind,st)=>({...st,size:+st.size||1,weight:+st.weight||1,marker:markerOf(s,kind,st),underline:st.underline||"none",hl:st.hl||false,strike:!!st.strike,align:st.align||"left"});
export const lookOf=(s,kind)=>plain(s,kind,layoutNow(s)[kind]);
// How the selection looks: a value where everything agrees, undefined where it differs
export function lookOfSel(s){
  const L=layoutNow(s),out={},seen=new Set();
  const add=(kind,st)=>{const p=plain(s,kind,st);for(const f of FIELDS[kind]){let v=p[f];if(f==="color"||f==="header")v=v==="head"?s.settings.headInk:!v||v==="body"?s.settings.bodyInk:v;if(!seen.has(f)){seen.add(f);out[f]=v}else if(out[f]!==v)out[f]=undefined}};
  for(const it of s.sel?.items||[]){const m=s.sel.all?null:s.marks[it.line],st={...L[it.kind],...m};
    if(!it.words){if(m?.w&&Object.keys(m.w).length)for(const w of Object.values(m.w))add(it.kind,{...st,...w});add(it.kind,st)}
    else for(const i of it.words)add(it.kind,{...st,...m?.w?.[i]})}
  return out;
}
export const fieldsOfSel=sel=>new Set((sel?.items||[]).flatMap(i=>FIELDS[i.kind]));
export function nameOfSel(sel){
  const{items,all}=sel,kinds=[...new Set(items.map(i=>i.kind))];
  if(all)return"All "+kinds.map(k=>KINDS[k][1]).join(", ").replace(/, ([^,]*)$/," and $1");
  if(items.length===1&&!items[0].words)return items[0].bullet?"Bullet point":KINDS[kinds[0]][0];
  const parts=items.filter(i=>i.words);if(items.length===1){const n=parts[0].words.length;return`${n} word${n>1?"s":""}`}
  return`${items.length} ${kinds.length===1?KINDS[kinds[0]][1]:"items"}`;
}

/* ---------- changing ---------- */
const without=(o,k)=>{const{[k]:_,...rest}=o||{};return rest};
const tidy=m=>{const o={...m};if(o.w){const w={};for(const i in o.w)if(Object.keys(o.w[i]).length)w[i]=o.w[i];if(Object.keys(w).length)o.w=w;else delete o.w}return Object.keys(o).length?o:null};
const put=(marks,line,m)=>{const t=m&&tidy(m);return t?{...marks,[line]:t}:without(marks,line)};
const dropWords=(m,f)=>m?.w?{...m,w:Object.fromEntries(Object.entries(m.w).map(([i,w])=>[i,without(w,f)]))}:m;
function markerOut(d){ // the marker was put away: take it out, but only for what is being changed now
  d.settings={...d.settings,marker:"1"};d.style={...d.style};for(const k of HEADINGS)d.style[k]={...d.style[k],marker:false}}
function forKind(d,kind,f,v){
  d.style={...d.style,[kind]:{...d.style[kind],[f]:v}};
  for(const line of linesOf(kind)){const m=d.marks[line];if(m)d.marks=put(d.marks,line,without(dropWords(m,f),f))}
}
const step=(f,cur,by)=>Math.round(Math.min(LIMITS[f][1],Math.max(LIMITS[f][0],cur+by))*100)/100;
// value, or {by} to make size and weight bigger or smaller from what each part has now
export function formatSel(f,value){
  const s=get(),{sel}=s;if(!sel)return;remember("sel"+f+JSON.stringify(sel.items.map(i=>[i.line,i.words])));
  const d={settings:s.settings,style:s.style,marks:s.marks},L=layoutNow(s),v=cur=>value?.by!=null?step(f,+cur||1,value.by):value;
  if(f==="marker"&&value&&d.settings.marker!=="1")markerOut(d);
  if(sel.all){for(const k of new Set(sel.items.map(i=>i.kind)))if(FIELDS[k].includes(f))forKind(d,k,f,v(L[k][f]))}
  else for(const it of sel.items){if(!FIELDS[it.kind].includes(f))continue;
    if(it.kind==="nameBlock"){forKind(d,it.kind,f,v(L.nameBlock[f]));continue}
    const m=d.marks[it.line]||{},base=m[f]??L[it.kind][f];
    if(it.words&&WORDY.has(f)){const w={...m.w};for(const i of it.words)w[i]={...w[i],[f]:v(w[i]?.[f]??base)};d.marks=put(d.marks,it.line,{...m,w})}
    else if(value?.by!=null&&m.w)d.marks=put(d.marks,it.line,{...m,[f]:v(base),w:Object.fromEntries(Object.entries(m.w).map(([i,w])=>[i,w[f]!=null?{...w,[f]:v(w[f])}:w]))});
    else d.marks=put(d.marks,it.line,{...dropWords(m,f),[f]:v(base)})}
  set(d);changed(true);
}
export function clearSel(){
  const{sel,style,marks}=get();if(!sel)return;remember("clear"+Date.now());const d={style,marks};
  for(const it of sel.items){
    if(sel.all||it.kind==="nameBlock"){d.style=without(d.style,it.kind);for(const l of linesOf(it.kind))d.marks=without(d.marks,l)}
    else if(it.words){const m=d.marks[it.line];if(m?.w){const w={...m.w};for(const i of it.words)delete w[i];d.marks=put(d.marks,it.line,{...m,w})}}
    else d.marks=without(d.marks,it.line)}
  set(d);changed(true);
}
// Turn lines into a title, heading, text or bullet point: this changes the start of the line in the text
export const TURN=[["title","Title"],["h1","Question heading"],["h2","Part heading"],["h3","Label"],["body","Text"],["bullet","Bullet point"]];
const START={title:"TITLE: ",h1:"# ",h2:"## ",h3:"### ",body:"",bullet:"- "};
export const canTurn=sel=>!!sel&&!sel.all&&sel.items.length>0&&sel.items.every(i=>HEADINGS.includes(i.kind)||i.kind==="body");
export function turnInto(to){
  const{sel,text}=get();if(!canTurn(sel))return;remember("turn"+Date.now());
  const ls=text.replace(/\r/g,"").split("\n"),kind=to==="bullet"?"body":to;
  for(const{line}of sel.items)ls[line]=START[to]+ls[line].replace(/^\s*(TITLE:\s*|#{1,6}\s+|[-*•+]\s+)/i,"");
  swapText(ls.join("\n"));set({sel:{...sel,items:sel.items.map(i=>({...i,kind,bullet:to==="bullet"}))}});changed(true);
}
// One kind of item, from the Headings section
export function setKind(kind,f,value){
  const{settings,style,marks}=get(),d={settings,style,marks};remember([kind,f].join());
  if(f==="marker"&&value&&settings.marker!=="1")markerOut(d);
  forKind(d,kind,f,value);set(d);changed(true);
}
export function clearKind(kind){remember("clear"+kind);let{style,marks}=get();for(const l of linesOf(kind))marks=without(marks,l);set({style:without(style,kind),marks});changed(true)}
// The two main pens. The last choice wins: items that had their own colour follow again.
export function setInk(which,value){
  remember(which);const{settings,profile}=get(),style={...get().style},base=mergeLayout(profile?.layout),ref=which==="headInk"?"head":"body";
  for(const k in style)for(const f of["color","header"])if(style[k][f]&&(base[k]?.[f]||"body")===ref)style[k]=without(style[k],f);
  set({settings:{...settings,[which]:value},style});changed(true);
}
export function setHeadingPen(v){
  remember("headpen");const style={...get().style};for(const k of HEADINGS)style[k]=without(style[k],"marker");
  set({settings:{...get().settings,marker:v},style});changed(true);
}

/* ---------- ready-made styles ---------- */
const PART=["paper","margins","lineGap","bodyInk","headInk","hlColor","marker","penWeight","markerWeight"]; // settings that belong to a style
const und=(k,u="single")=>({[k]:{underline:u}});
export const PRESETS=[
  {name:"Classic",settings:{},style:{}},
  {name:"One blue pen",settings:{bodyInk:"blue",headInk:"blue",marker:"0"},style:{...und("title"),...und("h1")}},
  {name:"Black and red",settings:{headInk:"red"},style:{title:{underline:"double"},h1:{underline:"single"},h2:{marker:false}}},
  {name:"Lined notebook",settings:{paper:"ruled",bodyInk:"blue",headInk:"black"},style:{...und("h1"),h2:{marker:false,underline:"single"},h3:{marker:false}}},
  {name:"Colourful notes",settings:{paper:"dots",margins:"none",hlColor:"pink",headInk:"purple"},style:{h1:{color:"red"},h2:{color:"green"},h3:{color:"purple"},bullets:{style:"arrow"}}},
  {name:"Lab sheet",settings:{paper:"grid",margins:"none",headInk:"black"},style:{title:{underline:"double"},h1:{underline:"single"},equations:{color:"blue"},diagrams:{color:"pencil"}}},
  {name:"Pencil",settings:{bodyInk:"pencil",headInk:"pencil",markerWeight:"0.8"},style:{...und("h1")}}
];
export function usePreset(p){
  remember("preset"+p.name);const s={};for(const k of PART)s[k]=p.settings[k];
  const def=cleanSettings({...s,margins:s.margins??"left"});for(const k of PART)s[k]=def[k];
  set({settings:{...get().settings,...s},style:structuredClone(p.style||{})});changed(true);say(`“${p.name}” is on. Undo brings the old look back.`);
}
export async function savePreset(){
  const name=await ask("Save this style","My style",null);if(!name)return;
  const{settings,style,profile}=get(),s={};for(const k of PART)s[k]=settings[k];
  editProfile({styles:[...(profile.styles||[]).filter(p=>p.name!==name),{name,settings:s,style}]});say(`Saved “${name}”. You can use it in every project.`);
}
export async function removePreset(name){
  if(await ask(`Remove the style “${name}”?`,null,"Pages that already use it keep their look."))editProfile({styles:(get().profile.styles||[]).filter(p=>p.name!==name)});
}
