// Typing directly on the page: double-click a line and a small text box opens in its place.
import{get}from"./store.js";
import{editText,setSetting}from"./projects.js";
import{undoFormat}from"./format.js";
import{geom,inkOf}from"../engine/config.js";
import{LOADED,selectedId}from"./profile.js";
import{placeOf,shiftLines,showItem}from"./select.js";

const PREFIX=/^\s*(TITLE:\s*|#{1,6}\s+|[-*•+]\s+)/i;
let close=null;
export const inlineOpen=()=>!!close;
export function openInline(kind,line,fresh=false){
  close?.(true);
  const at=placeOf(kind,line);if(!at)return;
  const names=kind==="nameBlock",ls=get().text.replace(/\r/g,"").split("\n"),raw=names?"":ls[line],prefix=names?"":(raw.match(PREFIX)||[""])[0],was=names?get().settings.nameblock:raw.slice(prefix.length);
  const G=geom(),font=LOADED.find(f=>f.id===selectedId(get().profile,"body")),k=v=>`calc(var(--k)*${v}px)`;
  const box=document.createElement("div"),t=document.createElement("textarea"),tip=document.createElement("small");
  box.className="inline";t.value=was;t.rows=1;t.spellcheck=true;t.setAttribute("aria-label",names?"Name block":"Text of this line");
  box.style.left=k(names?Math.min(at.x,G.TR-520):G.TL-14);box.style.width=k(names?Math.max(at.w+40,520):G.TR-G.TL+28);box.style.top=k(at.y-8);
  t.style.fontFamily=font?`"${font.family}",PHand`:"PHand,PGreek";t.style.fontSize=k(G.S*(font?font.scale:1.12));t.style.lineHeight=k(G.LH);t.style.minHeight=k(at.h+16);
  t.style.color=`rgb(${inkOf(get().settings.bodyInk)})`;
  tip.textContent=names?"One item per line. Click outside to save, Esc to cancel.":"Enter to save, Esc to cancel";
  box.append(t,tip);at.page.append(box);
  const grow=()=>{t.style.height="0";t.style.height=t.scrollHeight+2+"px"};
  t.addEventListener("input",grow);grow();
  let done=false;
  const end=(save,stay)=>{
    if(done)return;done=true;close=null;const v=t.value.replace(/\r/g,"");box.remove();
    if(!save){if(fresh)undoFormat();return}
    if(names){if(v!==was)setSetting("nameblock",v);return}
    const parts=v.split("\n").map(s=>s.trimEnd()).filter(s=>s.trim());
    if(!parts.length&&fresh){undoFormat();return}
    if(v!==was){const now=get().text.replace(/\r/g,"").split("\n");if(now[line]!==raw)return; // the text changed meanwhile
      now.splice(line,1,...parts.map(s=>prefix+s.trim()));shiftLines(line,parts.length-1);editText(now.join("\n"));if(stay&&parts.length)showItem(line)}
  };
  close=end;
  t.addEventListener("keydown",e=>{
    if(e.isComposing)return;const mod=e.ctrlKey||e.metaKey;
    if(e.key==="Escape"){e.preventDefault();e.stopPropagation();end(false)}
    else if(e.key==="Enter"&&(!names||mod)){e.preventDefault();e.stopPropagation();end(true,true)}
    else if(mod&&/^[sp]$/i.test(e.key))end(true);
  });
  t.addEventListener("blur",()=>end(true));
  for(const ev of["pointerdown","click","dblclick"])box.addEventListener(ev,e=>e.stopPropagation());
  t.focus({preventScroll:true});if(fresh)t.select();else t.setSelectionRange(was.length,was.length);
  box.scrollIntoView({block:"nearest"});
}
