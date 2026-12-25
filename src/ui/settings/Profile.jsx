import{useApp,set}from"../../app/store.js";
import{ROLES,MAXF,LOADED,mainFonts,fontsOf,selectedId,useAll as usesAll,setUse,addFonts,removeFont,editProfile,exportProfile,importProfile,resetProfile}from"../../app/profile.js";
import{Icon,Spacer,Check,FileButton}from"../bits.jsx";
export const ImportButton=({id})=><FileButton className="btn sm main" id={id} accept=".json,application/json" onFiles={f=>importProfile(f[0])}><Icon name="file-up"/>Import profile</FileButton>;
const WORDS={
  body:{k:"pen",Name:"Pen",hint:"Used for body text. Pick the one to write with, or mix them all so letters vary like real handwriting.",none:"No pen fonts. LazyPen is writing with the built-in Patrick Hand."},
  marker:{k:"marker",Name:"Marker",hint:<>Used for the title and headings when <b>Headings</b> is set to Marker in the Style tab.</>,none:"No marker fonts. Headings use your pen font, written bolder."}
};
function FontList({role}){
  const p=useApp(s=>s.profile);useApp(s=>s.fontsVer);
  const w=WORDS[role],main=mainFonts(p,role),extras=fontsOf(p,role).filter(f=>f.only),sel=selectedId(p,role),all=usesAll(p,role),mix=all&&main.length>1;
  return <div className="sect" style={role==="body"?{marginTop:20,borderTop:0,paddingTop:0}:undefined}>
    <div className="fhead"><div><h3>{w.Name} fonts <span className="cnt" id={w.k+"Count"}>{main.length} of {MAXF}</span></h3><p className="hint">{w.hint}</p></div>
      <FileButton className="btn sm" id={w.k+"Add"} disabled={main.length>=MAXF} accept=".ttf,.otf,font/ttf,font/otf" multiple onFiles={f=>addFonts(role,f)}><Icon name="plus"/>Add {w.k} font</FileButton></div>
    <div id={w.k+"List"} className={"flist"+(mix?" mix":"")}>
      {!main.length&&<p className="hint">{w.none}</p>}
      {[...main,...extras].map(fd=>{const lf=LOADED.find(f=>f.id===fd.id),on=!fd.only&&(all||fd.id===sel);
        return <div key={fd.id} className={"fitem"+(on?" on":"")+(fd.only?" extra":"")}>
          {fd.only?<span className="xtag" title="Used for these characters only, with every font">+</span>:<input type="radio" name={"use-"+role} checked={fd.id===sel} disabled={mix} aria-label={`Write with ${fd.name}`} onChange={()=>setUse(role,{sel:fd.id})}/>}
          <button type="button" className="smp" title="Preview this font" style={lf&&{fontFamily:`"${lf.family}"`}} onClick={()=>set({fontPreview:fd.id})}>{fd.only?[...fd.only].filter(c=>c.trim()).slice(0,12).join(" "):"Aa Bb Gg 123 ?!"}</button>
          <small><b>{fd.name||"font"}</b>{!lf?"Couldn't load":fd.only?"Extra characters":on?(mix?"In the mix":"Writing with this"):""}</small>
          <button type="button" className="btn sm ghost icon" title="Remove font" aria-label={`Remove ${fd.name||"font"}`} onClick={()=>removeFont(fd)}><Icon name="trash-2"/></button>
        </div>})}
    </div>
    <Check id={w.k+"All"} className={main.length<2?"off":""} label={`Use all ${w.k} fonts when writing`} hint={`Each letter is written with one of your ${w.k} fonts, chosen at random.`} checked={all} disabled={main.length<2} onChange={v=>setUse(role,{all:v})}/>
  </div>;
}
export default function Profile(){
  const p=useApp(s=>s.profile),n=ROLES.reduce((n,r)=>n+mainFonts(p,r).length,0);
  return <>
    <header><h3>Profile & fonts</h3><p className="hint">A profile holds your handwriting fonts, page layout, LLM prompt and format guide.</p></header>
    <div className="pcard"><span className="av" id="profAv" aria-hidden="true">{((p.name||"L").trim()[0]||"L").toUpperCase()}</span><div><b id="profName">{p.name||"Untitled profile"}</b><small id="profMeta">{n?`${n} font${n>1?"s":""}`:"Built-in font"}{p.author?` · by ${p.author}`:""}</small></div><Spacer/>
      <button type="button" className="btn sm" id="profExport" onClick={exportProfile}><Icon name="file-down"/>Export</button><ImportButton id="profImport"/></div>
    <FontList role="body"/><FontList role="marker"/>
    <div className="sect"><h3>Details</h3><div className="grid">
      <label>Profile name<input className="inp" id="profNameIn" value={p.name||""} onChange={e=>editProfile({name:e.target.value})}/></label>
      <label>Always hand-draw these characters<input className="inp" id="profHand" placeholder="e.g. x" title="Characters your font draws badly. LazyPen draws them with pen strokes instead." value={p.handDrawn||""} onChange={e=>editProfile({handDrawn:e.target.value.replace(/\s/g,"")},true)}/></label>
      <label className="wide">Name block for new projects<textarea className="inp" id="profNB" rows={3} value={p.defaults?.nameblock||""} onChange={e=>editProfile({defaults:{...p.defaults,nameblock:e.target.value}})}/></label>
    </div></div>
    <div className="sect"><div className="row"><div style={{flex:1}}><h3 style={{margin:"0 0 2px",fontSize:13.5,fontWeight:600}}>Reset profile</h3><p className="hint">Go back to the neutral LazyPen font and layout.</p></div><button type="button" className="btn sm danger" id="profReset" onClick={resetProfile}><Icon name="rotate-ccw"/>Reset</button></div></div>
  </>;
}
