// Inline $math$ and equations (a small LaTeX subset).
import{N}from"./random.js";
import{adv,runW}from"./glyphs.js";
import{MK,setMarker,glyph,write,stroke,handLine}from"./pen.js";
export let MB=0;
export const richParts=s=>s.replace(/==/g,"").split(/(\$[^$]+\$)/).filter(Boolean);
export const isMath=p=>p.length>2&&p[0]==="$"&&p[p.length-1]==="$";
export function richW(s,sz,sc){return richParts(s).reduce((a,p)=>a+(isMath(p)?box(parseTex(p.slice(1,-1)),sz,[0,0,0]).w:runW(p,sz,sc)),0)}
export function writeRich(s,x,y,sz,o){
  for(const p of richParts(s)){
    if(isMath(p)){const b=box(parseTex(p.slice(1,-1)),sz,o.col);MB=o.bold||0;const mk0=MK;setMarker(!!o.mk);b.draw(x,y+(o.drift?o.drift(x):0));setMarker(mk0);MB=0;x+=b.w}
    else x=write(p,x,y,sz,o);
  }
  return x;
}
/* ---------- math (LaTeX subset) ---------- */
export const TEXSYM={sum:"Σ",prod:"Π",bmod:" mod ",mod:" mod ",equiv:"≡",oplus:"⊕",xor:"⊕",gcd:"gcd",neg:"¬",cup:"∪",cap:"∩",in:"∈",times:"×",cdot:"·",approx:"≈",infty:"∞",to:"→",rightarrow:"→",Rightarrow:"→",leq:"≤",le:"≤",geq:"≥",ge:"≥",neq:"≠",ne:"≠",pm:"±",div:"÷",therefore:"∴",circ:"°",degree:"°",
 alpha:"α",beta:"β",gamma:"γ",delta:"δ",Delta:"Δ",theta:"θ",lambda:"λ",mu:"μ",pi:"π",sigma:"σ",Sigma:"Σ",omega:"ω",Omega:"Ω",phi:"φ",epsilon:"ε",rho:"ρ",tau:"τ",eta:"η",
 "%":"%",",":" ",";":" ",":":" ","!":"",quad:"  ",qquad:"    ",ldots:"...",dots:"...",cdots:"...",lt:"<",gt:">",log:"log",ln:"ln",sin:"sin",cos:"cos",tan:"tan",max:"max",min:"min",lim:"lim"};
