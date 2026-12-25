// "Make it 3 pages": the smallest change to size and spacing that gives that many pages, within natural limits.
import{get,set,say}from"./store.js";
import{withConfig}from"../engine/config.js";
import{render}from"../engine/render.js";
import{remember,layoutNow}from"./format.js";
import{changed}from"./projects.js";
const STEPS=16,mix=(a,b,t)=>a+(b-a)*t,round=(v,q)=>Math.round(v/q)*q;
// t from 0 (as it is now) to 1 (the limit), tighter or roomier. Values already past a limit stay as they are.
function plan(s,tight,t){
  const L=layoutNow(s).body,lined=s.settings.paper!=="plain",to=(v,lo,hi)=>mix(v,tight?Math.min(v,lo):Math.max(v,hi),t);
  const settings={...s.settings,size:String(round(to(+s.settings.size,38,56),.5))},body={...s.style.body,wordGap:+to(+L.wordGap||1.25,1.05,1.5).toFixed(2)};
  if(!lined)body.lineHeight=+to(+L.lineHeight||1.3,1.15,1.65).toFixed(3);
  else if(!/^own:/.test(s.settings.paper))settings.lineGap=String(round(to(+s.settings.lineGap||8,7,10),1));
  return{settings,style:{...s.style,body}};
}
export function fitTo(want){
  const s=get(),count=p=>withConfig(p.settings,s.text,p.style,s.marks,()=>render(.04).length),now=count(s);
  if(now===want)return null;
  const tight=want<now;let lo=0,hi=STEPS,n;const seen=new Map(),at=k=>{if(!seen.has(k)){const p=plan(s,tight,k/STEPS);seen.set(k,{p,n:count(p)})}return seen.get(k)};
  const reached=k=>tight?at(k).n<=want:at(k).n>=want;
  if(!reached(STEPS)){n=at(STEPS).n;return n===now?`It stays at ${now} pages, even with the ${tight?"smallest":"largest"} natural writing.`:`${want} page${want>1?"s":""} would look unnatural. ${n} is the ${tight?"fewest":"most"} that still looks right.`}
  while(hi-lo>1){const m=(lo+hi)>>1;if(reached(m))hi=m;else lo=m}
  const best=at(hi);if(best.n!==want)return`It jumps from ${at(lo).n} to ${best.n} pages, so exactly ${want} isn't possible. Try ${best.n}.`;
  remember("fit"+Date.now());set(best.p);changed(true);say(`Fitted to ${want} page${want>1?"s":""}. Undo brings the old size back.`);return null;
}
