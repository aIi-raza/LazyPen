// The tray at the bottom. Nothing selected: page tools. Something selected: pens and formatting.
import{useState,useEffect,useRef}from"react";
import{useApp}from"../app/store.js";
import{draw,setZoom}from"../app/preview.js";
import{shuffle,setSetting}from"../app/projects.js";
import{select,selectSimilar}from"../app/select.js";
import{openItem,removeSel}from"../app/items.js";
import{fitTo}from"../app/fit.js";
import InsertMenu from"./InsertMenu.jsx";
import{formatSel,clearSel,lookOfSel,fieldsOfSel,nameOfSel,turnInto,canTurn,TURN,KINDS,setKind,lookOf}from"../app/format.js";
import{OPTIONS}from"../app/options.js";
import{Icon,Spacer,Select}from"./bits.jsx";
import{Inks,BULLETS,CHOICES}from"./Format.jsx";

const ZOOMS=[["fit","Fit"],["0.5","50%"],["0.75","75%"],["1","100%"],["1.25","125%"],["1.5","150%"]];
const T=({icon,label,on,run,text,...rest})=><button type="button" className="t" title={label} aria-label={label} aria-pressed={on===undefined?undefined:!!on} onClick={run} {...rest}><Icon name={icon}/>{text&&<span>{text}</span>}</button>;
function Pop({icon,label,id,text,textId,children}){ // small menu above the tray
  const[open,setOpen]=useState(false),box=useRef();
  useEffect(()=>{if(!open)return;const away=e=>{if(!box.current.contains(e.target))setOpen(false)};document.addEventListener("pointerdown",away);return()=>document.removeEventListener("pointerdown",away)},[open]);
  return <span className="pop" ref={box}><button type="button" className="t" id={id} title={label} aria-label={label} aria-expanded={open} onClick={()=>setOpen(!open)}>{text&&<span id={textId}>{text}</span>}<Icon name={icon}/></button>{open&&<div className="popup" onClick={e=>{if(e.target.closest("[data-close]"))setOpen(false)}}>{children}</div>}</span>;
}
const Step=({f,label,by,value,icon,mark})=><span className="stepper" role="group" aria-label={label} title={label}><button type="button" aria-label={label+": less"} onClick={()=>formatSel(f,{by:-by})}><Icon name="minus"/></button><b>{icon?<Icon name={icon}/>:mark}<small>{value===undefined?"mixed":Math.round(value*100)+"%"}</small></b><button type="button" aria-label={label+": more"} onClick={()=>formatSel(f,{by})}><Icon name="plus"/></button></span>;
const HLC={yellow:"#ffe040",green:"#8be68b",pink:"#ff9cc6",orange:"#ffb34d"};

