import{useApp}from"../../app/store.js";
import{setSetting}from"../../app/projects.js";
import{LOOKLIST,OPTIONS,RANGES}from"../../app/options.js";
import{Select,Range,Check}from"../bits.jsx";
const lookStyle=(v,bg)=>({...(bg.startsWith("linear")?{backgroundColor:"#ddd",backgroundImage:"repeating-linear-gradient(transparent 0 9px,rgba(0,0,0,.35) 9px 10.5px),"+bg,backgroundSize:"70% 100%,100% 100%"}:{backgroundColor:bg}),...(v==="magic"?{filter:"contrast(1.3)"}:{})});
export default function StyleTab(){
  const s=useApp(s=>s.settings);
  const pick=(k,label,wide)=><label className={wide?"wide":undefined}>{label}<Select id={k} options={OPTIONS[k]} value={s[k]} onChange={v=>setSetting(k,v)}/></label>;
  const range=(k,label,show)=><label><span className="rv">{label} <b>{show}</b></span><Range id={k} min={RANGES[k][0]} max={RANGES[k][1]} step={RANGES[k][2]} value={s[k]} onChange={v=>setSetting(k,v)}/></label>;
  const check=(k,label)=><Check id={k} label={label} checked={s[k]} onChange={v=>setSetting(k,v)}/>;
  const lined=s.paper!=="plain";
  return <>
    <div className="sect"><h3>Scan look</h3><p className="hint">How the finished pages look, as if scanned or photographed.</p>
      <div className="looks" id="looks" role="group" aria-label="Scan look">{LOOKLIST.map(([v,n,bg])=><button key={v} type="button" className="look" data-v={v} aria-pressed={s.scan===v} onClick={()=>setSetting("scan",v)}><i style={lookStyle(v,bg)}/>{n}</button>)}</div>
    </div>
    <div className="sect"><h3>Name block</h3><p className="hint">Shown on page 1. One item per line.</p>
      <textarea className="inp" id="nameblock" rows={3} aria-label="Name block" value={s.nameblock} onChange={e=>setSetting("nameblock",e.target.value)}/>
    </div>
    <div className="sect"><h3>Paper</h3>{lined&&<p className="hint">The writing sits on the printed lines, so they set the spacing.</p>}
      <div className="grid">{pick("paper","Type")}{pick("margins","Margin lines")}{pick("pageSize","Page size")}{lined&&pick("lineGap",s.paper==="ruled"?"Line spacing":"Two squares")}</div>
    </div>
    <div className="sect"><h3>Ink</h3>
      <div className="grid">{pick("bodyInk","Body ink")}{pick("headInk","Heading ink")}{pick("hlColor","Highlighter")}{pick("bleed","Show-through from other pages",true)}</div>
    </div>
    <div className="sect"><h3>Handwriting</h3>
      <div className="grid">{range("size","Writing size",s.size)}{range("mess","Messiness",(+s.mess).toFixed(2).replace(/0$/,""))}{pick("marker","Headings")}{pick("mistakes","Crossed-out mistakes")}{pick("smudge","Smudges and eraser marks",true)}</div>
      <div className="stack" style={{marginTop:10}}>{check("tired","Looser writing on later pages")}{check("penChange","Change pens partway through")}</div>
    </div>
    <div className="sect"><h3>Page</h3>
      <div className="stack">{check("justify","Stretch lines to the right margin")}{check("figFit","Shrink figures to fit the page")}{check("rowLines","Lines between table rows")}</div>
    </div>
  </>;
}
