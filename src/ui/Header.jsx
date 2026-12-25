import{useState,useEffect,useRef}from"react";
import{useApp,set}from"../app/store.js";
import{resumeBackup,canPick,isLate}from"../app/backup.js";
import{backup,switchProject,createProject,renameProject,duplicateProject,deleteProject}from"../app/projects.js";
import{copyPrompt}from"../app/profile.js";
import{exportPdf,exportImages}from"../app/files.js";
import{undoFormat,redoFormat}from"../app/format.js";
import{Icon}from"./bits.jsx";

const day=t=>new Date(t).toLocaleDateString(undefined,{day:"numeric",month:"short"});
function ProjectMenu(){
  const[open,setOpen]=useState(false),box=useRef(),project=useApp(s=>s.project),projects=useApp(s=>s.projects);
  useEffect(()=>{if(!open)return;
    const away=e=>{if(!box.current.contains(e.target))setOpen(false)},esc=e=>{if(e.key==="Escape")setOpen(false)};
    document.addEventListener("click",away);document.addEventListener("keydown",esc);
    return()=>{document.removeEventListener("click",away);document.removeEventListener("keydown",esc)}},[open]);
  const Item=({icon,run,danger,children})=><button className={"it"+(danger?" danger":"")} role="menuitem" onClick={()=>{setOpen(false);run()}}><Icon name={icon}/>{children}</button>;
  return <div className="proj" ref={box}>
    <button className="btn ghost" id="projBtn" aria-haspopup="true" aria-expanded={open} title="Switch project" disabled={!project} onClick={()=>setOpen(!open)}><span id="projName">{project?.name||"Project"}</span><Icon name="chevrons-up-down"/></button>
    {open&&<div className="menu" id="projMenu" role="menu">
      <div className="mlabel">Projects</div>
      <div className="list" id="projList">{[...projects].sort((a,b)=>b.updated-a.updated).map(p=>
        <button key={p.id} className={"it"+(p.id===project?.id?" cur":"")} role="menuitem" onClick={()=>{setOpen(false);switchProject(p)}}><span>{p.name}</span><small>{day(p.updated)}</small></button>)}</div>
      <hr/>
      {Item({icon:"plus",run:createProject,children:"New project"})}
      {Item({icon:"pencil",run:renameProject,children:"Rename"})}
      {Item({icon:"copy",run:duplicateProject,children:"Duplicate"})}
      <hr/>
      {Item({icon:"trash-2",run:deleteProject,danger:true,children:"Delete project"})}
    </div>}
  </div>;
}
function BackupHint(){ // only shows when something needs doing
  const b=useApp(s=>s.backup),late=useApp(s=>s.ready&&!s.backup.on&&!s.backup.paused&&isLate(s));
  if(!b.paused&&!b.error&&!late)return null;
  return <button className="btn sm ghost" id="backupHint" onClick={b.paused||b.error?resumeBackup:canPick?()=>{set({settingsOpen:true,settingsTab:"general"});setTimeout(()=>document.getElementById("autoBackup")?.scrollIntoView({block:"center"}),60)}:backup} title={b.error?"The backup file couldn't be written":b.paused?"The browser needs your OK again to write to your backup folder":"Your work is only in this browser. A backup keeps it safe."}><Icon name="archive"/>{b.error?"Backup failed":b.paused?"Turn backup on":"Back up"}</button>;
}
export default function Header(){
  const ready=useApp(s=>s.ready),dirty=useApp(s=>s.dirty),canUndo=useApp(s=>s.canUndo),canRedo=useApp(s=>s.canRedo);
  return <header className="bar">
    <ProjectMenu/>
    <span id="saved" data-s={dirty?"dirty":""}>{ready?dirty?"Unsaved changes":"Saved":""}</span>
    <BackupHint/>
    <div className="sep"/>
    <button className="btn ghost icon" id="undo" title="Undo formatting (Ctrl+Z)" aria-label="Undo formatting" disabled={!canUndo} onClick={undoFormat}><Icon name="undo"/></button>
    <button className="btn ghost icon" id="redo" title="Redo formatting (Ctrl+Y)" aria-label="Redo formatting" disabled={!canRedo} onClick={redoFormat}><Icon name="redo"/></button>
    <div className="spacer"/>
    <button className="btn ghost" id="prompt" title="Copy the instructions to paste into ChatGPT or Claude" onClick={copyPrompt}><Icon name="clipboard-copy"/><span className="lbl">Copy AI prompt</span></button>
    <div className="sep"/>
    <button className="btn" id="jpg" title="Download every page as a JPG image (ZIP)" disabled={!ready} onClick={exportImages}><Icon name="images"/><span className="lbl">Images</span></button>
    <button className="btn main" id="pdf" title="Download PDF (Ctrl+P)" disabled={!ready} onClick={exportPdf}><Icon name="download"/><span className="lbl">Download PDF</span></button>
  </header>;
}