function Format({sel}){
  const s=useApp(s=>s),look=lookOfSel(s),has=fieldsOfSel(sel),kinds=[...new Set(sel.items.map(i=>i.kind))],one=sel.items.length===1?sel.items[0]:null,turn=canTurn(sel);
  const now=turn&&(k=>k.size===1?[...k][0]:"")(new Set(sel.items.map(i=>i.bullet?"bullet":i.kind))),more=["case","header","position"].filter(f=>has.has(f)),bullets=sel.items.some(i=>i.bullet);
  const similar=kinds[0]!=="nameBlock"||kinds.length>1,flip=f=>()=>formatSel(f,!look[f]);
  return <div className="dock on" role="toolbar" aria-label="Format">
    <div className="drow">
      <b className="what" id="selName" data-name={nameOfSel(sel)}>{turn&&one&&!one.words?"1 line":nameOfSel(sel)}</b>
      {turn&&<Select id="turnInto" aria-label="Turn into" title="Turn the selected lines into something else" options={now?TURN:[["","Turn into…"],...TURN]} value={now} onChange={v=>v&&turnInto(v)}/>}
      {similar&&<button type="button" className="t txt" id="similar" aria-pressed={sel.all} title={`Select all ${kinds.map(k=>KINDS[k][1]).join(" and ")}, also ones you add later`} onClick={()=>selectSimilar(!sel.all)}><Icon name="similar"/><span>All similar</span></button>}
      <Spacer/>
      {(more.length>0||bullets)&&<Pop icon="more" label="More" id="moreFmt"><div className="popform">
        {more.includes("case")&&<label>Letters<Select options={CHOICES.case} value={look.case||"as-is"} onChange={v=>formatSel("case",v)}/></label>}
        {more.includes("header")&&<div className="ff"><span>Header row</span><Inks label="Header row" value={look.header} onChange={v=>formatSel("header",v)}/></div>}
        {more.includes("position")&&<label>Position<Select options={CHOICES.position} value={look.position} onChange={v=>formatSel("position",v)}/></label>}
        {bullets&&<label>All bullets<Select options={BULLETS} value={lookOf(s,"bullets").style} onChange={v=>setKind("bullets","style",v)}/></label>}</div></Pop>}
      {one&&!sel.all&&T({icon:"pencil",label:"Edit it here (or double-click it on the page)",run:()=>openItem(one.kind,one.line),text:"Edit",id:"editSel"})}
      {!sel.all&&<InsertMenu className="t" id="insertSel"/>}
      {!sel.all&&sel.items.some(i=>i.line>=0)&&T({icon:"trash-2",label:"Remove from the page (Delete)",run:removeSel,id:"removeSel"})}
      {T({icon:"rotate-ccw",label:"Remove this formatting",run:clearSel,text:"Clear",id:"clearSel"})}
      {T({icon:"x",label:"Deselect (Esc)",run:()=>select(null)})}
    </div>
    <div className="drow tools">
      <Inks label="Colour" value={look.color} onChange={v=>formatSel("color",v)}/>
      {has.has("marker")&&<span className="tg">{T({icon:"pen-line",label:"Write with the pen",on:look.marker===false,run:()=>formatSel("marker",false),text:"Pen"})}{T({icon:"highlighter",label:"Write with the marker (Ctrl+B)",on:look.marker===true,run:()=>formatSel("marker",true),text:"Marker"})}</span>}
      {has.has("underline")&&<span className="tg">
        {T({icon:"underline",label:"Underline (Ctrl+U)",on:look.underline&&look.underline!=="none",run:()=>formatSel("underline",look.underline==="none"||!look.underline?"single":look.underline==="single"?"double":"none")})}
        {T({icon:"strike",label:"Cross out",on:look.strike,run:flip("strike")})}
        <span className="hlw" style={{"--hl":HLC[s.settings.hlColor]}}>{T({icon:"highlighter",label:"Highlight (Ctrl+H)",on:look.hl,run:flip("hl"),id:"hlBtn"})}</span>
        <Pop icon="chevron-down" label="Highlighter colour" id="hlMore"><div className="hlc">{OPTIONS.hlColor.map(([v,n])=><button key={v} type="button" data-close title={n} aria-label={n+" highlighter"} style={{background:HLC[v]}} onClick={()=>formatSel("hl",v)}/>)}</div></Pop></span>}
      <span className="tg">{has.has("size")&&Step({f:"size",label:"Size",by:.05,value:look.size,mark:"A"})}{Step({f:"weight",label:"Thickness",by:.2,value:look.weight,icon:"weight"})}</span>
      {has.has("align")&&<span className="tg">{(kinds.every(k=>k==="equations")?["left","center"]:["left","center","right"]).map(a=><T key={a} icon={"align-"+a} label={a==="center"?"Centre":a==="left"?"Left":"Right"} on={look.align===a} run={()=>formatSel("align",a)}/>)}</span>}
    </div>
  </div>;
}
function Fit({n}){ // the page count opens "make it … pages"
  const[want,setWant]=useState(n),[msg,setMsg]=useState("");useEffect(()=>{setWant(n)},[n]);
  const go=()=>{const m=fitTo(want);setMsg(m||"")};
  return <Pop icon="chevron-down" label="Fit to a number of pages" id="fit" text={n?`${n} page${n>1?"s":""}`:"…"} textId="pcount"><div className="popform fitform"><b>Fit to</b>
    <div className="row"><span className="stepper" role="group" aria-label="Pages"><button type="button" aria-label="Fewer pages" disabled={want<=1} onClick={()=>{setWant(want-1);setMsg("")}}><Icon name="minus"/></button><b id="fitWant">{want} page{want>1?"s":""}</b><button type="button" aria-label="More pages" onClick={()=>{setWant(want+1);setMsg("")}}><Icon name="plus"/></button></span>
      <button type="button" className="btn sm main" id="fitGo" disabled={want===n} onClick={go}>Fit</button></div>
    <p className="hint" id="fitMsg">{msg||"Changes the writing size and spacing a little, only as far as it still looks natural."}</p></div></Pop>;
}
function Tools(){
  const n=useApp(s=>s.pageCount),zoom=useApp(s=>s.zoom),stale=useApp(s=>s.stale),progress=useApp(s=>s.progress);
  return <div className="dock" role="toolbar" aria-label="Page">
    <Fit n={n}/><i className="prog" aria-hidden="true"><i id="progBar" style={{width:progress+"%"}}/></i>
    {stale?<button className="btn sm main" id="updateBtn" title="Update preview (Ctrl+Enter)" onClick={draw}><Icon name="refresh-cw"/>Update preview</button>:<span className="tipline">Click to format, double-click to edit</span>}
    <InsertMenu/>
    <button type="button" className="t txt" id="shuffle" title="Same text, written again with fresh natural variation" onClick={shuffle}><Icon name="dices"/><span>Rewrite</span></button>
    <label className="zoom" title="Zoom"><Icon name="zoom-in"/><Select id="zoom" aria-label="Zoom" options={ZOOMS} value={zoom} onChange={setZoom}/></label>
  </div>;
}
export default function Dock(){const sel=useApp(s=>s.sel);return <div className="dockwrap">{sel?<Format sel={sel}/>:<Tools/>}</div>}
