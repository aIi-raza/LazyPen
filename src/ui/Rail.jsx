// The sidebar: icons only, or opened up with names. Each icon opens its section next to it.
import{useApp,go,set,setPref}from"../app/store.js";
import{openSetup}from"../app/setup.js";
import{Icon}from"./bits.jsx";
export const SECTIONS=[
  {id:"content",icon:"file-text",label:"Text",group:"Write"},{id:"figs",icon:"images",label:"Figures"},{id:"prompt",icon:"message-square-text",label:"AI prompt"},{id:"help",icon:"book-open",label:"How to write"},
  {id:"styles",icon:"palette",label:"Styles",group:"Look"},{id:"paper",icon:"sheet",label:"Paper"},{id:"pens",icon:"pen-line",label:"Pens"},{id:"items",icon:"heading",label:"Headings"},{id:"scan",icon:"scan",label:"Scan"}];
export default function Rail({missing}){
  const tab=useApp(s=>s.tab),{panel,rail}=useApp(s=>s.prefs),ready=useApp(s=>s.ready);
  const Item=({id,icon,label,on,run,dot,...rest})=><button type="button" id={id} className="ri" title={rail?undefined:label} aria-label={label} onClick={run} {...rest} data-on={on||undefined}><Icon name={icon}/><span>{label}</span>{dot>0&&<em id="figBadge" title={`${dot} without a picture yet`}>{dot}</em>}</button>;
  return <nav className={"rail"+(rail?" wide":"")} aria-label="Sections">
    <div className="brand"><svg className="logo" aria-hidden="true"><use href="#logo"/></svg><span>LazyPen</span></div>
    <div className="rlist">{SECTIONS.map(s=><div key={s.id}>{s.group&&<p className="rg">{s.group}</p>}
      {Item({id:"nav-"+s.id,icon:s.icon,label:s.label,on:panel&&tab===s.id,"aria-expanded":panel&&tab===s.id,dot:s.id==="figs"?missing:0,run:()=>panel&&tab===s.id?setPref("panel",false):go(s.id)})}</div>)}</div>
    <div className="rlist end">
      {Item({id:"nav-mine",icon:"signature",label:"My handwriting",disabled:!ready,run:openSetup})}
      {Item({id:"openSettings",icon:"settings",label:"Settings",disabled:!ready,run:()=>set({settingsOpen:true,settingsTab:"general"})})}
      {Item({id:"railToggle",icon:"panel",label:rail?"Show icons only":"Show names","aria-expanded":!!rail,run:()=>setPref("rail",!rail)})}
    </div>
  </nav>;
}
