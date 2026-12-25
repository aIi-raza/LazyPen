import{useEffect,useRef}from"react";
import{useApp,set}from"../../app/store.js";
import{APP_VERSION}from"../../app/texts.js";
import{Icon,Tabs}from"../bits.jsx";
import General from"./General.jsx";
import Profile from"./Profile.jsx";
import Layout from"./Layout.jsx";
import Mine from"./Mine.jsx";
const TABS=[{id:"general",icon:"sliders-horizontal",label:"General",Panel:General},{id:"profile",icon:"type",label:"Profile & fonts",Panel:Profile},{id:"layout",icon:"layout-template",label:"Page layout",Panel:Layout},{id:"mine",icon:"signature",label:"Make it yours",Panel:Mine}];
export default function Settings(){
  const tab=useApp(s=>s.settingsTab),close=useRef(),{Panel}=TABS.find(t=>t.id===tab);
  useEffect(()=>{close.current.focus();return()=>document.getElementById("openSettings")?.focus()},[]);
  const shut=()=>set({settingsOpen:false});
  return <div className="dlg" id="setDlg" onMouseDown={e=>{if(e.target===e.currentTarget)shut()}} onKeyDown={e=>{if(e.key==="Escape")shut()}}>
    <form id="setForm" className="setf" aria-labelledby="setTitle" onSubmit={e=>e.preventDefault()}>
      <div className="shead"><h2 id="setTitle">Settings</h2><button type="button" className="btn ghost icon sm" id="setClose" aria-label="Close settings" ref={close} onClick={shut}><Icon name="x"/></button></div>
      <nav className="stabs" role="tablist" aria-label="Settings sections" aria-orientation="vertical"><Tabs vertical prefix="s" tabs={TABS} value={tab} onChange={t=>set({settingsTab:t})}/>
        <p className="foot">LazyPen {APP_VERSION}<br/>Works offline. Nothing is uploaded.</p></nav>
      <section className="spanel" id={"s-"+tab} key={tab} role="tabpanel" aria-labelledby={"st-"+tab}><Panel/></section>
    </form></div>;
}
