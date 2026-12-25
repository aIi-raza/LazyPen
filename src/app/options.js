// Every choice in the sections about the look, and a check that loaded settings only contain valid ones.
import{SETTINGS,DEFAULTS}from"../engine/config.js";
export const LOOKLIST=[["clean","Scanner app","#fbfbf9"],["warm","Warm paper","#f1e9d4"],["magic","Magic colour","#ffffff"],["gray","Photocopy","#e9e9e9"],["bw","Black & white","#ffffff"],["photo","Phone photo","linear-gradient(135deg,#f0ede6,#b9b4a8)"],["none","Digital","#ffffff"]];
export const INKLIST=[["black","Black"],["blue","Blue"],["red","Red"],["green","Green"],["purple","Purple"],["brown","Brown"],["pencil","Pencil"]];
export const OPTIONS={
  scan:LOOKLIST,
  pageSize:[["a4","A4"],["letter","US Letter"],["legal","US Legal"]],
  paper:[["plain","Plain"],["ruled","Lined"],["grid","Graph (squares)"],["dots","Dotted"]],
  margins:[["left","Left side"],["both","Both sides"],["none","None"]],
  lineGap:[["7","Narrow (7 mm)"],["8","Normal (8 mm)"],["9","Wide (9 mm)"],["10","Extra wide (10 mm)"]],
  bodyInk:INKLIST,headInk:INKLIST,
  hlColor:[["yellow","Yellow"],["green","Green"],["pink","Pink"],["orange","Orange"]],
  bleed:[["back","Written on both sides (mirrored back of each sheet)"],["below","One side only (faint sheet underneath)"],["off","None"]],
  marker:[["1","Marker (bolder)"],["0","Same pen"]],
  mistakes:[["0","None"],["1","Rare"],["2","Some"]],
  smudge:[["0","None"],["1","Rare"],["2","A few"]]
};
export const RANGES={size:[36,60,1],mess:[0,2,.05],penWeight:[.4,2,.1],markerWeight:[.4,2,.1]};
// Before LazyPen 4.4 the margin line was part of the paper type
export const migrate=s=>!s||s.margins!=null||s.paper==null?{...s}:{...s,paper:s.paper==="margin"?"plain":s.paper,margins:s.paper==="plain"?"none":"left"};
export function cleanSettings(s){
  s=migrate(s);const out={...DEFAULTS};
  for(const k of SETTINGS){let v=s?.[k];if(v==null)continue;
    if(k==="bleed"&&typeof v==="boolean")v=v?"back":"off"; // older projects
    if(typeof DEFAULTS[k]==="boolean"){out[k]=!!v;continue}
    v=String(v);
    if(OPTIONS[k]&&!(/Ink$/.test(k)&&/^#[0-9a-f]{6}$/i.test(v))&&!OPTIONS[k].some(o=>o[0]===v)&&!(k==="paper"&&/^own:\w+$/.test(v)))continue;
    if(RANGES[k]){if(v.trim()===""||isNaN(+v))continue;v=String(Math.min(RANGES[k][1],Math.max(RANGES[k][0],+v)))}
    out[k]=v}
  return out;
}
