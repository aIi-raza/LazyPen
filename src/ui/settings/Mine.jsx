// Guided setup: write, photograph, ask Claude, add the file, check the letters.
import{useState,useEffect,useRef}from"react";
import{useApp,set}from"../../app/store.js";
import{copyText,exportProfile,mainFonts,updateFonts,LOADED}from"../../app/profile.js";
import{readProfileFiles}from"../../app/profilefile.js";
import{ROWS,setupState,keepSetup,claudeMessage,fixMessage,downloadGuide,lookAtPhoto,useResult as applyResult}from"../../app/setup.js";
import{fontsFor,adv,handDrawn}from"../../engine/glyphs.js";
import{Icon,Spacer,Check,FileButton,Range}from"../bits.jsx";
import{Seg}from"../Format.jsx";

const STEPS=["Write","Photo","Ask Claude","Add the file","Check"];
const Notes=({notes})=><ul className="notes">{notes.map((n,i)=><li key={i} className={n.level}><Icon name={n.level==="good"?"check":n.level==="bad"?"x":"eye"}/>{n.text}</li>)}</ul>;
const Trouble=({children})=><details className="trouble"><summary>Something not working?</summary><div>{children}</div></details>;
function Drop({id,accept,multiple,onFiles,icon,children}){
  const[over,setOver]=useState(false);
  return <div className={"dropz"+(over?" over":"")} id={id+"Zone"} onDragOver={e=>{e.preventDefault();setOver(true)}} onDragLeave={()=>setOver(false)} onDrop={e=>{e.preventDefault();setOver(false);const f=[...e.dataTransfer.files];if(f.length)onFiles(f)}}>
    <Icon name={icon}/><p>{children}</p><FileButton className="btn sm main" id={id} accept={accept} multiple={multiple} onFiles={onFiles}>Choose file</FileButton></div>;
}

