// Opens whatever Claude handed over (profile .json, fonts, or a .zip of them), repairs small mistakes
// and lists what is wrong in plain words. Nothing is applied here.
import{b64ToBuf,bufToB64,fontChars}from"../engine/fontfile.js";
import{DEFAULT_LAYOUT}from"../engine/config.js";
import{cleanSettings}from"./options.js";
import{validProfile,MAXF}from"./profile.js";
const NEED=[..."ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789"];
const list=a=>a.join(" ");
const EXT=n=>(/\.([a-z0-9]+)$/i.exec(n)?.[1]||"").toLowerCase();

async function unzip(file){
  const z=await window.JSZip.loadAsync(await file.arrayBuffer()),out=[];
  for(const e of Object.values(z.files))if(!e.dir&&!/__MACOSX|\/\./.test(e.name)&&/\.(json|ttf|otf)$/i.test(e.name))out.push(new File([await e.async("arraybuffer")],e.name.split("/").pop()));
  return out;
}
const parse=t=>{t=t.replace(/^\uFEFF/,"").trim().replace(/^```\w*\s*/,"").replace(/\s*```$/,"");return JSON.parse(t)};
// Only layout values LazyPen knows, in the right type
function cleanLayout(l){
  const out={};for(const k in DEFAULT_LAYOUT){if(!l?.[k]||typeof l[k]!=="object")continue;
    for(const f in l[k]){const d=DEFAULT_LAYOUT[k][f],v=l[k][f];if(d===undefined&&f!=="weight"||v==null||typeof v==="object")continue;
      const c=typeof d==="number"||f==="weight"?(isFinite(+v)?+v:null):typeof d==="boolean"?v===true||v==="true":String(v);if(c!==null)(out[k]=out[k]||{})[f]=c}}
  return out;
}
// Characters that a font has but that are empty
async function emptyChars(buf,chars){
  const face=new FontFace("LPcheck"+Math.random().toString(36).slice(2),buf);await face.load();document.fonts.add(face);
  const c=document.createElement("canvas"),x=c.getContext("2d",{willReadFrequently:true}),out=[];c.width=c.height=120;x.font=`60px "${face.family}"`;
  for(const ch of chars){x.clearRect(0,0,120,120);x.fillText(ch,30,80);if(!x.getImageData(0,0,120,120).data.some(v=>v))out.push(ch)}
  document.fonts.delete(face);return out;
}

