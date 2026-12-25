import{useState}from"react";
import{useApp}from"../../app/store.js";
import{copyPrompt,editProfile,resetPrompt}from"../../app/profile.js";
import{LLM_PROMPT}from"../../app/texts.js";
import{Icon,Spacer}from"../bits.jsx";
export default function PromptTab(){
  const prompt=useApp(s=>s.profile?.prompt||LLM_PROMPT),ready=useApp(s=>s.ready),[draft,setDraft]=useState(null),[saved,setSaved]=useState(false);
  return <>
    <p className="hint">Paste this into ChatGPT or Claude, then attach or paste your assignment below it. Edits are saved in your profile. Tip: save it once as a Claude Project or ChatGPT custom instructions.</p>
    <textarea className="inp mono" id="promptText" rows={22} aria-label="LLM prompt" spellCheck={false} style={{margin:"12px 0"}} readOnly={!ready} value={draft??prompt}
      onChange={e=>{setDraft(e.target.value);editProfile({prompt:e.target.value});setSaved(true)}} onBlur={()=>setDraft(null)}/>
    <div className="row"><button className="btn main" id="prompt2" onClick={copyPrompt}><Icon name="clipboard-copy"/>Copy prompt</button><span className="hint" id="promptSaved">{saved&&"Saved in your profile"}</span><Spacer/><button className="btn sm ghost" id="promptReset" onClick={resetPrompt}><Icon name="rotate-ccw"/>Reset to default</button></div>
  </>;
}