function Write(){
  return <>
    <h4>Copy this onto plain white paper</h4>
    <div className="sheet" id="sheet">{ROWS.map(r=><p key={r}>{r}</p>)}</div>
    <ul className="tips"><li>Use your <b>normal pen</b> and your <b>normal size</b>. Don't try to be neat, write like you always do.</li><li>Keep the <b>same rows</b>, and leave a gap so letters don't touch.</li><li>Write it all <b>2 times</b>, one below the other or on two pages. Then the same letter won't look identical everywhere.</li></ul>
    <p className="hint"><b>Optional:</b> also find 2–4 pages of an old handwritten assignment. Claude can copy how you lay out a page.</p>
  </>;
}
function Photo(){
  const[shots,setShots]=useState([]),[busy,setBusy]=useState(false),urls=useRef([]);
  useEffect(()=>()=>urls.current.forEach(u=>URL.revokeObjectURL(u)),[]);
  const check=async files=>{setBusy(true);const out=[];for(const f of files){await new Promise(r=>setTimeout(r,30));const r=await lookAtPhoto(f);if(r.url)urls.current.push(r.url);out.push(r)}setShots(out);setBusy(false)};
  return <>
    <h4>Take a photo of your page</h4>
    <ul className="tips"><li>In <b>daylight</b>, from <b>straight above</b>, with the page filling the picture.</li><li>Move it to this computer as the <b>original file</b>: USB cable, Google Drive or email. On WhatsApp, send it as a <b>Document</b>, not as a photo.</li></ul>
    <Drop id="photoPick" icon="image-plus" accept="image/*,.heic,.heif" multiple onFiles={check}>Check your photo here before you send it. It stays on your computer.</Drop>
    {busy&&<p className="hint">Looking at your photo…</p>}
    {!busy&&shots.map((s,i)=><div className="shot" key={i}>{s.url&&<img src={s.url} alt=""/>}<div><b>{s.name}</b><Notes notes={s.notes.length?s.notes:[{level:"good",text:`Good photo. I count about ${s.count} letters and signs${s.sets>1?`, so around ${s.sets} full sets`:""}.`}]}/>
      {s.notes.some(n=>n.level==="bad")?<p className="hint">Please take it again. You can go on, but the letters will probably come out badly.</p>:null}</div></div>)}
    <p className="hint">This is for the handwriting page only. Assignment pages don't need checking.</p>
  </>;
}
function Ask({s,put}){
  const msg=claudeMessage(s);
  return <>
    <h4>Tell Claude about you</h4>
    <div className="grid">
      <label className="wide">What you write at the top of page 1<textarea className="inp" id="suName" rows={3} placeholder={"Your name\nClass and section\nRoll number"} value={s.name} onChange={e=>put({name:e.target.value})}/></label>
      <div className="ff"><span>Your pen</span><Seg label="Your pen" options={[["blue","Blue"],["black","Black"]]} value={s.pen} onChange={v=>put({pen:v})}/></div>
      <div className="ff"><span>Your headings</span><Seg label="Your headings" options={[["black","Black"],["blue","Blue"]]} value={s.head} onChange={v=>put({head:v})}/></div>
      <div className="ff"><span>How many times you wrote the rows</span><Seg label="Sets" options={[["1","1"],["2","2"],["3","3"]]} value={s.sets} onChange={v=>put({sets:v})}/></div>
    </div>
    <div className="stack" style={{margin:"12px 0 20px"}}><Check id="suPages" label="I'm also sending pages of an old assignment" checked={s.pages} onChange={v=>put({pages:v})}/><Check id="suMarker" label="I also wrote the rows with a marker, for headings" checked={s.marker} onChange={v=>put({marker:v})}/></div>
    <h4>Send it</h4>
    <ol className="todo">
      <li><button type="button" className="btn sm main" id="suCopy" onClick={()=>copyText(msg,"Copied. Paste it into Claude.")}><Icon name="copy"/>Copy the message</button></li>
      <li><a className="btn sm" target="_blank" rel="noopener" href="https://claude.ai/new"><Icon name="external-link"/>Open a new Claude chat</a><span className="hint">You need a Claude account.</span></li>
      <li>Attach your photos, paste the message and send it.</li>
      <li>Leave the chat open until Claude gives you one file, and download it.</li>
    </ol>
    <details className="trouble"><summary>Read the message first</summary><pre className="cp" id="suMsg">{msg}</pre></details>
    <Trouble>
      <p><b>Claude can't open the links.</b> Save the guide and attach it to the chat: <button type="button" className="btn sm" id="suGuide" onClick={downloadGuide}><Icon name="file-down"/>Save the guide file</button></p>
      <p><b>Claude says it can't run code or make files.</b> In Claude's settings, turn on code execution and file creation. Then start a new chat.</p>
      <p><b>It stopped halfway.</b> Reply: “continue”.</p>
      <p><b>It says you reached your limit.</b> Come back to the same chat when the limit resets and reply: “continue”. LazyPen remembers which step you were on.</p>
      <p><b>It asks something you don't understand.</b> Reply: “Choose what works best.”</p>
    </Trouble>
  </>;
}
function Add({s,go}){
  const[res,setRes]=useState(null),[busy,setBusy]=useState(false),own=useApp(s=>(s.profile?.fonts||[]).length>0);
  const read=async f=>{setBusy(true);setRes(null);try{setRes(await readProfileFiles(f))}catch(e){console.error(e);setRes({profile:null,notes:[{level:"bad",text:"This file can't be opened. Try downloading it again."}]})}setBusy(false)};
  const asks=res?.notes.map(n=>n.ask).filter(Boolean)||[];
  return <>
    <h4>Add the file from Claude</h4>
    <p className="hint">Its name ends in <b>lazypen-profile.json</b>, and it's probably in your Downloads folder. If Claude gave you a ZIP or .ttf fonts, those work too.</p>
    <Drop id="mineImport" icon="file-up" accept=".json,.zip,.ttf,.otf,application/json" multiple onFiles={read}>Drop the file here, or choose it.</Drop>
    {busy&&<p className="hint">Checking the file…</p>}
    {res&&<div className="result" id="fileResult"><Notes notes={res.notes}/>
      <div className="row">{asks.length>0&&<button type="button" className="btn sm" id="fixCopy" onClick={()=>copyText(fixMessage(asks),"Copied. Paste it into the same Claude chat.")}><Icon name="copy"/>Copy a message asking Claude to fix it</button>}<Spacer/>
        {res.profile&&<button type="button" className="btn sm main" id="useIt" onClick={async()=>{await applyResult(res,s);go(4)}}><Icon name="check"/>Use this handwriting</button>}</div>
      {res.profile&&own&&<p className="hint">This replaces the handwriting you use now. <button type="button" className="lnk" onClick={exportProfile}>Save a copy of the current one first</button></p>}
    </div>}
  </>;
}

