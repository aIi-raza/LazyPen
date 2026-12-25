import{useEffect}from"react";
import{useApp,get,set,setPref}from"../app/store.js";
import{saveNow,openLast}from"../app/projects.js";
import{loadProfile}from"../app/profile.js";
import{draw}from"../app/preview.js";
import{exportPdf}from"../app/files.js";
import{pasteFigure}from"../app/figures.js";
import{checkUpdate}from"../app/updates.js";
import Header from"./Header.jsx";
import Side from"./Side.jsx";
import Viewer from"./Viewer.jsx";
import StatusBar from"./StatusBar.jsx";
import Settings from"./settings/Settings.jsx";
import FontPreview from"./settings/FontPreview.jsx";
import AskDialog from"./AskDialog.jsx";

const SHORTCUTS={s:saveNow,p:exportPdf,enter:draw,",":()=>set({settingsOpen:true})};
function onKey(e){if(!(e.ctrlKey||e.metaKey)||!get().ready)return;const run=SHORTCUTS[e.key.toLowerCase()];if(run){e.preventDefault();run()}}

let started=false;
async function start(){
  if(started)return;started=true;
  try{await Promise.all([document.fonts.load("40px PHand"),document.fonts.load("40px PGreek","αβ")])}catch(e){}
  await loadProfile();await openLast();
  if(get().prefs.updates)setTimeout(()=>checkUpdate(false),2500);
}

export default function App(){
  const theme=useApp(s=>s.prefs.theme),settingsOpen=useApp(s=>s.settingsOpen),fontPreview=useApp(s=>s.fontPreview),ask=useApp(s=>s.ask);
  useEffect(()=>{const el=document.documentElement;if(theme==="system")el.removeAttribute("data-theme");else el.dataset.theme=theme},[theme]);
  useEffect(()=>{
    document.addEventListener("keydown",onKey);document.addEventListener("paste",pasteFigure);start();
    return()=>{document.removeEventListener("keydown",onKey);document.removeEventListener("paste",pasteFigure)};
  },[]);
  return <>
    <div className="app"><Header/><main className="work"><Side/><Viewer/></main><StatusBar/></div>
    {settingsOpen&&<Settings/>}
    {fontPreview&&<FontPreview id={fontPreview} key={fontPreview}/>}
    {ask&&<AskDialog {...ask}/>}
  </>;
}
