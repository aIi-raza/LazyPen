/* ---------- profile: fonts + layout + prompt + format guide ---------- */
const REPO_URL="__REPO__",APP_VERSION="__VERSION__";
const DEFAULT_GUIDE=$("defaultGuide").textContent.replace(/^\n/,"");
const DEFAULT_PROFILE={lazypen:1,name:"LazyPen default",author:"",layout:{},defaults:{nameblock:"Your Name\nClass - Section\nRoll No."},handDrawn:"",fonts:[],prompt:LLM_PROMPT,guide:DEFAULT_GUIDE};
let PROFILE=null,faces=[],LOADED=[];
const MAXF=3,ROLES=["body","marker"];
const clone=o=>JSON.parse(JSON.stringify(o));
const b64ToBuf=b64=>{const s=atob(b64),u=new Uint8Array(s.length);for(let i=0;i<s.length;i++)u[i]=s.charCodeAt(i);return u.buffer};
const bufToB64=buf=>{const u=new Uint8Array(buf);let s="";for(let i=0;i<u.length;i+=0x8000)s+=String.fromCharCode.apply(null,u.subarray(i,i+0x8000));return btoa(s)};

// Which characters a TTF/OTF font contains (reads its cmap table, formats 4 and 12)
function fontChars(buf){
  const v=new DataView(buf),n=v.getUint16(4);let cmap=-1;
  for(let i=0;i<n;i++){const o=12+i*16;if(String.fromCharCode(v.getUint8(o),v.getUint8(o+1),v.getUint8(o+2),v.getUint8(o+3))==="cmap")cmap=v.getUint32(o+8)}
  if(cmap<0)throw new Error("no cmap");
  const nt=v.getUint16(cmap+2),subs=[];
  for(let i=0;i<nt;i++){const o=cmap+4+i*8;subs.push({p:v.getUint16(o),e:v.getUint16(o+2),off:cmap+v.getUint32(o+4)})}
  const pick=subs.find(s=>v.getUint16(s.off)===12)||subs.find(s=>s.p===3&&(s.e===1||s.e===10))||subs.find(s=>s.p===0)||subs[0];
  const out=new Set(),o=pick.off,fmt=v.getUint16(o);
  if(fmt===4){const sc=v.getUint16(o+6)/2,ends=o+14,starts=ends+sc*2+2,deltas=starts+sc*2,ranges=deltas+sc*2;
    for(let i=0;i<sc;i++){const end=v.getUint16(ends+i*2),st=v.getUint16(starts+i*2),dl=v.getInt16(deltas+i*2),ro=v.getUint16(ranges+i*2);
      for(let c=st;c<=end&&c!==0xFFFF;c++){let gid;if(ro===0)gid=(c+dl)&0xFFFF;else{gid=v.getUint16(ranges+i*2+ro+(c-st)*2);if(gid)gid=(gid+dl)&0xFFFF}if(gid)out.add(String.fromCodePoint(c))}}}
  else if(fmt===12){const ng=v.getUint32(o+12);for(let i=0;i<ng;i++){const g0=o+16+i*12,st=v.getUint32(g0),end=v.getUint32(g0+4),sg=v.getUint32(g0+8);for(let c=st;c<=end&&c<st+5000;c++)if(sg+(c-st))out.add(String.fromCodePoint(c))}}
  out.delete(" ");return out;
}
async function loadFonts(p){
  for(const f of faces)document.fonts.delete(f);faces=[];LOADED=[];
  for(let i=0;i<(p.fonts||[]).length;i++){const fd=p.fonts[i];
    fd.id=fd.id||("f"+hash(fd.data.slice(0,4000)+i).toString(36));
    try{const buf=b64ToBuf(fd.data),fam="LPF"+i+"_"+(hash(fd.data.slice(0,4000))%1e6);
      const face=new FontFace(fam,buf);await face.load();document.fonts.add(face);faces.push(face);
      let cover;try{cover=fontChars(buf)}catch(e){cover=new Set([..."ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789"])}
      LOADED.push({id:fd.id,role:fd.role==="marker"?"marker":"body",extra:!!fd.only,family:fam,cover,only:fd.only?new Set([...fd.only]):null,exclude:fd.exclude?new Set([...fd.exclude]):null,spacing:+fd.spacing||.9,scale:+fd.scale||1,stroke:fd.stroke!=null?+fd.stroke:.022,name:fd.name||"font"});
    }catch(e){console.warn("font failed",fd.name,e)}}
  pickFonts(p);
}
// Main fonts of a role (fonts limited to a few characters are "extras" and always used alongside)
const mainFonts=(p,role)=>(p.fonts||[]).filter(f=>(f.role==="marker"?"marker":"body")===role&&!f.only);
function selectedId(p,role){const m=mainFonts(p,role);if(!m.length)return null;const s=p.use?.[role]?.sel;return m.some(f=>f.id===s)?s:m[m.length-1].id}
const useAll=(p,role)=>!!p.use?.[role]?.all;
function pickFonts(p){
  FONTS={body:[],marker:[]};
  for(const role of ROLES){const sel=selectedId(p,role),all=useAll(p,role);
    FONTS[role]=LOADED.filter(f=>f.role===role&&(f.extra||all||f.id===sel))}
  FONT_VER++;advCache.clear();
}
function setUse(role,patch){PROFILE.use={...(PROFILE.use||{})};PROFILE.use[role]={...(PROFILE.use[role]||{}),...patch};
  pickFonts(PROFILE);cache.clear();draw();DB.kset("profile",PROFILE);renderFontLists()}
