import{useState,useEffect,useRef}from"react";
import{useApp,set}from"../../app/store.js";
import{setFigure,sizeFigure,redoFigure,pngOf}from"../../app/figures.js";
import{FIGS,FIGSIZE,FIGMODE,FIGORIG}from"../../engine/figures.js";
import{Icon,Range,Select}from"../bits.jsx";
const MODES=[["ink","Clean into pen ink"],["color","Clean, keep colours"],["photo","Photo as is"]];
function Figure({f}){
  const id=f.id,n=id+1,im=FIGS[id],can=!!FIGORIG[id],mode=FIGMODE[id]||{mode:"ink",str:1},size=FIGSIZE[id]??75;
  const sel=useApp(s=>s.figTarget===id),[drag,setDrag]=useState(false),[str,setStr]=useState(mode.str),timer=useRef();
  useEffect(()=>setStr(mode.str),[mode.str]);
  const select=()=>set({figTarget:id});
  const detail=v=>{setStr(+v);clearTimeout(timer.current);timer.current=setTimeout(()=>redoFigure(id,(FIGMODE[id]||mode).mode,+v),250)};
  return <div className={"fig"+(im?" has":"")+(sel?" sel":"")+(drag?" drag":"")} data-id={id} tabIndex={0} aria-label={`Figure ${n}: ${f.desc}. Press Ctrl+V to paste an image.`}
    onFocus={select} onClick={e=>{select();if(!e.target.closest("input,select,label,button"))e.currentTarget.focus()}}
    onDragOver={e=>{e.preventDefault();setDrag(true)}} onDragLeave={()=>setDrag(false)}
    onDrop={e=>{e.preventDefault();setDrag(false);select();setFigure(id,[...e.dataTransfer.files].find(x=>x.type.startsWith("image/")))}}>
    <div className="th" style={im&&{backgroundImage:`url(${pngOf(im)})`}}>{im?null:"empty"}</div>
    <div><b>Figure {n}</b><small>{f.desc||"(no description)"}</small><small>{im?"Click + Ctrl+V to replace":"Click here, then Ctrl+V — or drop / choose a file"}</small></div>
    <div className="fctl">
      <input type="file" accept="image/*" aria-label={`Choose image for figure ${n}`} onChange={e=>setFigure(id,e.target.files[0])}/>
      <label><span>Size {size}%</span><Range min={25} max={100} step={5} value={size} aria-label={`Size of figure ${n}`} onChange={v=>sizeFigure(id,+v)}/></label>
      {im&&<div className="fmode">
        <Select options={MODES} value={mode.mode} disabled={!can} aria-label={`How to show figure ${n}`} onChange={m=>redoFigure(id,m,str)}
          title={can?"Pen ink matches your writing. Keep colours for drawings in several pens. Photo as is for printed diagrams.":"Add the image again to change this"}/>
        <label title="Higher keeps faint pencil lines, lower removes more shadow"><span>Detail</span><Range min={.5} max={1.5} step={.1} value={str} disabled={!can||mode.mode==="photo"} aria-label={`Cleanup detail for figure ${n}`} onChange={detail}/></label>
      </div>}
    </div>
  </div>;
}
export default function FiguresTab({figs}){
  useApp(s=>s.figVer);
  return <>
    <p className="hint">Every <code>[[figure: …]]</code> line in your content gets a slot. Select a slot and press <kbd>Ctrl</kbd> <kbd>V</kbd>, drop an image on it, or choose a file. Crop photos to just the drawing.</p>
    <div className="figs" id="figs">{figs.map(f=><Figure key={f.id} f={f}/>)}</div>
    {!figs.length&&<div className="empty" id="figEmpty"><Icon name="image-plus"/><b>No figures yet</b><p className="hint">Add a line like <code>[[figure: star topology]]</code> where your drawing should go. For charts and flowcharts, <code>```graph</code> and <code>```flow</code> are drawn for you.</p></div>}
  </>;
}