export function parseTex(s){
  let i=0;
  function group(){ // read {..} or single token
    while(s[i]===" ")i++;
    if(s[i]==="{"){i++;const r=list("}");i++;return r}
    return list(null,true);
  }
  function list(end,one){
    const out=[];
    while(i<s.length&&s[i]!==end){
      const c=s[i];
      if(c==="\\"){
        i++;let name="";
        if(/[a-zA-Z]/.test(s[i])){while(i<s.length&&/[a-zA-Z]/.test(s[i]))name+=s[i++]}else name=s[i++];
        if(name==="frac"||name==="dfrac"||name==="tfrac"){const a=group(),b=group();out.push({t:"frac",a,b})}
        else if(name==="sqrt"){out.push({t:"sqrt",a:group()})}
        else if(name==="boxed"||name==="fbox"){out.push({t:"boxed",a:group()})}
        else if(name==="text"||name==="mathrm"||name==="mathbf"||name==="textbf"||name==="operatorname"){const a=group();out.push(...a.map(n=>n))}
        else if(name==="left"||name==="right"||name==="big"||name==="Big"||name==="displaystyle"){continue}
        else if(name==="pmod"){const a=group();out.push(...[..." (mod "].map(c=>({t:"c",c})),...a,{t:"c",c:")"})}
        else if(TEXSYM[name]!=null){for(const ch of TEXSYM[name])out.push({t:"c",c:ch})}
        else for(const ch of name)out.push({t:"c",c:ch});
      }else if(c==="^"||c==="_"){i++;const a=group();const base=out.pop()||{t:"c",c:""};out.push({t:c==="^"?"sup":"sub",base,a})}
      else if(c==="{"){i++;out.push({t:"g",a:list("}")});i++}
      else if(c==="}"&&end!=="}"){i++}
      else{i++;out.push({t:"c",c:c==="*"?"×":c==="-"?"−":c})}
      if(one)break;
    }
    return out;
  }
  return list(null);
}
export const OPS=new Set(["=","+","−","×","<",">","≈","→","≤","≥","≠","±","÷"]);
// layout boxes: {w,a,d,draw(x,y)}
export function box(nodes,sz,col){
  const items=[];let w=0,a=sz*.72,d=sz*.22;
  const push=(b,pad=0)=>{items.push([w+pad,b]);w+=b.w+pad*2;a=Math.max(a,b.a);d=Math.max(d,b.d)};
  nodes.forEach((n,k)=>{
    if(n.t==="c"){
      if(n.c===" "){w+=sz*.42;return}
      const op=OPS.has(n.c)&&k>0;
      const cw=adv(n.c,sz),ch=n.c;
      push({w:cw,a:sz*.72,d:sz*.22,draw:(x,y)=>glyph(ch,x,y,sz,col,MB,.9)},op?sz*.22:0);
    }else if(n.t==="g")push(box(n.a,sz,col));
    else if(n.t==="frac"){
      const t=box(n.a,sz*.9,col),b=box(n.b,sz*.9,col),fw=Math.max(t.w,b.w)+sz*.4,ax=sz*.3,gap=sz*.16;
      push({w:fw,a:ax+gap+t.d+t.a,d:Math.max(0,b.a+gap-ax)+b.d,draw:(x,y)=>{
        t.draw(x+(fw-t.w)/2,y-ax-gap-t.d);b.draw(x+(fw-b.w)/2,y-ax+gap+b.a);
        handLine(x+sz*.05,y-ax+N()*1.5,x+fw-sz*.05,y-ax+N()*2,sz*.05,col,.4)}},sz*.08);
    }else if(n.t==="sup"||n.t==="sub"){
      const B=box([n.base],sz,col),E=box(n.a,sz*.62,col),up=n.t==="sup";
      const sh=up?sz*.45:-sz*.22;
      push({w:B.w+E.w+sz*.04,a:Math.max(B.a,up?E.a+sh:0),d:Math.max(B.d,up?0:E.d-sh),draw:(x,y)=>{B.draw(x,y);E.draw(x+B.w+sz*.04,y-sh)}});
    }else if(n.t==="boxed"){
      const I=box(n.a,sz,col),p=sz*.32;
      push({w:I.w+p*2,a:I.a+p,d:I.d+p,draw:(x,y)=>{I.draw(x+p,y);const t=y-I.a-p*.8,b=y+I.d+p*.8,l=x+p*.15,r=x+I.w+p*1.85,lw=sz*.05;
        handLine(l,t,r,t+N()*2,lw,col,.5);handLine(r,t,r+N()*2,b,lw,col,.5);handLine(r,b,l,b+N()*2,lw,col,.5);handLine(l,b,l+N()*2,t,lw,col,.5)}},sz*.1);
    }else if(n.t==="sqrt"){
      const I=box(n.a,sz,col),rw=sz*.5;
      push({w:rw+I.w+sz*.1,a:I.a+sz*.18,d:I.d,draw:(x,y)=>{
        const top=y-I.a-sz*.12;
        stroke([[x,y-sz*.25],[x+rw*.3,y-sz*.32],[x+rw*.55,y+I.d*.6],[x+rw,top],[x+rw+I.w+sz*.12,top+N()*2]],sz*.05,col);
        I.draw(x+rw+sz*.05,y)}});
    }
  });
  return{w,a,d,draw:(x,y)=>{for(const[dx,b]of items)b.draw(x+dx,y)}};
}
export function splitEq(tex){ // split at first top-level '='
  let depth=0;for(let i=0;i<tex.length;i++){const c=tex[i];if(c==="{")depth++;else if(c==="}")depth--;else if(c==="="&&depth===0)return[tex.slice(0,i).trim(),tex.slice(i).trim()]}
  return[null,tex.trim()];
}