async function applyProfile(p,{save=true,redraw=true}={}){
  PROFILE=p;LAYOUT=mergeLayout(p.layout);FORCE_HAND=new Set([...(p.handDrawn||"")].filter(c=>SYMW[c]!=null));
  await loadFonts(p);
  $("promptText").value=p.prompt||LLM_PROMPT;renderGuide();
  if(save)await DB.kset("profile",p);
  if(!setDlg.hidden)fillProfileUI();
  if(redraw){cache.clear();draw()}
}
let profT;function profileChanged(redraw=true){clearTimeout(profT);profT=setTimeout(async()=>{await DB.kset("profile",PROFILE);if(redraw){LAYOUT=mergeLayout(PROFILE.layout);FORCE_HAND=new Set([...(PROFILE.handDrawn||"")].filter(c=>SYMW[c]!=null));FONT_VER++;advCache.clear();cache.clear();draw()}},300)}
function validProfile(d){return d&&typeof d==="object"&&(d.lazypen||d.layout||d.prompt||d.fonts)&&(!d.fonts||Array.isArray(d.fonts)&&d.fonts.every(f=>f&&typeof f.data==="string"))}
async function importProfileFile(file){
  try{const d=JSON.parse(await file.text());if(!validProfile(d))throw 0;
    const p={...clone(DEFAULT_PROFILE),...d,layout:d.layout||{},defaults:{...DEFAULT_PROFILE.defaults,...(d.defaults||{})}};
    await applyProfile(p);
    if(p.defaults.nameblock&&cur&&(!cur.settings?.nameblock||/^Your Name/.test(ctl("nameblock").value))){ctl("nameblock").value=p.defaults.nameblock;changed()}
    status.textContent=`Profile “${p.name||"imported"}” is active.`;
  }catch(e){console.error(e);status.textContent="That file isn't a LazyPen profile."}
}

