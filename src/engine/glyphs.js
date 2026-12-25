// Which font draws a character, and how wide it is.
export const mctx=document.createElement("canvas").getContext("2d");
export const SYMW={".":.24,":":.24,";":.26,"'":.18,"’":.18,"‘":.18,"“":.36,"”":.36,'"':.36,"-":.45,"+":.55,"=":.55,"/":.45,"\\":.45,"*":.45,"%":.72,"#":.66,"@":.82,"&":.66,"$":.55,"^":.45,"_":.55,"|":.22,"~":.55,"x":.5,"∼":.55,"Σ":.7,"Π":.7,"≡":.6,"⊕":.6,"×":.55,"→":.95,"≈":.62,"∞":.85,"·":.3,"≠":.6,"≤":.6,"≥":.6,"÷":.6,"±":.6,"−":.6,"√":.6,"∴":.6,"°":.35};
/* ---------- fonts from the active profile ----------
   FONTS.body / FONTS.marker: [{family, cover:Set(chars), only:Set|null, exclude:Set|null, spacing, scale}]
   Order for a character: profile's forced hand-drawn chars -> profile fonts -> hand-drawn symbols -> default font (Patrick Hand) */
export let FONTS={body:[],marker:[]},FORCE_HAND=new Set(),FONT_VER=0;
export const MATHSYM=new Set([..."×→≈∞·≠≤≥÷±−√∴°≡⊕ΣΠ∼"]);
export const usable=(f,ch)=>f.cover.has(ch)&&(!f.only||f.only.has(ch))&&!(f.exclude&&f.exclude.has(ch));
export function fontsFor(ch,mk){
  if(mk){const m=FONTS.marker.filter(f=>usable(f,ch));if(m.length)return{list:m,marker:true}}
  const b=FONTS.body.filter(f=>usable(f,ch));return b.length?{list:b,marker:false}:null;
}
export const handDrawn=ch=>FORCE_HAND.has(ch)||MATHSYM.has(ch)||(SYMW[ch]!=null&&FONTS.body.length>0&&!fontsFor(ch,false));
export const baseFam=ch=>/[Ͱ-Ͽ]/.test(ch)?"PGreek":"PHand";
export const fsz=f=>f==="PHand"?(FONTS.body.length?.92:1.12):f==="PGreek"?.82:1; // Patrick Hand runs small; enlarge it when it is the main font
export const rawW=(fam,ch,scale=1)=>{mctx.font=`${fsz(fam)*100*scale}px "${fam}"`;return mctx.measureText(ch).width/100};
export const advCache=new Map();
export function adv(ch,sz){
  if(ch===" ")return sz*.5;
  if(handDrawn(ch))return SYMW[ch]*sz;
  const k=ch+"|"+FONT_VER;let a=advCache.get(k);
  if(a==null){const fs=fontsFor(ch,false);
    if(fs)a=fs.list.reduce((s,f)=>s+rawW(f.family,ch,f.scale)*f.spacing,0)/fs.list.length;
    else{const f=baseFam(ch);a=rawW(f,ch)*.95}
    advCache.set(k,a)}
  return a*sz;
}
// smallcaps: uppercase letters full, lowercase -> uppercase at .76
export const scChars=(s,sz)=>[...s].map(c=>/[a-z]/.test(c)?[c.toUpperCase(),sz*.76]:[c,sz]);
export const runW=(s,sz,sc)=>sc?scChars(s,sz).reduce((a,[c,z])=>a+adv(c,z),0):[...s].reduce((a,c)=>a+adv(c,sz),0);
export function setFonts(f){FONTS=f;FONT_VER++;advCache.clear()}
export function setForceHand(chars){FORCE_HAND=new Set([...(chars||"")].filter(c=>SYMW[c]!=null));FONT_VER++;advCache.clear()}
