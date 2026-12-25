// The formatting controls, used by the toolbar on the page and by the Style tab.
import{INKLIST}from"../app/options.js";
import{INKS}from"../engine/config.js";
import{Select}from"./bits.jsx";
const css=v=>INKS[v]?`rgb(${INKS[v]})`:v;
const CHOICES={underline:[["none","No underline"],["single","Underline"],["double","Double underline"]],align:[["left","Left"],["center","Centre"],["right","Right"]],
  case:[["as-is","As typed"],["smallcaps","Small caps"],["upper","CAPITALS"],["lower","lowercase"]],position:[["top-right","Top right"],["top-left","Top left"],["top-center","Top centre"],["none","Don't show"]]};
export const BULLETS=[["margin-dot","Dot in the margin"],["dot","Dot, indented"],["dash","Dash"],["arrow","Arrow"],["star","Star"]];

export function Inks({value,onChange,label}){
  const custom=/^#/.test(value||"");
  return <div className="inks" role="group" aria-label={label}>{INKLIST.map(([v,n])=><button key={v} type="button" className="ink" data-v={v} title={n} aria-label={n} aria-pressed={value===v} style={{"--c":css(v)}} onClick={()=>onChange(v)}/>)}
    <label className={"ink any"+(custom?" on":"")} title="Any colour" style={custom?{"--c":value}:undefined}><input type="color" aria-label={`${label}: any colour`} value={custom?value:"#1a5fb4"} onChange={e=>onChange(e.target.value)}/></label></div>;
}
export function Step({value,min,max,step,onChange,label}){ // − 100% +
  const go=d=>onChange(Math.min(max,Math.max(min,Math.round((value+d*step)*100)/100)));
  return <span className="stepper" role="group" aria-label={label}><button type="button" aria-label={`${label}: less`} disabled={value<=min+.001} onClick={()=>go(-1)}>−</button><b>{Math.round(value*100)}%</b><button type="button" aria-label={`${label}: more`} disabled={value>=max-.001} onClick={()=>go(1)}>+</button></span>;
}
export const Seg=({options,value,onChange,label})=><div className="seg" role="radiogroup" aria-label={label}>{options.map(([v,t])=><button key={String(v)} type="button" role="radio" aria-checked={v===value} onClick={()=>onChange(v)}>{t}</button>)}</div>;

// look: the item now; inks: the two main pens, so "head"/"body" can be shown as a colour
export function FormatControls({kind,fields,look,inks,onChange}){
  const ink=c=>c==="head"?inks.head:!c||c==="body"?inks.body:c,F=({t,children})=><div className="ff"><span>{t}</span>{children}</div>;
  const make={
    pen:()=>F({t:"Write with",children:<Seg label="Write with" options={[[false,"Pen"],[true,"Marker"]]} value={look.marker} onChange={v=>onChange("marker",v)}/>}),
    color:()=>F({t:"Colour",children:<Inks label="Colour" value={ink(look.color)} onChange={v=>onChange("color",v)}/>}),
    header:()=>F({t:"Header row",children:<Inks label="Header row" value={ink(look.header)} onChange={v=>onChange("header",v)}/>}),
    weight:()=>F({t:"Thickness",children:<Step label="Thickness" min={.4} max={2.4} step={.2} value={look.weight} onChange={v=>onChange("weight",v)}/>}),
    size:()=>F({t:"Size",children:<Step label="Size" min={.6} max={1.8} step={.05} value={look.size} onChange={v=>onChange("size",v)}/>})
  };
  return <div className="fform">{fields.map(f=><div key={f} className="fcell" data-f={f}>{make[f]?make[f]():F({t:{underline:"Underline",align:"Position",case:"Letters",position:"Position"}[f],children:
    <Select aria-label={f} options={kind==="equations"&&f==="align"?CHOICES.align.slice(0,2):CHOICES[f]} value={look[f]||"none"} onChange={v=>onChange(f,v)}/>})}</div>)}</div>;
}
