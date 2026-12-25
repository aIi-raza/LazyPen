// The Insert button: a menu with everything that can go on a page.
import{useState,useRef}from"react";
import{insertItem,table}from"../app/items.js";
import{Icon}from"./bits.jsx";
const ITEMS=[["h1","heading","Question"],["h2","type","Part"],["body","align-left","Text"],["bullet","list","Bullet"],["eq","sigma","Equation"],["chart","chart","Chart"],["flow","flow","Flowchart"],["figure","image-plus","Picture"],["code","code","Code"],["page","page-break","New page"]];
const COLS=8,ROWS=6;
export default function InsertMenu({className="t txt",id="insert"}){
  const btn=useRef(),pop=useRef(),[size,setSize]=useState(null),[open,setOpen]=useState(false);
  const shut=()=>pop.current.hidePopover(),pick=(type,data)=>{shut();insertItem(type,data)};
  const place=()=>{const p=pop.current,b=btn.current.getBoundingClientRect(),w=p.offsetWidth,h=p.offsetHeight;
    p.style.left=Math.max(8,Math.min(innerWidth-w-8,b.left+b.width/2-w/2))+"px";p.style.top=(b.top-h-8>8?b.top-h-8:Math.min(innerHeight-h-8,b.bottom+8))+"px"};
  return <><button type="button" className={className} id={id} ref={btn} popoverTarget={id+"Menu"} aria-expanded={open} title="Add a table, equation, chart, picture…"><Icon name="plus"/><span>Insert</span></button>
    <div className="insert" id={id+"Menu"} popover="auto" ref={pop} onToggle={e=>{const on=e.newState==="open";setOpen(on);setSize(null);if(on)place()}}>
      <div className="igrid">{ITEMS.map(([t,icon,label])=><button key={t} type="button" data-item={t} onClick={()=>pick(t)}><Icon name={icon}/>{label}</button>)}</div>
      <div className="itab"><p><b>Table</b><span>{size?`${size[0]} rows, ${size[1]} columns`:"Pick a size"}</span></p>
        <div className="isize" style={{"--n":COLS}} onPointerLeave={()=>setSize(null)}>{Array.from({length:ROWS*COLS},(_,i)=>{const r=Math.floor(i/COLS)+1,c=i%COLS+1;
          return <button key={i} type="button" data-size={r+"x"+c} aria-label={`Table with ${r} rows and ${c} columns`} className={size&&r<=size[0]&&c<=size[1]?"on":""} onPointerEnter={()=>setSize([r,c])} onFocus={()=>setSize([r,c])} onClick={()=>pick("table",table(r,c))}/>})}</div></div>
    </div></>;
}
