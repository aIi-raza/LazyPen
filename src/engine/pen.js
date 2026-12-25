// The pen: strokes, ruled lines, hand-drawn symbols and written text on the current page.
import{R,N}from"./random.js";
import{SYMW,handDrawn,fontsFor,adv,rawW,fsz,baseFam,scChars}from"./glyphs.js";
export let MK=false; // writing with the marker?
export let PW=1; // pen thickness, 1 = normal
export const setWeight=v=>{PW=v};
export const setMarker=v=>{MK=v};
export const setPage=ctx=>{g=ctx};
export const setPen=p=>{P=p};
export let g,P; // current ink ctx, render params
export const rgba=(c,a)=>`rgba(${c[0]},${c[1]},${c[2]},${a})`;
export function stroke(pts,w,col,a=.92){ // smooth hand stroke through points
  g.strokeStyle=rgba(col,a);g.lineWidth=w;g.lineCap="round";g.lineJoin="round";g.beginPath();g.moveTo(pts[0][0],pts[0][1]);
  for(let i=1;i<pts.length-1;i++){const mx=(pts[i][0]+pts[i+1][0])/2,my=(pts[i][1]+pts[i+1][1])/2;g.quadraticCurveTo(pts[i][0],pts[i][1],mx,my)}
  const l=pts[pts.length-1];g.lineTo(l[0],l[1]);g.stroke();
}
export function handLine(x1,y1,x2,y2,w,col,over=1){ // ruled-by-hand line with overshoot and wobble
  const m=P.m,len=Math.hypot(x2-x1,y2-y1),ux=(x2-x1)/len,uy=(y2-y1)/len;
  const o1=(R()*6+1)*over*(.5+m*.5),o2=(R()*7+1)*over*(.5+m*.5);
  x1-=ux*o1;y1-=uy*o1;x2+=ux*o2;y2+=uy*o2;
  const n=Math.max(3,Math.round(len/90)),pts=[],bow=N()*len*.004*m,ph=R()*6;
  for(let i=0;i<=n;i++){const t=i/n,off=Math.sin(t*Math.PI)*bow+Math.sin(t*9+ph)*.9*m+N()*.5*m;pts.push([x1+(x2-x1)*t-uy*off,y1+(y2-y1)*t+ux*off])}
  stroke(pts,w*(.92+R()*.16),col,.9);
}
export function symbol(ch,x,y,sz,col,bw){ // hand-drawn math symbols, x = left, y = baseline
  const w=SYMW[ch]*sz,lw=(sz*.055+bw)*(MK?1.7:1)*(PW<1?.5+PW*.5:1+(PW-1)*.6),cy=y-sz*.3,j=()=>N()*sz*.02;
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
export function glyph(ch,x,y,sz,col,bold,alpha){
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
  g.strokeStyle=rgba(col,alpha*.95);g.lineJoin="round";g.lineWidth=(sz*sw+bold+(MK&&!isMarkerFont?sz*.045:0))*Math.min(PW,1)+Math.max(0,PW-1)*sz*.05;g.strokeText(ch,dx,0);
  g.restore();return w*sc;
}
// write a run of text with drift; opts {col,bold,sc,drift}
export function write(s,x,y,sz,o){
  const m=P.m,alpha=.9+R()*.1,mk0=MK;MK=!!o.mk||MK;
  s=s.replace(/(^|[\s(\[{])"/g,"$1“").replace(/"/g,"”").replace(/(^|[\s(\[{])'/g,"$1‘").replace(/'/g,"’");
  const chars=o.sc?scChars(s,sz):[...s].map(c=>[c,sz]);
  for(const[c,z]of chars){
    if(c===" "){x+=adv(" ",z)*(1+N()*.3*m);continue}
    x+=glyph(c,x,y+(o.drift?o.drift(x):0),z,o.col,o.bold||0,alpha)+N()*z*.03*m;
  }
  MK=mk0;return x;
}
export function scribble(x1,x2,y,sz,col){ // crossed-out word
  const h=sz*.55,n=Math.max(5,Math.round((x2-x1)/(sz*.22))),pts=[];
  for(let i=0;i<=n;i++)pts.push([x1+(x2-x1)*i/n+N()*sz*.05,y-sz*.32+(i%2?-h/2:h/2)*(.7+R()*.4)]);
  stroke(pts,sz*.07,col,.9);stroke(pts.map(([a,b])=>[a+N()*sz*.08,b+N()*sz*.1]),sz*.05,col,.85);
}
