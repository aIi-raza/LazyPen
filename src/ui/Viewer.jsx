// The desk with the pages on it, and the tray.
import{useEffect,useRef,memo}from"react";
import{mountPreview}from"../app/preview.js";
import Dock from"./Dock.jsx";
const Pages=memo(()=>{const ref=useRef();useEffect(()=>mountPreview(ref.current),[]);return <div className="pages" id="pages" ref={ref}/>});
export default function Viewer(){return <section className="viewer" aria-label="Pages"><Pages/><Dock/></section>}
