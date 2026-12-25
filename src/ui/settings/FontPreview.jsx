import{useState,useEffect,useRef}from"react";
import{useApp,set,say}from"../../app/store.js";
import{LOADED,selectedId,useAll as usesAll,setUse}from"../../app/profile.js";
import{Icon,Spacer,Range}from"../bits.jsx";
const SHEET=["ABCDEFGHIJKLMNOPQRSTUVWXYZ","abcdefghijklmnopqrstuvwxyz","0123456789","!?.,:;'\"()[]{}<>-+=/*%&#@$^_|~"];
export default function FontPreview({id}){
  const p=useApp(s=>s.profile),fd=p.fonts.find(f=>f.id===id),lf=LOADED.find(f=>f.id===id),[size,setSize]=useState(40),text=useRef();
  useEffect(()=>{text.current?.focus()},[]);
  if(!fd)return null;
  const close=()=>set({fontPreview:null}),role=fd.role==="marker"?"marker":"body",fam=lf?`"${lf.family}"`:"inherit";
  const has=ch=>!!lf&&lf.cover.has(ch)&&(!lf.only||lf.only.has(ch)),chars=SHEET.flatMap(r=>[...r]),miss=chars.filter(c=>!has(c)).length;
  const canUse=!fd.only&&selectedId(p,role)!==id&&!usesAll(p,role);
  return <div className="dlg" id="fpDlg" onMouseDown={e=>{if(e.target===e.currentTarget)close()}} onKeyDown={e=>{if(e.key==="Escape")close()}}><form onSubmit={e=>e.preventDefault()} aria-labelledby="fpName">
    <div className="fphead"><div><h2 id="fpName">{fd.name}</h2><p className="hint" id="fpMeta">{role==="marker"?"Marker font, for headings":"Pen font, for body text"}{fd.only?". Extra characters only":""}</p></div><button type="button" className="btn ghost icon sm" id="fpClose" aria-label="Close preview" onClick={close}><Icon name="x"/></button></div>
    <textarea id="fpText" spellCheck={false} aria-label="Type to test the font" ref={text} style={{fontFamily:fam,fontSize:size}} defaultValue="The quick brown fox jumps over the lazy dog. 0123456789"/>
    <div className="row"><label className="fpsize">Size<Range id="fpSize" min={20} max={72} value={size} onChange={v=>setSize(+v)}/></label><Spacer/><span className="hint">Type above to try your own words.</span></div>
    <div className="fpgrid" id="fpGrid">{chars.map(c=>has(c)?<span key={c} title={c} style={{fontFamily:fam}}>{c}</span>:<span key={c} className="miss" title={`${c} is not in this font. LazyPen draws it with pen strokes or another font.`}>{c}</span>)}</div>
    <p className="hint" id="fpMiss">{miss?`${miss} character${miss>1?"s":""} not in this font (shown faded). LazyPen draws those with pen strokes or another of your fonts.`:"Every character on this sheet is in the font."}</p>
    <div className="row" style={{justifyContent:"flex-end"}}><button type="button" className="btn" id="fpDone" onClick={close}>Close</button>{canUse&&<button type="button" className="btn main" id="fpUse" onClick={()=>{setUse(role,{sel:id});say(`Writing with ${fd.name}.`);close()}}><Icon name="check"/>Write with this font</button>}</div>
  </form></div>;
}