/* ---------- settings sheet ---------- */
const setDlg=$("setDlg");
const stabs=[...setDlg.querySelectorAll(".stabs .tab")];
function selectSTab(t){for(const x of stabs){const on=x===t;x.setAttribute("aria-selected",String(on));x.tabIndex=on?0:-1;$(x.getAttribute("aria-controls")).hidden=!on}}
stabs.forEach((t,i)=>{t.addEventListener("click",()=>selectSTab(t));t.addEventListener("keydown",e=>{if(["ArrowRight","ArrowLeft","ArrowDown","ArrowUp"].includes(e.key)){e.preventDefault();const n=stabs[(i+(e.key==="ArrowRight"||e.key==="ArrowDown"?1:stabs.length-1))%stabs.length];selectSTab(n);n.focus()}})});
function openSettings(tab){
  for(const b of $("themeSeg").children){b.setAttribute("role","radio");b.setAttribute("aria-checked",String(b.dataset.v===PREF.theme))}
  $("prefUpd").checked=PREF.updates!==false;$("prefPreview").value=PREF.preview;$("prefAuto").checked=PREF.auto;$("prefDpi").value=PREF.dpi;$("prefQ").value=PREF.q;
  fillProfileUI();if(tab)selectSTab($(tab));
  setDlg.hidden=false;$("setClose").focus();
}
const closeSettings=()=>{setDlg.hidden=true;$("openSettings").focus()};
$("openSettings").addEventListener("click",()=>openSettings());$("setClose").addEventListener("click",closeSettings);
setDlg.addEventListener("click",e=>{if(e.target===setDlg)closeSettings()});setDlg.addEventListener("keydown",e=>{if(e.key==="Escape"&&$("dlg").hidden)closeSettings()});
$("setForm").addEventListener("submit",e=>e.preventDefault());
$("themeSeg").addEventListener("click",e=>{const b=e.target.closest("button");if(!b)return;PREF.theme=b.dataset.v;savePrefs();applyTheme();for(const x of $("themeSeg").children)x.setAttribute("aria-checked",String(x===b))});
$("prefPreview").addEventListener("change",()=>{PREF.preview=$("prefPreview").value;savePrefs();draw()});
$("prefAuto").addEventListener("change",()=>{PREF.auto=$("prefAuto").checked;savePrefs();$("updateBtn").hidden=PREF.auto;if(PREF.auto&&stale)draw()});
$("prefUpd").addEventListener("change",()=>{PREF.updates=$("prefUpd").checked;savePrefs()});
$("updCheck").addEventListener("click",()=>checkUpdate(true));
$("prefDpi").addEventListener("change",()=>{PREF.dpi=$("prefDpi").value;savePrefs()});
$("prefQ").addEventListener("change",()=>{PREF.q=$("prefQ").value;savePrefs()});
$("backupBtn").addEventListener("click",async()=>{await saveNow();const all=await DB.all();const d=new Date().toISOString().slice(0,10);
  await saveFile(new Blob([JSON.stringify({app:"LazyPen",version:4,projects:all,profile:PROFILE})],{type:"application/json"}),`LazyPen-backup-${d}.json`);status.textContent=`Backed up ${all.length} project${all.length>1?"s":""} and your profile.`});
$("restoreBtn").addEventListener("click",()=>$("restoreFile").click());
$("restoreFile").addEventListener("change",async()=>{const f=$("restoreFile").files[0];if(!f)return;
  try{const data=JSON.parse(await f.text()),list=(data.projects||[]).filter(p=>p&&p.id&&typeof p.text==="string");if(!list.length)throw 0;
    for(const p of list)await DB.put(p);if(validProfile(data.profile))await applyProfile(data.profile,{redraw:false});
    projects=await DB.all();renderProjList();closeSettings();openProject(list[0]);status.textContent=`Restored ${list.length} project${list.length>1?"s":""}.`}
  catch(e){status.textContent="That file isn't a LazyPen backup."}$("restoreFile").value=""});
$("wipeBtn").addEventListener("click",async()=>{const ok=await ask("Delete all LazyPen data?",null,"Every project, figure, setting and your profile on this computer will be removed. Back up first if unsure.");if(!ok)return;
  for(const p of await DB.all())await DB.del(p.id);await applyProfile(clone(DEFAULT_PROFILE),{redraw:false});projects=[];const p=newProjectObj("Assignment 1",SAMPLE);projects.push(p);await DB.put(p);closeSettings();openProject(p)});

