// The sections about how the pages look.
import{useState}from"react";
import{useApp}from"../../app/store.js";
import{setSetting}from"../../app/projects.js";
import{LOOKLIST,OPTIONS,RANGES}from"../../app/options.js";
import{INKS}from"../../engine/config.js";
import{PRESETS,KINDS,FIELDS,usePreset as applyPreset,savePreset,removePreset,lookOf,setKind,clearKind,setInk,setHeadingPen}from"../../app/format.js";
import{Icon,Spacer,Select,Range,Check,NumberBox,FileButton}from"../bits.jsx";
import{newPaper,editPaper,removePaper}from"../../app/papers.js";
import{FormatControls,Inks,Seg,BULLETS}from"../Format.jsx";
import FontList from"../FontList.jsx";

const Block=({title,hint,children})=><section className="blk">{title&&<h3>{title}</h3>}{hint&&<p className="hint">{hint}</p>}{children}</section>;
// controls for a setting, by its name
function useControls(){
  const s=useApp(s=>s.settings);
  return{s,
    pick:(k,label,wide)=><label key={k} className={wide?"wide":undefined}>{label}<Select id={k} options={OPTIONS[k]} value={s[k]} onChange={v=>setSetting(k,v)}/></label>,
    range:(k,label,show)=><label key={k}><span className="rv">{label} <b>{show}</b></span><Range id={k} min={RANGES[k][0]} max={RANGES[k][1]} step={RANGES[k][2]} value={s[k]} onChange={v=>setSetting(k,v)}/></label>,
    check:(k,label)=><Check key={k} id={k} label={label} checked={s[k]} onChange={v=>setSetting(k,v)}/>};
}
const ink=v=>INKS[v]?`rgb(${INKS[v]})`:v;
function Card({p,onRemove}){
  const s={paper:"plain",bodyInk:"black",headInk:"blue",...p.settings},c=k=>{const v=p.style?.[k]?.color;return ink(!v||v==="head"?s.headInk:v==="body"?s.bodyInk:v)};
  return <div className="scard"><button type="button" className="look" data-style={p.name} onClick={()=>applyPreset(p)}>
    <i className={"mini "+s.paper} style={{"--b":ink(s.bodyInk)}}><b style={{color:c("h1")}}>Question 1</b><b style={{color:p.style?.h2?.color?c("h2"):ink(s.bodyInk)}}>(a) Answer</b><s/><s/></i>{p.name}</button>
    {onRemove&&<button type="button" className="rm" title="Remove this style" aria-label={`Remove ${p.name}`} onClick={onRemove}><Icon name="x"/></button>}</div>;
}
export function Styles(){
  const mine=useApp(s=>s.profile?.styles)||[];
  return <>
    <Block hint="One click changes the paper, pens and headings together.">
      <div className="looks two" id="presets">{PRESETS.map(p=><Card key={p.name} p={p}/>)}{mine.map(p=><Card key={"my"+p.name} p={p} onRemove={()=>removePreset(p.name)}/>)}</div>
      <button type="button" className="btn" id="saveStyle" onClick={savePreset}><Icon name="plus"/>Save my current style</button></Block>
  </>;
}
const TILES=[["plain","Plain"],["ruled","Lined"],["grid","Graph"],["dots","Dotted"]];
export function Paper(){
  const{s,pick}=useControls(),lined=s.paper!=="plain",papers=useApp(s=>s.papers),own=papers.find(p=>"own:"+p.id===s.paper);
  return <>
    <Block><div className="looks" role="group" aria-label="Paper">{TILES.map(([v,n])=><button key={v} type="button" className="look" data-set="paper" data-v={v} aria-pressed={s.paper===v} onClick={()=>setSetting("paper",v)}><i className={"mini "+v}/>{n}</button>)}</div>
      {lined&&<p className="hint">The writing sits on the printed lines, so they set the spacing.</p>}</Block>
    <Block title="Your own paper" hint="Take a photo of an empty page from your notebook. LazyPen writes on its lines."><div className="looks" id="ownPapers">{papers.map(p=><div className="scard" key={p.id}><button type="button" className="look" data-set="paper" data-v={"own:"+p.id} aria-pressed={s.paper==="own:"+p.id} onClick={()=>setSetting("paper","own:"+p.id)}><i className="photo" style={{backgroundImage:`url(${p.img})`}}/>{p.name}</button>
        <button type="button" className="rm" title="Remove this paper" aria-label={`Remove ${p.name}`} onClick={()=>removePaper(p.id)}><Icon name="x"/></button></div>)}</div>
      <div className="row"><FileButton className="btn" id="addPaper" accept="image/*" onFiles={f=>newPaper(f[0])}><Icon name="camera"/>Add a photo</FileButton>{own&&<button type="button" className="btn ghost" id="editPaper" onClick={()=>editPaper(own.id)}>Adjust the lines</button>}</div></Block>
    <Block title="Page"><div className="grid">{!own&&pick("margins","Margin lines")}{pick("pageSize","Size")}{lined&&!own&&pick("lineGap",s.paper==="grid"?"Line spacing (2 squares)":"Line spacing",true)}</div></Block>
  </>;
}
export function Pens(){
  const{s,range,pick,check}=useControls(),ready=useApp(s=>!!s.profile),pct=v=>Math.round(v*100)+"%";
  return <>
    <Block title="Text"><Inks label="Pen colour" value={s.bodyInk} onChange={v=>setInk("bodyInk",v)}/></Block>
    <Block title="Headings"><Inks label="Heading colour" value={s.headInk} onChange={v=>setInk("headInk",v)}/>
      <Seg label="Write headings with" options={[["1","Marker"],["0","Same pen"]]} value={s.marker} onChange={setHeadingPen}/></Block>
    <Block title="Handwriting"><div className="grid">{range("size","Size",s.size)}{range("mess","Messiness",(+s.mess).toFixed(2).replace(/0$/,""))}{range("penWeight","Pen thickness",pct(s.penWeight))}{range("markerWeight","Marker thickness",pct(s.markerWeight))}{pick("hlColor","Highlighter",true)}</div></Block>
    <Block title="Natural touches"><div className="grid">{pick("mistakes","Crossed-out mistakes")}{pick("smudge","Smudges")}</div>
      <div className="stack">{check("tired","Looser writing on later pages")}{check("penChange","Change pens partway through")}</div></Block>
    {ready&&<Block title="Your fonts" hint="Used in all your projects."><FontList role="body"/><FontList role="marker"/></Block>}
  </>;
}
const ITEMS=["title","h1","h2","h3","body","equations","tables","code","diagrams","nameBlock"];
export function Items(){
  const s=useApp(s=>s),{check}=useControls(),[k,setK]=useState("h1"),body=lookOf(s,"body"),lined=s.settings.paper!=="plain";
  return <>
    <Block hint="Sets every item of one kind. To change only some words or lines, select them on the page.">
      <div className="chips" role="tablist" aria-label="Item">{ITEMS.map(i=><button key={i} type="button" role="tab" aria-selected={i===k} onClick={()=>setK(i)}>{KINDS[i][0]}</button>)}</div>
      <FormatControls kind={k} fields={FIELDS[k].filter(f=>f!=="hl"&&f!=="strike")} look={lookOf(s,k)} inks={{head:s.settings.headInk,body:s.settings.bodyInk}} onChange={(f,v)=>setKind(k,f,v)}/>
      <button type="button" className="btn sm ghost" onClick={()=>clearKind(k)}><Icon name="rotate-ccw"/>Reset {KINDS[k][0].toLowerCase()}</button></Block>
    <Block title="Name block" hint="At the top of page 1. One item per line."><textarea className="inp" id="nameblock" rows={3} aria-label="Name block" value={s.settings.nameblock} onChange={e=>setSetting("nameblock",e.target.value)}/></Block>
    <Block title="Spacing and bullets"><div className="grid"><label>Bullets<Select id="bulletStyle" options={BULLETS} value={lookOf(s,"bullets").style} onChange={v=>setKind("bullets","style",v)}/></label>
        <label>Word gaps<NumberBox className="inp" min={.9} max={1.8} step={.05} value={body.wordGap} onChange={v=>setKind("body","wordGap",v)}/></label>
        {!lined&&<label>Line spacing<NumberBox className="inp" min={1.1} max={1.9} step={.05} value={body.lineHeight} onChange={v=>setKind("body","lineHeight",v)}/></label>}</div>
      <div className="stack">{check("justify","Stretch lines to the right margin")}{check("figFit","Shrink figures to fit the page")}{check("rowLines","Lines between table rows")}</div></Block>
  </>;
}
const lookStyle=(v,bg)=>({...(bg.startsWith("linear")?{backgroundColor:"#ddd",backgroundImage:bg}:{backgroundColor:bg}),...(v==="magic"?{filter:"contrast(1.3)"}:{})});
export function Scan(){
  const{s,pick}=useControls();
  return <>
    <Block hint="Make the pages look scanned, copied or photographed."><div className="looks" id="looks" role="group" aria-label="Scan look">{LOOKLIST.map(([v,n,bg])=><button key={v} type="button" className="look" data-v={v} aria-pressed={s.scan===v} onClick={()=>setSetting("scan",v)}><i style={lookStyle(v,bg)}/>{n}</button>)}</div></Block>
    <Block title="Show-through"><div className="grid">{pick("bleed","From other pages",true)}</div></Block>
  </>;
}
