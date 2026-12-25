import{R,N}from"./random.js";
import{runW}from"./glyphs.js";
import{stroke,handLine,write}from"./pen.js";
/* ---------- hand-drawn graphs and flowcharts ---------- */
export function handRect(x,y,w,h,lw,col){handLine(x,y,x+w,y+N()*1.5,lw,col,.6);handLine(x+w,y,x+w+N()*1.5,y+h,lw,col,.6);handLine(x+w,y+h,x,y+h+N()*1.5,lw,col,.6);handLine(x,y+h,x+N()*1.5,y,lw,col,.6)}
export function handEllipse(cx,cy,rx,ry,lw,col){const st=R()*6,pts=[];for(let i=0;i<=34;i++){const t=st+i/30*Math.PI*2,r=1+N()*.015;pts.push([cx+Math.cos(t)*rx*r,cy+Math.sin(t)*ry*r])}stroke(pts,lw,col,.9)}
export function handDiamond(cx,cy,hw,hh,lw,col){handLine(cx,cy-hh,cx+hw,cy,lw,col,.4);handLine(cx+hw,cy,cx,cy+hh,lw,col,.4);handLine(cx,cy+hh,cx-hw,cy,lw,col,.4);handLine(cx-hw,cy,cx,cy-hh,lw,col,.4)}
export function handArrow(x1,y1,x2,y2,lw,col,sz){
  stroke([[x1,y1],[(x1+x2)/2+N()*2,(y1+y2)/2+N()*2],[x2,y2]],lw,col);
  const a=Math.atan2(y2-y1,x2-x1),L=sz*.42;
  for(const s of[-1,1]){const b=a+Math.PI+s*.42;stroke([[x2,y2],[x2+Math.cos(b)*L+N(),y2+Math.sin(b)*L+N()]],lw,col)}
}
export const niceStep=r=>{const e=Math.pow(10,Math.floor(Math.log10(r))),f=r/e;return(f<=1.5?1:f<=3?2:f<=7?5:10)*e};

