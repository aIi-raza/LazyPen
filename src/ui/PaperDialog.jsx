// Setting up a photo of an empty page: first the corners of the sheet, then its lines.
import{useState,useEffect,useRef}from"react";
import{set}from"../app/store.js";
import{savePaper}from"../app/papers.js";
import{PW,PH,findSheet,flatten,evenLight,findLines}from"../engine/papershot.js";
import{Icon,Spacer,Check,NumberBox}from"./bits.jsx";
const canvasOf=(im,max)=>{const w=im.naturalWidth||im.width,h=im.naturalHeight||im.height,k=Math.min(1,max/Math.max(w,h)),c=document.createElement("canvas");c.width=Math.round(w*k);c.height=Math.round(h*k);c.getContext("2d",{willReadFrequently:true}).drawImage(im,0,0,c.width,c.height);return c};
const pixels=c=>c.getContext("2d").getImageData(0,0,c.width,c.height).data;
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
// drag something inside a box; tells where the pointer is, 0..1
const drag=(e,box,move)=>{e.preventDefault();const el=e.currentTarget;el.setPointerCapture(e.pointerId);const on=ev=>{const r=box.getBoundingClientRect();move(clamp((ev.clientX-r.left)/r.width,0,1),clamp((ev.clientY-r.top)/r.height,0,1))},off=()=>{el.removeEventListener("pointermove",on);el.removeEventListener("pointerup",off);el.removeEventListener("pointercancel",off)};el.addEventListener("pointermove",on);el.addEventListener("pointerup",off);el.addEventListener("pointercancel",off)};
const arrows=(e,move)=>{const s=e.shiftKey?.02:.002,d={ArrowLeft:[-s,0],ArrowRight:[s,0],ArrowUp:[0,-s],ArrowDown:[0,s]}[e.key];if(d){e.preventDefault();move(...d)}};
const NAMES=["Top left","Top right","Bottom right","Bottom left"];

