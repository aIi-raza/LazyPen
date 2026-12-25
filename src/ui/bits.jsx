// Small shared pieces.
import{useState,useEffect,useRef}from"react";
export const Icon=({name})=><svg className="i"><use href={"#i-"+name}/></svg>;
export const Spacer=()=><span className="spacer"/>;

export function Select({options,value,onChange,...rest}){
  return <select value={value} onChange={e=>onChange(e.target.value)} {...rest}>{options.map(([v,t])=><option key={v} value={v}>{t}</option>)}</select>;
}
export function Range({min,max,value,onChange,...rest}){
  return <input type="range" min={min} max={max} value={value} onChange={e=>onChange(e.target.value)} style={{"--p":(value-min)/(max-min)*100+"%"}} {...rest}/>;
}
export function Check({label,hint,checked,onChange,className="",...rest}){
  return <label className={"chk "+className}><span>{label}{hint&&<small>{hint}</small>}</span><input type="checkbox" checked={checked} onChange={e=>onChange(e.target.checked)} {...rest}/></label>;
}
// Number box that lets you finish typing before the value is used
export function NumberBox({value,min,max,step,onChange,...rest}){
  const[t,setT]=useState(String(value));useEffect(()=>setT(String(value)),[value]);
  const ok=s=>s.trim()!==""&&+s>=min&&+s<=max;
  return <input type="number" min={min} max={max} step={step} value={t} onChange={e=>{setT(e.target.value);if(ok(e.target.value))onChange(+e.target.value)}} onBlur={()=>{if(!ok(t))setT(String(value))}} {...rest}/>;
}
// Button that opens a file picker
export function FileButton({accept,multiple,onFiles,children,...rest}){
  const ref=useRef();
  return <><button type="button" onClick={()=>ref.current.click()} {...rest}>{children}</button>
    <input type="file" hidden ref={ref} accept={accept} multiple={multiple} onChange={e=>{const f=[...e.target.files];e.target.value="";if(f.length)onFiles(f)}}/></>;
}
// Tab buttons with arrow-key support
export function Tabs({tabs,value,onChange,prefix,vertical}){
  const refs=useRef({}),ids=tabs.map(t=>t.id);
  const key=e=>{const d=e.key==="ArrowRight"||vertical&&e.key==="ArrowDown"?1:e.key==="ArrowLeft"||vertical&&e.key==="ArrowUp"?-1:0;if(!d)return;
    e.preventDefault();const n=ids[(ids.indexOf(value)+d+ids.length)%ids.length];onChange(n);refs.current[n].focus()};
  return tabs.map(t=><button key={t.id} type="button" className="tab" role="tab" id={`${prefix}t-${t.id}`} aria-controls={`${prefix}-${t.id}`} aria-selected={value===t.id} tabIndex={value===t.id?0:-1}
    ref={n=>{refs.current[t.id]=n}} onClick={()=>onChange(t.id)} onKeyDown={key}>{t.icon&&<Icon name={t.icon}/>}{t.label}{t.extra}</button>);
}
