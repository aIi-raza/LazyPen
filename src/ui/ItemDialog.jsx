// Forms for tables, equations, charts, flowcharts, pictures and code, with a live picture of the result.
import{useState,useEffect,useRef}from"react";
import{set,useApp}from"../app/store.js";
import{saveItem,write}from"../app/items.js";
import{addPicture}from"../app/figures.js";
import{miniature}from"../app/mini.js";
import{Icon,Spacer,Select,FileButton}from"./bits.jsx";
import{Seg}from"./Format.jsx";

const swap=(a,i,v)=>a.map((x,k)=>k===i?v:x),drop=(a,i)=>a.filter((_,k)=>k!==i);
// rows copied from Excel, Word or a website land in the cells
const gridPaste=(e,rows,r,c,width,fresh)=>{const t=e.clipboardData.getData("text/plain");if(!/[\t\n]/.test(t.trim()))return null;e.preventDefault();
  const add=t.replace(/\r/g,"").replace(/\n+$/,"").split("\n").map(l=>l.split("\t")),n=Math.max(width,c+Math.max(...add.map(l=>l.length))),out=rows.map(x=>[...x,...Array(n-x.length).fill("")]);
  add.forEach((l,i)=>{while(out.length<=r+i)out.push(Array(n).fill(fresh));l.forEach((v,j)=>{out[r+i][c+j]=v.trim()})});return out};
const move=e=>{ // Enter and the arrow keys go to the cell above or below
  const d=e.key==="Enter"||e.key==="ArrowDown"?1:e.key==="ArrowUp"?-1:0;if(!d)return;e.preventDefault();
  const[r,c]=e.target.dataset.at.split(",").map(Number);e.target.closest("table").querySelector(`[data-at="${r+d},${c}"]`)?.focus()};

