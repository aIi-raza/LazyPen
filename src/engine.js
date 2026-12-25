/* ---------- randomness ---------- */
function mulberry(s){return()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
const hash=str=>{let h=2166136261;for(let i=0;i<str.length;i++){h^=str.charCodeAt(i);h=Math.imul(h,16777619)}return h>>>0};
let R=mulberry(1);const N=()=>(R()+R()+R()-1.5)/1.5;
const reseed=k=>{R=mulberry(hash(k)^seed)};

/* ---------- glyph metrics ---------- */
const mctx=document.createElement("canvas").getContext("2d");
const SYMW={".":.24,":":.24,";":.26,"'":.18,"’":.18,"‘":.18,"“":.36,"”":.36,'"':.36,"-":.45,"+":.55,"=":.55,"/":.45,"\\":.45,"*":.45,"%":.72,"#":.66,"@":.82,"&":.66,"$":.55,"^":.45,"_":.55,"|":.22,"~":.55,"x":.5,"∼":.55,"Σ":.7,"Π":.7,"≡":.6,"⊕":.6,"×":.55,"→":.95,"≈":.62,"∞":.85,"·":.3,"≠":.6,"≤":.6,"≥":.6,"÷":.6,"±":.6,"−":.6,"√":.6,"∴":.6,"°":.35};
/* ---------- fonts from the active profile ----------
   FONTS.body / FONTS.marker: [{family, cover:Set(chars), only:Set|null, exclude:Set|null, spacing, scale}]
   Order for a character: profile's forced hand-drawn chars -> profile fonts -> hand-drawn symbols -> default font (Patrick Hand) */
let FONTS={body:[],marker:[]},FORCE_HAND=new Set(),MK=false,FONT_VER=0;
const MATHSYM=new Set([..."×→≈∞·≠≤≥÷±−√∴°≡⊕ΣΠ∼"]);
const usable=(f,ch)=>f.cover.has(ch)&&(!f.only||f.only.has(ch))&&!(f.exclude&&f.exclude.has(ch));
function fontsFor(ch,mk){
  if(mk){const m=FONTS.marker.filter(f=>usable(f,ch));if(m.length)return{list:m,marker:true}}
  const b=FONTS.body.filter(f=>usable(f,ch));return b.length?{list:b,marker:false}:null;
}
const handDrawn=ch=>FORCE_HAND.has(ch)||MATHSYM.has(ch)||(SYMW[ch]!=null&&FONTS.body.length>0&&!fontsFor(ch,false));
const baseFam=ch=>/[Ͱ-Ͽ]/.test(ch)?"PGreek":"PHand";
const fsz=f=>f==="PHand"?(FONTS.body.length?.92:1.12):f==="PGreek"?.82:1; // Patrick Hand runs small; enlarge it when it is the main font
const rawW=(fam,ch,scale=1)=>{mctx.font=`${fsz(fam)*100*scale}px "${fam}"`;return mctx.measureText(ch).width/100};
const advCache=new Map();
function adv(ch,sz){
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
const scChars=(s,sz)=>[...s].map(c=>/[a-z]/.test(c)?[c.toUpperCase(),sz*.76]:[c,sz]);
const runW=(s,sz,sc)=>sc?scChars(s,sz).reduce((a,[c,z])=>a+adv(c,z),0):[...s].reduce((a,c)=>a+adv(c,sz),0);

/* ---------- pen ---------- */
let g,P; // current ink ctx, render params
const rgba=(c,a)=>`rgba(${c[0]},${c[1]},${c[2]},${a})`;
function stroke(pts,w,col,a=.92){ // smooth hand stroke through points
  g.strokeStyle=rgba(col,a);g.lineWidth=w;g.lineCap="round";g.lineJoin="round";g.beginPath();g.moveTo(pts[0][0],pts[0][1]);
  for(let i=1;i<pts.length-1;i++){const mx=(pts[i][0]+pts[i+1][0])/2,my=(pts[i][1]+pts[i+1][1])/2;g.quadraticCurveTo(pts[i][0],pts[i][1],mx,my)}
  const l=pts[pts.length-1];g.lineTo(l[0],l[1]);g.stroke();
}
function handLine(x1,y1,x2,y2,w,col,over=1){ // ruled-by-hand line with overshoot and wobble
  const m=P.m,len=Math.hypot(x2-x1,y2-y1),ux=(x2-x1)/len,uy=(y2-y1)/len;
  const o1=(R()*6+1)*over*(.5+m*.5),o2=(R()*7+1)*over*(.5+m*.5);
  x1-=ux*o1;y1-=uy*o1;x2+=ux*o2;y2+=uy*o2;
  const n=Math.max(3,Math.round(len/90)),pts=[],bow=N()*len*.004*m,ph=R()*6;
  for(let i=0;i<=n;i++){const t=i/n,off=Math.sin(t*Math.PI)*bow+Math.sin(t*9+ph)*.9*m+N()*.5*m;pts.push([x1+(x2-x1)*t-uy*off,y1+(y2-y1)*t+ux*off])}
  stroke(pts,w*(.92+R()*.16),col,.9);
}
function symbol(ch,x,y,sz,col,bw){ // hand-drawn math symbols, x = left, y = baseline
  const w=SYMW[ch]*sz,lw=(sz*.055+bw)*(MK?1.7:1),cy=y-sz*.3,j=()=>N()*sz*.02;
  const U=(px,py)=>[x+sz*.06+px*(w-sz*.12)+j(),y-py*sz*.72+j()],poly=(...ps)=>stroke(ps.map(([a,b])=>U(a,b)),lw,col);
  const dot=(px,py,r=.06)=>{g.fillStyle=rgba(col,.92);g.beginPath();const[a,b]=U(px,py);g.arc(a,b,sz*r*(MK?1.3:1),0,7);g.fill()};
  const L=(a,b,c,d)=>stroke([[a+j(),b+j()],[(a+c)/2+j(),(b+d)/2+j()],[c+j(),d+j()]],lw,col);
  const x0=x+sz*.08,x1=x+w-sz*.08;
  switch(ch){
   case"×":L(x0,cy-sz*.17,x1,cy+sz*.17);L(x0,cy+sz*.17,x1,cy-sz*.17);break;
   case"→":L(x0,cy,x1,cy);L(x1-sz*.22,cy-sz*.13,x1,cy);L(x1-sz*.22,cy+sz*.13,x1,cy);break;
   case"≈":case"∼":for(const dy of[-.09,.09]){const yy=cy+dy*sz;stroke([[x0,yy+sz*.03],[x0+(x1-x0)*.3,yy-sz*.06],[x0+(x1-x0)*.7,yy+sz*.06],[x1,yy-sz*.03]],lw,col)}break;
   case"∞":{const r=(x1-x0)/4;stroke(Array.from({length:25},(_,i)=>{const t=i/24*Math.PI*2;return[x0+2*r+Math.sin(t)*2*r*.95,cy+Math.sin(2*t)*r*.8]}),lw,col);break}
   case"·":g.fillStyle=rgba(col,.9);g.beginPath();g.arc(x+w/2,cy,sz*.05,0,7);g.fill();break;
   case"≠":L(x0,cy-sz*.09,x1,cy-sz*.09);L(x0,cy+sz*.09,x1,cy+sz*.09);L(x0+sz*.1,cy+sz*.25,x1-sz*.1,cy-sz*.25);break;
   case"≤":L(x1,cy-sz*.2,x0,cy-sz*.03);L(x0,cy-sz*.03,x1,cy+sz*.12);L(x0,cy+sz*.25,x1,cy+sz*.25);break;
   case"≥":L(x0,cy-sz*.2,x1,cy-sz*.03);L(x1,cy-sz*.03,x0,cy+sz*.12);L(x0,cy+sz*.25,x1,cy+sz*.25);break;
   case"÷":L(x0,cy,x1,cy);g.fillStyle=rgba(col,.9);for(const d of[-.15,.15]){g.beginPath();g.arc(x+w/2,cy+d*sz,sz*.045,0,7);g.fill()}break;
   case"±":L(x0,cy-sz*.05,x1,cy-sz*.05);L(x+w/2,cy-sz*.25,x+w/2,cy+sz*.15);L(x0,cy+sz*.25,x1,cy+sz*.25);break;
   case"−":L(x0,cy,x1,cy);break;
   case".":dot(.5,.06);break;
   case":":dot(.5,.06);dot(.5,.5);break;
   case";":dot(.55,.5);poly([.6,.1],[.55,-.05],[.35,-.22]);break;
   case"'":case"’":poly([.6,.98],[.55,.82],[.4,.68]);break;
   case"‘":poly([.55,.7],[.45,.85],[.55,.98]);break;
   case"“":poly([.35,.7],[.25,.85],[.35,.98]);poly([.8,.7],[.7,.85],[.8,.98]);break;
   case"”":case'"':poly([.3,.98],[.28,.84],[.18,.7]);poly([.75,.98],[.73,.84],[.63,.7]);break;
   case"-":poly([0,.4],[.5,.41],[1,.39]);break;
   case"+":poly([0,.4],[1,.4]);poly([.5,.12],[.5,.7]);break;
   case"=":poly([0,.52],[1,.52]);poly([0,.28],[1,.28]);break;
   case"/":poly([0,-.05],[.5,.45],[1,.98]);break;
   case"\\":poly([0,.98],[.5,.45],[1,-.05]);break;
   case"*":poly([.5,.85],[.5,.45]);poly([.15,.75],[.85,.55]);poly([.15,.55],[.85,.75]);break;
   case"%":{const r=sz*.09;for(const[a,b]of[[.18,.8],[.82,.18]]){const[cx,cy2]=U(a,b);stroke(Array.from({length:13},(_,i)=>[cx+Math.cos(i/12*6.3)*r,cy2+Math.sin(i/12*6.3)*r]),lw,col)}poly([.05,0],[.5,.5],[.95,1]);break}
   case"#":poly([.35,.95],[.25,0]);poly([.75,.95],[.65,0]);poly([.05,.66],[1,.68]);poly([0,.3],[.95,.32]);break;
   case"@":{const[cx,cy2]=U(.5,.45),r1=sz*.12,r2=sz*.32;stroke(Array.from({length:15},(_,i)=>[cx+Math.cos(i/14*6.3)*r1,cy2+Math.sin(i/14*6.3)*r1]),lw,col);
     stroke([[cx+r1,cy2-r1],[cx+r1,cy2+r1*.6],[cx+r1*1.6,cy2+r1*1.1],...Array.from({length:22},(_,i)=>{const t=-.2-i/21*5.4;return[cx+Math.cos(t)*r2,cy2-Math.sin(t)*r2]})],lw,col);break}
   case"&":poly([.95,0],[.25,.55],[.2,.75],[.35,.9],[.55,.8],[.48,.62],[.12,.35],[.1,.12],[.3,0],[.58,.06],[.88,.38]);break;
   case"$":poly([.85,.75],[.55,.85],[.2,.75],[.22,.55],[.5,.45],[.8,.35],[.8,.12],[.5,.02],[.15,.12]);poly([.5,1.02],[.5,-.12]);break;
   case"^":poly([.1,.6],[.5,.95],[.9,.6]);break;
   case"_":poly([0,-.1],[1,-.11]);break;
   case"|":poly([.5,1],[.5,-.15]);break;
   case"~":poly([0,.36],[.25,.48],[.5,.38],[.75,.3],[1,.42]);break;
   case"x":{const top=y-sz*.46,bx0=x+sz*.07,bx1=x+w-sz*.05;stroke([[bx0,top+j()],[(bx0+bx1)/2+j(),y-sz*.23],[bx1,y+j()]],lw,col);stroke([[bx1-sz*.02,top+j()],[(bx0+bx1)/2+j(),y-sz*.23],[bx0+sz*.02,y+j()]],lw,col);break}
   case"Σ":{const t=y-sz*.78,b=y+sz*.05;L(x1,t,x0,t);L(x0,t,x0+w*.45,(t+b)/2);L(x0+w*.45,(t+b)/2,x0,b);L(x0,b,x1,b);break}
   case"Π":{const t=y-sz*.75;L(x0-sz*.03,t,x1+sz*.03,t);L(x0+sz*.06,t,x0+sz*.06,y);L(x1-sz*.06,t,x1-sz*.06,y);break}
   case"≡":for(const d of[-.14,0,.14])L(x0,cy+d*sz,x1,cy+d*sz);break;
   case"⊕":{const r=(x1-x0)/2,cx=x+w/2;stroke(Array.from({length:21},(_,i)=>{const t=i/20*Math.PI*2+.3;return[cx+Math.cos(t)*r,cy+Math.sin(t)*r]}),lw,col);L(cx-r,cy,cx+r,cy);L(cx,cy-r,cx,cy+r);break}
   case"∴":g.fillStyle=rgba(col,.9);for(const[dx,dy]of[[.5,-.2],[.2,.12],[.8,.12]]){g.beginPath();g.arc(x+w*dx,cy+dy*sz,sz*.045,0,7);g.fill()}break;
   case"°":g.strokeStyle=rgba(col,.9);g.lineWidth=lw*.8;g.beginPath();g.arc(x+w/2,y-sz*.62,sz*.08,0,7);g.stroke();break;
   case"√":L(x0,cy,x0+w*.3,y);L(x0+w*.3,y,x1,y-sz*.75);break;
  }
  return w;
}
// draw one glyph; returns advance
function glyph(ch,x,y,sz,col,bold,alpha){
  const m=P.m;
  if(handDrawn(ch)&&SYMW[ch]!=null){symbol(ch,x,y+N()*sz*.03*m,sz,col,bold);return adv(ch,sz)}
  const w=adv(ch,sz),fs=fontsFor(ch,MK);
  let fam,scale=1,spacing=.95,isMarkerFont=false,sw=.022;
  if(fs){const f=fs.list.length>1?fs.list[Math.floor(R()*fs.list.length)]:fs.list[0];fam=f.family;scale=f.scale;spacing=f.spacing;sw=f.stroke;isMarkerFont=fs.marker}
  else fam=baseFam(ch);
  g.save();g.translate(x,y+N()*sz*.045*m);g.rotate(N()*.06*m);const sc=(P.grow||1)*(1+N()*.045*m);g.scale(sc,sc*(1+N()*.03*m));
  const px=sz*fsz(fam)*scale;g.font=`${px}px "${fam}"`;
  const rw=rawW(fam,ch,scale)*sz,dx=(w-rw*spacing)/2-rw*(1-spacing)/2; // centre this variant inside the average advance
  g.fillStyle=rgba(col,alpha);g.fillText(ch,dx,0);
  g.strokeStyle=rgba(col,alpha*.95);g.lineJoin="round";g.lineWidth=sz*sw+bold+(MK&&!isMarkerFont?sz*.045:0);g.strokeText(ch,dx,0);
  g.restore();return w*sc;
}
// write a run of text with drift; opts {col,bold,sc,drift}
function write(s,x,y,sz,o){
  const m=P.m,alpha=.9+R()*.1,mk0=MK;MK=!!o.mk||MK;
  s=s.replace(/(^|[\s(\[{])"/g,"$1“").replace(/"/g,"”").replace(/(^|[\s(\[{])'/g,"$1‘").replace(/'/g,"’");
  const chars=o.sc?scChars(s,sz):[...s].map(c=>[c,sz]);
  for(const[c,z]of chars){
    if(c===" "){x+=adv(" ",z)*(1+N()*.3*m);continue}
    x+=glyph(c,x,y+(o.drift?o.drift(x):0),z,o.col,o.bold||0,alpha)+N()*z*.03*m;
  }
  MK=mk0;return x;
}
function scribble(x1,x2,y,sz,col){ // crossed-out word
  const h=sz*.55,n=Math.max(5,Math.round((x2-x1)/(sz*.22))),pts=[];
  for(let i=0;i<=n;i++)pts.push([x1+(x2-x1)*i/n+N()*sz*.05,y-sz*.32+(i%2?-h/2:h/2)*(.7+R()*.4)]);
  stroke(pts,sz*.07,col,.9);stroke(pts.map(([a,b])=>[a+N()*sz*.08,b+N()*sz*.1]),sz*.05,col,.85);
}

/* ---------- rich text: plain + inline $math$ ---------- */
let MB=0;
const richParts=s=>s.replace(/==/g,"").split(/(\$[^$]+\$)/).filter(Boolean);
const isMath=p=>p.length>2&&p[0]==="$"&&p[p.length-1]==="$";
function richW(s,sz,sc){return richParts(s).reduce((a,p)=>a+(isMath(p)?box(parseTex(p.slice(1,-1)),sz,[0,0,0]).w:runW(p,sz,sc)),0)}
function writeRich(s,x,y,sz,o){
  for(const p of richParts(s)){
    if(isMath(p)){const b=box(parseTex(p.slice(1,-1)),sz,o.col);MB=o.bold||0;const mk0=MK;MK=!!o.mk;b.draw(x,y+(o.drift?o.drift(x):0));MK=mk0;MB=0;x+=b.w}
    else x=write(p,x,y,sz,o);
  }
  return x;
}
/* ---------- math (LaTeX subset) ---------- */
const TEXSYM={sum:"Σ",prod:"Π",bmod:" mod ",mod:" mod ",equiv:"≡",oplus:"⊕",xor:"⊕",gcd:"gcd",neg:"¬",cup:"∪",cap:"∩",in:"∈",times:"×",cdot:"·",approx:"≈",infty:"∞",to:"→",rightarrow:"→",Rightarrow:"→",leq:"≤",le:"≤",geq:"≥",ge:"≥",neq:"≠",ne:"≠",pm:"±",div:"÷",therefore:"∴",circ:"°",degree:"°",
 alpha:"α",beta:"β",gamma:"γ",delta:"δ",Delta:"Δ",theta:"θ",lambda:"λ",mu:"μ",pi:"π",sigma:"σ",Sigma:"Σ",omega:"ω",Omega:"Ω",phi:"φ",epsilon:"ε",rho:"ρ",tau:"τ",eta:"η",
 "%":"%",",":" ",";":" ",":":" ","!":"",quad:"  ",qquad:"    ",ldots:"...",dots:"...",cdots:"...",lt:"<",gt:">",log:"log",ln:"ln",sin:"sin",cos:"cos",tan:"tan",max:"max",min:"min",lim:"lim"};
function parseTex(s){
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
const OPS=new Set(["=","+","−","×","<",">","≈","→","≤","≥","≠","±","÷"]);
// layout boxes: {w,a,d,draw(x,y)}
function box(nodes,sz,col){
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
function splitEq(tex){ // split at first top-level '='
  let depth=0;for(let i=0;i<tex.length;i++){const c=tex[i];if(c==="{")depth++;else if(c==="}")depth--;else if(c==="="&&depth===0)return[tex.slice(0,i).trim(),tex.slice(i).trim()]}
  return[null,tex.trim()];
}

/* ---------- parse document ---------- */
function parseDoc(text){
  const lines=text.replace(/\r/g,"").split("\n"),out=[];let fig=0;
  const clean=s=>s.replace(/\*\*/g,"").replace(/(^|\s)\*(\S[^*]*)\*/g,"$1$2").replace(/`/g,"").replace(/\[([^\]]+)\]\([^)]*\)/g,"$1").replace(/[“”]/g,'"').replace(/[‘’]/g,"'").replace(/–|—/g,"-");
  for(let i=0;i<lines.length;i++){
    const raw=lines[i],t=raw.trim();let m;
    if(!t){out.push({t:"gap"});continue}
    if(m=t.match(/^TITLE:\s*(.*)$/i)){out.push({t:"title",text:clean(m[1])});continue}
    if(/^(---+|\*\*\*+|___+)$/.test(t)){out.push({t:"page"});continue}
    if(m=t.match(/^\[\[\s*(?:figure|fig|diagram|image)\s*:?\s*(.*?)\]\]$/i)){out.push({t:"fig",id:fig++,desc:m[1]});continue}
    if(m=t.match(/^(#{1,6})\s+(.*)$/)){const l=m[1].length;out.push({t:l===1?"h1":l===2?"h2":"h3",text:clean(m[2])});continue}
    if(t.startsWith("$$")){
      let body=t.slice(2);
      if(body.trim().endsWith("$$"))body=body.trim().slice(0,-2);
      else{while(++i<lines.length&&!lines[i].includes("$$"))body+=" "+lines[i];if(i<lines.length)body+=" "+lines[i].replace(/\$\$.*/,"")}
      for(const part of body.split(/\\\\/))if(part.trim())out.push({t:"eq",tex:part.replace(/&/g,"").trim()});
      continue;
    }
    if(t.startsWith("```")){const lang=t.slice(3).trim().toLowerCase();const code=[];while(++i<lines.length&&!lines[i].trim().startsWith("```"))code.push(lines[i].replace(/\t/g,"    ").replace(/\s+$/,""));
      if(/^(graph|chart|plot)$/.test(lang))out.push({t:"graph",lines:code});
      else if(/^(flow|flowchart|diagram|mermaid)$/.test(lang))out.push({t:"flow",lines:code});
      else out.push({t:"code",lines:code});continue}
    if(t.startsWith("|")){
      const rows=[];
      while(i<lines.length&&lines[i].trim().startsWith("|")){
        const r=lines[i].trim().replace(/^\||\|$/g,"").split("|").map(c=>clean(c.trim()));
        if(!r.every(c=>/^:?-{2,}:?$/.test(c)||c===""))rows.push(r);i++;
      }
      i--;out.push({t:"table",rows});continue;
    }
    if(m=t.match(/^[-*•+]\s+(.*)$/)){out.push({t:"p",bullet:true,text:clean(m[1])});continue}
    out.push({t:"p",text:clean(t)});
  }
  return out;
}

/* ---------- layout + draw ---------- */
// geometry
/* ---------- page layout (from the active profile) ---------- */
const DEFAULT_LAYOUT={
  nameBlock:{position:"top-right",size:.88},
  title:{align:"center",case:"smallcaps",color:"head",size:1.12,underline:"none",marker:true},
  h1:{align:"left",case:"smallcaps",color:"head",size:1.15,underline:"none",marker:true,indent:-.35,spaceBefore:.55},
  h2:{align:"left",case:"as-is",color:"body",size:1.02,underline:"none",marker:true,indent:-.4,spaceBefore:.4},
  h3:{align:"left",case:"as-is",color:"head",size:1.02,underline:"none",marker:true,indent:-.3,spaceBefore:.3},
  bullets:{style:"margin-dot"},
  body:{lineHeight:1.3,wordGap:1.25},
  equations:{align:"center"},
  tables:{header:"head"}
};
let LAYOUT=JSON.parse(JSON.stringify(DEFAULT_LAYOUT));
function mergeLayout(l){const out=JSON.parse(JSON.stringify(DEFAULT_LAYOUT));for(const k in l||{})if(out[k]&&typeof l[k]==="object")Object.assign(out[k],l[k]);return out}
function geom(){
  const S=+val("size"),LH=Math.round(S*(+LAYOUT.body.lineHeight||1.3));
  return{S,LH,ML:150,TL:185,TR:W-120,TOP:150,BOT:H-130};
}
function tokens(text){return text.match(/~~[^~]+~~|[^\s$]*\$[^$]+\$[^\s$]*|\S+/g)||[]}
function tokW(tk,sz){
  if(tk.rich)return richW(tk.s,sz);
  if(tk.strike)return runW(tk.s,sz,false);
  if(tk.wrong)return runW(tk.wrong,sz)+adv(" ",sz)+runW(tk.s,sz);
  return runW(tk.s,sz,false);
}
function render(rs=1){
  const G=geom(),{S,LH,TL,TR,TOP,BOT}=G;
  P={m:+val("mess"),S,LH};
  const body=[...INKS[val("bodyInk")]],head=[...INKS[val("headInk")]],markerOn=val("marker")==="1";
  const baseM=P.m,tired=val("tired"),penAt=val("penChange")?3+((hash(CFG.text||"")^seed)%3):1e9;
  const BW=S*.012,MKH=markerOn; // headings use the marker-weight fonts when "Marker" is on
  const doc=parseDoc(CFG.text||"");
  const pages=[];let cv,y;
  let curSig="";const sigs=[];
  const newPage=()=>{cv=document.createElement("canvas");cv.width=Math.round(W*rs);cv.height=Math.round(H*rs);g=cv.getContext("2d");g.setTransform(rs,0,0,rs,0,0);pages.push(cv);sigs.push(curSig+(SALT[pages.length-1]?"~"+SALT[pages.length-1]:""));y=TOP;
    const p=pages.length-1;
    if(tired){P.m=baseM*(1+Math.min(p,6)*.07);P.grow=1+Math.min(p,6)*.007}
    if(p===penAt){for(let i=0;i<3;i++){body[i]=Math.max(0,Math.min(255,body[i]+(i===2?22:6)));head[i]=Math.max(0,Math.min(255,head[i]+(i===2?-12:8)))}} // switched to another pen
  };
  newPage();
  // name block
  const nb=val("nameblock").split("\n").map(s=>s.trim()).filter(Boolean);
  const NB=LAYOUT.nameBlock;
  if(nb.length&&NB.position!=="none"){reseed("nb"+nb.join()+(SALT[0]||""));const ns=S*(+NB.size||.88),mw=Math.max(...nb.map(s=>runW(s,ns)));let ny=TOP-10;
    const nx=NB.position==="top-left"?TL:NB.position==="top-center"?(W-mw)/2:W-110-mw;
    for(const s of nb){const lx=NB.position==="top-center"?(W-runW(s,ns))/2:nx;write(s,lx+N()*6,ny+ns*.7,ns,{col:body});ny+=LH*.95}y=Math.max(y,ny+LH*.2)}
  const need=h=>{if(y+h>BOT){newPage()}};
  const headLines=(s,sz,sc)=>{const max=TR-TL,out=[];let line="";for(const wd of tokens(s)){const tt=line?line+" "+wd:wd;if(line&&richW(tt,sz,sc)*1.1>max){out.push(line);line=wd}else line=tt}out.push(line);return out};
  let prev=null,eqGroup=[];
  const caseOf=(s,c)=>c==="upper"?s.split(/(\$[^$]+\$)/).map(p=>p.startsWith("$")?p:p.toUpperCase()).join(""):c==="lower"?s.split(/(\$[^$]+\$)/).map(p=>p.startsWith("$")?p:p.toLowerCase()).join(""):s;
  const heading=(text,st,firstH,nextH,boldK)=>{ // draws a (possibly wrapped) heading in the given style
    const sz=S*(+st.size||1),sc=st.case==="smallcaps",col=st.color==="body"?body:head,mk=MKH&&st.marker!==false;
    headLines(caseOf(text,st.case),sz,sc).forEach((ln,k)=>{
      if(k)need(LH*nextH);
      const w=richW(ln,sz,sc),x0=st.align==="center"?(W-w)/2:st.align==="right"?TR-w:(k?TL:TL+S*(+st.indent||0));
      const base=y+LH*.86,drift=lineDrift(),xs=x0+N()*S*(st.align==="center"?.3:.15);
      const xe=writeRich(ln,xs,base,sz,{col,bold:BW*boldK,sc,mk,drift});
      if(st.underline&&st.underline!=="none"){const uy=base+S*.2;handLine(xs,uy+drift(xs),xe,uy+drift(xe)+N()*2,S*(mk?.06:.04),col,.5);if(st.underline==="double")handLine(xs,uy+S*.17+drift(xs),xe,uy+S*.17+drift(xe)+N()*2,S*(mk?.05:.035),col,.5)}
      y+=LH*(k?nextH:firstH)+(st.underline==="double"?S*.15:0);
    });
  };
  const lineDrift=()=>{const sl=N()*.007*P.m,wv=N()*S*.06*P.m,ph=R()*6;return x=>sl*(x-TL)+wv*Math.sin(x/250+ph)};
  const flushEq=()=>{
    if(!eqGroup.length)return;
    curSig="EQ"+JSON.stringify(eqGroup)+"@"+Math.round(y);sigs[sigs.length-1]+="\n"+curSig;
    const rows=eqGroup.map(e=>{const[l,r]=splitEq(e.tex);return{L:l?box(parseTex(l),S,body):null,Rb:box(parseTex(r),S,body)}});
    const lw=Math.max(0,...rows.map(r=>r.L?r.L.w+S*.42:0)),rw=Math.max(...rows.map(r=>r.Rb.w)),tw=TR-TL;
    let eqx=LAYOUT.equations.align==="left"?TL+S*1.2+lw:TL+Math.max(S,(tw-(lw+rw))/2)+lw;
    if(eqx+rw>TR)eqx=Math.max(TL+lw,TR-rw);
    y+=LH*.25;
    for(const r of rows){
      const a=Math.max(r.Rb.a,r.L?r.L.a:0),d=Math.max(r.Rb.d,r.L?r.L.d:0),h=Math.max(LH*1.05,a+d+S*.55);
      need(h);
      const base=y+(h-(a+d))/2+a,ox=N()*S*.15*P.m;
      if(r.L)r.L.draw(eqx-S*.42-r.L.w+ox,base);
      r.Rb.draw(eqx+ox,base);y+=h;
    }
    y+=LH*.25;eqGroup=[];
  };
  for(const b of doc){
    if(b.t!=="eq")flushEq();
    reseed(JSON.stringify(b)+pages.length+(SALT[pages.length-1]||""));
    curSig=JSON.stringify(b)+"@"+Math.round(y)+(b.t==="fig"?"#"+(FIGS[b.id]?"i"+figKey(FIGS[b.id])+(FIGS[b.id]._v||""):"none")+"/"+(FIGSIZE[b.id]??75)+(FIGMODE[b.id]?.mode||""):"");sigs[sigs.length-1]+="\n"+curSig;
    if(b.t==="gap"){if(prev==="title"||!prev)continue;if(prev!=="gap")y+=LH*.45;prev="gap";continue}
    if(b.t==="page"){newPage();prev="page";continue}
    if(b.t==="title"){need(LH*1.2);heading(b.text,LAYOUT.title,1.15,1.1,.8);prev="title";continue}
    if(prev==="title")y+=LH*.6;
    if(b.t==="h1"){
      if(y>TOP+LH)y+=LH*(+LAYOUT.h1.spaceBefore||0);need(LH*2.4);heading(b.text,LAYOUT.h1,1.3,1.1,1);prev="h1";continue}
    if(b.t==="h2"){
      if(prev!=="h1"&&y>TOP+LH)y+=LH*(+LAYOUT.h2.spaceBefore||0);need(LH*2.2);heading(b.text,LAYOUT.h2,1.2,1.05,.9);prev="h2";continue}
    if(b.t==="h3"){
      if(prev==="p"||prev==="table"||prev==="eq"||prev==="code")y+=LH*(+LAYOUT.h3.spaceBefore||0);need(LH*2);heading(b.text,LAYOUT.h3,1.15,1.05,.6);prev="h3";continue}
    if(b.t==="eq"){eqGroup.push(b);prev="eq";continue}
    if(b.t==="p"){
      let hlOn=false;
      const toks=tokens(b.text).map(s0=>{
        let s=s0,hl=hlOn;
        if(s.startsWith("==")){s=s.slice(2);hl=true;hlOn=true}
        if(s.endsWith("==")||/==[.,;:!?)]*$/.test(s)){s=s.replace(/==([.,;:!?)]*)$/,"$1");hlOn=false}
        const tk=mk(s);tk.hl=hl;return tk});
      function mk(s){
        if(/\$[^$]+\$/.test(s))return{rich:true,s};
        if(s.startsWith("~~"))return{strike:true,s:s.slice(2,-2)};
        const tk={s};const lvl=+val("mistakes");
        if(lvl&&/^[a-zA-Z]{5,}[.,]?$/.test(s)&&R()<.012*lvl){const w=s.replace(/[.,]$/,"");const cut=2+Math.floor(R()*(w.length-3));
          tk.wrong=R()<.5?w.slice(0,cut):w.slice(0,cut)+w[cut+1]+w[cut]}
        return tk}
      const bst=LAYOUT.bullets.style,bInd=b.bullet&&bst!=="margin-dot"?S*1.15:0;
      const sp=adv(" ",S)*(+LAYOUT.body.wordGap||1.25),maxW=TR-TL-bInd;
      const lines=[];let cur=[],cw=0;
      for(const tk of toks){const w=tokW(tk,S);if(cur.length&&cw+sp+w>maxW){lines.push({toks:cur,w:cw});cur=[];cw=0}cur.push(tk);cw+=(cur.length>1?sp:0)+w}
      if(cur.length)lines.push({toks:cur,w:cw,last:true});
      if(prev==="h2"||prev==="h3")y+=LH*.05;
      lines.forEach((L,li)=>{
        let mA=0,mD=0;for(const tk of L.toks)if(tk.rich)for(const p of richParts(tk.s))if(isMath(p)){const bx=box(parseTex(p.slice(1,-1)),S,body);mA=Math.max(mA,bx.a);mD=Math.max(mD,bx.d)}
        const exT=Math.max(0,mA-S*.85),exB=Math.max(0,mD-S*.3);
        need(LH+exT+exB);y+=exT;const base=y+LH*.8,drift=lineDrift();
        let gap=sp;
        if(val("justify")&&!L.last&&L.toks.length>1){const ex=(maxW-L.w)/(L.toks.length-1);if(ex<sp*2.2)gap=sp+ex}
        if(b.bullet&&li===0){const by=base-S*.3+drift(TL);
          if(bst==="margin-dot"||bst==="dot"){g.fillStyle=rgba(body,.92);g.beginPath();g.arc((bst==="dot"?TL+S*.35:TL-S*1.25)+N()*3,by,S*.085,0,7);g.fill()}
          else if(bst==="dash")handLine(TL+S*.1,by,TL+S*.65,by+N()*1.5,S*.05,body,.2);
          else if(bst==="arrow")symbol("→",TL-S*.05,base+drift(TL),S*.95,body,0);
          else if(bst==="star")symbol("*",TL+S*.05,base+S*.18+drift(TL),S*1.1,body,0);}
        let x=TL+bInd+N()*S*.12*P.m;
        let hlStart=null;
        const hlEnd=(xe)=>{if(hlStart==null)return;const y0=base-S*.72,y1=base+S*.18,j=()=>N()*S*.06;
          g.save();g.globalCompositeOperation="destination-over";g.fillStyle=HL;g.beginPath();
          g.moveTo(hlStart-S*.12+j(),y0+drift(hlStart)+j());g.lineTo(xe+S*.12+j(),y0+drift(xe)+j());g.lineTo(xe+S*.1+j(),y1+drift(xe)+j());g.lineTo(hlStart-S*.1+j(),y1+drift(hlStart)+j());g.closePath();g.fill();g.restore();hlStart=null};
        L.toks.forEach((tk,k)=>{
          if(k)x+=gap*(1+N()*.18*P.m);
          if(tk.hl&&hlStart==null)hlStart=x;
          if(!tk.hl&&hlStart!=null)hlEnd(x-gap);
          const fin=()=>{if(tk.hl&&(k===L.toks.length-1))hlEnd(x)};
          try{drawTok()}finally{fin()}
          function drawTok(){
          if(tk.rich){x=writeRich(tk.s,x,base,S,{col:body,drift});return}
          if(tk.strike){const x0=x;x=write(tk.s,x,base,S,{col:body,drift});scribble(x0,x,base+drift(x0),S,body);return}
          if(tk.wrong){const x0=x;x=write(tk.wrong,x,base,S,{col:body,drift});scribble(x0-3,x+3,base+drift(x0),S,body);x+=adv(" ",S)}
          x=write(tk.s,x,base,S,{col:body,drift});
          }
        });
        y+=LH+exB;
      });
      y+=LH*.12;prev="p";continue;
    }
    if(b.t==="table"){
      const rows=b.rows,nc=Math.max(...rows.map(r=>r.length)),pad=S*.4;let tsz=S*.95;
      rows.forEach(r=>{while(r.length<nc)r.push("")});
      const tw=TR-TL+S*.6;
      const colMin=z=>[...Array(nc)].map((_,c)=>Math.max(...rows.map(r=>Math.max(0,...tokens(r[c]).map(k=>richW(k,z)))))+pad*2);
      let mins=colMin(tsz),sm=mins.reduce((a,b)=>a+b,0);
      if(sm>tw){tsz=Math.max(S*.62,tsz*tw/sm);mins=colMin(tsz);sm=mins.reduce((a,b)=>a+b,0)}
      const nat=[...Array(nc)].map((_,c)=>Math.max(mins[c],...rows.map(r=>richW(r[c],tsz)+pad*2)));
      const sn=nat.reduce((a,b)=>a+b,0);let cw;
      if(sn<=tw)cw=nat.map(w=>w+(tw-sn)*w/sn);
      else{cw=Array(nc).fill(0);let rem=tw,open=[...Array(nc).keys()];
        while(open.length){const share=rem/open.length,fit=open.filter(c=>nat[c]<=share);
          if(!fit.length){const mo=open.reduce((a,c)=>a+mins[c],0),ex=Math.max(0,rem-mo),so=open.reduce((a,c)=>a+nat[c]-mins[c],0)||1;open.forEach(c=>{cw[c]=mins[c]+ex*(nat[c]-mins[c])/so});break}
          fit.forEach(c=>{cw[c]=nat[c];rem-=nat[c]});open=open.filter(c=>!fit.includes(c))}
        const s2=cw.reduce((a,b)=>a+b,0);if(s2<tw){const k=(tw-s2)/nc;cw=cw.map(w=>w+k)}}
      const wrap=(s,w)=>{const out=[];let line="";for(const wd of tokens(s)){const t=line?line+" "+wd:wd;if(line&&richW(t,tsz)>w-pad*2){out.push(line);line=wd}else line=t}out.push(line);return out};
      const rl=rows.map(r=>r.map((c,ci)=>wrap(c,cw[ci])));
      const rh=rl.map(r=>Math.max(...r.map(l=>l.length))*LH*.92+LH*.2);
      const x0=TL-S*.45;y+=LH*.35;
      let ri=0;
      while(ri<rows.length){
        need(rh[ri]+(ri===0&&rows.length>1?rh[1]:0)+LH*.2);
        const top=y,drawn=[];
        while(ri<rows.length&&(!drawn.length||y+rh[ri]<=BOT)){drawn.push(ri);
          const rowTop=y;let cx=x0;
          rl[ri].forEach((cell,ci)=>{
            cell.forEach((ln,k)=>{const lw=richW(ln,tsz),bx=ci===0||cell.length>1?cx+pad:cx+(cw[ci]-lw)/2;
              writeRich(ln,bx+N()*S*.1,rowTop+LH*(.78+k*.92)+S*.05,tsz,{col:ri===0?(LAYOUT.tables.header==="body"?body:head):body,bold:ri===0?BW*.5:0})});
            cx+=cw[ci]});
          y+=rh[ri];ri++;
          if(drawn.length===1&&drawn[0]===0||val("rowLines")&&ri<rows.length&&y+rh[ri]<=BOT)handLine(x0,y,x0+tw,y+N()*2,S*.045,body,.6);
        }
        const bot=y;const lw=S*.05;
        handLine(x0,top,x0+tw,top+N()*2,lw,body);handLine(x0,bot,x0+tw,bot+N()*2,lw,body);
        let cx=x0;for(let c=0;c<=nc;c++){handLine(cx+N()*2,top,cx+N()*2,bot,lw,body,.7);cx+=cw[c]||0}
        if(ri<rows.length)newPage();
      }
      y+=LH*.45;prev="table";continue;
    }
    if(b.t==="code"){
      y+=LH*.15;const cs=S*.95,ind=adv(" ",cs)*.62;
      for(const ln of b.lines){
        if(!ln.trim()){y+=LH*.5;continue}
        need(LH);const lead=ln.length-ln.trimStart().length,drift=lineDrift();
        write(ln.trim(),TL+S*.25+lead*ind+N()*S*.08,y+LH*.8,cs,{col:body,drift});y+=LH;
      }
      y+=LH*.25;prev="code";continue;
    }
    if(b.t==="graph"){
      const Gd=parseGraph(b.lines);if(!Gd.rows.length){prev="graph";continue}
      const gw=(TR-TL)*.78,gh=gw*.62,cap=Gd.title?LH*1.1:0;
      need(gh+cap+LH*.6);y+=LH*.3;drawGraph(Gd,TL+(TR-TL-gw)/2,y,gw,gh,S,body);y+=gh;
      if(Gd.title){const ts=S*.9,tw=runW(Gd.title,ts),tx=TL+(TR-TL-tw)/2;write(Gd.title,tx,y+LH*.55,ts,{col:body});handLine(tx,y+LH*.75,tx+tw,y+LH*.75+N()*2,S*.035,body,.4);y+=cap}
      y+=LH*.4;prev="graph";continue;
    }
    if(b.t==="flow"){
      const F=parseFlow(b.lines);if(!F.nodes.length){prev="flow";continue}
      const d=drawFlow(F,TL,0,TR-TL,S,body,true);
      need(d.h+LH*.6);y+=LH*.3;drawFlow(F,TL,y,TR-TL,S,body,false);y+=d.h+LH*.4;prev="flow";continue;
    }
    if(b.t==="fig"){
      const im=FIGS[b.id];
      if(!im){need(LH*3);g.setLineDash([14,10]);g.strokeStyle="rgba(120,130,150,.7)";g.lineWidth=3;g.strokeRect(TL,y+LH*.2,TR-TL,LH*2.4);g.setLineDash([]);
        g.font=`${S*.6}px sans-serif`;g.fillStyle="rgba(120,130,150,.9)";g.fillText(`Figure ${b.id+1}: ${b.desc||""} (upload your drawing on the left)`.slice(0,90),TL+S*.5,y+LH*1.6);y+=LH*3;prev="fig";continue}
      const ink=(FIGMODE[b.id]?.mode||"ink")==="ink"?tint(im,body):im;
      const pct=(FIGSIZE[b.id]??75)/100;
      let fw=(TR-TL)*pct,fh=fw*im.height/im.width;const maxH=BOT-TOP-LH;
      if(fh>maxH){fh=maxH;fw=fh*im.width/im.height}
      const room=BOT-y-LH*.6;
      if(fh>room&&val("figFit")&&room/fh>=.6){fw*=room/fh;fh=room} // squeeze into the space left, like a student would
      need(fh+LH*.6);g.save();g.translate(TL+(TR-TL-fw)/2+fw/2,y+LH*.3+fh/2);g.rotate(N()*.006);g.drawImage(ink,-fw/2,-fh/2,fw,fh);g.restore();
      y+=fh+LH*.6;prev="fig";continue;
    }
  }
  flushEq();
  pages.sig=sigs;
  return pages;
}

/* ---------- figures ---------- */
const FIGS={},FIGSIZE={},FIGMODE={},FIGORIG={};let SALT={};
let figKeyN=0;const figKey=im=>im._k||(im._k=++figKeyN); // identifies an image, so cached pages never show an old one
const figDescs=text=>parseDoc(text).filter(b=>b.t==="fig").map(b=>b.desc);
const similarDesc=(a,b)=>{a=a.toLowerCase();b=b.toLowerCase();return Math.min(a.length,b.length)>2&&(a.startsWith(b)||b.startsWith(a))};
// Which old figure slot each new slot continues, after the text changed. Returns [oldIndex or -1, ...]
function matchFigs(oldText,newText){
  const A=figDescs(oldText),B=figDescs(newText),map=B.map(()=>-1),used=new Set();
  const pair=(a,b)=>{map[b]=a;used.add(a)};
  // figures before and after the edited lines keep their images, even when descriptions repeat
  const la=oldText.replace(/\r/g,"").split("\n"),lb=newText.replace(/\r/g,"").split("\n"),mn=Math.min(la.length,lb.length);
  let p=0;while(p<mn&&la[p]===lb[p])p++;
  let s=0;while(s<mn-p&&la[la.length-1-s]===lb[lb.length-1-s])s++;
  const upTo=(l,n)=>figDescs(l.slice(0,n).join("\n")).length;
  const a0=Math.min(upTo(la,p),A.length,B.length);
  for(let i=0;i<a0;i++)pair(i,i);
  let a1=A.length,b1=B.length;
  const tail=Math.min(A.length-upTo(la,la.length-s),B.length-upTo(lb,lb.length-s));
  for(let i=0;i<tail&&a1>a0&&b1>a0&&A[a1-1]===B[b1-1];i++)pair(--a1,--b1);
  // edited part: same description in the same order (longest common subsequence)
  const n=a1-a0,m=b1-a0,L=Array.from({length:n+1},()=>new Array(m+1).fill(0));
  for(let i=n-1;i>=0;i--)for(let j=m-1;j>=0;j--)L[i][j]=A[a0+i]===B[a0+j]?L[i+1][j+1]+1:Math.max(L[i+1][j],L[i][j+1]);
  for(let i=0,j=0;i<n&&j<m;){if(A[a0+i]===B[a0+j]){pair(a0+i,a0+j);i++;j++}else if(L[i+1][j]>=L[i][j+1])i++;else j++}
  const freeA=()=>A.map((_,i)=>i).filter(i=>!used.has(i)),freeB=()=>B.map((_,i)=>i).filter(i=>map[i]<0);
  const claim=same=>{for(const b of freeB()){const a=freeA().find(a=>same(A[a],B[b]));if(a!=null)pair(a,b)}};
  claim((x,y)=>x===y);claim(similarDesc); // moved, or description extended
  const fa=freeA(),fb=freeB();if(A.length===B.length)fa.forEach((a,i)=>pair(a,fb[i])); // description reworded
  return map;
}
// photo of a drawing -> ink. mode: "ink" (pen-coloured mask), "color" (keep the drawing's own colours), "photo" (as is)
// str 0.5-1.5: how much faint detail is kept as ink (higher keeps lighter strokes, but also more shadow)
function processFigure(img,mode="ink",str=1){
  const iw=img.naturalWidth||img.width,ih=img.naturalHeight||img.height;
  const MAXW=1400,s=Math.min(1,MAXW/iw),w=Math.round(iw*s),h=Math.round(ih*s);
  const c=document.createElement("canvas");c.width=w;c.height=h;const x=c.getContext("2d");x.drawImage(img,0,0,w,h);
  if(mode==="photo"){c._v="p";return c}
  const bg=document.createElement("canvas");bg.width=w;bg.height=h;const bx=bg.getContext("2d");bx.filter="blur(25px)";bx.drawImage(c,0,0);
  const d=x.getImageData(0,0,w,h),b=bx.getImageData(0,0,w,h).data,p=d.data,t=14+(1-str)*12;
  let minx=w,miny=h,maxx=0,maxy=0;
  for(let i=0;i<p.length;i+=4){const l=.3*p[i]+.59*p[i+1]+.11*p[i+2],lb=.3*b[i]+.59*b[i+1]+.11*b[i+2];
    const a=Math.max(0,Math.min(1,(lb-l-t)/45));
    if(mode==="color"){const k=.75;p[i]=Math.max(0,p[i]*k-8);p[i+1]=Math.max(0,p[i+1]*k-8);p[i+2]=Math.max(0,p[i+2]*k-8)}else p[i]=p[i+1]=p[i+2]=0;
    p[i+3]=a*255;
    if(a>.4){const k=i/4,px=k%w,py=(k/w)|0;if(px<minx)minx=px;if(px>maxx)maxx=px;if(py<miny)miny=py;if(py>maxy)maxy=py}}
  x.putImageData(d,0,0);c._v=mode[0]+str;
  if(maxx<=minx)return c;
  const m=12,o=document.createElement("canvas");o.width=maxx-minx+2*m;o.height=maxy-miny+2*m;o.getContext("2d").drawImage(c,minx-m,miny-m,o.width,o.height,0,0,o.width,o.height);o._v=c._v;return o;
}
function tint(mask,col){const c=document.createElement("canvas");c.width=mask.width;c.height=mask.height;const x=c.getContext("2d");x.drawImage(mask,0,0);x.globalCompositeOperation="source-in";x.fillStyle=rgba(col,.92);x.fillRect(0,0,c.width,c.height);return c}

/* ---------- paper + scan finish ---------- */
// noise textures are generated once and reused (they were the slowest part of each page)
const NOISE=new Map();
function lowNoise(w,h,cells,rnd,alpha){
  const key=cells+"|"+(alpha?1:0),pool=NOISE.get(key)||[];
  if(pool.length<3){const c=document.createElement("canvas");c.width=cells;c.height=Math.round(cells*h/w);const x=c.getContext("2d"),d=x.createImageData(c.width,c.height);
    const r=mulberry(cells*7919+pool.length*104729+(alpha?13:0));
    for(let i=0;i<d.data.length;i+=4){const v=r()*255;if(alpha){d.data[i]=d.data[i+1]=d.data[i+2]=0;d.data[i+3]=v}else{d.data[i]=d.data[i+1]=d.data[i+2]=v;d.data[i+3]=255}}
    x.putImageData(d,0,0);pool.push(c);NOISE.set(key,pool);return c}
  return pool[Math.floor(rnd()*pool.length)];
}
// scan looks: paper colour, edge (vignette) colour, grain, blotch, show-through, ink rotation, final filter
const LOOKS={
  clean:{paper:"#fbfbf9",edge:"rgba(240,240,238,1)",grain:.035,blot:.025,bleed:.028,lift:8,filter:""},
  warm:{paper:"#f4eedd",edge:"rgba(218,208,184,1)",grain:.07,blot:.06,bleed:.045,lift:0,filter:"sepia(.12) saturate(1.05)",inkWarm:true},
  photo:{paper:"#ebe8e1",edge:"rgba(165,160,150,1)",grain:.09,blot:.10,bleed:.05,lift:0,filter:""},
  magic:{paper:"#ffffff",edge:"rgba(246,246,246,1)",grain:.02,blot:.015,bleed:.02,lift:14,filter:"contrast(1.22) saturate(1.45) brightness(1.03)"},
  gray:{paper:"#f3f3f3",edge:"rgba(222,222,222,1)",grain:.06,blot:.04,bleed:.035,lift:0,filter:"grayscale(1) contrast(1.15)",toner:true},
  bw:{paper:"#ffffff",edge:"rgba(236,236,236,1)",grain:.05,blot:.03,bleed:.03,lift:0,filter:"grayscale(1) contrast(2.1) brightness(1.12)"},
  none:null
};
// sc = output scale: ~0.5 for the on-screen preview, 0.75-1 for export
function finish(ink,pi,all,sc=1){
  const mode=val("scan"),L=LOOKS[mode],paper=val("paper"),G=geom();reseed("paper"+pi+(SALT[pi]||""));
  const mk=()=>{const c=document.createElement("canvas");c.width=Math.round(W*sc);c.height=Math.round(H*sc);return c};
  const out=mk(),o=out.getContext("2d");o.setTransform(sc,0,0,sc,0,0);
  o.fillStyle=L?L.paper:"#ffffff";o.fillRect(0,0,W,H);
  if(paper==="margin"||paper==="ruled"){
    o.strokeStyle=paper==="ruled"?"rgba(215,90,100,.55)":"rgba(140,150,170,.55)";o.lineWidth=3;o.beginPath();o.moveTo(G.ML,0);o.lineTo(G.ML+N()*2,H);o.stroke();
    if(paper==="ruled"){o.strokeStyle="rgba(120,160,215,.45)";o.lineWidth=2.5;for(let yy=G.TOP+G.LH;yy<H-60;yy+=G.LH){o.beginPath();o.moveTo(0,yy);o.lineTo(W,yy);o.stroke()}}
  }
  if(!L){o.drawImage(ink,0,0,W,H);return label(out,pi)}
  // show-through. "back": the other side of the same sheet (pages 1-2, 3-4…), mirrored, as ink seeps through.
  // "below": one-sided pages; the next sheet faintly visible underneath, not mirrored.
  const bm=showThrough(),src=bm==="back"?all[pi^1]:bm==="below"?all[pi+1]:null;
  if(src){const t=document.createElement("canvas");t.width=bm==="back"?207:150;t.height=Math.round(t.width*H/W);const tx=t.getContext("2d");tx.filter="saturate(.35)";tx.drawImage(src,0,0,t.width,t.height);
    o.save();o.globalAlpha=L.bleed*(bm==="back"?.95:.5);o.imageSmoothingQuality="high";
    if(bm==="back"){o.translate(W,0);o.scale(-1,1);o.drawImage(t,10+R()*8,-10+R()*6,W*(1+R()*.004),H)}else o.drawImage(t,R()*10-5,6+R()*8,W,H);
    o.restore()}
  // ink: soften slightly (full-size output only), break up with grain, rotate a touch (imperfect scan alignment)
  const inkL=mk(),ix=inkL.getContext("2d");ix.setTransform(sc,0,0,sc,0,0);
  if(sc>=.9)ix.filter="blur(0.6px)";ix.drawImage(ink,0,0,W,H);ix.filter="none";
  ix.globalCompositeOperation="destination-out";ix.globalAlpha=.1;ix.drawImage(lowNoise(W,H,420,R,1),0,0,W,H);
  ix.globalAlpha=.16;ix.drawImage(lowNoise(W,H,60,R,1),0,0,W,H);
  if(L.inkWarm){ix.globalCompositeOperation="source-atop";ix.globalAlpha=.18;ix.fillStyle="#3a2a10";ix.fillRect(0,0,W,H)}
  o.save();o.translate(W/2,H/2);o.rotate((N()*.35)*Math.PI/180);o.translate(-W/2,-H/2);o.drawImage(inkL,0,0,W,H);o.restore();
  smudges(o,ink,pi,G);
  // paper grain + lighting
  o.save();o.globalCompositeOperation="multiply";
  o.globalAlpha=L.grain;o.drawImage(lowNoise(W,H,700,R),0,0,W,H);
  o.globalAlpha=L.blot;o.drawImage(lowNoise(W,H,8,R),0,0,W,H);
  const lx=W*(.3+R()*.4),ly=H*(.25+R()*.3),gr=o.createRadialGradient(lx,ly,W*.1,lx,ly,W*1.15);
  gr.addColorStop(0,"rgba(255,255,255,1)");gr.addColorStop(1,L.edge);
  o.globalAlpha=1;o.fillStyle=gr;o.fillRect(0,0,W,H);o.restore();
  if(L.toner){o.save();o.fillStyle="rgba(40,40,40,.35)";for(let i=0;i<260;i++){o.beginPath();o.arc(R()*W,R()*H,R()*1.6+.4,0,7);o.fill()}o.restore()}
  if(L.lift){o.save();o.globalCompositeOperation="screen";o.fillStyle=`rgb(${L.lift},${L.lift},${L.lift})`;o.fillRect(0,0,W,H);o.restore()}
  if(L.filter){const f=mk(),fx=f.getContext("2d");fx.filter=L.filter;fx.drawImage(out,0,0);return label(f,pi)}
  return label(out,pi);
}
const showThrough=()=>{const b=val("bleed");return b===true||b==="back"?"back":b==="below"?"below":"off"};
// occasional ink smudge (a smeared copy of nearby writing) and eraser residue (rubbed grey patch)
function smudges(o,ink,pi,G){
  const lvl=+val("smudge")||0;if(!lvl)return;reseed("smudge"+pi+(SALT[pi]||""));
  const ix=ink.getContext("2d"),k=ink.width/W,hasInk=(x,y)=>{try{const d=ix.getImageData(Math.round(x*k),Math.round(y*k),Math.max(1,Math.round(60*k)),Math.max(1,Math.round(24*k))).data;let n=0;for(let i=3;i<d.length;i+=4)if(d[i]>80)n++;return n>d.length/4*.08}catch(e){return false}};
  const nS=lvl===1?(R()<.55?1:0):1+(R()<.6?1:0),nE=lvl===1?(R()<.35?1:0):(R()<.7?1:0)+(R()<.3?1:0);
  for(let s=0;s<nS;s++)for(let tries=0;tries<80;tries++){const x=G.TL+R()*(G.TR-G.TL-140),y=G.TOP+R()*(G.BOT-G.TOP-60);if(!hasInk(x+60,y+25))continue;
    const sw=90+R()*90,sh=34+R()*22,dx=(R()<.5?-1:1)*(10+R()*16),dy=4+R()*10;
    o.save();o.filter=`blur(${(2+R()*1.5)*k}px)`;const steps=7;for(let q=0;q<steps;q++){const f=.3+.7*q/(steps-1);o.globalAlpha=(.15+R()*.04)*(1.15-f*.6);o.drawImage(ink,x*k,y*k,sw*k,sh*k,x+dx*f*1.6,y+dy*f,sw*(1+f*.12),sh*(1+f*.15))}o.restore();break}
  for(let s=0;s<nE;s++){const x=G.TL+R()*(G.TR-G.TL-200),y=G.TOP+R()*(G.BOT-G.TOP-80),ew=110+R()*120,eh=26+R()*18;
    o.save();o.translate(x+ew/2,y+eh/2);o.rotate(N()*.15);
    const gr=o.createRadialGradient(0,0,eh*.2,0,0,ew*.6);gr.addColorStop(0,"rgba(95,95,105,.075)");gr.addColorStop(1,"rgba(95,95,105,0)");
    o.scale(1,eh/ew);o.fillStyle=gr;o.beginPath();o.arc(0,0,ew*.6,0,7);o.fill();o.restore();
    o.save();o.globalAlpha=.09;o.strokeStyle="#5a5a64";o.lineCap="round";
    for(let j=0;j<7;j++){o.lineWidth=1+R()*1.4;const yy=y+eh*(.2+R()*.6),x0=x+R()*ew*.2;o.beginPath();o.moveTo(x0,yy);o.quadraticCurveTo(x0+ew*.4,yy+N()*6,x+ew*(.75+R()*.2),yy+N()*5);o.stroke()}
    o.restore()}
}
// fast draft of a page (no scan effects) shown until the real page is ready
function draft(ink,pi,sc){const c=document.createElement("canvas");c.width=Math.round(W*sc);c.height=Math.round(H*sc);const x=c.getContext("2d");const L=LOOKS[val("scan")];
  x.fillStyle=L?L.paper:"#fff";x.fillRect(0,0,c.width,c.height);x.drawImage(ink,0,0,c.width,c.height);return label(c,pi)}
const label=(c,pi)=>{c.setAttribute("role","img");c.setAttribute("aria-label",`Page ${pi+1}`);return c};
