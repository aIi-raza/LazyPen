// Short messages. "Ready." and background progress stay quiet.
import{useState,useEffect}from"react";
import{useApp}from"../app/store.js";
import{REPO_URL}from"../app/texts.js";
const QUIET=/^(Ready\.|Writing…|Finishing visible pages…)$/;
export default function Toast(){
  const status=useApp(s=>s.status),stats=useApp(s=>s.stats),update=useApp(s=>s.update),[msg,setMsg]=useState("");
  useEffect(()=>{if(!QUIET.test(status))setMsg(status)},[status]);
  useEffect(()=>{if(!msg)return;const t=setTimeout(()=>setMsg(""),Math.max(3200,msg.length*70));return()=>clearTimeout(t)},[msg]);
  return <><div className="sr"><span id="status" role="status">{status}</span><span id="stats">{stats}</span></div>
    {msg?<div className="toast">{msg}</div>:update&&<a className="toast" id="updNote" target="_blank" rel="noopener" href={REPO_URL+"#use-it"} title={update.notes||""}>LazyPen {update.version} is available. Get the update</a>}</>;
}
