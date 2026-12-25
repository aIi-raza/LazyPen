import{useState}from"react";
import{useApp,say}from"../../app/store.js";
import{editProfile}from"../../app/profile.js";
import{DEFAULT_GUIDE}from"../../app/texts.js";
import{Icon,Spacer}from"../bits.jsx";
const parseGuide=s=>s.split(/^## /m).map(b=>b.trim()).filter(Boolean).map(b=>{const i=b.indexOf("\n");return i<0?[b,""]:[b.slice(0,i).trim(),b.slice(i+1).replace(/\s+$/,"")]});
const KEYS=[["S","Save project"],["P","Download PDF"],["Enter","Update preview"],[",","Settings"],["V","Paste an image into the selected figure"]];
export default function GuideTab(){
  const guide=useApp(s=>s.profile?.guide||DEFAULT_GUIDE),[draft,setDraft]=useState(null),editing=draft!=null;
  return <>
    <div className="sect"><div className="row" style={{marginBottom:12,flexWrap:"nowrap"}}><div><h3 style={{margin:"0 0 2px",fontSize:13.5,fontWeight:600}}>Format guide</h3><p className="hint">How to write each element in the Content tab.</p></div><Spacer/>{!editing&&<button className="btn sm" id="guideEdit" onClick={()=>setDraft(guide)}><Icon name="pencil"/>Edit</button>}</div>
      {!editing?<div className="guide" id="guide">{parseGuide(guide).map(([t,ex],i)=><div className="gi" key={i}><div>{t}</div><pre>{ex}</pre></div>)}</div>
      :<div id="guideEditor"><p className="hint">Each block starts with <code>## Title</code>, followed by its example lines.</p>
        <textarea className="inp mono" id="guideText" rows={24} spellCheck={false} style={{margin:"10px 0"}} autoFocus value={draft} onChange={e=>setDraft(e.target.value)}/>
        <div className="row"><button className="btn main sm" id="guideSave" onClick={()=>{editProfile({guide:draft});setDraft(null);say("Format guide saved in your profile.")}}>Save guide</button><button className="btn sm ghost" id="guideCancel" onClick={()=>setDraft(null)}>Cancel</button><Spacer/><button className="btn sm ghost" id="guideReset" onClick={()=>setDraft(DEFAULT_GUIDE)}><Icon name="rotate-ccw"/>Reset to default</button></div>
      </div>}
    </div>
    <div className="sect"><h3>Keyboard shortcuts</h3><dl className="keys">{KEYS.flatMap(([k,t])=>[<dt key={k}><kbd>Ctrl</kbd><kbd>{k}</kbd></dt>,<dd key={k+"d"}>{t}</dd>])}</dl></div>
  </>;
}
