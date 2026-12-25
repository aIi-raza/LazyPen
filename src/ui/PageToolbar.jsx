// Click something on the page and this appears next to it.
import{useState,useEffect}from"react";
import{createPortal}from"react-dom";
import{useApp}from"../app/store.js";
import{pickbar,select,editLine}from"../app/preview.js";
import{KINDS,FIELDS,ONLY_ALL,lookOf,setFormat,clearFormat,undoFormat}from"../app/format.js";
import{Icon,Spacer,Select}from"./bits.jsx";
import{FormatControls,Seg,BULLETS}from"./Format.jsx";
function Bar({sel}){
  const s=useApp(s=>s),marked=!!s.marks[sel.line],[one,setOne]=useState(marked),{kind,line}=sel,single=kind==="nameBlock";
  const look=lookOf(s,kind,line),alone=one&&!single;
  const fields=FIELDS[kind].filter(f=>!(alone&&ONLY_ALL.includes(f+":"+kind)));
  return <div className="fbar" role="dialog" aria-label="Format">
    <div className="fbhead"><b>{sel.bullet?"Bullet point":KINDS[kind][0]}</b>
      {!single&&<Seg label="Change" options={[[false,KINDS[kind][1]],[true,"Only this one"]]} value={one} onChange={setOne}/>}<Spacer/>
      <button type="button" className="btn sm ghost icon" title="Close (Esc)" aria-label="Close" onClick={()=>select(null)}><Icon name="x"/></button></div>
    <FormatControls kind={kind} fields={fields} look={look} inks={{head:s.settings.headInk,body:s.settings.bodyInk}} onChange={(f,v)=>setFormat(kind,line,alone,f,v)}/>
    <div className="fbfoot">
      {alone&&kind==="body"&&<button type="button" className="btn sm ghost" aria-pressed={!!look.hl} onClick={()=>setFormat(kind,line,true,"hl",look.hl?undefined:true)}><Icon name="highlighter"/>{look.hl?"Remove highlight":"Highlight"}</button>}
      {!alone&&sel.bullet&&<label className="inl">Bullets<Select options={BULLETS} value={lookOf(s,"bullets").style} onChange={v=>setFormat("bullets",-1,false,"style",v)}/></label>}
      {line>=0&&<button type="button" className="btn sm ghost" title="Or double-click it on the page" onClick={()=>editLine(line)}><Icon name="pencil"/>Edit text</button>}<Spacer/>
      <button type="button" className="btn sm ghost" disabled={!s.canUndo} onClick={undoFormat}>Undo</button>
      <button type="button" className="btn sm ghost" onClick={()=>clearFormat(kind,line,alone)}><Icon name="rotate-ccw"/>Reset</button>
    </div>
  </div>;
}
export default function PageToolbar(){
  const sel=useApp(s=>s.sel);
  useEffect(()=>{if(!sel)return;const esc=e=>{if(e.key==="Escape"&&!document.querySelector(".dlg"))select(null)};document.addEventListener("keydown",esc);return()=>document.removeEventListener("keydown",esc)},[!!sel]);
  useEffect(()=>{if(sel)pickbar.scrollIntoView({block:"nearest"})},[sel]); // bring all of it into view
  return sel&&createPortal(<Bar sel={sel} key={sel.kind+sel.line}/>,pickbar);
}
