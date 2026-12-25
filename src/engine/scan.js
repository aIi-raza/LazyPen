// Paper, lighting and scan effects on top of the ink.
import{R,N,mulberry,reseed}from"./random.js";
import{W,H,SALT,val,geom,ownPaper}from"./config.js";
// noise textures are generated once and reused (they were the slowest part of each page)
export const NOISE=new Map();
export function lowNoise(w,h,cells,rnd,alpha){
  const key=cells+"|"+(alpha?1:0),pool=NOISE.get(key)||[];
  if(pool.length<3){const c=document.createElement("canvas");c.width=cells;c.height=Math.round(cells*h/w);const x=c.getContext("2d"),d=x.createImageData(c.width,c.height);
    const r=mulberry(cells*7919+pool.length*104729+(alpha?13:0));
    for(let i=0;i<d.data.length;i+=4){const v=r()*255;if(alpha){d.data[i]=d.data[i+1]=d.data[i+2]=0;d.data[i+3]=v}else{d.data[i]=d.data[i+1]=d.data[i+2]=v;d.data[i+3]=255}}
    x.putImageData(d,0,0);pool.push(c);NOISE.set(key,pool);return c}
  return pool[Math.floor(rnd()*pool.length)];
}
// scan looks: paper colour, edge (vignette) colour, grain, blotch, show-through, ink rotation, final filter
export const LOOKS={
  clean:{paper:"#fbfbf9",edge:"rgba(240,240,238,1)",grain:.035,blot:.025,bleed:.028,lift:8,filter:""},
  warm:{paper:"#f4eedd",edge:"rgba(218,208,184,1)",grain:.07,blot:.06,bleed:.045,lift:0,filter:"sepia(.12) saturate(1.05)",inkWarm:true},
  photo:{paper:"#ebe8e1",edge:"rgba(165,160,150,1)",grain:.09,blot:.10,bleed:.05,lift:0,filter:""},
  magic:{paper:"#ffffff",edge:"rgba(246,246,246,1)",grain:.02,blot:.015,bleed:.02,lift:14,filter:"contrast(1.22) saturate(1.45) brightness(1.03)"},
  gray:{paper:"#f3f3f3",edge:"rgba(222,222,222,1)",grain:.06,blot:.04,bleed:.035,lift:0,filter:"grayscale(1) contrast(1.15)",toner:true},
  bw:{paper:"#ffffff",edge:"rgba(236,236,236,1)",grain:.05,blot:.03,bleed:.03,lift:0,filter:"grayscale(1) contrast(2.1) brightness(1.12)"},
  none:null
};
// what is printed on the empty sheet: lines, squares or dots, and margin lines. Drawn past the edges so the tilt shows no gaps.
function printPaper(o,paper,G){
  const bw=val("scan")==="bw"; // strong contrast would erase the usual pale lines
  const E=40,line=(x1,y1,x2,y2)=>{o.moveTo(x1,y1);o.lineTo(x2,y2)};
  o.beginPath();
  if(paper==="ruled"){o.strokeStyle=bw?"rgba(95,95,95,.72)":"rgba(120,160,215,.5)";o.lineWidth=2.2;for(let y=G.TOP+G.LH;y<H-70;y+=G.LH)line(-E,y,W+E,y);o.stroke()}
  else if(paper==="grid"){o.strokeStyle=bw?"rgba(95,95,95,.68)":"rgba(120,165,205,.38)";o.lineWidth=1.7;
    for(let y=G.TOP%G.sq-G.sq;y<H+E;y+=G.sq)line(-E,y,W+E,y);for(let x=-G.sq;x<W+E;x+=G.sq)line(x,-E,x,H+E);o.stroke()}
  else if(paper==="dots"){o.fillStyle=bw?"rgba(60,60,60,.8)":"rgba(105,120,145,.6)";
    for(let y=G.TOP%G.sq;y<H+E;y+=G.sq)for(let x=0;x<W+E;x+=G.sq){o.moveTo(x+2.6,y);o.arc(x,y,2.6,0,7)}o.fill()}
  const m=val("margins");if(m==="none")return;
  o.strokeStyle=bw?"rgba(90,90,90,.75)":paper==="ruled"?"rgba(215,90,100,.55)":"rgba(140,150,170,.55)";o.lineWidth=3;o.beginPath();
  line(G.ML,-E,G.ML,H+E);if(m==="both")line(G.MR,-E,G.MR,H+E);o.stroke();
}
// sc = output scale: ~0.5 for the on-screen preview, 0.75-1 for export
export function finish(ink,pi,all,sc=1){
  const mode=val("scan"),L=LOOKS[mode],paper=val("paper"),own=ownPaper(),G=geom();reseed("paper"+pi+(SALT[pi]||""));
  const mk=()=>{const c=document.createElement("canvas");c.width=Math.round(W*sc);c.height=Math.round(H*sc);return c};
  const out=mk(),o=out.getContext("2d");o.setTransform(sc,0,0,sc,0,0);
  o.fillStyle=L?L.paper:"#ffffff";o.fillRect(0,0,W,H);if(own)o.drawImage(own.im,0,0,W,H);
  const tilt=L?N()*.35*Math.PI/180:0; // imperfect scan alignment: the printed lines and the writing turn together
  const tilted=draw=>{o.save();o.translate(W/2,H/2);o.rotate(tilt);o.translate(-W/2,-H/2);draw();o.restore()};
  if(!own)tilted(()=>printPaper(o,paper,G));
  const onto=draw=>{if(own)o.globalCompositeOperation="multiply";draw();o.globalCompositeOperation="source-over"}; // the lines of a real sheet show through the ink
  if(!L){onto(()=>o.drawImage(ink,0,0,W,H));return label(out,pi)}
  // show-through. "back": the other side of the same sheet (pages 1-2, 3-4…), mirrored, as ink seeps through.
  // "below": one-sided pages; the next sheet faintly visible underneath, not mirrored.
  const bm=showThrough(),src=bm==="back"?all[pi^1]:bm==="below"?all[pi+1]:null;
  if(src){const t=document.createElement("canvas");t.width=bm==="back"?207:150;t.height=Math.round(t.width*H/W);const tx=t.getContext("2d");tx.filter="saturate(.35)";tx.drawImage(src,0,0,t.width,t.height);
    o.save();o.globalAlpha=L.bleed*(bm==="back"?.95:.5);o.imageSmoothingQuality="high";
    if(bm==="back"){o.translate(W,0);o.scale(-1,1);o.drawImage(t,10+R()*8,-10+R()*6,W*(1+R()*.004),H)}else o.drawImage(t,R()*10-5,6+R()*8,W,H);
    o.restore()}
  // ink: soften slightly (full-size output only), break up with grain
  const inkL=mk(),ix=inkL.getContext("2d");ix.setTransform(sc,0,0,sc,0,0);
  if(sc>=.9)ix.filter="blur(0.6px)";ix.drawImage(ink,0,0,W,H);ix.filter="none";
  ix.globalCompositeOperation="destination-out";ix.globalAlpha=.1;ix.drawImage(lowNoise(W,H,420,R,1),0,0,W,H);
  ix.globalAlpha=.16;ix.drawImage(lowNoise(W,H,60,R,1),0,0,W,H);
  if(L.inkWarm){ix.globalCompositeOperation="source-atop";ix.globalAlpha=.18;ix.fillStyle="#3a2a10";ix.fillRect(0,0,W,H)}
  if(own)onto(()=>o.drawImage(inkL,0,0,W,H));else tilted(()=>o.drawImage(inkL,0,0,W,H));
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
export const showThrough=()=>{const b=val("bleed");return b===true||b==="back"?"back":b==="below"?"below":"off"};
// occasional ink smudge (a smeared copy of nearby writing) and eraser residue (rubbed grey patch)
export function smudges(o,ink,pi,G){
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
export function draft(ink,pi,sc){const c=document.createElement("canvas");c.width=Math.round(W*sc);c.height=Math.round(H*sc);const x=c.getContext("2d");const L=LOOKS[val("scan")];
  x.fillStyle=L?L.paper:"#fff";x.fillRect(0,0,c.width,c.height);const own=ownPaper();if(own)x.drawImage(own.im,0,0,c.width,c.height);x.drawImage(ink,0,0,c.width,c.height);return label(c,pi)}
export const label=(c,pi)=>{c.setAttribute("role","img");c.setAttribute("aria-label",`Page ${pi+1}`);return c};