/* profile tab */
function fillProfileUI(){
  if(!PROFILE)return;
  $("profName").textContent=PROFILE.name||"Untitled profile";$("profAv").textContent=((PROFILE.name||"L").trim()[0]||"L").toUpperCase();
  const nf=ROLES.reduce((n,r)=>n+mainFonts(PROFILE,r).length,0);$("profMeta").textContent=(nf?`${nf} font${nf>1?"s":""}`:"Built-in font")+(PROFILE.author?` · by ${PROFILE.author}`:"");
  $("profNameIn").value=PROFILE.name||"";$("profHand").value=PROFILE.handDrawn||"";$("profNB").value=PROFILE.defaults?.nameblock||"";
  renderFontLists();
  buildLayoutForm();
}
$("profNameIn").addEventListener("input",()=>{PROFILE.name=$("profNameIn").value;$("profName").textContent=PROFILE.name;profileChanged(false)});
$("profHand").addEventListener("input",()=>{PROFILE.handDrawn=$("profHand").value.replace(/\s/g,"");profileChanged()});
$("profNB").addEventListener("input",()=>{PROFILE.defaults={...(PROFILE.defaults||{}),nameblock:$("profNB").value};profileChanged(false)});
function renderFontLists(){
  for(const role of ROLES){
    const list=$(role==="marker"?"markerList":"penList"),main=mainFonts(PROFILE,role),sel=selectedId(PROFILE,role),all=useAll(PROFILE,role);
    const extras=(PROFILE.fonts||[]).filter(f=>(f.role==="marker"?"marker":"body")===role&&f.only);
    list.replaceChildren();list.classList.toggle("mix",all&&main.length>1);
    if(!main.length){const e=document.createElement("p");e.className="hint";
      e.textContent=role==="marker"?"No marker fonts. Headings use your pen font, written bolder.":"No pen fonts. LazyPen is writing with the built-in Patrick Hand.";list.append(e)}
    for(const fd of [...main,...extras]){
      const lf=LOADED.find(f=>f.id===fd.id),on=!fd.only&&(all||fd.id===sel);
      const row=document.createElement("div");row.className="fitem"+(on?" on":"")+(fd.only?" extra":"");
      if(fd.only){const t=document.createElement("span");t.className="xtag";t.title="Used for these characters only, with every font";t.textContent="+";row.append(t)}
      else{const r=document.createElement("input");r.type="radio";r.name="use-"+role;r.checked=fd.id===sel;r.disabled=all&&main.length>1;r.setAttribute("aria-label",`Write with ${fd.name}`);
        r.addEventListener("change",()=>setUse(role,{sel:fd.id}));row.append(r)}
      const smp=document.createElement("button");smp.type="button";smp.className="smp";smp.title="Preview this font";
      smp.textContent=fd.only?[...fd.only].filter(c=>c.trim()).slice(0,12).join(" "):"Aa Bb Gg 123 ?!";if(lf)smp.style.fontFamily=`"${lf.family}"`;
      smp.addEventListener("click",()=>openFontPreview(fd.id));
      const meta=document.createElement("small");const nm=document.createElement("b");nm.textContent=fd.name||"font";
      meta.append(nm,!lf?"Couldn't load":fd.only?"Extra characters":on?(all&&main.length>1?"In the mix":"Writing with this"):"");
      const rm=document.createElement("button");rm.type="button";rm.className="btn sm ghost icon";rm.title="Remove font";rm.innerHTML='<svg class="i"><use href="#i-trash-2"/></svg>';rm.setAttribute("aria-label",`Remove ${fd.name||"font"}`);
      rm.addEventListener("click",async()=>{const ok=await ask(`Remove ${fd.name}?`,null,"The font is removed from this profile. Export the profile first if you might want it back.");if(!ok)return;
        PROFILE.fonts=PROFILE.fonts.filter(f=>f!==fd);await applyProfile(PROFILE);status.textContent=`Removed ${fd.name}.`});
      row.append(smp,meta,rm);list.append(row)}
    const tg=$(role==="marker"?"markerAll":"penAll");tg.checked=all;tg.disabled=main.length<2;
    tg.closest(".chk").classList.toggle("off",main.length<2);
    $(role==="marker"?"markerCount":"penCount").textContent=`${main.length} of ${MAXF}`;
    $(role==="marker"?"markerAdd":"penAdd").disabled=main.length>=MAXF;
  }
}
for(const role of ROLES){const k=role==="marker"?"marker":"pen";
  $(k+"All").addEventListener("change",()=>setUse(role,{all:$(k+"All").checked}));
  $(k+"Add").addEventListener("click",()=>{$("fontFile").dataset.role=role;$("fontFile").click()})}
$("fontFile").addEventListener("change",async()=>{
  const role=$("fontFile").dataset.role||"body",files=[...$("fontFile").files];if(!files.length)return;
  PROFILE.fonts=PROFILE.fonts||[];let added=null,skipped=0;
  for(const f of files){if(mainFonts(PROFILE,role).length>=MAXF){skipped++;continue}
    const buf=await f.arrayBuffer();try{fontChars(buf)}catch(e){status.textContent=`${f.name} isn't a TTF or OTF font.`;continue}
    const fd={id:"f"+Date.now().toString(36)+Math.random().toString(36).slice(2,6),name:f.name.replace(/\.[^.]+$/,""),role,format:f.name.split(".").pop().toLowerCase(),data:bufToB64(buf),spacing:.9,scale:1,stroke:.022};
    PROFILE.fonts.push(fd);added=fd}
  if(added){PROFILE.use={...(PROFILE.use||{}),[role]:{...(PROFILE.use?.[role]||{}),sel:added.id}};if(/^LazyPen default$/.test(PROFILE.name))PROFILE.name="My profile"}
  $("fontFile").value="";await applyProfile(PROFILE);
  status.textContent=skipped?`You can keep up to ${MAXF} ${role==="marker"?"marker":"pen"} fonts. Remove one to add another.`:added?`Added ${added.name}. LazyPen is writing with it now.`:status.textContent;
});

