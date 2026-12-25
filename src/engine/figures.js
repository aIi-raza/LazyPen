// Images for [[figure: ...]] lines: storage, matching to lines, and cleaning photos into ink.
import{rgba}from"./pen.js";
import{parseDoc}from"./parse.js";
export const FIGS={},FIGSIZE={},FIGMODE={},FIGORIG={};
let figKeyN=0;
export const figKey=im=>im._k||(im._k=++figKeyN); // identifies an image, so cached pages never show an old one
export const figDescs=text=>parseDoc(text).filter(b=>b.t==="fig").map(b=>b.desc);
export const similarDesc=(a,b)=>{a=a.toLowerCase();b=b.toLowerCase();return Math.min(a.length,b.length)>2&&(a.startsWith(b)||b.startsWith(a))};
// Which old figure slot each new slot continues, after the text changed. Returns [oldIndex or -1, ...]
export function matchFigs(oldText,newText){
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
export function processFigure(img,mode="ink",str=1){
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
export function tint(mask,col){const c=document.createElement("canvas");c.width=mask.width;c.height=mask.height;const x=c.getContext("2d");x.drawImage(mask,0,0);x.globalCompositeOperation="source-in";x.fillStyle=rgba(col,.92);x.fillRect(0,0,c.width,c.height);return c}
