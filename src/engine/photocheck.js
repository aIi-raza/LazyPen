// Looks at a photo of handwriting and says whether letters can be made from it. Runs on this computer only.
// img: {data (RGBA), width, height}; scale: how much the photo was shrunk before it got here (1 = not at all)
export function checkPhoto({data,width:w,height:h},scale=1){
  const n=w*h,gray=new Uint8Array(n);for(let i=0,j=0;i<n;i++,j+=4)gray[i]=data[j]*.3+data[j+1]*.59+data[j+2]*.11;
  // paper brightness around each spot: a bright value in every tile, then smoothed over the neighbours
  const T=Math.max(16,Math.round(Math.min(w,h)/40)),tw=Math.ceil(w/T),th=Math.ceil(h/T),tile=new Float32Array(tw*th);
  for(let ty=0;ty<th;ty++)for(let tx=0;tx<tw;tx++){const v=[];
    for(let y=ty*T;y<Math.min(h,ty*T+T);y+=2)for(let x=tx*T;x<Math.min(w,tx*T+T);x+=2)v.push(gray[y*w+x]);
    v.sort((a,b)=>a-b);tile[ty*tw+tx]=v[v.length*.8|0]}
  const bg=tile.map((_,i)=>{const x=i%tw,y=i/tw|0,v=[];for(let b=Math.max(0,y-1);b<=Math.min(th-1,y+1);b++)for(let a=Math.max(0,x-1);a<=Math.min(tw-1,x+1);a++)v.push(tile[b*tw+a]);return v.sort((a,b)=>a-b)[v.length>>1]});
  const paperAt=(x,y)=>bg[(y/T|0)*tw+(x/T|0)];
  const ink=new Uint8Array(n);for(let y=0;y<h;y++)for(let x=0;x<w;x++){const p=paperAt(x,y);if(gray[y*w+x]<p-Math.max(22,p*.2))ink[y*w+x]=1}
  // connected pieces of ink
  const boxes=[],stack=new Int32Array(n);
  for(let s=0;s<n;s++){if(ink[s]!==1)continue;let top=0,x0=w,x1=0,y0=h,y1=0,area=0;stack[top++]=s;ink[s]=2;
    while(top){const p=stack[--top],x=p%w,y=p/w|0;area++;if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y;
      for(let b=y?-1:0;b<=(y<h-1?1:0);b++)for(let a=x?-1:0;a<=(x<w-1?1:0);a++){const q=p+b*w+a;if(ink[q]===1){ink[q]=2;stack[top++]=q}}}
    boxes.push({x:x0,y:y0,w:x1-x0+1,h:y1-y0+1,area})}
  const lines=ruledLines(gray,ink,paperAt,w,h);
  let L=boxes.filter(b=>b.h>=5&&b.h<h*.12&&b.w<w*.15&&b.w<b.h*3&&b.area>b.h*1.2&&b.x>2&&b.x+b.w<w-3);
  const mid=a=>a.length?a.slice().sort((x,y)=>x-y)[a.length>>1]:0;
  let m=mid(L.map(b=>b.h));L=L.filter(b=>b.h>m*.45&&b.h<m*3.5);m=mid(L.map(b=>b.h));
  // sharpness: how many pixels the edge of a stroke takes to go from paper to ink
  const widths=[];for(const b of L){const y=b.y+(b.h>>1),x0=Math.max(1,b.x-3),x1=Math.min(w-2,b.x+b.w+3);let lo=255,steep=0;
    for(let x=x0;x<=x1;x++){lo=Math.min(lo,gray[y*w+x]);steep=Math.max(steep,Math.abs(gray[y*w+x+1]-gray[y*w+x-1])/2)}
    if(steep)widths.push((paperAt(b.x,y)-lo)/steep)}
  const blur=mid(widths)/Math.max(1,m),paper=[...bg].sort((a,b)=>a-b)[bg.length*.8|0] /* not the middle: part of the photo may be the desk */;
  return judge({count:L.length,letter:m/scale,lines,blur,paper,long:Math.max(w,h)/scale});
}
// Printed lines are often fainter than ink: average narrow strips of the page (without the writing) and count thin dark rows.
function ruledLines(gray,ink,paperAt,w,h){
  const strips=[],sw=w>>4,near=4;
  for(let k=2;k<14;k++){const v=new Float32Array(h).fill(NaN);
    for(let y=0;y<h;y++){let sum=0,c=0,skip=0;
      for(let x=k*sw;x<(k+1)*sw;x++){if(ink[y*w+Math.min(w-1,x+near)])skip=near*2+1;if(skip){skip--;continue}sum+=paperAt(x,y)-gray[y*w+x];c++}
      if(c>sw*.4)v[y]=sum/c}
    let n=0;const d=Math.max(5,Math.round(h/350));for(let y=d;y<h-d;y++)if(v[y]-v[y-d]>5&&v[y]-v[y+d]>5){n++;y+=d*2}
    strips.push(n)}
  return strips.sort((a,b)=>a-b)[strips.length>>1];
}
export const SET=72; // letters, digits and the bigger signs in one full set
export function judge(r){
  const notes=[],bad=t=>notes.push({level:"bad",text:t}),warn=t=>notes.push({level:"warn",text:t});
  if(r.count<25)bad("I can't find handwriting in this photo. Is the whole page in it, with dark ink on white paper?");
  else{
    if(r.letter<30)bad(r.long<2100?"The letters are too small in this photo. It looks compressed: use the original from your camera, not a WhatsApp copy or a screenshot.":"The letters are too small in this photo. Move closer, so the page fills the picture.");
    if(r.blur>.2)bad("The photo is blurry. Hold the phone still, tap the page to focus, and take it again.");
    if(r.lines>=8)warn("This looks like lined paper. Plain white paper gives cleaner letters.");
    if(r.count<SET*.8)warn(`I count only about ${r.count} separate letters. One full set is around ${SET}. Letters that touch each other count as one.`);
  }
  if(r.paper<95)warn("The photo is dark. Daylight near a window works best.");
  return{...r,sets:Math.round(r.count/SET),notes,ok:!notes.some(n=>n.level==="bad")};
}