// ```graph  →  {type,title,x,y,series:[names],rows:[[label,v1,v2..]]}
export function parseGraph(lines){
  const G={type:"line",title:"",x:"",y:"",series:[],rows:[]};
  for(const raw of lines){const l=raw.trim();if(!l)continue;let m;
    if(m=l.match(/^(type|title|x|y|xlabel|ylabel|series)\s*:\s*(.*)$/i)){const k=m[1].toLowerCase();
      if(k==="series")G.series=m[2].split(/\s*,\s*/);else G[k==="xlabel"?"x":k==="ylabel"?"y":k]=m[2].trim();continue}
    const parts=l.split(/\s*[:,|]\s*|\s{2,}|\t/).filter(s=>s!=="");
    if(parts.length>=2){const vals=parts.slice(1).map(v=>parseFloat(v.replace(/[^\d.\-eE]/g,"")));if(vals.every(v=>!isNaN(v)))G.rows.push([parts[0],...vals])}
  }
  G.type=/bar/i.test(G.type)?"bar":/scatter|point/i.test(G.type)?"scatter":"line";
  return G;
}
export function drawGraph(G,x0,y0,w,h,S,col,grid){ // draws inside box (x0,y0,w,h); returns used height. grid: {sq,y0,x} puts the axis and ticks on the printed lines, and with x also the bars
  if(!G.rows.length)return 0;
  const ls=S*.72,padL=S*2.1,padB=S*1.9,padT=S*1.1;
  let ax=x0+padL,ay=y0+h-padB,aw=w-padL-S*1.2,ah=h-padB-padT;
  const ns=Math.max(...G.rows.map(r=>r.length-1)),all=G.rows.flatMap(r=>r.slice(1));
  let lo=Math.min(0,...all),hi=Math.max(...all);if(hi===lo)hi=lo+1;
  const step=niceStep((hi-lo)/4);lo=Math.floor(lo/step)*step;hi=Math.ceil(hi/step)*step;
  const n=G.rows.length;let slot=aw/n;
  if(grid){const q=grid.sq,ticks=Math.round((hi-lo)/step);
    ay=grid.y0+Math.floor((ay-grid.y0)/q+.01)*q;
    ah=Math.max(1,Math.floor(ah/ticks/q))*q*ticks;
    const spare=Math.max(0,Math.floor((ay-ah-padT-y0)/grid.row))*grid.row;ay-=spare;h-=spare; // no empty rows above
    if(grid.x){ax=Math.round(ax/q)*q;const k=slot/q;slot=(k>=2?Math.floor(k/2)*2:k>=1?1:k)*q;aw=slot*n}}
  const Y=v=>ay-(v-lo)/(hi-lo)*ah;
  // axes
  handArrow(ax,ay+S*.1,ax,ay-ah-S*.6,S*.05,col,S);handArrow(ax-S*.1,ay,ax+aw+S*.6,ay,S*.05,col,S);
  for(let v=lo;v<=hi+1e-9;v+=step){const yy=Y(v);if(Math.abs(v-lo)>1e-9)handLine(ax-S*.15,yy,ax+S*.15,yy,S*.04,col,.2);
    const t=+v.toFixed(6)+"";write(t,ax-S*.3-runW(t,ls),yy+ls*.35,ls,{col})}
  const X=i=>ax+slot*(i+.5);
  G.rows.forEach((r,i)=>{const t=String(r[0]),tw=runW(t,ls);handLine(X(i),ay-S*.15,X(i),ay+S*.15,S*.04,col,.2);write(t,X(i)-tw/2,ay+S*.95,ls,{col})});
  if(G.y)write(G.y,ax+S*.35,ay-ah-S*.25,ls*1.05,{col});
  if(G.x){const tw=runW(G.x,ls*1.05);write(G.x,ax+aw-tw+S*.4,ay+S*1.75,ls*1.05,{col})}
  for(let s=0;s<ns;s++){
    const vals=G.rows.map(r=>r[s+1]);
    if(G.type==="bar"){const bw=(grid?.x?Math.max(1,Math.round(slot*.62/grid.sq/2))*2*grid.sq:slot*.62)/ns,off=bw*ns/2;
      vals.forEach((v,i)=>{if(v==null||isNaN(v))return;const bx=X(i)-off+s*bw,by=Y(v),bh=Y(Math.max(lo,0))-by;handRect(bx,by,bw*.92,bh,S*.045,col);
        if(s%2===1||ns===1&&false){}else if(ns>1||true){const st=S*.28;for(let k=st;k<bw*.92+bh;k+=st){const xa=bx+Math.min(k,bw*.92),ya=by+Math.max(0,k-bw*.92),xb=bx+Math.max(0,k-bh),yb=by+Math.min(k,bh);if(s===0)stroke([[xa,ya],[xb,yb]],S*.025,col,.6)}}});
    }else{
      const pts=vals.map((v,i)=>[X(i),Y(v)]).filter(p=>!isNaN(p[1]));
      if(G.type==="line"&&pts.length>1){const sm=[];for(let i=0;i<pts.length-1;i++)for(let t=0;t<1;t+=.25)sm.push([pts[i][0]+(pts[i+1][0]-pts[i][0])*t+N()*.8,pts[i][1]+(pts[i+1][1]-pts[i][1])*t+N()*.8]);sm.push(pts[pts.length-1]);stroke(sm,S*.05,col,.9)}
      pts.forEach(([px,py])=>{if(s===0)handEllipse(px,py,S*.11,S*.11,S*.045,col);else{handLine(px-S*.12,py-S*.12,px+S*.12,py+S*.12,S*.04,col,.1);handLine(px-S*.12,py+S*.12,px+S*.12,py-S*.12,S*.04,col,.1)}});
    }
  }
  if(ns>1&&G.series.length){let lx=ax+aw-S*4,ly=ay-ah;G.series.slice(0,ns).forEach((nm,s)=>{if(G.type==="bar"){handRect(lx,ly-S*.35,S*.4,S*.3,S*.035,col)}else if(s===0)handEllipse(lx+S*.2,ly-S*.2,S*.1,S*.1,S*.04,col);else{handLine(lx+S*.1,ly-S*.3,lx+S*.3,ly-S*.1,S*.04,col,.1);handLine(lx+S*.1,ly-S*.1,lx+S*.3,ly-S*.3,S*.04,col,.1)}write(nm,lx+S*.6,ly,ls,{col});ly+=S*.9})}
  return h;
}