function Corners({photo,done}){
  const box=useRef(),src=useRef(),[c,setC]=useState([[.03,.03],[.97,.03],[.97,.97],[.03,.97]]),[even,setEven]=useState(true),[busy,setBusy]=useState(false),[found,setFound]=useState(false);
  useEffect(()=>{src.current=canvasOf(photo,2600);const s=canvasOf(photo,900);s.className="pshot";box.current.prepend(s);const t=canvasOf(photo,260),f=findSheet(pixels(t),t.width,t.height);if(f){setC(f);setFound(true)}return()=>s.remove()},[photo]);
  const go=()=>{setBusy(true);setTimeout(()=>{const s=src.current,flat=flatten(pixels(s),s.width,s.height,c.map(([x,y])=>[x*(s.width-1),y*(s.height-1)]));if(even)evenLight(flat);
    const lines=findLines(flat),o=document.createElement("canvas");o.width=PW;o.height=PH;o.getContext("2d").putImageData(new ImageData(flat,PW,PH),0,0);done(o,lines)},30)};
  return <>
    <p className="hint" id="paperMsg">{found?"LazyPen found the sheet. Check the four corners and drag them if they are off.":"Drag the four corners onto the corners of the sheet."}</p>
    <div className="pstage"><div className="pbox" ref={box}><svg viewBox="0 0 100 100" preserveAspectRatio="none"><polygon points={c.map(p=>p.map(v=>v*100).join()).join(" ")}/></svg>
      {c.map(([x,y],i)=><button key={i} type="button" className="corner" aria-label={NAMES[i]+" corner"} style={{left:x*100+"%",top:y*100+"%"}} onPointerDown={e=>drag(e,box.current,(a,b)=>setC(o=>o.map((p,k)=>k===i?[a,b]:p)))} onKeyDown={e=>arrows(e,(a,b)=>setC(o=>o.map((p,k)=>k===i?[clamp(p[0]+a,0,1),clamp(p[1]+b,0,1)]:p)))}/>)}</div></div>
    <Check id="paperEven" label="Remove shadows and brighten the paper" checked={even} onChange={setEven}/>
    <div className="row"><Spacer/><button type="button" className="btn" onClick={()=>set({paperEdit:null})}>Cancel</button><button type="button" className="btn main" id="paperNext" disabled={busy} onClick={go}>{busy?"Straightening…":"Next"}</button></div></>;
}
const EDGES=[["top","First line","y"],["bottom","Last line","y"],["left","Left edge","x"],["right","Right edge","x"]];
function Lines({flat,start,paper,back}){
  const box=useRef(),[p,setP]=useState(start),[name,setName]=useState(paper?.name||"My paper"),[busy,setBusy]=useState(false);
  useEffect(()=>{const s=canvasOf(flat,1400);s.className="pshot";box.current.prepend(s);return()=>s.remove()},[flat]);
  const put=(k,v)=>setP(o=>{const n={...o};if(k==="top")n.top=clamp(v,o.gap*.8,o.bottom-o.gap);else if(k==="bottom")n.bottom=o.top+Math.max(1,Math.round((clamp(v,0,PH-20)-o.top)/o.gap))*o.gap;else if(k==="left")n.left=clamp(v,60,o.right-300);else n.right=clamp(v,o.left+300,PW-30);return n});
  const setGap=gap=>setP(o=>({...o,gap,bottom:o.top+Math.max(1,Math.floor((PH-40-o.top)/gap+.01<(o.bottom-o.top)/o.gap?(PH-40-o.top)/gap:Math.round((o.bottom-o.top)/gap)))*gap}));
  const n=Math.round((p.bottom-p.top)/p.gap)+1,rows=Array.from({length:Math.min(90,n)},(_,i)=>p.top+i*p.gap);
  const save=()=>{setBusy(true);const c=flat.tagName==="CANVAS"?flat.toDataURL("image/jpeg",.86):paper.img;savePaper({id:paper?.id,name,img:c,gap:p.gap,top:p.top,bottom:p.bottom,left:p.left,right:p.right})};
  return <>
    <p className="hint" id="paperMsg">{start.sure===false?"No printed lines were found. Set where the writing should go: drag the edges, and change the line distance.":"The blue lines should lie on the printed lines, because the writing sits on them. Drag an edge to move it."}</p>
    <div className="pstage"><div className="pbox" ref={box}><svg viewBox={`0 0 ${PW} ${PH}`} preserveAspectRatio="none">{rows.map((y,i)=><line key={i} x1={p.left} x2={p.right} y1={y} y2={y}/>)}<path d={`M${p.left} ${p.top-p.gap}V${p.bottom}M${p.right} ${p.top-p.gap}V${p.bottom}`}/></svg>
      {EDGES.map(([k,label,ax])=><button key={k} type="button" className={"edge "+k} aria-label={label} title={label} style={ax==="y"?{top:p[k]/PH*100+"%",left:(p.left+p.right)/2/PW*100+"%"}:{left:p[k]/PW*100+"%",top:(p.top+p.bottom)/2/PH*100+"%"}} onPointerDown={e=>drag(e,box.current,(x,y)=>put(k,ax==="y"?y*PH:x*PW))} onKeyDown={e=>arrows(e,(x,y)=>put(k,p[k]+(ax==="y"?k==="bottom"?Math.sign(y)*p.gap:y*PH/2:x*PW)))}>{label}</button>)}</div></div>
    <div className="grid"><label>Name<input className="inp" id="paperName" value={name} maxLength={24} onChange={e=>setName(e.target.value)}/></label>
      <label>Distance between lines (mm)<NumberBox className="inp" id="paperGap" min={4} max={18} step={.05} value={+(p.gap*25.4/200).toFixed(2)} onChange={v=>setGap(v*200/25.4)}/></label></div>
    <div className="row">{back&&<button type="button" className="btn ghost" onClick={back}><Icon name="chevron-left"/>Corners</button>}<Spacer/><button type="button" className="btn" onClick={()=>set({paperEdit:null})}>Cancel</button><button type="button" className="btn main" id="paperSave" disabled={busy} onClick={save}>Write on this paper</button></div></>;
}
export default function PaperDialog({edit}){
  const[flat,setFlat]=useState(edit.flat?{im:edit.flat,lines:edit.paper}:null);
  return <div className="dlg" id="paperDlg" onKeyDown={e=>{if(e.key==="Escape"){e.stopPropagation();set({paperEdit:null})}}}><form className="wide" aria-labelledby="paperTitle" onSubmit={e=>e.preventDefault()}>
    <h2 id="paperTitle">{flat?"Check the lines":"Where is the sheet?"}</h2>
    {flat?<Lines flat={flat.im} start={flat.lines} paper={edit.paper} back={edit.photo&&(()=>setFlat(null))}/>:<Corners photo={edit.photo} done={(im,lines)=>setFlat({im,lines})}/>}</form></div>;
}
