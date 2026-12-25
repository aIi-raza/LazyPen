// A photo of an empty sheet -> a flat page with known lines. Works on plain pixel arrays.
export const PW=1654,PH=2339;
// Where the sheet is in the photo: the bright area around the middle. Returns its corners (0..1), or null when unsure.
export function findSheet(d,w,h){
  const g=new Uint8Array(w*h),hist=new Array(256).fill(0);for(let i=0;i<g.length;i++){g[i]=(d[i*4]*3+d[i*4+1]*6+d[i*4+2])/10;hist[g[i]]++}
  let sum=0;hist.forEach((n,v)=>{sum+=n*v});let wb=0,sb=0,best=0,th=128;
  for(let t=0;t<256;t++){wb+=hist[t];if(!wb||wb===g.length)continue;sb+=t*hist[t];const a=sb/wb,b=(sum-sb)/(g.length-wb),v=wb*(g.length-wb)*(a-b)**2;if(v>best){best=v;th=t}}
  const on=new Uint8Array(w*h),q=[];for(let y=h*.4|0;y<h*.6;y+=3)for(let x=w*.4|0;x<w*.6;x+=3){const i=y*w+x;if(g[i]>th&&!on[i]){on[i]=1;q.push(i)}}
  let n=0;while(q.length){const i=q.pop(),x=i%w;n++;for(const j of[x?i-1:-1,x<w-1?i+1:-1,i-w,i+w])if(j>=0&&j<g.length&&!on[j]&&g[j]>th){on[j]=1;q.push(j)}}
  if(n<w*h*.25)return null;
  const ext=[[1,1],[-1,1],[-1,-1],[1,-1]].map(([a,b])=>{let m=1e9,p;for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(on[y*w+x]){const v=a*x+b*y;if(v<m){m=v;p=[x,y]}}return p}); // top left, top right, bottom right, bottom left
  let area=0;ext.forEach(([x,y],i)=>{const[a,b]=ext[(i+1)%4];area+=x*b-a*y});area=Math.abs(area)/2;
  if(n/area<.8||n/area>1.2)return null;
  const mx=ext.reduce((s,p)=>s+p[0],0)/4,my=ext.reduce((s,p)=>s+p[1],0)/4; // slightly inside, so no table shows at the edges
  return ext.map(([x,y])=>[(mx+(x-mx)*.988)/(w-1),(my+(y-my)*.988)/(h-1)]);
}
// Straighten the sheet with these corners (in pixels) to a full page
export function flatten(d,w,h,[a,b,c,e],W=PW,H=PH){
  const dx1=b[0]-c[0],dy1=b[1]-c[1],dx2=e[0]-c[0],dy2=e[1]-c[1],sx=a[0]-b[0]+c[0]-e[0],sy=a[1]-b[1]+c[1]-e[1],den=dx1*dy2-dx2*dy1;
  const g=(sx*dy2-dx2*sy)/den,k=(dx1*sy-sx*dy1)/den,A=b[0]-a[0]+g*b[0],B=e[0]-a[0]+k*e[0],D=b[1]-a[1]+g*b[1],E=e[1]-a[1]+k*e[1],out=new Uint8ClampedArray(W*H*4);
  for(let y=0,o=0;y<H;y++){const v=y/(H-1);for(let x=0;x<W;x++,o+=4){const u=x/(W-1),z=g*u+k*v+1,X=Math.min(w-1.001,Math.max(0,(A*u+B*v+a[0])/z)),Y=Math.min(h-1.001,Math.max(0,(D*u+E*v+a[1])/z)),xi=X|0,yi=Y|0,fx=X-xi,fy=Y-yi,i=(yi*w+xi)*4,j=i+w*4;
    for(let q=0;q<3;q++)out[o+q]=(d[i+q]*(1-fx)+d[i+4+q]*fx)*(1-fy)+(d[j+q]*(1-fx)+d[j+4+q]*fx)*fy;out[o+3]=255}}
  return out;
}
const lum=(d,i)=>(d[i]*3+d[i+1]*6+d[i+2])/10;
// Take the shadows out: make the empty paper equally bright everywhere, and keep its lines
export function evenLight(d,W=PW,H=PH,to=246){
  const C=48,nx=Math.ceil(W/C)+1,ny=Math.ceil(H/C)+1;let bg=new Float32Array(nx*ny);
  for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){const v=[];for(let y=Math.max(0,j*C-C);y<Math.min(H,j*C+C);y+=6)for(let x=Math.max(0,i*C-C);x<Math.min(W,i*C+C);x+=6)v.push(lum(d,(y*W+x)*4));v.sort((a,b)=>a-b);bg[j*nx+i]=Math.max(30,v[Math.floor(v.length*.8)]||200)}
  for(let r=0;r<2;r++){const s=new Float32Array(bg.length);for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){let t=0,n=0;for(let a=-1;a<2;a++)for(let b=-1;b<2;b++){const p=j+a,q=i+b;if(p>=0&&q>=0&&p<ny&&q<nx){t+=bg[p*nx+q];n++}}s[j*nx+i]=t/n}bg=s}
  for(let y=0,o=0;y<H;y++){const fy=y/C,j=fy|0,ty=fy-j;for(let x=0;x<W;x++,o+=4){const fx=x/C,i=fx|0,tx=fx-i,p=j*nx+i,b=(bg[p]*(1-tx)+bg[p+1]*tx)*(1-ty)+(bg[p+nx]*(1-tx)+bg[p+nx+1]*tx)*ty,k=Math.min(3.5,to/b);d[o]*=k;d[o+1]*=k;d[o+2]*=k}}
  return d;
}
// The printed lines: how far apart they are, the first and last one, and the margin line. sure=false: no lines seen
export function findLines(d,W=PW,H=PH){
  // how much darker each row is than the rows around it, in several strips so slightly bent lines still count
  const S=9,strips=[];
  for(let s=0;s<S;s++){const x0=Math.round(W*(.2+.68*s/S)),x1=Math.round(W*(.2+.68*(s+1)/S)),r=new Float32Array(H);for(let y=0;y<H;y++){let t=0,n=0;for(let x=x0;x<x1;x+=3){t+=lum(d,(y*W+x)*4);n++}r[y]=t/n}
    const o=new Float32Array(H);for(let y=14;y<H-14;y++){let m=0;for(let k=6;k<=14;k++)m+=r[y-k]+r[y+k];o[y]=Math.max(0,m/18-r[y])}strips.push(o)}
  const row=new Float32Array(H);for(let y=2;y<H-2;y++){const v=strips.map(o=>Math.max(o[y-2],o[y-1],o[y],o[y+1],o[y+2])).sort((a,b)=>a-b);row[y]=v[S>>1]}
  let mean=0;for(const v of row)mean+=v;mean/=H;
  const comb=(gap,at)=>{let t=0,n=0;for(let y=at;y<H*.95;y+=gap){if(y<H*.05)continue;t+=row[Math.round(y)]||0;n++}return n?t/n:0};
  const search=(a,b,step,phase=2)=>{let best={v:-1};for(let gap=a;gap<=b;gap+=step(gap))for(let at=0;at<gap;at+=phase){const v=comb(gap,at)-mean;if(v>best.v)best={v,gap,at}}return best};
  let best=search(34,135,g=>g/H*3); // steps small enough that the last line still fits
  // every second or third line fits just as well as every line: take the closest lines that really fit
  for(const n of[4,3,2]){const g=best.gap/n;if(g<30)continue;const b=search(g*.99,g*1.01,()=>g/H);if(b.v>best.v*.72){best=b;break}}
  if(!best.gap||best.v<1.2||best.v<mean*.8)return{gap:63,top:260,bottom:2200,left:185,right:1530,sure:false};
  for(let gap=best.gap-.4,b0=best;gap<=b0.gap+.4;gap+=.05)for(let at=b0.at-4;at<=b0.at+4;at+=.5){const v=comb(gap,(at+gap)%gap)-mean;if(v>best.v)best={v,gap,at:(at+gap)%gap}}
  let gap=best.gap;const seen=[];for(let y=best.at;y<H-20;y+=gap){const k=Math.round(y);let m=0;for(let q=-3;q<=3;q++)m=Math.max(m,row[k+q]||0);if(m>best.v*.45)seen.push(y)}
  let first=seen[0]??best.at,last=seen[seen.length-1]??H-120;
  // skip lone marks above the real first line
  while(seen.length>3&&seen[1]-seen[0]>gap*1.5){seen.shift();first=seen[0]}
  // margin line: a long dark or red upright line near the left edge
  const col=new Float32Array(W);for(let x=0;x<W*.32;x++){let t=0,n=0;for(let y=Math.round(H*.2);y<H*.8;y+=5){const i=(y*W+x)*4;t+=Math.min(d[i+1],d[i+2]);n++}col[x]=t/n}
  let mx=0,mv=0;for(let x=60;x<W*.3;x++){let m=0;for(let k=6;k<=12;k++)m+=col[x-k]+col[x+k];const v=m/14-col[x];if(v>mv){mv=v;mx=x}}
  const dense=gap<48,edge=mv>5&&!dense; // squares: write on every second line, and their upright lines are no margin
  if(dense){gap*=2;if((last-first)/gap%1>.3)first+=gap/2}
  const top=Math.max(first,first<150?first+gap*Math.ceil((150-first)/gap):first);
  return{gap:+gap.toFixed(2),top:Math.round(top),bottom:Math.round(top+Math.floor((Math.min(last,H-60)-top)/gap+.05)*gap),left:edge?Math.min(560,mx+35):185,right:1560,margin:edge?mx:null,sure:true};
}
