// Formatting: ready-made styles, how each kind of item looks in this project, and single items.
import{get,set,ask,say}from"./store.js";
import{mergeLayout}from"../engine/config.js";
import{changed}from"./projects.js";
import{editProfile}from"./profile.js";
import{cleanSettings}from"./options.js";

export const HEADINGS=["title","h1","h2","h3"];
export const KINDS={title:["Title","All titles"],h1:["Question heading","All question headings"],h2:["Part heading","All part headings"],h3:["Label","All labels"],body:["Text","All text"],
  equations:["Equation","All equations"],tables:["Table","All tables"],code:["Code","All code"],diagrams:["Graph / flowchart","All graphs and flowcharts"],nameBlock:["Name block","Name block"]};
// what can be changed for each kind
export const FIELDS={title:["pen","color","weight","size","underline","case","align"],h1:["pen","color","weight","size","underline","case","align"],h2:["pen","color","weight","size","underline","case","align"],h3:["pen","color","weight","size","underline","case","align"],
  body:["pen","color","weight","size","underline"],equations:["color","weight","size","align"],tables:["color","header","weight","size"],code:["color","weight","size"],diagrams:["color","weight"],nameBlock:["color","weight","size","position"]};
export const ONLY_ALL=["align:equations"]; // choices that can't differ between neighbours

/* ---------- undo ---------- */
let past=[],lastKey="",lastAt=0;
export function remember(key){
  const now=Date.now();if(key!==lastKey||now-lastAt>900){const{settings,style,marks}=get();past=[...past.slice(-40),{settings,style,marks}];set({canUndo:true})}
  lastKey=key;lastAt=now;
}
export function forgetPast(){if(past.length||get().canUndo){past=[];lastKey="";set({canUndo:false})}}
export function undoFormat(){const p=past.pop();if(!p)return;lastKey="";set({...p,canUndo:past.length>0});changed(true)}

/* ---------- reading ---------- */
export const layoutNow=s=>mergeLayout(s.profile?.layout,s.style);
export function lookOf(s,kind,line=-1){ // what an item looks like right now, for the controls
  const st={...layoutNow(s)[kind],...s.marks[line]};
  return{...st,size:+st.size||1,weight:+st.weight||1,marker:s.settings.marker==="1"&&(kind==="body"?!!st.marker:st.marker!==false)};
}
export const hasMark=(s,line)=>!!s.marks[line];

/* ---------- changing ---------- */
const without=(o,k)=>{const{[k]:_,...rest}=o||{};return rest};
function setMark(marks,line,patch){const m={...marks[line],...patch};for(const k in m)if(m[k]===undefined)delete m[k];return Object.keys(m).length?{...marks,[line]:m}:without(marks,line)}
export function setFormat(kind,line,one,field,value){
  remember([kind,one?line:"all",field].join());
  let{settings,style,marks}=get();
  if(field==="marker"&&value&&settings.marker!=="1"){ // the marker was put away: take it out for this item only
    settings={...settings,marker:"1"};style={...style};for(const k of HEADINGS)style[k]={...style[k],marker:false}}
  if(one)marks=setMark(marks,line,{[field]:value});
  else{style={...style,[kind]:{...style[kind],[field]:value}};if(marks[line])marks=setMark(marks,line,{[field]:undefined})}
  set({settings,style,marks});changed(true);
}
export function clearFormat(kind,line,one){
  remember("clear");const{style,marks}=get();
  set(one?{marks:without(marks,line)}:{style:without(style,kind),marks:line>=0?without(marks,line):marks});changed(true);
}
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
  set({settings:{...get().settings,...s},style:structuredClone(p.style||{})});changed(true);say(`Style “${p.name}” is on. Undo brings the old one back.`);
}
export async function savePreset(){
  const name=await ask("Save this style","My style",null);if(!name)return;
  const{settings,style,profile}=get(),s={};for(const k of PART)s[k]=settings[k];
  editProfile({styles:[...(profile.styles||[]).filter(p=>p.name!==name),{name,settings:s,style}]});say(`Saved “${name}”. You can use it in every project.`);
}
export async function removePreset(name){
  if(await ask(`Remove the style “${name}”?`,null,"Pages that already use it keep their look."))editProfile({styles:(get().profile.styles||[]).filter(p=>p.name!==name)});
}