/* font preview */
const SHEET=["ABCDEFGHIJKLMNOPQRSTUVWXYZ","abcdefghijklmnopqrstuvwxyz","0123456789","!?.,:;'\"()[]{}<>-+=/*%&#@$^_|~"];
let fpId=null;
function openFontPreview(id){
  const fd=(PROFILE.fonts||[]).find(f=>f.id===id),lf=LOADED.find(f=>f.id===id);if(!fd)return;fpId=id;
  $("fpName").textContent=fd.name;
  $("fpMeta").textContent=(fd.role==="marker"?"Marker font, for headings":"Pen font, for body text")+(fd.only?". Extra characters only":"");
  const fam=lf?`"${lf.family}"`:"inherit";$("fpText").style.fontFamily=fam;
  const g=$("fpGrid");g.replaceChildren();let miss=0;
  for(const row of SHEET)for(const ch of row){const t=document.createElement("span");const has=lf&&lf.cover.has(ch)&&(!lf.only||lf.only.has(ch));
    t.textContent=ch;t.title=has?ch:`${ch} is not in this font. LazyPen draws it with pen strokes or another font.`;if(has)t.style.fontFamily=fam;else{t.className="miss";miss++}g.append(t)}
  $("fpMiss").textContent=miss?`${miss} character${miss>1?"s":""} not in this font (shown faded). LazyPen draws those with pen strokes or another of your fonts.`:"Every character on this sheet is in the font.";
  const main=!fd.only,sel=main&&selectedId(PROFILE,fd.role==="marker"?"marker":"body")===id,all=useAll(PROFILE,fd.role==="marker"?"marker":"body");
  $("fpUse").hidden=!main||sel||all;
  $("fpDlg").hidden=false;$("fpText").focus();
}
const closeFP=()=>{$("fpDlg").hidden=true;fpId=null};
$("fpClose").addEventListener("click",closeFP);$("fpDone").addEventListener("click",closeFP);
$("fpDlg").addEventListener("click",e=>{if(e.target===$("fpDlg"))closeFP()});
$("fpDlg").addEventListener("keydown",e=>{if(e.key==="Escape"){e.stopPropagation();closeFP()}});
$("fpSize").addEventListener("input",()=>{$("fpText").style.fontSize=$("fpSize").value+"px"});
$("fpUse").addEventListener("click",()=>{const fd=PROFILE.fonts.find(f=>f.id===fpId);if(!fd)return;setUse(fd.role==="marker"?"marker":"body",{sel:fd.id});status.textContent=`Writing with ${fd.name}.`;closeFP()});
$("profImport").addEventListener("click",()=>$("profFile").click());$("mineImport").addEventListener("click",()=>$("profFile").click());
$("profFile").addEventListener("change",async()=>{const f=$("profFile").files[0];if(f)await importProfileFile(f);$("profFile").value=""});
$("profExport").addEventListener("click",async()=>{const nm=(PROFILE.name||"my").replace(/[^\w\s-]/g,"").trim().replace(/\s+/g,"-").toLowerCase()||"my";
  await saveFile(new Blob([JSON.stringify(PROFILE,null,1)],{type:"application/json"}),`${nm}-lazypen-profile.json`);status.textContent="Profile exported."});
$("profReset").addEventListener("click",async()=>{const ok=await ask("Reset to the LazyPen default profile?",null,"Your fonts, layout, prompt and guide go back to the defaults. Export your profile first if you want to keep it.");if(!ok)return;await applyProfile(clone(DEFAULT_PROFILE));status.textContent="Default profile restored."});

/* layout tab: a small form generated from the layout settings */
const LOPT={position:[["top-right","Top right"],["top-left","Top left"],["top-center","Top centre"],["none","Don't show"]],align:[["left","Left"],["center","Centre"],["right","Right"]],
  case:[["as-is","As typed"],["smallcaps","Small caps"],["upper","CAPITALS"],["lower","lowercase"]],color:[["head","Heading ink"],["body","Body ink"]],underline:[["none","None"],["single","Single"],["double","Double"]],
  style:[["margin-dot","Dot in the margin"],["dot","Dot, indented"],["dash","Dash"],["arrow","Arrow"],["star","Star"]],header:[["head","Heading ink"],["body","Body ink"]]};
