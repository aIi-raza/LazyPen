import{useApp}from"../../app/store.js";
import{editProfile,editLayout}from"../../app/profile.js";
import{mergeLayout}from"../../engine/config.js";
import{Icon,Select,NumberBox}from"../bits.jsx";
const LOPT={position:[["top-right","Top right"],["top-left","Top left"],["top-center","Top centre"],["none","Don't show"]],align:[["left","Left"],["center","Centre"],["right","Right"]],
  case:[["as-is","As typed"],["smallcaps","Small caps"],["upper","CAPITALS"],["lower","lowercase"]],color:[["head","Heading ink"],["body","Body ink"]],underline:[["none","None"],["single","Single"],["double","Double"]],
  style:[["margin-dot","Dot in the margin"],["dot","Dot, indented"],["dash","Dash"],["arrow","Arrow"],["star","Star"]],header:[["head","Heading ink"],["body","Body ink"]]};
const LROWS=[["nameBlock","Name block",["position","size"]],["title","Title",["align","case","color","underline","size","marker"]],["h1","# Question",["align","case","color","underline","size","marker"]],
  ["h2","## Part",["align","case","color","underline","size","marker"]],["h3","### Label",["align","case","color","underline","size","marker"]],["bullets","Bullets",["style"]],
  ["body","Body text",["lineHeight","wordGap"]],["equations","Equations",["align"]],["tables","Table header",["header"]]];
const NUMF={size:["Size",.7,1.6,.02],lineHeight:["Line spacing",1.1,1.9,.05],wordGap:["Word gaps",.9,1.8,.05]};
const NAMES={position:"Position",align:"Align",case:"Letters",color:"Ink",underline:"Underline",style:"Style",header:"Ink"};
function Field({part,label,field,value}){
  const aria=`${label} ${field}`,change=v=>editLayout(part,field,v);
  if(field==="marker")return <label className="chk">Marker<input type="checkbox" aria-label={aria} checked={value!==false} onChange={e=>change(e.target.checked)}/></label>;
  if(NUMF[field]){const[n,min,max,step]=NUMF[field];return <label className="num">{n}<NumberBox min={min} max={max} step={step} value={value} aria-label={aria} onChange={change}/></label>}
  return <label>{NAMES[field]}<Select options={LOPT[field]} value={value} aria-label={aria} onChange={change}/></label>;
}
export default function Layout(){
  const layout=useApp(s=>s.profile.layout),L=mergeLayout(layout);
  return <>
    <header className="row" style={{alignItems:"flex-start",flexWrap:"nowrap"}}><div style={{flex:1}}><h3>Page layout</h3><p className="hint">Changes show on the preview straight away and are saved in your profile.</p></div><button type="button" className="btn sm ghost" id="layoutReset" onClick={()=>editProfile({layout:{}},true)}><Icon name="rotate-ccw"/>Reset layout</button></header>
    <div id="layoutForm">{LROWS.map(([part,label,fields])=><div className="lrow" key={part}><b>{label}</b><div className="lf">{fields.map(f=><Field key={f} part={part} label={label} field={f} value={L[part][f]}/>)}</div></div>)}</div>
  </>;
}
