import{useEffect,useRef,memo}from"react";
import{useApp}from"../app/store.js";
import{mountPreview,draw,setZoom}from"../app/preview.js";
import PageToolbar from"./PageToolbar.jsx";
import{Icon,Spacer,Select}from"./bits.jsx";
const ZOOMS=[["fit","Fit width"],["0.5","50%"],["0.75","75%"],["1","100%"],["1.25","125%"],["1.5","150%"]];
const Pages=memo(()=>{const ref=useRef();useEffect(()=>mountPreview(ref.current),[]);return <div className="pages" id="pages" ref={ref}/>});
export default function Viewer(){
  const n=useApp(s=>s.pageCount),progress=useApp(s=>s.progress),zoom=useApp(s=>s.zoom),stale=useApp(s=>s.stale);
  return <section className="viewer" aria-label="Page preview">
    <div className="vbar">
      <span id="pcount">{n?`${n} page${n>1?"s":""}`:"—"}</span>
      <div className="prog" aria-hidden="true"><i id="progBar" style={{width:progress+"%"}}/></div>
      <Spacer/>
      {stale&&<button className="btn sm main" id="updateBtn" title="Update preview (Ctrl+Enter)" onClick={draw}><Icon name="refresh-cw"/>Update preview</button>}
      <label className="zoom"><Icon name="zoom-in"/><Select id="zoom" aria-label="Zoom" options={ZOOMS} value={zoom} onChange={setZoom}/></label>
    </div>
    <Pages/><PageToolbar/>
  </section>;
}
