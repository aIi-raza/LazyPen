// "Make it yours": the guided setup. Remembers where you were, because making the font happens in Claude.
import{get,set,ls,say}from"./store.js";
import{DEFAULTS}from"../engine/config.js";
import{checkPhoto}from"../engine/photocheck.js";
import{applyProfile,mergeProfile}from"./profile.js";
import{setSetting}from"./projects.js";
import{saveFile}from"./files.js";
import{REPO_URL}from"./texts.js";
import fontMd from"../../claude/FONT.md?raw";
import profileMd from"../../claude/PROFILE.md?raw";
import promptTpl from"../../claude/prompt-template.md?raw";
import guideTpl from"../../claude/guide-template.txt?raw";
import prepInk from"../../tools/prep_ink.py?raw";
import mergePieces from"../../tools/merge_pieces.py?raw";
import markerToPen from"../../tools/marker_to_pen.py?raw";
import makeProfile from"../../tools/make_profile.py?raw";

export const ROWS=["A B C D E F G H I","J K L M N O P Q R","S T U V W X Y Z","a b c d e f g h i","j k l m n o p q r","s t u v w x y z","0 1 2 3 4 5 6 7 8 9","! ? . , : ; ( ) [ ]","\" ' - + = / % &"];
const START={step:0,name:"",sets:"2",pen:"blue",head:"black",pages:false,marker:false};
export function setupState(){try{return{...START,...JSON.parse(ls.get("lp-setup")||"{}")}}catch(e){return START}}
export const keepSetup=s=>ls.set("lp-setup",JSON.stringify(s));
export const openSetup=()=>set({settingsOpen:true,settingsTab:"mine"});

/* ---------- the message for Claude ---------- */
const INK={blue:"blue",black:"black"};
export function claudeMessage(s){
  const n=+s.sets,name=s.name.trim();
  return`Please make a LazyPen profile that writes in my own handwriting.

Read these two guides first and follow them step by step:
1. ${REPO_URL}/blob/main/claude/FONT.md
2. ${REPO_URL}/blob/main/claude/PROFILE.md
If you can't open them, tell me and I will attach them as a file.

WHAT I ATTACHED
- My handwriting on plain paper, with a normal pen. I copied these rows, in this order${n>1?`, ${n} times (each time is one set, so make ${n} fonts)`:""}. Use the order to label the letters:
${ROWS.map(r=>"  "+r).join("\n")}
${s.marker?"- The same rows written with a marker. Use them as the marker font for headings.\n":""}${s.pages?"- Photos of assignment pages I wrote by hand. Copy how I lay out a page: headings, labels, bullets, equations, tables, spacing.":"- No assignment pages. Keep LazyPen's standard layout, prompt and guide (leave them out of the profile)."}

ABOUT ME
- Name block at the top of page 1:
${name?name.split("\n").map(l=>"  "+l).join("\n"):"  (not given: leave it out)"}
- I write with a ${INK[s.pen]} pen, and headings in ${INK[s.head]}.

HOW TO WORK
- I'm not technical. Don't ask me technical questions, choose what works best.
- Look at every letter yourself and fix bad ones before you show me anything. Then show me the letter sheet.
- Finish with exactly one file I can download, named like my-name-lazypen-profile.json, with the fonts inside it.`;
}
export const fixMessage=asks=>`I tried the profile in LazyPen and it needs some fixes:\n${asks.map(a=>"- "+a).join("\n")}\n\nPlease fix this and give me one new …-lazypen-profile.json file to download.`;

/* The guides in one file, for when Claude can't open links */
export async function downloadGuide(){
  const part=(n,t,code)=>`\n\n<!-- ===== FILE: ${n} ===== -->\n\n${code?"````"+code+"\n"+t.trim()+"\n````":t.trim()}`;
  const md="# LazyPen guides for Claude\n\nThis one file holds every guide and helper script. Save each script under the name given above it, instead of cloning the LazyPen repository."+
    part("claude/FONT.md",fontMd)+part("claude/PROFILE.md",profileMd)+part("claude/prompt-template.md",promptTpl)+part("claude/guide-template.txt",guideTpl,"text")+
    part("tools/prep_ink.py",prepInk,"python")+part("tools/merge_pieces.py",mergePieces,"python")+part("tools/marker_to_pen.py",markerToPen,"python")+part("tools/make_profile.py",makeProfile,"python")+"\n";
  await saveFile(new Blob([md],{type:"text/markdown"}),"LazyPen-guide-for-Claude.md");say("Saved to your Downloads. Attach it to the chat with Claude.");
}

/* ---------- photo check ---------- */
export async function lookAtPhoto(file){
  const url=URL.createObjectURL(file),im=new Image();
  try{await new Promise((ok,no)=>{im.onload=ok;im.onerror=no;im.src=url})}
  catch(e){URL.revokeObjectURL(url);return{name:file.name,ok:true,notes:[{level:"warn",text:/\.hei[cf]$/i.test(file.name)?"This browser can't show iPhone HEIC photos, so I can't check it. You can still send it to Claude.":"This file can't be opened as a picture."}]}}
  const s=Math.min(1,2600/Math.max(im.naturalWidth,im.naturalHeight)),c=document.createElement("canvas");c.width=Math.round(im.naturalWidth*s);c.height=Math.round(im.naturalHeight*s);
  const x=c.getContext("2d",{willReadFrequently:true});x.drawImage(im,0,0,c.width,c.height);
  return{name:file.name,url,...checkPhoto(x.getImageData(0,0,c.width,c.height),s)};
}

/* ---------- using the finished file ---------- */
export async function useResult({profile,fontsOnly},s){
  const nb=s.name.trim(),p=mergeProfile(profile,fontsOnly);
  if(nb&&(!p.defaults.nameblock||/^Your Name/.test(p.defaults.nameblock)))p.defaults.nameblock=nb;
  if(!p.defaults.bodyInk)p.defaults.bodyInk=s.pen;if(!p.defaults.headInk)p.defaults.headInk=s.head;
  await applyProfile(p);
  // the open project takes over whatever it still has at the standard setting
  const now=get().settings;for(const k in p.defaults)if(k==="nameblock"?!now[k]||/^Your Name/.test(now[k]):now[k]===DEFAULTS[k])if(p.defaults[k]!==now[k])setSetting(k,p.defaults[k]);
  say("LazyPen is writing in your handwriting now.");
}
