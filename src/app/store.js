// One small store for the whole interface. Components read it with useApp, actions change it with set.
import{useSyncExternalStore}from"react";
import{DEFAULTS}from"../engine/config.js";

export const ls={get(k){try{return localStorage.getItem(k)}catch(e){return null}},set(k,v){try{localStorage.setItem(k,v)}catch(e){}}};

let prefs={};try{prefs=JSON.parse(ls.get("lp-prefs")||"{}")}catch(e){}
let state={
  ready:false,
  text:"",settings:{...DEFAULTS},      // the open project, as edited
  style:{},marks:{},                   // its formatting: per kind of item, and for single items (by line number)
  sel:null,canUndo:false,canRedo:false, // what is selected on the page (see format.js)
  project:null,projects:[],dirty:false, // the open project, as last saved
  profile:null,fontsVer:0,             // handwriting profile; fontsVer changes when its fonts are (re)loaded
  figVer:0,figTarget:null,             // figVer changes when a figure image changes
  tab:"content",settingsOpen:false,settingsTab:"general",
  ask:null,fontPreview:null,papers:[],paperEdit:null,           // papers made from photos, and the one being set up (see papers.js)
  backup:{on:false},item:null, // item: the form that is open (see items.js)
  status:"Ready.",progress:0,stats:"",pageCount:0,stale:false,
  zoom:ls.get("hs-zoom")||"fit",
  prefs:{theme:"system",preview:"balanced",auto:true,dpi:"150",q:"0.8",updates:true,panel:true,rail:false,splash:true,...prefs}, // per computer, not per project
  update:null,updateMsg:""
};
const subs=new Set();
export const get=()=>state;
export function set(patch){state={...state,...patch};for(const f of subs)f()}
const subscribe=f=>{subs.add(f);return()=>subs.delete(f)};
export const useApp=pick=>useSyncExternalStore(subscribe,()=>pick(state));

// Open a section of the sidebar
export function go(tab){set({tab});if(!state.prefs.panel)setPref("panel",true)}
export const say=status=>set({status});
export function setPref(k,v){set({prefs:{...state.prefs,[k]:v}});ls.set("lp-prefs",JSON.stringify(state.prefs))}

// Small dialog. Resolves to true / the typed text, or null when cancelled.
export const ask=(title,value,msg)=>new Promise(ok=>set({ask:{title,value,msg,done:v=>{set({ask:null});ok(v)}}}));
