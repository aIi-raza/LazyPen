import{useState,useEffect,useRef}from"react";
export default function AskDialog({title,value,msg,done}){
  const typed=value!=null,[v,setV]=useState(value??""),inp=useRef(),ok=useRef();
  useEffect(()=>{if(typed){inp.current.focus();inp.current.select()}else ok.current.focus()},[]);
  return <div className="dlg" id="dlg" onKeyDown={e=>{if(e.key==="Escape"){e.stopPropagation();done(null)}}}>
    <form id="dlgForm" onSubmit={e=>{e.preventDefault();done(typed?v.trim():true)}}>
      <h2 id="dlgTitle">{title}</h2>
      {typed&&<input className="inp" id="dlgInput" aria-labelledby="dlgTitle" ref={inp} value={v} onChange={e=>setV(e.target.value)}/>}
      {msg&&<p className="hint" id="dlgMsg">{msg}</p>}
      <div className="row" style={{justifyContent:"flex-end"}}><button type="button" className="btn" id="dlgCancel" onClick={()=>done(null)}>Cancel</button><button className="btn main" id="dlgOk" ref={ok}>OK</button></div>
    </form></div>;
}