function Table({d,set}){
  const{rows}=d,n=rows[0].length;
  return <>
    <div className="tscroll"><table className="tform" id="tform"><tbody>{rows.map((r,i)=><tr key={i}>{r.map((v,j)=><td key={j}><input data-at={i+","+j} aria-label={`Row ${i+1}, column ${j+1}`} placeholder={i?"":"Heading"} value={v} onKeyDown={move}
        onPaste={e=>{const o=gridPaste(e,rows,i,j,n,"");if(o)set({rows:o})}} onChange={e=>set({rows:swap(rows,i,swap(r,j,e.target.value))})}/></td>)}
      <td className="x"><button type="button" title="Remove this row" aria-label={`Remove row ${i+1}`} disabled={rows.length<2} onClick={()=>set({rows:drop(rows,i)})}><Icon name="x"/></button></td></tr>)}
      <tr className="xs">{rows[0].map((_,j)=><td key={j}><button type="button" title="Remove this column" aria-label={`Remove column ${j+1}`} disabled={n<2} onClick={()=>set({rows:rows.map(r=>drop(r,j))})}><Icon name="x"/></button></td>)}<td/></tr></tbody></table></div>
    <div className="row"><button type="button" className="btn sm" id="addRow" onClick={()=>set({rows:[...rows,Array(n).fill("")]})}><Icon name="plus"/>Row</button><button type="button" className="btn sm" id="addCol" onClick={()=>set({rows:rows.map(r=>[...r,""])})}><Icon name="plus"/>Column</button><span className="hint">You can paste cells from Excel.</span></div>
  </>;
}
const SYMS=[["\\frac{□}{b}","a⁄b","Fraction"],["^{□}","x²","Power"],["_{□}","xᵢ","Small number below"],["\\sqrt{□}","√x","Root"],["\\sum ","Σ","Sum"],[" \\times ","×","Times"],[" \\div ","÷","Divided by"],[" \\approx ","≈","About equal"],[" \\leq ","≤","Less or equal"],[" \\geq ","≥","Greater or equal"],[" \\neq ","≠","Not equal"],[" \\pm ","±","Plus or minus"],["\\infty","∞","Infinity"],[" \\to ","→","Arrow"],["\\pi","π","Pi"],["\\theta","θ","Theta"],["\\alpha","α","Alpha"],["\\lambda","λ","Lambda"],["\\Delta ","Δ","Delta"],["^{\\circ}","°","Degree"]];
const READY=[["Quadratic formula","x = \\frac{-b \\pm \\sqrt{b^{2} - 4ac}}{2a}"],["Percentage","Percentage = \\frac{part}{total} \\times 100"],["Average","Average = \\frac{sum of values}{n}"],["Speed","v = \\frac{d}{t}"],["Pythagoras","c = \\sqrt{a^{2} + b^{2}}"],["Slope","m = \\frac{y_{2} - y_{1}}{x_{2} - x_{1}}"],["Ohm's law","V = I \\times R"],["Force","F = m \\times a"],["Circle area","A = \\pi r^{2}"],["Compound interest","A = P (1 + \\frac{r}{n})^{nt}"],["Speedup","S(N) = \\frac{1}{s + \\frac{1-s}{N}}"],["Standard deviation","\\sigma = \\sqrt{\\frac{\\sum (x - \\mu)^{2}}{N}}"]];
function Equation({d,set}){
  const box=useRef();useEffect(()=>box.current.focus(),[]);
  const put=(s,line)=>{const t=box.current;t.focus();const a=t.selectionStart,b=t.selectionEnd,v=t.value,sel=v.slice(a,b);
    if(line){const pre=v.slice(0,a),nl=pre&&!pre.endsWith("\n")?"\n":"";s=nl+s}
    const out=s.replace("□",sel),hole=s.indexOf("□");set({steps:v.slice(0,a)+out+v.slice(b)});const at=a+(hole>=0&&!sel?hole:out.length);requestAnimationFrame(()=>t.setSelectionRange(at,at))};
  const boxed=()=>{const l=d.steps.trimEnd().split("\n"),s=l.pop(),m=s.match(/^(.*?=\s*)(.+)$/);if(!s)return;l.push(/\\boxed/.test(s)?s.replace(/\\boxed\{(.*)\}/,"$1"):m?`${m[1]}\\boxed{${m[2]}}`:`\\boxed{${s}}`);set({steps:l.join("\n")})};
  return <>
    <div className="syms">{SYMS.map(([s,l,n])=><button key={n} type="button" title={n} aria-label={n} onClick={()=>put(s)}>{l}</button>)}</div>
    <textarea className="inp mono" id="eqText" ref={box} rows={4} spellCheck={false} aria-label="Equation, one step per line" placeholder={"d = v \\times t\n= 9 \\times 3"} value={d.steps} onChange={e=>set({steps:e.target.value})}/>
    <div className="row"><Select id="eqReady" aria-label="Ready-made equations" style={{width:"auto"}} options={[["","Ready-made equations…"],...READY.map(([n,s])=>[s,n])]} value="" onChange={v=>v&&put(v,true)}/>
      <button type="button" className="btn sm" id="eqBox" onClick={boxed}>Box the answer</button><span className="hint">One step per line. The = signs line up.</span></div>
  </>;
}
function Chart({d,set}){
  const{rows,series}=d,F=(k,label,ph)=><label className="fld">{label}<input className="inp" name={k} placeholder={ph} value={d[k]} onChange={e=>set({[k]:e.target.value})}/></label>;
  const fix=o=>{const n=Math.max(...o.map(r=>r.length));set({rows:o,series:[...series,...Array(Math.max(0,n-1-series.length)).fill("")]})};
  return <>
    <Seg label="Kind of chart" options={[["line","Line"],["bar","Bars"],["scatter","Dots"]]} value={d.type} onChange={v=>set({type:v})}/>
    <div className="grid">{F("title","Title","Speedup")}<span/>{F("x","Label below","Cores")}{F("y","Label at the side","Time")}</div>
    <div className="tscroll"><table className="tform"><tbody>
      {series.length>1&&<tr><td/>{series.map((s,j)=><td key={j}><input aria-label={`Name of line ${j+1}`} placeholder={"Line "+(j+1)} value={s} onChange={e=>set({series:swap(series,j,e.target.value)})}/></td>)}<td/></tr>}
      {rows.map((r,i)=><tr key={i}>{r.map((v,j)=><td key={j}><input data-at={i+","+j} inputMode={j?"decimal":undefined} aria-label={j?`Value ${i+1}`:`Label ${i+1}`} placeholder={j?"Number":"Label"} value={v} onKeyDown={move}
        onPaste={e=>{const o=gridPaste(e,rows,i,j,r.length,"");if(o)fix(o)}} onChange={e=>set({rows:swap(rows,i,swap(r,j,e.target.value))})}/></td>)}
        <td className="x"><button type="button" title="Remove this row" aria-label={`Remove row ${i+1}`} disabled={rows.length<2} onClick={()=>set({rows:drop(rows,i)})}><Icon name="x"/></button></td></tr>)}</tbody></table></div>
    <div className="row"><button type="button" className="btn sm" id="addRow" onClick={()=>set({rows:[...rows,Array(rows[0].length).fill("")]})}><Icon name="plus"/>Value</button>
      <button type="button" className="btn sm" onClick={()=>set({series:[...series,""],rows:rows.map(r=>[...r,""])})}><Icon name="plus"/>Second line</button>{series.length>1&&<button type="button" className="btn sm ghost" onClick={()=>set({series:series.slice(0,-1),rows:rows.map(r=>r.slice(0,-1))})}>Remove last line</button>}</div>
  </>;
}
const SHAPES=[["rect","Step"],["diamond","Question"],["round","Start or end"],["circle","Circle"]];
function Flow({d,set}){
  const{steps}=d,nextId=Math.max(0,...steps.map(s=>s.id))+1,put=(i,p)=>set({steps:swap(steps,i,{...steps[i],...p})}),label=s=>s.text.trim()||"(empty step)",last=useRef(),count=useRef(steps.length);
  useEffect(()=>{if(steps.length>count.current)last.current?.focus();count.current=steps.length},[steps.length]);
  const add=()=>{const l=steps[steps.length-1];set({steps:[...steps.map(s=>s===l?{...s,next:[...s.next,{to:nextId,label:s.shape==="diamond"&&!s.next.length?"yes":""}]}:s),{id:nextId,shape:"rect",text:"",next:[]}]})};
  const remove=i=>{const gone=steps[i];set({steps:drop(steps,i).map(s=>{const n=s.next.flatMap(a=>a.to===gone.id?gone.next.filter(b=>b.to!==s.id&&b.to!==gone.id).slice(0,1).map(b=>({to:b.to,label:a.label})):[a]);return{...s,next:n}})})};
  return <>
    <Seg label="Direction" options={[["TD","Top to bottom"],["LR","Left to right"]]} value={d.dir} onChange={v=>set({dir:v})}/>
    <ol className="flow" id="flowSteps">{steps.map((s,i)=><li key={s.id}>
      <div className="row"><Select aria-label={`Kind of step ${i+1}`} options={SHAPES} value={s.shape} onChange={v=>put(i,{shape:v,...(v==="diamond"&&s.next.length===1&&!s.next[0].label?{next:[{...s.next[0],label:"yes"}]}:{})})}/>
        <input className="inp" ref={i===steps.length-1?last:undefined} aria-label={`Text of step ${i+1}`} placeholder={s.shape==="diamond"?"Is it valid?":"What happens here"} value={s.text} onChange={e=>put(i,{text:e.target.value})}/>
        <button type="button" className="btn ghost icon sm" title="Remove this step" aria-label={`Remove step ${i+1}`} disabled={steps.length<2} onClick={()=>remove(i)}><Icon name="x"/></button></div>
      {s.next.map((n,j)=><div className="row to" key={j}><Icon name="arrow-right"/><Select aria-label="Goes to" options={steps.filter(o=>o!==s).map(o=>[String(o.id),label(o)])} value={String(n.to)} onChange={v=>put(i,{next:swap(s.next,j,{...n,to:+v})})}/>
        <input className="inp" aria-label="Word on the arrow" placeholder={s.shape==="diamond"?"yes / no":"word on arrow"} value={n.label} onChange={e=>put(i,{next:swap(s.next,j,{...n,label:e.target.value})})}/>
        <button type="button" className="btn ghost icon sm" title="Remove this arrow" aria-label="Remove this arrow" onClick={()=>put(i,{next:drop(s.next,j)})}><Icon name="x"/></button></div>)}
      {steps.length>1&&<button type="button" className="btn sm ghost" onClick={()=>put(i,{next:[...s.next,{to:(steps.find(o=>o!==s&&!s.next.some(n=>n.to===o.id))||steps.find(o=>o!==s)).id,label:s.shape==="diamond"?(s.next.some(n=>/^yes$/i.test(n.label))?"no":"yes"):""}]})}><Icon name="arrow-right"/>Add arrow</button>}
    </li>)}</ol>
    <div className="row"><button type="button" className="btn sm" id="addStep" onClick={add}><Icon name="plus"/>Next step</button></div>
  </>;
}
const Code=({d,set})=><textarea className="inp mono" id="codeText" rows={10} spellCheck={false} autoFocus aria-label="Code" placeholder={"for (i = 0; i < n; i++) {\n    y[i] = a * x[i];\n}"} value={d.code} onChange={e=>set({code:e.target.value})}
  onKeyDown={e=>{if(e.key==="Tab"&&!e.shiftKey&&!e.ctrlKey){e.preventDefault();document.execCommand("insertText",false,"    ")}}}/>;