const LROWS=[["nameBlock","Name block",["position","size"]],["title","Title",["align","case","color","underline","size","marker"]],["h1","# Question",["align","case","color","underline","size","marker"]],
  ["h2","## Part",["align","case","color","underline","size","marker"]],["h3","### Label",["align","case","color","underline","size","marker"]],["bullets","Bullets",["style"]],
  ["body","Body text",["lineHeight","wordGap"]],["equations","Equations",["align"]],["tables","Table header",["header"]]];
const NUMF={size:["Size",.7,1.6,.02],lineHeight:["Line spacing",1.1,1.9,.05],wordGap:["Word gaps",.9,1.8,.05]};
function buildLayoutForm(){
  const L=mergeLayout(PROFILE.layout),box=$("layoutForm");box.replaceChildren();
  for(const[key,label,fields]of LROWS){
    const row=document.createElement("div");row.className="lrow";const b=document.createElement("b");b.textContent=label;const lf=document.createElement("div");lf.className="lf";row.append(b,lf);
    for(const f of fields){
      const lab=document.createElement("label");let inp;
      if(f==="marker"){lab.className="chk";inp=document.createElement("input");inp.type="checkbox";inp.checked=L[key].marker!==false;lab.append("Marker",inp)}
      else if(NUMF[f]){lab.className="num";const[n,mi,ma,st]=NUMF[f];inp=document.createElement("input");inp.type="number";inp.min=mi;inp.max=ma;inp.step=st;inp.value=L[key][f];lab.append(n,inp)}
      else{inp=document.createElement("select");for(const[v,t]of LOPT[f])inp.add(new Option(t,v));inp.value=L[key][f];lab.append({position:"Position",align:"Align",case:"Letters",color:"Ink",underline:"Underline",style:"Style",header:"Ink"}[f],inp)}
      inp.setAttribute("aria-label",`${label} ${f}`);
      inp.addEventListener(inp.type==="number"?"input":"change",()=>{PROFILE.layout=PROFILE.layout||{};PROFILE.layout[key]=PROFILE.layout[key]||{};
        PROFILE.layout[key][f]=inp.type==="checkbox"?inp.checked:inp.type==="number"?+inp.value:inp.value;profileChanged()});
      lf.append(lab);
    }
    box.append(row);
  }
}
$("layoutReset").addEventListener("click",()=>{PROFILE.layout={};buildLayoutForm();profileChanged()});

