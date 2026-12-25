import{useApp}from"../../app/store.js";
import{ROLES,mainFonts,editProfile,exportProfile,importProfile,resetProfile}from"../../app/profile.js";
import{Icon,Spacer,FileButton}from"../bits.jsx";
export const ImportButton=({id})=><FileButton className="btn sm main" id={id} accept=".json,.zip,application/json" onFiles={f=>importProfile(f[0])}><Icon name="file-up"/>Import profile</FileButton>;
export default function Profile(){
  const p=useApp(s=>s.profile),n=ROLES.reduce((n,r)=>n+mainFonts(p,r).length,0);
  return <>
    <header><h3>Profile</h3><p className="hint">A profile holds your handwriting fonts, saved styles, page layout, LLM prompt and format guide. Import one, or share yours.</p></header>
    <div className="pcard"><span className="av" id="profAv" aria-hidden="true">{((p.name||"L").trim()[0]||"L").toUpperCase()}</span><div><b id="profName">{p.name||"Untitled profile"}</b><small id="profMeta">{n?`${n} font${n>1?"s":""}`:"Built-in font"}{p.author?` · by ${p.author}`:""}</small></div><Spacer/>
      <button type="button" className="btn sm" id="profExport" onClick={exportProfile}><Icon name="file-down"/>Export</button><ImportButton id="profImport"/></div>
    <div className="sect" style={{marginTop:20,borderTop:0,paddingTop:0}}><p className="hint" style={{marginBottom:14}}>Fonts, colours and layout are in the <b>Style</b> tab.</p><div className="grid">
      <label>Profile name<input className="inp" id="profNameIn" value={p.name||""} onChange={e=>editProfile({name:e.target.value})}/></label>
      <label>Always hand-draw these characters<input className="inp" id="profHand" placeholder="e.g. x" title="Characters your font draws badly. LazyPen draws them with pen strokes instead." value={p.handDrawn||""} onChange={e=>editProfile({handDrawn:e.target.value.replace(/\s/g,"")},true)}/></label>
      <label className="wide">Name block for new projects<textarea className="inp" id="profNB" rows={3} value={p.defaults?.nameblock||""} onChange={e=>editProfile({defaults:{...p.defaults,nameblock:e.target.value}})}/></label>
    </div></div>
    <div className="sect"><div className="row"><div style={{flex:1}}><h3 style={{margin:"0 0 2px",fontSize:13.5,fontWeight:600}}>Reset profile</h3><p className="hint">Go back to the neutral LazyPen font and layout.</p></div><button type="button" className="btn sm danger" id="profReset" onClick={resetProfile}><Icon name="rotate-ccw"/>Reset</button></div></div>
  </>;
}