function Picture({d,set}){
  return <><label className="fld">What it shows<input className="inp" id="figDesc" autoFocus placeholder="Star topology" value={d.desc||""} onChange={e=>set({desc:e.target.value})}/></label>
    <div className="row"><FileButton className="btn" id="figFile" accept="image/*" onFiles={f=>set({file:f[0]})}><Icon name="image-plus"/>{d.file?"Choose another picture":"Choose a picture"}</FileButton><span className="hint">{d.file?d.file.name:"You can also add it later in Figures."}</span></div></>;
}
const FORMS={table:["table",Table],eq:["equation",Equation],chart:["chart",Chart],flow:["flowchart",Flow],code:["code",Code],figure:["picture",Picture]};
function Mini({type,data}){
  const box=useRef(),[empty,setEmpty]=useState(true);useApp(s=>s.fontsVer);
  useEffect(()=>{const t=setTimeout(()=>{let c=null;try{const src=write[type](data);c=src&&miniature(src)}catch(e){console.error(e)}box.current?.replaceChildren(...(c?[c]:[]));setEmpty(!c)},130);return()=>clearTimeout(t)},[type,data]);
  return <div className="miniature" id="miniature" data-empty={empty||undefined}><div ref={box}/>{empty&&<span>Your {FORMS[type][0]} shows up here as you type.</span>}</div>;
}
export default function ItemDialog({item}){
  const[d,setD]=useState(item.data||{}),[err,setErr]=useState(""),form=useRef(),[title,Form]=FORMS[item.type],pic=item.type==="figure",ask=useRef(false);
  const patch=p=>{setErr("");ask.current=true;setD(o=>({...o,...p}))},shut=()=>set({item:null});
  useEffect(()=>{const f=form.current.querySelector("[data-at='0,0'],#flowSteps input");if(f&&!form.current.contains(document.activeElement))f.focus()},[]);
  const save=()=>{
    if(!pic){const e=saveItem(item,d);if(e)setErr(e);return}
    addPicture(d.file,d.desc);shut()};
  return <div className="dlg" id="itemDlg" onMouseDown={e=>{if(e.target===e.currentTarget&&!ask.current)shut()}} onKeyDown={e=>{if(e.key==="Escape"){e.stopPropagation();shut()}else if(e.key==="Enter"&&(e.ctrlKey||e.metaKey)){e.preventDefault();e.stopPropagation();save()}}}>
    <form ref={form} aria-labelledby="itemTitle" className={pic?"":"wide"} onSubmit={e=>{e.preventDefault();if(pic)save()}}>
      <div className="row"><h2 id="itemTitle">{item.range?"Change":"Add"} {title}</h2><Spacer/><button type="button" className="btn ghost icon sm" aria-label="Close" onClick={shut}><Icon name="x"/></button></div>
      <div className="ibody"><div className="iform"><Form d={d} set={patch}/></div>{!pic&&<Mini type={item.type} data={d}/>}</div>
      <div className="row" style={{justifyContent:"flex-end"}}>{err&&<span className="hint err" role="alert">{err}</span>}<Spacer/><button type="button" className="btn" id="itemCancel" onClick={shut}>Cancel</button><button type="button" className="btn main" id="itemOk" onClick={save}>{item.range?"Save":"Add to page"}</button></div>
    </form></div>;
}
