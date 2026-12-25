// Everything the drawing code needs to know about the current project: page size, inks, settings, layout.
export let W=1654,H=2339; // page size in px @ 200dpi (A4 by default)
export const SIZES={a4:{w:1654,h:2339,mm:[210,297]},letter:{w:1700,h:2200,mm:[215.9,279.4]},legal:{w:1700,h:2800,mm:[215.9,355.6]}};
export const INKS={black:[24,24,30],blue:[25,55,165],green:[20,110,60],red:[185,35,40],purple:[95,45,150],brown:[112,66,30],pencil:[98,98,104]};
export const inkOf=v=>{if(INKS[v])return[...INKS[v]];const m=/^#([0-9a-f]{6})$/i.exec(v||"");return m?[0,2,4].map(i=>parseInt(m[1].slice(i,i+2),16)):[...INKS.black]};
export const HLS={yellow:"rgba(255,224,64,.55)",green:"rgba(120,230,120,.45)",pink:"rgba(255,140,190,.45)",orange:"rgba(255,170,70,.5)"};
export const SETTINGS=["scan","paper","bodyInk","headInk","hlColor","size","mess","mistakes","marker","tired","penChange","justify","figFit","rowLines","bleed","nameblock","pageSize","smudge","margins","lineGap","penWeight","markerWeight"];
export const DEFAULTS={scan:"clean",paper:"plain",margins:"left",lineGap:"8",bodyInk:"black",headInk:"blue",hlColor:"yellow",size:"47",mess:"1",mistakes:"0",marker:"1",penWeight:"1",markerWeight:"1",tired:true,penChange:true,justify:true,figFit:true,rowLines:false,bleed:"back",pageSize:"a4",smudge:"0",nameblock:"Your Name\nClass - Section\nRoll No."};
export let CFG={},HL=HLS.yellow;
export const val=k=>CFG[k];
export let MARKS={}; // formatting of single items: line number in the text -> style, with w:{word number: style} for parts of a line
export function configure(settings,text,style,marks){
  CFG={...settings,text};MARKS=marks||{};LAYOUT=mergeLayout(BASE,style);
  HL=HLS[CFG.hlColor]||HLS.yellow;const p=SIZES[CFG.pageSize]||SIZES.a4;W=p.w;H=p.h;
}
export let SALT={}; // per-page extra seed, set by "Redo this page"
export const setSalt=v=>{SALT=v};

/* ---------- how each kind of item looks ----------
   Defaults, then the profile's layout, then this project's style, then the marks on single items.
   color: "head" / "body" (the two main pens), an ink name, or "#rrggbb". size and weight are multiples. */
export const DEFAULT_LAYOUT={
  nameBlock:{position:"top-right",size:.88,color:"body"},
  title:{align:"center",case:"smallcaps",color:"head",size:1.12,underline:"none",marker:true},
  h1:{align:"left",case:"smallcaps",color:"head",size:1.15,underline:"none",marker:true,indent:-.35,spaceBefore:.55},
  h2:{align:"left",case:"as-is",color:"body",size:1.02,underline:"none",marker:true,indent:-.4,spaceBefore:.4},
  h3:{align:"left",case:"as-is",color:"head",size:1.02,underline:"none",marker:true,indent:-.3,spaceBefore:.3},
  bullets:{style:"margin-dot"},
  body:{lineHeight:1.3,wordGap:1.25,align:"left",color:"body",size:1,underline:"none",marker:false},
  equations:{align:"center",color:"body",size:1},
  tables:{header:"head",color:"body",size:1},
  code:{color:"body",size:1},
  diagrams:{color:"body"}
};
export let LAYOUT=JSON.parse(JSON.stringify(DEFAULT_LAYOUT));let BASE={};
export function mergeLayout(...layers){const out=JSON.parse(JSON.stringify(DEFAULT_LAYOUT));for(const l of layers)for(const k in l||{})if(out[k]&&typeof l[k]==="object")Object.assign(out[k],l[k]);return out}
export function geom(){
  // On lined, graph and dotted paper the printed lines set the spacing: one row of writing per line
  // (two squares on graph paper). Row k sits on the line at TOP+(k+1)*LH.
  const snap=val("paper")!=="plain",both=val("margins")==="both",LH0=(+val("lineGap")||8)*200/25.4;
  const S=snap?Math.min(+val("size"),LH0*.9):+val("size"),LH=snap?LH0:Math.round(S*(+LAYOUT.body.lineHeight||1.3));
  return{S,LH,snap,both,sq:LH/2,ML:150,MR:W-150,TL:185,TR:both?W-180:W-120,TOP:150,BOT:H-130+(snap?1:0)};
}
export const setLayout=l=>{BASE=l||{}};
export const styleOf=(kind,line)=>MARKS[line]?{...LAYOUT[kind],...MARKS[line]}:LAYOUT[kind];