// ```flow  →  nodes + edges, laid out in layers
export function parseFlow(lines){
  const nodes=new Map(),edges=[];let dir="TD";
  const SH={"[":"rect","[[":"rect","(":"round","((":"circle","{":"diamond"};
  const node=part=>{part=part.trim().replace(/;$/,"");if(!part)return null;let m,id,label,shape="rect";
    if(m=part.match(/^([A-Za-z0-9_]+)\s*(\[\[|\(\(|\[|\(|\{)(.*?)(\]\]|\)\)|\]|\)|\})$/)){id=m[1];label=m[3];shape=SH[m[2]]}
    else if(m=part.match(/^(\[\[|\(\(|\[|\(|\{)(.*?)(\]\]|\)\)|\]|\)|\})$/)){label=m[2];id=label;shape=SH[m[1]]}
    else{id=part;label=null}
    label=label&&label.replace(/^["']|["']$/g,"");
    if(!nodes.has(id))nodes.set(id,{id,label:label??id,shape,order:nodes.size});
    else if(label!=null){const n=nodes.get(id);n.label=label;n.shape=shape}
    return id};
  for(const raw of lines){let l=raw.trim();if(!l||/^%%/.test(l))continue;let m;
    if(m=l.match(/^(?:graph|flowchart)\s+(TD|TB|LR|RL|BT)/i)){dir=/LR|RL/i.test(m[1])?"LR":"TD";continue}
    if(m=l.match(/^direction\s*:?\s*(TD|TB|LR|RL|BT|down|right)/i)){dir=/LR|RL|right/i.test(m[1])?"LR":"TD";continue}
    const parts=l.split(/\s*(?:-->|->|==>|=>|→|-\.->|---|--)\s*/);
    // edge labels: A -->|yes| B
    let prevId=null;
    for(let k=0;k<parts.length;k++){let p=parts[k],lab=null,mm;
      if(mm=p.match(/^\|([^|]*)\|\s*(.*)$/)){lab=mm[1];p=mm[2]}
      const id=node(p);if(id==null)continue;
      if(prevId!=null)edges.push({a:prevId,b:id,label:lab});prevId=id}
  }
  return{nodes:[...nodes.values()],edges,dir};
}
export function layoutFlow(F){
  const ids=F.nodes.map(n=>n.id),out=new Map(ids.map(i=>[i,[]])),inn=new Map(ids.map(i=>[i,[]]));
  // drop back edges (cycles) for layering
  const state=new Map(),fwd=[];
  const dfs=u=>{state.set(u,1);for(const e of F.edges.filter(e=>e.a===u)){if(state.get(e.b)===1){e.back=true;continue}fwd.push(e);if(!state.has(e.b))dfs(e.b)}state.set(u,2)};
  for(const i of ids)if(!state.has(i))dfs(i);
  for(const e of fwd){out.get(e.a).push(e.b);inn.get(e.b).push(e.a)}
  const layer=new Map();const L=u=>{if(layer.has(u))return layer.get(u);const p=inn.get(u);const v=p.length?Math.max(...p.map(L))+1:0;layer.set(u,v);return v};
  ids.forEach(L);
  const layers=[];for(const n of F.nodes){const l=layer.get(n.id);(layers[l]=layers[l]||[]).push(n)}
  for(let pass=0;pass<3;pass++)for(let l=1;l<layers.length;l++){const prevPos=new Map(layers[l-1].map((n,i)=>[n.id,i]));
    layers[l].forEach(n=>{const ps=inn.get(n.id).filter(p=>prevPos.has(p)).map(p=>prevPos.get(p));n.bc=ps.length?ps.reduce((a,b)=>a+b,0)/ps.length:n.order});
    layers[l].sort((a,b)=>a.bc-b.bc)}
  return layers;
}
export function drawFlow(F,x0,y0,availW,S,col,dryRun){ // returns {w,h}
  const layers=layoutFlow(F);if(!layers.length)return{w:0,h:0};
  let fs=S*.85;
  const size=(n,fs)=>{const tw=runW(n.label,fs);const w=Math.max(fs*2.6,tw+fs*1.3),h=fs*1.75;
    return n.shape==="diamond"?[w*1.45,h*1.6]:n.shape==="circle"?[Math.max(w,h*1.1)*1.12,Math.max(w,h*1.1)*1.12*.75]:n.shape==="round"?[w*1.12,h*1.15]:[w,h]};
  let gapX,gapY,lw,lh,pos;
  const plan=()=>{gapX=fs*1.1;gapY=fs*1.9;pos=new Map();
    if(F.dir==="LR"){let x=0;let maxH=0;const colW=layers.map(Lr=>Math.max(...Lr.map(n=>size(n,fs)[0])));
      layers.forEach((Lr,li)=>{const hs=Lr.map(n=>size(n,fs)[1]),tot=hs.reduce((a,b)=>a+b,0)+gapY*.6*(Lr.length-1);maxH=Math.max(maxH,tot);x+=li?colW[li-1]/2+gapX*1.6+colW[li]/2:colW[0]/2;Lr._x=x;Lr._h=tot});
      lw=x+colW[colW.length-1]/2;lh=maxH;
      layers.forEach(Lr=>{let y=(lh-Lr._h)/2;Lr.forEach(n=>{const[w,h]=size(n,fs);pos.set(n.id,{x:Lr._x,y:y+h/2,w,h,n});y+=h+gapY*.6})});
    }else{let y=0,maxW=0;const rowH=layers.map(Lr=>Math.max(...Lr.map(n=>size(n,fs)[1])));
      layers.forEach((Lr,li)=>{const ws=Lr.map(n=>size(n,fs)[0]),tot=ws.reduce((a,b)=>a+b,0)+gapX*(Lr.length-1);maxW=Math.max(maxW,tot);y+=li?rowH[li-1]/2+gapY+rowH[li]/2:rowH[0]/2;Lr._y=y;Lr._w=tot});
      lw=maxW;lh=y+rowH[rowH.length-1]/2;
      layers.forEach(Lr=>{let x=(lw-Lr._w)/2;Lr.forEach(n=>{const[w,h]=size(n,fs);pos.set(n.id,{x:x+w/2,y:Lr._y,w,h,n});x+=w+gapX})});}
  };
  plan();while(lw>availW&&fs>S*.5){fs*=.92;plan()}
  if(dryRun)return{w:lw,h:lh+fs*.4};
  const ox=x0+(availW-lw)/2,oy=y0+fs*.2,L=S*.05;
  const clip=(p,tx,ty)=>{const dx=tx-p.x,dy=ty-p.y;if(!dx&&!dy)return[p.x,p.y];
    let t;if(p.n.shape==="rect"||p.n.shape==="round")t=Math.min(Math.abs(p.w/2/(dx||1e-9)),Math.abs(p.h/2/(dy||1e-9)));
    else if(p.n.shape==="diamond")t=1/(Math.abs(dx)/(p.w/2)+Math.abs(dy)/(p.h/2));
    else t=1/Math.sqrt((dx/(p.w/2))**2+(dy/(p.h/2))**2);
    return[p.x+dx*t*1.04,p.y+dy*t*1.04]};
  for(const e of F.edges){const a=pos.get(e.a),b=pos.get(e.b);if(!a||!b)continue;
    if(e.back){ // loop back: route around the side
      const side=F.dir==="LR"?{x:0,y:1}:{x:1,y:0},off=(F.dir==="LR"?Math.max(a.h,b.h):Math.max(a.w,b.w))/2+fs*.9;
      const p1=[ox+a.x+side.x*a.w/2,oy+a.y+side.y*a.h/2],p4=[ox+b.x+side.x*b.w/2,oy+b.y+side.y*b.h/2];
      const p2=[ox+a.x+side.x*off,oy+a.y+side.y*off],p3=[ox+b.x+side.x*off,oy+b.y+side.y*off];
      stroke([p1,p2],L,col);stroke([p2,p3],L,col);handArrow(p3[0],p3[1],p4[0],p4[1],L,col,fs);
      if(e.label)write(e.label,(p2[0]+p3[0])/2+fs*.2,(p2[1]+p3[1])/2,fs*.75,{col});continue}
    const[ax,ay]=clip(a,b.x,b.y),[bx,by]=clip(b,a.x,a.y);
    handArrow(ox+ax,oy+ay,ox+bx,oy+by,L,col,fs);
    if(e.label){const mx=ox+(ax+bx)/2,my=oy+(ay+by)/2;write(e.label,mx+fs*.25,my-fs*.15,fs*.75,{col})}}
  for(const p of pos.values()){const cx=ox+p.x,cy=oy+p.y,n=p.n;
    if(n.shape==="diamond")handDiamond(cx,cy,p.w/2,p.h/2,L,col);
    else if(n.shape==="round"||n.shape==="circle")handEllipse(cx,cy,p.w/2,p.h/2,L,col);
    else handRect(cx-p.w/2,cy-p.h/2,p.w,p.h,L,col);
    const tw=runW(n.label,fs);write(n.label,cx-tw/2,cy+fs*.32,fs,{col})}
  return{w:lw,h:lh+fs*.4};
}
