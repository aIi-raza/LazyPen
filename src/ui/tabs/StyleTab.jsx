// Everything about how the pages look, in one place.
import{useState}from"react";
import{useApp,ls}from"../../app/store.js";
import{setSetting}from"../../app/projects.js";
import{LOOKLIST,OPTIONS,RANGES}from"../../app/options.js";
import{INKS}from"../../engine/config.js";
import{PRESETS,KINDS,FIELDS,usePreset as applyPreset,savePreset,removePreset,lookOf,setFormat,clearFormat,setInk,setHeadingPen,undoFormat}from"../../app/format.js";
import{Icon,Spacer,Select,Range,Check,NumberBox}from"../bits.jsx";
import{FormatControls,Inks,Seg,BULLETS}from"../Format.jsx";
import FontList from"../FontList.jsx";

const lookStyle=(v,bg)=>({...(bg.startsWith("linear")?{backgroundColor:"#ddd",backgroundImage:bg}:{backgroundColor:bg}),...(v==="magic"?{filter:"contrast(1.3)"}:{})});
const ink=v=>INKS[v]?`rgb(${INKS[v]})`:v;
function Card({p,onRemove}){
  const s={paper:"plain",bodyInk:"black",headInk:"blue",...p.settings},c=k=>{const v=p.style?.[k]?.color;return ink(!v||v==="head"?s.headInk:v==="body"?s.bodyInk:v)};
  return <div className="scard"><button type="button" className="look" data-style={p.name} onClick={()=>applyPreset(p)}>
    <i className={"mini "+s.paper} style={{"--h":c("h1"),"--h2":p.style?.h2?.color?c("h2"):ink(s.bodyInk),"--b":ink(s.bodyInk)}}><u/><s/><s/><u className="b"/><s/></i>{p.name}</button>
    {onRemove&&<button type="button" className="rm" title="Remove this style" aria-label={`Remove ${p.name}`} onClick={onRemove}><Icon name="x"/></button>}</div>;
}
// Section that remembers whether it is open
function Group({id,title,hint,open:start=false,children}){
  const key="lp-open-"+id,[open,setOpen]=useState(()=>{const v=ls.get(key);return v==null?start:v==="1"});
  return <section className="group"><button type="button" className="ghead" aria-expanded={open} data-group={id} onClick={()=>{setOpen(!open);ls.set(key,open?"0":"1")}}><span>{title}{hint&&<small>{hint}</small>}</span><Icon name="chevron-down"/></button>{open&&<div className="gbody">{children}</div>}</section>;
}
const ITEMS=["title","h1","h2","h3","body","equations","tables","code","diagrams","nameBlock"];
function Items(){
  const s=useApp(s=>s),[k,setK]=useState("h1");
  return <>
    <div className="chips" role="tablist" aria-label="Item">{ITEMS.map(i=><button key={i} type="button" role="tab" aria-selected={i===k} onClick={()=>setK(i)}>{KINDS[i][0]}</button>)}</div>
    <FormatControls kind={k} fields={FIELDS[k]} look={lookOf(s,k)} inks={{head:s.settings.headInk,body:s.settings.bodyInk}} onChange={(f,v)=>setFormat(k,-1,false,f,v)}/>
    <div className="row"><Spacer/><button type="button" className="btn sm ghost" onClick={()=>clearFormat(k,-1,false)}><Icon name="rotate-ccw"/>Reset {KINDS[k][0].toLowerCase()}</button></div>
  </>;
}
export default function StyleTab(){
  const s=useApp(s=>s.settings),all=useApp(s=>s),mine=useApp(s=>s.profile?.styles)||[],lined=s.paper!=="plain",body=lookOf(all,"body");
  const pick=(k,label,wide)=><label className={wide?"wide":undefined}>{label}<Select id={k} options={OPTIONS[k]} value={s[k]} onChange={v=>setSetting(k,v)}/></label>;
  const range=(k,label,show)=><label><span className="rv">{label} <b>{show}</b></span><Range id={k} min={RANGES[k][0]} max={RANGES[k][1]} step={RANGES[k][2]} value={s[k]} onChange={v=>setSetting(k,v)}/></label>;
  const check=(k,label)=><Check id={k} label={label} checked={s[k]} onChange={v=>setSetting(k,v)}/>,pct=v=>Math.round(v*100)+"%";
  return <>
    <p className="callout tip"><Icon name="palette"/><span><b>Tip:</b> click anything on the page to format it, like in Word.</span><Spacer/><button type="button" className="btn sm" id="undoStyle" disabled={!all.canUndo} onClick={undoFormat}>Undo</button></p>
    <Group id="ready" title="Ready-made styles" open>
      <div className="looks" id="presets">{PRESETS.map(p=><Card key={p.name} p={p}/>)}{mine.map(p=><Card key={"my"+p.name} p={p} onRemove={()=>removePreset(p.name)}/>)}</div>
      <div className="row" style={{marginTop:10}}><button type="button" className="btn sm" id="saveStyle" onClick={savePreset}><Icon name="plus"/>Save my current style</button></div>
    </Group>
    <Group id="paper" title="Paper" open>
      {lined&&<p className="hint">The writing sits on the printed lines, so they set the spacing.</p>}
      <div className="grid">{pick("paper","Type")}{pick("margins","Margin lines")}{pick("pageSize","Page size")}{lined&&pick("lineGap",s.paper==="grid"?"Line spacing (2 squares)":"Line spacing")}</div>
    </Group>
    <Group id="pens" title="Pen and marker" open>
      <div className="grid">
        <div className="ff wide"><span>Pen colour</span><Inks label="Pen colour" value={s.bodyInk} onChange={v=>setInk("bodyInk",v)}/></div>
        <div className="ff wide"><span>Heading colour</span><Inks label="Heading colour" value={s.headInk} onChange={v=>setInk("headInk",v)}/></div>
        <div className="ff wide"><span>Write headings with</span><Seg label="Write headings with" options={[["1","Marker"],["0","Same pen"]]} value={s.marker} onChange={setHeadingPen}/></div>
        {range("penWeight","Pen thickness",pct(s.penWeight))}{range("markerWeight","Marker thickness",pct(s.markerWeight))}
        {range("size","Writing size",s.size)}{range("mess","Messiness",(+s.mess).toFixed(2).replace(/0$/,""))}
        {pick("hlColor","Highlighter")}
      </div>
    </Group>
    <Group id="items" title="Headings, text and more" hint="Set each kind of item on its own" open>
      <Items/>
    </Group>
    <Group id="space" title="Spacing and bullets">
      <div className="grid"><label>Bullets<Select id="bulletStyle" options={BULLETS} value={lookOf(all,"bullets").style} onChange={v=>setFormat("bullets",-1,false,"style",v)}/></label>
        <label>Word gaps<NumberBox className="inp" min={.9} max={1.8} step={.05} value={body.wordGap} onChange={v=>setFormat("body",-1,false,"wordGap",v)}/></label>
        {!lined&&<label>Line spacing<NumberBox className="inp" min={1.1} max={1.9} step={.05} value={body.lineHeight} onChange={v=>setFormat("body",-1,false,"lineHeight",v)}/></label>}</div>
      <div className="stack" style={{marginTop:10}}>{check("justify","Stretch lines to the right margin")}{check("figFit","Shrink figures to fit the page")}{check("rowLines","Lines between table rows")}</div>
    </Group>
    <Group id="fonts" title="Handwriting fonts" hint="Used in all your projects">{all.profile&&<><FontList role="body"/><FontList role="marker"/></>}</Group>
    <Group id="name" title="Name block" hint="Shown on page 1. One item per line."><textarea className="inp" id="nameblock" rows={3} aria-label="Name block" value={s.nameblock} onChange={e=>setSetting("nameblock",e.target.value)}/></Group>
    <Group id="scan" title="Scan look" hint="As if scanned or photographed" open>
      <div className="looks" id="looks" role="group" aria-label="Scan look">{LOOKLIST.map(([v,n,bg])=><button key={v} type="button" className="look" data-v={v} aria-pressed={s.scan===v} onClick={()=>setSetting("scan",v)}><i style={lookStyle(v,bg)}/>{n}</button>)}</div>
      <div className="grid" style={{marginTop:14}}>{pick("bleed","Show-through from other pages",true)}</div>
    </Group>
    <Group id="human" title="Natural touches" hint="Mistakes, smudges, tired writing">
      <div className="grid">{pick("mistakes","Crossed-out mistakes")}{pick("smudge","Smudges and eraser marks")}</div>
      <div className="stack" style={{marginTop:10}}>{check("tired","Looser writing on later pages")}{check("penChange","Change pens partway through")}</div>
    </Group>
  </>;
}