const TRY="The quick brown fox jumps over the lazy dog 1234567890";
function Sample(){ // a line of real writing with the current fonts
  const ref=useRef(),ver=useApp(s=>s.fontsVer);
  useEffect(()=>{const c=ref.current,x=c.getContext("2d"),sz=56;c.width=1240;c.height=190;x.fillStyle="#fff";x.fillRect(0,0,c.width,c.height);x.fillStyle=x.strokeStyle="#1937a5";x.lineJoin="round";
    let px=20,py=68;TRY.split(" ").forEach((w,k)=>{const wide=[...w].reduce((a,ch)=>a+adv(ch,sz),0);if(px+wide>1220){px=20;py+=80}
      [...w].forEach((ch,i)=>{const fs=!handDrawn(ch)&&fontsFor(ch,false),f=fs&&fs.list[(i+k)%fs.list.length];x.font=f?`${sz*f.scale}px "${f.family}"`:`${sz*.92}px PHand`;x.fillText(ch,px,py);if(f){x.lineWidth=f.stroke*sz;x.strokeText(ch,px,py)}px+=adv(ch,sz)});px+=sz*.62})},[ver]);
  return <canvas ref={ref} className="tryit" role="img" aria-label="A sentence in your handwriting"/>;
}
function CheckLetters({go}){
  const p=useApp(s=>s.profile),ver=useApp(s=>s.fontsVer),fonts=[...mainFonts(p,"body"),...mainFonts(p,"marker")];
  if(!fonts.length)return <><h4>Nothing to check yet</h4><p className="hint">Add the file from Claude first.</p><div><button type="button" className="btn sm" onClick={()=>go(3)}>Go to “Add the file”</button></div></>;
  const pen=mainFonts(p,"body")[0]||fonts[0],bad=fonts.filter(f=>f.exclude),flip=(f,c)=>updateFonts(x=>x.id===f.id?{exclude:f.exclude?.includes(c)?[...f.exclude].filter(k=>k!==c).join(""):(f.exclude||"")+c}:null);
  const tune=(k,label,min,max,step,def)=>{const v=pen[k]??def;return <label><span className="rv">{label}</span><Range id={"tune-"+k} min={min} max={max} step={step} value={v} onChange={v=>updateFonts(f=>f.role==="marker"?null:{[k]:+v})}/></label>};
  const asks=bad.map(f=>`In the font "${f.name}" these characters look wrong: ${[...f.exclude].join(" ")}. Compare them with my photo and rebuild them.`);
  return <>
    <h4>Does this look like you?</h4>
    <Sample/>
    <div className="grid tune">{tune("spacing","Space between letters",.7,1.15,.01,.9)}{tune("scale","Letter size",.6,1.5,.02,1)}{tune("stroke","Pen thickness",0,.06,.002,.022)}</div>
    <h4>Click any letter that looks wrong</h4>
    <p className="hint" style={{marginBottom:10}}>LazyPen stops using it and takes that letter from {fonts.length>1?"your other set, or ":""}its built-in font. Click again to bring it back.</p>
    {fonts.map(f=>{const lf=LOADED.find(l=>l.id===f.id);return <div key={f.id+ver}><p className="fname">{f.name}</p><div className="fpgrid letters">{ROWS.join(" ").split(" ").filter(c=>lf?.cover.has(c)).map(c=>{const off=!!f.exclude?.includes(c);return <button key={c} type="button" aria-pressed={off} aria-label={`${c}${off?", not used":""}`} style={{fontFamily:`"${lf.family}"`}} onClick={()=>flip(f,c)}>{c}</button>})}</div></div>})}
    {asks.length>0&&<div><button type="button" className="btn sm" id="lettersCopy" onClick={()=>copyText(fixMessage(asks),"Copied. Paste it into the same Claude chat.")}><Icon name="copy"/>Copy a message asking Claude to fix them</button></div>}
    <p className="callout"><Icon name="archive"/><span>Save a backup of your handwriting. With it you can use LazyPen on another computer without doing this again.</span><Spacer/><button type="button" className="btn sm" id="suBackup" onClick={exportProfile}>Save backup</button></p>
  </>;
}

export default function Mine(){
  const[s,setS]=useState(setupState),top=useRef(),put=p=>setS(o=>{const n={...o,...p};keepSetup(n);return n}),go=i=>{put({step:i});top.current?.parentNode.scrollTo(0,0)},i=Math.min(4,Math.max(0,s.step|0));
  return <div className="setup" ref={top}>
    <header><h3>Make it yours</h3><p className="hint">Make LazyPen write in your handwriting. You write one page and Claude does the technical part.</p></header>
    <ol className="path">{STEPS.map((t,k)=><li key={t}><button type="button" data-step={k} className={k<i?"done":""} aria-current={k===i?"step":undefined} onClick={()=>go(k)}><i>{k<i?<Icon name="check"/>:k+1}</i>{t}</button></li>)}</ol>
    {i===0?<Write/>:i===1?<Photo/>:i===2?<Ask s={s} put={put}/>:i===3?<Add s={s} go={go}/>:<CheckLetters go={go}/>}
    <div className="row foot">{i>0&&<button type="button" className="btn" id="suBack" onClick={()=>go(i-1)}>Back</button>}<Spacer/>
      {i===0&&<button type="button" className="btn ghost" id="suHave" onClick={()=>go(3)}>I already have the file</button>}
      {i<4?<button type="button" className={"btn"+(i<3?" main":"")} id="suNext" onClick={()=>go(i+1)}>{["I've written it","Next","I have the file","Skip"][i]}</button>:<button type="button" className="btn main" id="suDone" onClick={()=>{put({step:0});set({settingsOpen:false})}}><Icon name="check"/>Finish and see my page</button>}</div>
  </div>;
}
