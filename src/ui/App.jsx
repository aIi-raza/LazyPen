import{useEffect,useMemo}from"react";
import{useApp,get,set}from"../app/store.js";
import{saveNow,openLast}from"../app/projects.js";
import{loadProfile}from"../app/profile.js";
import{draw}from"../app/preview.js";
import{exportPdf}from"../app/files.js";
import{pasteFigure,figLines}from"../app/figures.js";
import{FIGS}from"../engine/figures.js";
import{checkUpdate}from"../app/updates.js";
import{loadPapers}from"../app/papers.js";
import{startBackup}from"../app/backup.js";
import{endSplash}from"../app/splash.js";
import Header from"./Header.jsx";
import Rail from"./Rail.jsx";
import Panel from"./Panel.jsx";
import Viewer from"./Viewer.jsx";
import Toast from"./Toast.jsx";
import Settings from"./settings/Settings.jsx";
import FontPreview from"./settings/FontPreview.jsx";
import AskDialog from"./AskDialog.jsx";
import ItemDialog from"./ItemDialog.jsx";
import PaperDialog from"./PaperDialog.jsx";

const SHORTCUTS={s:saveNow,p:exportPdf,enter:draw,",":()=>set({settingsOpen:true})};
function onKey(e){if(!(e.ctrlKey||e.metaKey)||!get().ready)return;const run=SHORTCUTS[e.key.toLowerCase()];if(run){e.preventDefault();run()}}

let started=false;
async function start(){
  if(started)return;started=true;
  try{await Promise.all([document.fonts.load("40px PHand"),document.fonts.load("40px PGreek","αβ")])}catch(e){}
  try{await loadProfile();await loadPapers();await openLast();startBackup()}finally{endSplash()}
  if(get().prefs.updates)setTimeout(()=>checkUpdate(false),2500);
}

export default function App(){
  const theme=useApp(s=>s.prefs.theme),settingsOpen=useApp(s=>s.settingsOpen),fontPreview=useApp(s=>s.fontPreview),ask=useApp(s=>s.ask),item=useApp(s=>s.item),paperEdit=useApp(s=>s.paperEdit);
  useEffect(()=>{const el=document.documentElement;if(theme==="system")el.removeAttribute("data-theme");else el.dataset.theme=theme},[theme]);
  useEffect(()=>{
    document.addEventListener("keydown",onKey);document.addEventListener("paste",pasteFigure);start();
    return()=>{document.removeEventListener("keydown",onKey);document.removeEventListener("paste",pasteFigure)};
  },[]);
  const text=useApp(s=>s.text);useApp(s=>s.figVer);
  const figs=useMemo(()=>figLines(text),[text]),missing=figs.filter(f=>!FIGS[f.id]).length;
  return <>
    <div className="app"><Rail missing={missing}/><div className="shell"><Header/><main className="work"><Panel figs={figs}/><Viewer/></main></div></div>
    <Toast/>
    {settingsOpen&&<Settings/>}
    {fontPreview&&<FontPreview id={fontPreview} key={fontPreview}/>}
    {paperEdit&&<PaperDialog edit={paperEdit}/>}
    {item&&<ItemDialog item={item} key={item.type}/>}
    {ask&&<AskDialog {...ask}/>}
  </>;
}