/* Result: {profile (or null), notes:[{level:"bad"|"warn"|"good",text,ask}]}. "ask" is how to put it to Claude. */
export async function readProfileFiles(files){
  const notes=[],note=(level,text,ask)=>notes.push({level,text,ask}),fail=(text,ask)=>{note("bad",text,ask);return{profile:null,notes}};
  let all=[];
  for(const f of files){if(EXT(f.name)==="zip"){try{all.push(...await unzip(f))}catch(e){return fail("That ZIP file can't be opened. Try downloading it again.","The ZIP file you gave me can't be opened. Please give me the profile .json file directly.")}}else all.push(f)}
  const fonts=all.filter(f=>["ttf","otf"].includes(EXT(f.name))),texts=all.filter(f=>["json","txt",""].includes(EXT(f.name)));
  let d=null,broken=false;
  for(const f of texts){try{const v=parse(await f.text());if(validProfile(v)&&(!d||(v.fonts?.length||0)>(d.fonts?.length||0)))d=v}catch(e){if(EXT(f.name)==="json")broken=true}}
  if(!d&&!fonts.length){
    if(broken)return fail("This file is damaged or was cut off halfway. Try downloading it again. If that doesn't help, ask Claude for a new one.","The profile .json file is not valid JSON, it looks cut off. Please build it again with tools/make_profile.py (don't type it out by hand), check that it opens, and give it to me again.");
    const x=files.map(f=>EXT(f.name));
    if(x.some(e=>/^(png|jpe?g|webp|heic|pdf)$/.test(e)))return fail("That's a picture. LazyPen needs the file whose name ends in “lazypen-profile.json”.","Please give me the finished …-lazypen-profile.json file to download, not only the pictures.");
    if(x.some(e=>/^woff2?$/.test(e)))return fail("That's a web font. LazyPen needs the “lazypen-profile.json” file, or .ttf fonts.","Please give me the …-lazypen-profile.json file with .ttf fonts in it, not woff files.");
    return fail("This isn't a LazyPen profile. Look for the file whose name ends in “lazypen-profile.json”.","The file I got isn't a LazyPen profile. Please follow the profile guide and give me one …-lazypen-profile.json file.");
  }
  const only=!d;d=d||{lazypen:1};
  let list_=Array.isArray(d.fonts)?d.fonts.map(f=>({...f,data:f.data.replace(/^data:[^,]*,/,"").replace(/\s/g,"")})):[];
  if(!list_.length)for(const f of fonts)list_.push({name:f.name.replace(/\.[^.]+$/,""),role:/marker/i.test(f.name)?"marker":"body",format:EXT(f.name),spacing:.88,scale:1,stroke:.022,data:bufToB64(await f.arrayBuffer())});
  const good=[],have=new Set();
  for(const f of list_){let buf,cover;const nm=f.name||"font";
    try{buf=b64ToBuf(f.data);cover=fontChars(buf);if(!cover.size)throw 0;
      const own=[...cover].filter(c=>(!f.only||f.only.includes(c))&&!f.exclude?.includes(c)),empty=await emptyChars(buf,own.filter(c=>NEED.includes(c)||"!?.,:;()-+=/%&".includes(c)));
      if(empty.length)f.exclude=(f.exclude||"")+empty.join("");
      if(f.role!=="marker")for(const c of own)if(!empty.includes(c))have.add(c);
      good.push(f)}
    catch(e){note("warn",`The font “${nm}” is damaged, so it was left out.`,`The font "${nm}" in the profile is damaged and can't be loaded.`)}}
  for(const role of["body","marker"]){const main=good.filter(f=>(f.role==="marker")===(role==="marker")&&!f.only);for(const f of main.slice(MAXF))good.splice(good.indexOf(f),1);
    if(main.length>MAXF)note("warn",`There are ${main.length} ${role==="marker"?"marker":"pen"} fonts. LazyPen keeps the first ${MAXF}.`)}
  const pens=good.filter(f=>f.role!=="marker"&&!f.only).length,miss=NEED.filter(c=>!have.has(c));
  if(!pens){if(list_.length||only)return fail("There is no working pen font in this file.","The profile has no working pen font. Please add the fonts you made from my handwriting (role body) as base64 .ttf data.");
    note("warn","There is no handwriting font in this file, only page settings. LazyPen would write with its built-in font.","The profile has no font in it. Please add the .ttf fonts you made from my handwriting with tools/make_profile.py --font body.")}
  else{note("good",pens>1?`${pens} versions of your handwriting. LazyPen mixes them, so letters don't repeat exactly.`:"Your handwriting font is in the file.");
    if(miss.length>20)note("bad",`Many letters are missing: ${list(miss)}`,`Many characters are missing from the font: ${list(miss)}. Please check the glyph sheet against my photo and rebuild it.`);
    else if(miss.length)note("warn",`Missing: ${list(miss)}. LazyPen uses its built-in letters for ${miss.length>1?"these":"this one"}.`,`These characters are missing or empty in the font: ${list(miss)}. Please add them from my photo.`);
    else note("good","All letters and numbers are there.")}
  if(only)note("good","These are fonts only, so your page layout, prompt and guide stay as they are.");
  const text=v=>typeof v==="string"&&v.trim()?v:undefined;
  if(text(d.prompt)&&!(/TITLE:/.test(d.prompt)&&/##/.test(d.prompt)&&/\[\[/.test(d.prompt)))note("warn","The LLM prompt in this file leaves out some of LazyPen's rules, so answers may not come out right.","The prompt in the profile lost some LazyPen markup rules. Please start again from claude/prompt-template.md and keep every markup rule.");
  const given=d.defaults&&typeof d.defaults==="object"?d.defaults:{},clean=cleanSettings(given),defaults={};for(const k in given)if(k in clean)defaults[k]=clean[k];
  if(given.paper!=null&&given.margins==null){defaults.margins=clean.margins;defaults.paper=clean.paper}
  const profile={lazypen:1,fonts:good,...(only?{}:{layout:cleanLayout(d.layout),defaults}),...(d.use?{use:d.use}:pens>1?{use:{body:{all:true}}}:{})};
  for(const k of["name","author","prompt","guide","handDrawn"])if(text(d[k]))profile[k]=d[k];
  if(Array.isArray(d.styles))profile.styles=d.styles;
  return{profile,fontsOnly:only,notes};
}