/* make it yours */
const STEP1=`Please make a handwriting font for my LazyPen tool.
Read and follow the guide at ${REPO_URL}/blob/main/claude/FONT.md step by step.
I've attached a photo of my handwriting: the alphabet (A–Z, a–z), digits 0–9 and punctuation, written 2–3 times with my normal pen on plain paper.
Give me the finished .ttf font file(s) and a glyph sheet image so I can check every letter.`;
const STEP2=`Now please make my LazyPen profile.
Read and follow the guide at ${REPO_URL}/blob/main/claude/PROFILE.md.
I've attached photos of assignments I wrote by hand. Study exactly how I lay out a page (name / roll number, title, question headings, sub-parts, labels, bullets, equations, tables, spacing) and how I write answers.
Use the font file(s) you made for me (or the ones I attach), and give me one …-lazypen-profile.json file to import into LazyPen.`;
$("cp1").textContent=STEP1;$("cp2").textContent=STEP2;
const rl=$("repoLink");rl.href=REPO_URL;rl.textContent=REPO_URL.replace(/^https?:\/\//,"");
async function copyText(s,msg){try{await navigator.clipboard.writeText(s);status.textContent=msg}catch(e){status.textContent="Select the text and copy it."}}
setDlg.querySelectorAll("[data-copy]").forEach(b=>b.addEventListener("click",()=>copyText($(b.dataset.copy).textContent,"Copied. Paste it into Claude with your photos.")));

/* ---------- LLM prompt (editable, part of the profile) ---------- */
async function copyPrompt(){
  const p=PROFILE?.prompt||LLM_PROMPT;
  try{await navigator.clipboard.writeText(p);status.textContent="Prompt copied. Paste it into ChatGPT/Claude, then add your assignment."}
  catch(e){const t=$("promptText");selectTab($("t-prompt"));t.focus();t.select();try{document.execCommand("copy");status.textContent="Prompt copied."}catch(_){status.textContent="Select the prompt text and copy it."}}
}
$("prompt").addEventListener("click",copyPrompt);$("prompt2").addEventListener("click",copyPrompt);
$("promptText").addEventListener("input",()=>{PROFILE.prompt=$("promptText").value;$("promptSaved").textContent="Saved in your profile";profileChanged(false)});
$("promptReset").addEventListener("click",async()=>{const ok=await ask("Reset the LLM prompt?",null,"It goes back to the LazyPen default prompt.");if(!ok)return;PROFILE.prompt=LLM_PROMPT;$("promptText").value=LLM_PROMPT;profileChanged(false)});
document.addEventListener("keydown",e=>{if(!(e.ctrlKey||e.metaKey))return;const k=e.key.toLowerCase();
  if(k==="s"){e.preventDefault();clearTimeout(saveT);saveNow()}
  else if(k==="p"){e.preventDefault();exportPdf()}
  else if(k==="enter"){e.preventDefault();refreshFigSlots();draw()}
  else if(k===","){e.preventDefault();openSettings()}});

/* ---------- format guide (editable, part of the profile) ---------- */
const parseGuide=s=>s.split(/^## /m).map(b=>b.trim()).filter(Boolean).map(b=>{const i=b.indexOf("\n");return i<0?[b,""]:[b.slice(0,i).trim(),b.slice(i+1).replace(/\s+$/,"")]});
function renderGuide(){
  const G=parseGuide(PROFILE?.guide||DEFAULT_GUIDE),box=$("guide");box.replaceChildren();
  for(const[tt,ex]of G){const d=document.createElement("div");d.className="gi";const h=document.createElement("div");h.textContent=tt;const pre=document.createElement("pre");pre.textContent=ex;d.append(h,pre);box.append(d)}
}
$("guideEdit").addEventListener("click",()=>{$("guideText").value=PROFILE.guide||DEFAULT_GUIDE;$("guide").hidden=true;$("guideEditor").hidden=false;$("guideEdit").hidden=true;$("guideText").focus()});
const closeGuide=()=>{$("guide").hidden=false;$("guideEditor").hidden=true;$("guideEdit").hidden=false};
$("guideCancel").addEventListener("click",closeGuide);
$("guideSave").addEventListener("click",()=>{PROFILE.guide=$("guideText").value;renderGuide();closeGuide();profileChanged(false);status.textContent="Format guide saved in your profile."});
$("guideReset").addEventListener("click",()=>{$("guideText").value=DEFAULT_GUIDE});

/* ---------- update notice: compares this copy with version.json in the GitHub repo ---------- */
$("appVer").textContent=APP_VERSION;
const newerThan=(a,b)=>{const x=String(a).split(".").map(Number),y=String(b).split(".").map(Number);for(let i=0;i<3;i++){const d=(x[i]||0)-(y[i]||0);if(d)return d>0}return false};
async function checkUpdate(manual){
  const m=REPO_URL.match(/github\.com\/([^/]+)\/([^/#?]+)/),msg=t=>{if(manual)$("updMsg").textContent=t};
  if(!m||/YOUR-USERNAME/.test(REPO_URL)){msg("This copy isn't linked to a GitHub page.");return}
  msg("Checking…");
  try{const ac=new AbortController(),to=setTimeout(()=>ac.abort(),7000);
    const r=await fetch(`https://raw.githubusercontent.com/${m[1]}/${m[2].replace(/\.git$/,"")}/main/version.json?t=${Date.now()}`,{signal:ac.signal,cache:"no-store"});clearTimeout(to);
    if(!r.ok)throw 0;const v=await r.json();
    if(newerThan(v.version,APP_VERSION)){const a=$("updNote");a.href=REPO_URL+"#use-it";a.textContent=`LazyPen ${v.version} is available. Get the update`;a.title=v.notes||"";a.hidden=false;msg(`Version ${v.version} is available${v.notes?": "+v.notes:"."}`)}
    else msg(`You have the latest version (${APP_VERSION}).`);
  }catch(e){msg("Couldn't reach GitHub. Check your internet connection and try again.")}
}
