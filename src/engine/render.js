// Lays the blocks out on pages and writes them in ink. Returns one transparent canvas per page.
import{R,N,seed,hash,reseed}from"./random.js";
import{W,H,CFG,HL,LAYOUT,MARKS,SALT,val,geom,inkOf,styleOf}from"./config.js";
import{adv,runW}from"./glyphs.js";
import{g,P,setPage,setPen,setWeight,rgba,handLine,symbol,write,scribble}from"./pen.js";
import{richParts,isMath,richW,writeRich,parseTex,box,splitEq}from"./math.js";
import{parseDoc}from"./parse.js";
import{parseGraph,drawGraph,parseFlow,drawFlow}from"./diagrams.js";
import{FIGS,FIGSIZE,FIGMODE,figKey,tint}from"./figures.js";
export function tokens(text){return text.match(/~~[^~]+~~|[^\s$]*\$[^$]+\$[^\s$]*|\S+/g)||[]}
export function tokW(tk,sz){
  if(tk.rich)return richW(tk.s,sz);
  if(tk.strike)return runW(tk.s,sz,false);
  if(tk.wrong)return runW(tk.wrong,sz)+adv(" ",sz)+runW(tk.s,sz);
  return runW(tk.s,sz,false);
}
export function render(rs=1){
  const G=geom(),{S,LH,snap,TL,TR,TOP,BOT}=G;
  setPen({m:+val("mess"),S,LH});
  const body=inkOf(val("bodyInk")),head=inkOf(val("headInk")),markerOn=val("marker")==="1";
  const baseM=P.m,tired=val("tired"),penAt=val("penChange")?3+((hash(CFG.text||"")^seed)%3):1e9;
  const BW=S*.012,MKH=markerOn; // headings use the marker-weight fonts when "Marker" is on
  const colOf=c=>!c||c==="body"?body:c==="head"?head:inkOf(c);
  const weigh=(st,mk)=>setWeight((+val(mk?"markerWeight":"penWeight")||1)*(+st.weight||1));
  const fit=z=>snap?Math.min(z,LH*1.2):z; // on printed lines, writing can't outgrow its row
  const doc=parseDoc(CFG.text||"");
  const pages=[];let cv,y;
  let curSig="";const sigs=[],hits=[]; // hits: where each item landed, for clicking on the page
  const hit=(kind,b,x,y,w,h)=>hits[hits.length-1].push({kind,line:b?b.line:-1,bullet:!!b?.bullet,id:b?.id,x,y,w,h});
  const newPage=()=>{cv=document.createElement("canvas");cv.width=Math.round(W*rs);cv.height=Math.round(H*rs);setPage(cv.getContext("2d"));g.setTransform(rs,0,0,rs,0,0);pages.push(cv);hits.push([]);sigs.push(curSig+(SALT[pages.length-1]?"~"+SALT[pages.length-1]:""));y=TOP;
    const p=pages.length-1;
    if(tired){P.m=baseM*(1+Math.min(p,6)*.07);P.grow=1+Math.min(p,6)*.007}
    if(p===penAt){for(let i=0;i<3;i++){body[i]=Math.max(0,Math.min(255,body[i]+(i===2?22:6)));head[i]=Math.max(0,Math.min(255,head[i]+(i===2?-12:8)))}} // switched to another pen
  };
  // On lined paper everything moves in whole rows and text sits on the row's line.
  const skip=f=>{y+=snap?Math.round(f)*LH:LH*f};             // blank space of f lines
  const onLine=f=>snap?y+LH-S*.05+N()*S*.02*P.m:y+LH*f;      // baseline of the row at y
  const rows=h=>snap?Math.ceil(h/LH-.05)*LH:h;               // height rounded up to whole rows
  newPage();
  // name block
  const nb=val("nameblock").split("\n").map(s=>s.trim()).filter(Boolean);
  const NB=LAYOUT.nameBlock;
  if(nb.length&&NB.position!=="none"){reseed("nb"+nb.join()+(SALT[0]||""));const ns=fit(S*(+NB.size||.88)),nc=colOf(NB.color),mw=Math.max(...nb.map(s=>runW(s,ns)));let ny=snap?TOP:TOP-10;
    weigh(NB);const ny0=ny,nx=NB.position==="top-left"?TL:NB.position==="top-center"?(W-mw)/2:(G.both?TR:W-110)-mw;
    for(const s of nb){const lx=NB.position==="top-center"?(W-runW(s,ns))/2:nx;write(s,lx+N()*6,snap?ny+LH-S*.05:ny+ns*.7,ns,{col:nc});ny+=snap?LH:LH*.95}
    hit("nameBlock",null,nx,ny0,mw,ny-ny0);y=Math.max(y,snap?ny:ny+LH*.2)}
  const need=h=>{if(y+h>BOT){newPage()}};
  const headLines=(s,sz,sc)=>{const max=TR-TL,out=[];let line="";for(const wd of tokens(s)){const tt=line?line+" "+wd:wd;if(line&&richW(tt,sz,sc)*1.1>max){out.push(line);line=wd}else line=tt}out.push(line);return out};
  let prev=null,eqGroup=[];
  const caseOf=(s,c)=>c==="upper"?s.split(/(\$[^$]+\$)/).map(p=>p.startsWith("$")?p:p.toUpperCase()).join(""):c==="lower"?s.split(/(\$[^$]+\$)/).map(p=>p.startsWith("$")?p:p.toLowerCase()).join(""):s;
  const heading=(b,firstH,nextH,boldK)=>{ // draws a (possibly wrapped) heading in the given style
    const st=styleOf(b.t,b.line),sz=fit(S*(+st.size||1)),sc=st.case==="smallcaps",col=colOf(st.color),mk=MKH&&st.marker!==false;
    weigh(st,mk);
    headLines(caseOf(b.text,st.case),sz,sc).forEach((ln,k)=>{
      if(k)need(LH*nextH);
      const w=richW(ln,sz,sc),x0=st.align==="center"?(W-w)/2:st.align==="right"?TR-w:(k?TL:TL+S*(+st.indent||0));
      const base=onLine(.86),drift=lineDrift(),xs=x0+N()*S*(st.align==="center"?.3:.15);
      const xe=writeRich(ln,xs,base,sz,{col,bold:BW*boldK,sc,mk,drift});
      hit(b.t,b,x0,y+LH*.05,w,LH);
      if(st.underline&&st.underline!=="none"){const uy=base+S*.2;handLine(xs,uy+drift(xs),xe,uy+drift(xe)+N()*2,S*(mk?.06:.04),col,.5);if(st.underline==="double")handLine(xs,uy+S*.17+drift(xs),xe,uy+S*.17+drift(xe)+N()*2,S*(mk?.05:.035),col,.5)}
      y+=snap?LH:LH*(k?nextH:firstH)+(st.underline==="double"?S*.15:0);
    });
  };
  const lineDrift=()=>{const k=snap?.35:1,sl=N()*.007*P.m*k,wv=N()*S*.06*P.m*k,ph=R()*6;return x=>sl*(x-TL)+wv*Math.sin(x/250+ph)};
  const flushEq=()=>{
    if(!eqGroup.length)return;
    curSig="EQ"+JSON.stringify(eqGroup)+JSON.stringify(eqGroup.map(e=>MARKS[e.line]))+"@"+Math.round(y);sigs[sigs.length-1]+="\n"+curSig;
    const eqs=eqGroup.map(e=>{const[l,r]=splitEq(e.tex),st=styleOf("equations",e.line),z=S*(+st.size||1),col=colOf(st.color);return{b:e,st,z,frac:/\\[dt]?frac/.test(e.tex),L:l?box(parseTex(l),z,col):null,Rb:box(parseTex(r),z,col)}});
    const lw=Math.max(0,...eqs.map(r=>r.L?r.L.w+S*.42:0)),rw=Math.max(...eqs.map(r=>r.Rb.w)),tw=TR-TL;
    let eqx=LAYOUT.equations.align==="left"?TL+S*1.2+lw:TL+Math.max(S,(tw-(lw+rw))/2)+lw;
    if(eqx+rw>TR)eqx=Math.max(TL+lw,TR-rw);
    if(!snap)y+=LH*.25;
    for(const r of eqs){
      const a=Math.max(r.Rb.a,r.L?r.L.a:0),d=Math.max(r.Rb.d,r.L?r.L.d:0),mid=r.frac?r.z*.3:0;
      // lined paper: plain steps sit on the line; a fraction puts its bar on the line, one part in the row above and one below
      const up=Math.max(1,Math.ceil((a-mid)/LH-.1)),down=r.frac?Math.max(1,Math.ceil((d+mid)/LH-.1)):d>LH*.55?1:0;
      const h=snap?(up+down)*LH:Math.max(LH*1.05,a+d+S*.55);
      need(h);
      const base=snap?y+up*LH+(mid||-S*.05):y+(h-(a+d))/2+a,ox=N()*S*.15*P.m;
      weigh(r.st);hit("equations",r.b,eqx-(r.L?S*.42+r.L.w:0),base-a,(r.L?S*.42+r.L.w:0)+r.Rb.w,a+d);
      if(r.L)r.L.draw(eqx-S*.42-r.L.w+ox,base);
      r.Rb.draw(eqx+ox,base);y+=h;
    }
    if(!snap)y+=LH*.25;eqGroup=[];
  };
  // a heading moves to the next page together with the drawing right below it
  const drawingBelow=i=>{let k=i+1;while(doc[k]&&/^(gap|h[123])$/.test(doc[k].t))k++;const n=doc[k];if(!n)return 0;
    const h=n.t==="flow"?drawFlow(parseFlow(n.lines),TL,0,TR-TL,S,body,true).h:n.t==="graph"&&parseGraph(n.lines).rows.length?(TR-TL)*.78*.62+LH:0;
    return h?h+LH*(k-i+1.5):0};
  for(const[i,b]of doc.entries()){
    if(b.t!=="eq")flushEq();
    reseed(JSON.stringify(b)+pages.length+(SALT[pages.length-1]||""));
    curSig=JSON.stringify(b)+"@"+Math.round(y)+(b.t==="fig"?"#"+(FIGS[b.id]?"i"+figKey(FIGS[b.id])+(FIGS[b.id]._v||""):"none")+"/"+(FIGSIZE[b.id]??75)+(FIGMODE[b.id]?.mode||""):"")+(MARKS[b.line]?JSON.stringify(MARKS[b.line]):"");sigs[sigs.length-1]+="\n"+curSig;
    if(b.t==="gap"){if(prev==="title"||!prev)continue;if(prev!=="gap"){if(!snap)y+=LH*.45;else if(!/^h\d|page/.test(prev)&&y>TOP)y+=LH}prev="gap";continue}
    if(b.t==="page"){newPage();prev="page";continue}
    if(/^h\d$/.test(b.t)){const h=drawingBelow(i);if(h<(BOT-TOP)*.7)need(h)}
    if(b.t==="title"){need(LH*1.2);heading(b,1.15,1.1,.8);prev="title";continue}
    if(prev==="title")skip(.6);
    if(b.t==="h1"){
      if(y>TOP+LH&&!(snap&&/gap|title/.test(prev)))skip(+LAYOUT.h1.spaceBefore||0);need(LH*2.4);heading(b,1.3,1.1,1);prev="h1";continue}
    if(b.t==="h2"){
      if(prev!=="h1"&&y>TOP+LH&&!(snap&&prev==="gap"))skip(+LAYOUT.h2.spaceBefore||0);need(LH*2.2);heading(b,1.2,1.05,.9);prev="h2";continue}
    if(b.t==="h3"){
      if(prev==="p"||prev==="table"||prev==="eq"||prev==="code")skip(+LAYOUT.h3.spaceBefore||0);need(LH*2);heading(b,1.15,1.05,.6);prev="h3";continue}
    if(b.t==="eq"){eqGroup.push(b);prev="eq";continue}
    if(b.t==="p"){
      const st=styleOf("body",b.line),Z=fit(S*(+st.size||1)),lh=snap?LH:LH*Math.max(1,+st.size||1),col=colOf(st.color),pm=MKH&&!!st.marker;weigh(st,pm);
      let hlOn=false;
      const toks=tokens(b.text).map(s0=>{
        let s=s0,hl=hlOn;
        if(s.startsWith("==")){s=s.slice(2);hl=true;hlOn=true}
        if(s.endsWith("==")||/==[.,;:!?)]*$/.test(s)){s=s.replace(/==([.,;:!?)]*)$/,"$1");hlOn=false}
        const tk=mk(s);tk.hl=hl||!!st.hl;return tk});
      function mk(s){
        if(/\$[^$]+\$/.test(s))return{rich:true,s};
        if(s.startsWith("~~"))return{strike:true,s:s.slice(2,-2)};
        const tk={s};const lvl=+val("mistakes");
        if(lvl&&/^[a-zA-Z]{5,}[.,]?$/.test(s)&&R()<.012*lvl){const w=s.replace(/[.,]$/,"");const cut=2+Math.floor(R()*(w.length-3));
          tk.wrong=R()<.5?w.slice(0,cut):w.slice(0,cut)+w[cut+1]+w[cut]}
        return tk}
      const bst=LAYOUT.bullets.style,bInd=b.bullet&&bst!=="margin-dot"?Z*1.15:0;
      const sp=adv(" ",Z)*(+LAYOUT.body.wordGap||1.25),maxW=TR-TL-bInd;
      const lines=[];let cur=[],cw=0;
      for(const tk of toks){const w=tokW(tk,Z);if(cur.length&&cw+sp+w>maxW){lines.push({toks:cur,w:cw});cur=[];cw=0}cur.push(tk);cw+=(cur.length>1?sp:0)+w}
      if(cur.length)lines.push({toks:cur,w:cw,last:true});
      if(prev==="h2"||prev==="h3")skip(.05);
      lines.forEach((L,li)=>{
        let mA=0,mD=0;for(const tk of L.toks)if(tk.rich)for(const p of richParts(tk.s))if(isMath(p)){const bx=box(parseTex(p.slice(1,-1)),Z,col);mA=Math.max(mA,bx.a);mD=Math.max(mD,bx.d)}
        const exT=snap?Math.max(0,Math.ceil((mA-lh*.85)/lh))*lh:Math.max(0,mA-Z*.85),exB=snap?Math.max(0,Math.ceil((mD-lh*.62)/lh))*lh:Math.max(0,mD-Z*.3);
        need(lh+exT+exB);y+=exT;const base=snap?onLine(.8):y+lh*.8,drift=lineDrift();
        let gap=sp;
        if(val("justify")&&!L.last&&L.toks.length>1){const ex=(maxW-L.w)/(L.toks.length-1);if(ex<sp*2.2)gap=sp+ex}
        if(b.bullet&&li===0){const by=base-Z*.3+drift(TL);
          if(bst==="margin-dot"||bst==="dot"){g.fillStyle=rgba(col,.92);g.beginPath();g.arc((bst==="dot"?TL+Z*.35:TL-Z*1.25)+N()*3,by,Z*.085,0,7);g.fill()}
          else if(bst==="dash")handLine(TL+Z*.1,by,TL+Z*.65,by+N()*1.5,Z*.05,col,.2);
          else if(bst==="arrow")symbol("→",TL-Z*.05,base+drift(TL),Z*.95,col,0);
          else if(bst==="star")symbol("*",TL+Z*.05,base+Z*.18+drift(TL),Z*1.1,col,0);}
        let x=TL+bInd+N()*Z*.12*P.m;
        let hlStart=null;
        const hlEnd=(xe)=>{if(hlStart==null)return;const y0=base-Z*.72,y1=base+Z*.18,j=()=>N()*Z*.06;
          g.save();g.globalCompositeOperation="destination-over";g.fillStyle=HL;g.beginPath();
          g.moveTo(hlStart-Z*.12+j(),y0+drift(hlStart)+j());g.lineTo(xe+Z*.12+j(),y0+drift(xe)+j());g.lineTo(xe+Z*.1+j(),y1+drift(xe)+j());g.lineTo(hlStart-Z*.1+j(),y1+drift(hlStart)+j());g.closePath();g.fill();g.restore();hlStart=null};
        const xs=x,top=y;
        L.toks.forEach((tk,k)=>{
          if(k)x+=gap*(1+N()*.18*P.m);
          if(tk.hl&&hlStart==null)hlStart=x;
          if(!tk.hl&&hlStart!=null)hlEnd(x-gap);
          const fin=()=>{if(tk.hl&&(k===L.toks.length-1))hlEnd(x)};
          try{drawTok()}finally{fin()}
          function drawTok(){
          if(tk.rich){x=writeRich(tk.s,x,base,Z,{col,drift,mk:pm});return}
          if(tk.strike){const x0=x;x=write(tk.s,x,base,Z,{col,drift,mk:pm});scribble(x0,x,base+drift(x0),Z,col);return}
          if(tk.wrong){const x0=x;x=write(tk.wrong,x,base,Z,{col,drift,mk:pm});scribble(x0-3,x+3,base+drift(x0),Z,col);x+=adv(" ",Z)}
          x=write(tk.s,x,base,Z,{col,drift,mk:pm});
          }
        });
        if(st.underline==="single"||st.underline==="double"){handLine(xs,base+Z*.2+drift(xs),x,base+Z*.2+drift(x)+N()*2,Z*(pm?.055:.04),col,.5);if(st.underline==="double")handLine(xs,base+Z*.33+drift(xs),x,base+Z*.33+drift(x)+N()*2,Z*.035,col,.5)}
        hit("body",b,xs,top-exT,x-xs,lh+exT+exB);
        y+=lh+exB;
      });
      skip(.12);prev="p";continue;
    }
    if(b.t==="table"){
      const rows=b.rows,nc=Math.max(...rows.map(r=>r.length)),pad=S*.4,st=styleOf("tables",b.line),col=colOf(st.color),hc=colOf(st.header),lh=snap?LH:LH*Math.max(1,+st.size||1);let tsz=S*.95*(+st.size||1);if(snap)tsz=Math.min(tsz,LH);weigh(st);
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
      const rh=rl.map(r=>Math.max(...r.map(l=>l.length))*(snap?lh:lh*.92)+(snap?0:lh*.2));
      const x0=TL-S*.45;if(!snap)y+=lh*.35;else if(prev!=="gap"&&y>TOP)y+=lh;
      let ri=0;
      while(ri<rows.length){
        need(rh[ri]+(ri===0&&rows.length>1?rh[1]:0)+(snap?0:lh*.2));
        const top=y,drawn=[];
        while(ri<rows.length&&(!drawn.length||y+rh[ri]<=BOT)){drawn.push(ri);
          const rowTop=y;let cx=x0;
          rl[ri].forEach((cell,ci)=>{
            cell.forEach((ln,k)=>{const lw=richW(ln,tsz),bx=ci===0||cell.length>1?cx+pad:cx+(cw[ci]-lw)/2;
              writeRich(ln,bx+N()*S*.1,snap?rowTop+lh*(k+1)-S*.17:rowTop+lh*(.78+k*.92)+S*.05,tsz,{col:ri===0?hc:col,bold:ri===0?BW*.5:0})});
            cx+=cw[ci]});
          y+=rh[ri];ri++;
          if(drawn.length===1&&drawn[0]===0||val("rowLines")&&ri<rows.length&&y+rh[ri]<=BOT)handLine(x0,y,x0+tw,y+N()*2,S*.045,col,.6);
        }
        const bot=y;hit("tables",b,x0,top,tw,bot-top);const lw=S*.05;
        handLine(x0,top,x0+tw,top+N()*2,lw,col);handLine(x0,bot,x0+tw,bot+N()*2,lw,col);
        let cx=x0;for(let c=0;c<=nc;c++){handLine(cx+N()*2,top,cx+N()*2,bot,lw,col,.7);cx+=cw[c]||0}
        if(ri<rows.length)newPage();
      }
      skip(.45);prev="table";continue;
    }
    if(b.t==="code"){
      skip(.15);const st=styleOf("code",b.line),col=colOf(st.color),lh=snap?LH:LH*Math.max(1,+st.size||1),cs=fit(S*.95*(+st.size||1)),ind=adv(" ",cs)*.62;
      weigh(st);
      for(const ln of b.lines){
        if(!ln.trim()){skip(.5);continue}
        need(lh);const lead=ln.length-ln.trimStart().length,drift=lineDrift();
        write(ln.trim(),TL+S*.25+lead*ind+N()*S*.08,snap?onLine(.8):y+lh*.8,cs,{col,drift});hit("code",b,TL,y,TR-TL,lh);y+=lh;
      }
      skip(.25);prev="code";continue;
    }
    if(b.t==="graph"){
      const st=styleOf("diagrams",b.line),col=colOf(st.color),Gd=parseGraph(b.lines);weigh(st);if(!Gd.rows.length){prev="graph";continue}
      const gw=(TR-TL)*.78,gh=gw*.62,cap=Gd.title?(snap?LH:LH*1.1):0;
      const room=rows(gh);need(room+cap+LH*.6);skip(.3);
      const gy=y;y+=drawGraph(Gd,TL+(TR-TL-gw)/2,y,gw,room,S,col,snap?{sq:val("paper")==="ruled"?LH:G.sq,row:LH,y0:TOP,x:val("paper")!=="ruled"}:null);
      if(Gd.title){const ts=S*.9,tw=runW(Gd.title,ts),tx=TL+(TR-TL-tw)/2;const cb=snap?y+LH-S*.05:y+LH*.55;write(Gd.title,tx,cb,ts,{col});handLine(tx,cb+LH*.2,tx+tw,cb+LH*.2+N()*2,S*.035,col,.4);y+=cap}
      hit("diagrams",b,TL+(TR-TL-gw)/2,gy,gw,y-gy);
      skip(.4);prev="graph";continue;
    }
    if(b.t==="flow"){
      const st=styleOf("diagrams",b.line),col=colOf(st.color),F=parseFlow(b.lines);weigh(st);if(!F.nodes.length){prev="flow";continue}
      const d=drawFlow(F,TL,0,TR-TL,S,col,true);
      const room=rows(d.h+(snap?S*.5:0));need(room+(snap?0:LH*.6));skip(.3);drawFlow(F,TL,y+(room-d.h)/2,TR-TL,S,col,false);hit("diagrams",b,TL+(TR-TL-d.w)/2,y,d.w,room);y+=room;skip(.4);prev="flow";continue;
    }
    if(b.t==="fig"){
      const im=FIGS[b.id];
      if(!im){need(LH*3);hit("fig",b,TL,y+LH*.2,TR-TL,LH*2.4);g.setLineDash([14,10]);g.strokeStyle="rgba(120,130,150,.7)";g.lineWidth=3;g.strokeRect(TL,y+LH*.2,TR-TL,LH*2.4);g.setLineDash([]);
        g.font=`${S*.6}px sans-serif`;g.fillStyle="rgba(120,130,150,.9)";g.fillText(`Figure ${b.id+1}: ${b.desc||""} (upload your drawing on the left)`.slice(0,90),TL+S*.5,y+LH*1.6);y+=LH*3;prev="fig";continue}
      const ink=(FIGMODE[b.id]?.mode||"ink")==="ink"?tint(im,body):im;
      const pct=(FIGSIZE[b.id]??75)/100;
      let fw=(TR-TL)*pct,fh=fw*im.height/im.width;const maxH=BOT-TOP-LH;
      if(fh>maxH){fh=maxH;fw=fh*im.width/im.height}
      const room=BOT-y-LH*.6;
      if(fh>room&&val("figFit")&&room/fh>=.6){fw*=room/fh;fh=room} // squeeze into the space left, like a student would
      need(fh+LH*.6);hit("fig",b,TL+(TR-TL-fw)/2,y+LH*.3,fw,fh);g.save();g.translate(TL+(TR-TL-fw)/2+fw/2,y+LH*.3+fh/2);g.rotate(N()*.006);g.drawImage(ink,-fw/2,-fh/2,fw,fh);g.restore();
      y+=rows(fh+LH*.6);prev="fig";continue;
    }
  }
  flushEq();
  setWeight(1);pages.sig=sigs;pages.hits=hits;
  return pages;
}
