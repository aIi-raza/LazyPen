import{useApp,set}from"../app/store.js";
import{MAXF,LOADED,mainFonts,fontsOf,selectedId,useAll as usesAll,setUse,addFonts,removeFont}from"../app/profile.js";
import{Icon,Check,FileButton}from"./bits.jsx";
const WORDS={
  body:{k:"pen",Name:"Pen",hint:"Used for body text. Pick the one to write with, or mix them all so letters vary like real handwriting.",none:"No pen fonts. LazyPen is writing with the built-in Patrick Hand."},
  marker:{k:"marker",Name:"Marker",hint:<>Used for headings and anything else written with the marker.</>,none:"No marker fonts. Headings use your pen font, written bolder."}
};
export default function FontList({role}){
  const p=useApp(s=>s.profile);useApp(s=>s.fontsVer);
  const w=WORDS[role],main=mainFonts(p,role),extras=fontsOf(p,role).filter(f=>f.only),sel=selectedId(p,role),all=usesAll(p,role),mix=all&&main.length>1;
  return <div className="sect">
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
