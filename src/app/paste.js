// Pasting from ChatGPT, Word or a website: headings, bullets, tables and equations become LazyPen's format.
const TEXT=3,ELEMENT=1;
// Text that is already written with marks (LazyPen, or Markdown from an AI): only the equation signs differ
export const looksMarked=t=>/^\s*(TITLE:|#{1,6}\s|\$\$|```|\[\[|\\\[)/im.test(t)||/^\s*\|.*\|\s*$/m.test(t)||/\\\(.+?\\\)/.test(t);
export function tidyMarked(t){
  return t.replace(/\r/g,"").split(/(^[ \t]*```[\s\S]*?^[ \t]*```[ \t]*$)/m).map((part,i)=>i%2?part:part
    .replace(/^[ \t]*\\\[\s*([\s\S]*?)\s*\\\][ \t]*$/gm,(_,m)=>equation(m)).replace(/\\\[\s*([\s\S]*?)\s*\\\]/g,(_,m)=>"\n"+equation(m)+"\n")
    .replace(/^[ \t]*\$\$[ \t]*\n([\s\S]*?)\n[ \t]*\$\$[ \t]*$/gm,(_,m)=>equation(m))
    .replace(/\\\(\s*(.+?)\s*\\\)/g,"$$$1$$").replace(/^(\s*)\d+\\\./gm,m=>m.replace("\\",""))).join("");
}
function equation(tex){ // one step per line
  return tex.replace(/\\(begin|end)\{[a-z]+\*?\}(\{[^}]*\})?/g,"").replace(/&/g,"").replace(/\\tag\{[^}]*\}/g,"").split(/\\\\(?:\[[^\]]*\])?|\n/).map(s=>s.trim()).filter(Boolean).map(s=>`$$ ${s} $$`).join("\n");
}
const texOf=el=>el.querySelector?.('annotation[encoding="application/x-tex"]')?.textContent??el.getAttribute?.("data-tex")??el.getAttribute?.("data-latex")??el.getAttribute?.("alttext")??null;
const MATH=".katex-display,.katex,mjx-container,math,.mwe-math-element,[data-tex],[data-latex]",OFF="script,style,button,svg,title,meta,link,head,.sr-only,[hidden]";
const mathOf=el=>{const t=texOf(el);if(t==null)return null;return{tex:t.trim().replace(/^\{\\displaystyle\s*([\s\S]*)\}$/,"$1").trim(),block:el.matches(".katex-display,[display=block],[display=true],.mwe-math-element-block")||!!el.closest(".katex-display")||!!el.querySelector("math[display=block]")}};
const BLOCK=/^(P|DIV|SECTION|ARTICLE|UL|OL|LI|TABLE|H[1-6]|PRE|BLOCKQUOTE|HR|FIGURE|DL|DT|DD|MAIN|HEADER|FOOTER|TR|TBODY|DETAILS|SUMMARY)$/;
const small=s=>s.replace(/[\s\u00a0]+/g," ");
function inline(node){ // text inside a line
  if(node.nodeType===TEXT)return small(node.data);
  if(node.nodeType!==ELEMENT||node.matches(OFF))return"";
  if(node.matches(MATH)){const m=mathOf(node);if(m)return m.block?`\n${equation(m.tex)}\n`:`$${m.tex}$`}
  if(node.tagName==="BR")return"\n";
  const s=[...node.childNodes].map(inline).join(""),t=s.trim(),st=node.getAttribute("style")||"";
  const around=(a,b=a)=>t?s.replace(t,()=>a+t+b):s;
  if(!t||/[\n$]/.test(t))return s;
  if(node.tagName==="MARK"||/background(-color)?\s*:\s*(yellow|#ff0|#ffff00|rgb\(255,\s*255,\s*0\))|mso-highlight/i.test(st))return around("==");
  if(/^(S|DEL|STRIKE)$/.test(node.tagName))return around("~~");
  if(node.tagName==="SUP"&&!node.querySelector("a")&&/^[\w+\-−]{1,4}$/.test(t))return`$^{${t}}$`;
  if(node.tagName==="SUB"&&/^[\w+\-−]{1,4}$/.test(t))return`$_{${t}}$`;
  return s;
}
// x + $^{2}$ -> $x^{2}$
const joinMath=s=>s.replace(/([A-Za-z0-9)]+)\$([\^_]\{[^}]*\})\$(?:\$([\^_]\{[^}]*\})\$)?/g,(_,a,b,c)=>`$${a}${b}${c||""}$`);
const oneLine=s=>joinMath(s).replace(/ *\n */g,"\n").replace(/^[ \n]+|[ \n]+$/g,"");
const allBold=el=>{const t=el.textContent.trim();if(!t||t.length>70||/[.,;]$/.test(t))return false;let b=0;for(const x of el.querySelectorAll("b,strong,[style*='font-weight']"))if(!x.parentElement.closest("b,strong")&&(x.matches("b,strong")||/font-weight\s*:\s*(bold|[6-9]00)/i.test(x.getAttribute("style"))))b+=x.textContent.trim().length;return b>=t.length};
export function fromHtml(html){
  const doc=new DOMParser().parseFromString(html.replace(/<!--\[if[\s\S]*?<!\[endif\]-->/g,""),"text/html"),out=[]; // Word hides its bullets in comments like these
  const heads=[...doc.querySelectorAll("h1,h2,h3,h4,h5,h6")].filter(h=>h.textContent.trim()),levels=[...new Set(heads.map(h=>+h.tagName[1]))].sort();
  // a single biggest heading at the very top is the title
  const title=heads.length>1&&heads.filter(h=>+h.tagName[1]===levels[0]).length===1&&+heads[0].tagName[1]===levels[0]&&levels.length>1&&!/^\W*(q|question|part|exercise|problem|task)?[\s.:#-]*\(?\d/i.test(heads[0].textContent)?heads[0]:null,rank=title?levels.slice(1):levels;
  const put=(s,gap)=>{if(!s)return;if(gap&&out.length&&out[out.length-1]!=="")out.push("");out.push(...s.split("\n"))};
  function list(el,depth){let n=+el.getAttribute("start")||1;
    for(const li of el.children){if(li.tagName!=="LI"){if(/^(UL|OL)$/.test(li.tagName))list(li,depth+1);continue}
      let own="";const rest=[];for(const c of li.childNodes){if(c.nodeType===ELEMENT&&/^(UL|OL|TABLE|PRE)$/.test(c.tagName))rest.push(c);else own+=c.nodeType===ELEMENT&&BLOCK.test(c.tagName)?" "+inline(c)+" ":inline(c)}
      const t=oneLine(own).split("\n").filter(Boolean);t.forEach((l,i)=>put(i?l:(el.tagName==="OL"?`${n}. `:"- ")+l));n++;for(const r of rest)block(r,depth+1)}}
  function table(el){const rows=[...el.querySelectorAll("tr")].filter(r=>r.closest("table")===el).map(r=>[...r.children].map(c=>oneLine(inline(c)).replace(/\n+/g," ").replace(/\|/g,"/"))).filter(r=>r.some(Boolean));if(!rows.length)return;
    if(rows.every(r=>r.length===1)){rows.forEach(r=>put(r[0]));return} // a box around text, not a table
    const n=Math.max(...rows.map(r=>r.length)),line=r=>"| "+[...r,...Array(n-r.length).fill("")].join(" | ")+" |";put([line(rows[0]),"|"+Array(n).fill("---").join("|")+"|",...rows.slice(1).map(line)].join("\n"),true);out.push("")}
  function block(el,depth=0){
    if(el.nodeType===TEXT){put(oneLine(small(el.data)));return}
    if(el.nodeType!==ELEMENT||el.matches(OFF))return;const tag=el.tagName;
    if(/^H[1-6]$/.test(tag)){const t=oneLine(inline(el)).replace(/\n/g," ");if(t)put(el===title?"TITLE: "+t:"#".repeat(Math.min(3,rank.indexOf(+tag[1])+1))+" "+t,el!==title);return}
    if(tag==="UL"||tag==="OL"){list(el,depth);return}
    if(tag==="TABLE"){table(el);return}
    if(tag==="PRE"){const code=el.querySelector("code")||el;put("```\n"+code.textContent.replace(/\r/g,"").replace(/^\n|\s+$/g,"")+"\n```",true);out.push("");return}
    if(tag==="HR"){if(out.length&&out[out.length-1]!=="")out.push("");return} // a line on a website is not a new page
    if(el.matches(MATH)){const m=mathOf(el);if(m){put(equation(m.tex));return}}
    const word=/MsoListParagraph|mso-list\s*:/i.test((el.className||"")+(el.getAttribute("style")||""));
    if(word){const s=oneLine(inline(el)).replace(/\n/g," "),m=s.match(/^(\d+[.)]|[a-z][.)]|[·•o§▪\-–])\s*(.+)$/);put(m&&/\d|^[a-z][.)]/.test(m[1])?`${m[1]} ${m[2]}`:"- "+(m?m[2]:s));return}
    if([...el.children].some(c=>BLOCK.test(c.tagName)||c.matches(".katex-display")||c.querySelector("p,div,ul,ol,table,h1,h2,h3,h4,h5,h6,pre"))){ // a container: words between the blocks are lines too
      let run="";const flush=()=>{put(oneLine(run));run=""};
      for(const c of el.childNodes){if(c.nodeType===ELEMENT&&(BLOCK.test(c.tagName)||c.matches(".katex-display")||c.querySelector("p,div,ul,ol,table,h1,h2,h3,h4,h5,h6,pre"))){flush();block(c,depth)}else run+=inline(c)}flush();return}
    const t=oneLine(inline(el));if(!t)return;if(!/\n/.test(t)&&allBold(el))put("### "+t);else put(t);
  }
  let run="";const flush=()=>{put(oneLine(run));run=""};
  for(const c of doc.body.childNodes){if(c.nodeType===ELEMENT&&(BLOCK.test(c.tagName)||c.matches(".katex-display")||c.querySelector("p,div,ul,ol,table,h1,h2,h3,h4,h5,h6,pre,li")))flush(),block(c);else run+=inline(c)}flush();
  return out.join("\n").replace(/\n{3,}/g,"\n\n").trim();
}
// cells copied from Excel or Sheets as plain text
const fromCells=t=>{const r=t.replace(/\r/g,"").replace(/\n+$/,"").split("\n").map(l=>l.split("\t"));if(r.length<2||r[0].length<2||r.some(l=>l.length!==r[0].length))return null;
  const line=l=>"| "+l.map(c=>c.trim().replace(/\|/g,"/")).join(" | ")+" |";return[line(r[0]),"|"+r[0].map(()=>"---").join("|")+"|",...r.slice(1).map(line)].join("\n")};
export function convert(text,html){
  if(looksMarked(text))return tidyMarked(text);
  if(html&&/<(h[1-6]|li|table|pre|math|mark|sup|sub|strong|b|p|div)\b|katex|mjx|Mso/i.test(html)&&!/vscode|monaco/i.test(html.slice(0,600))){const t=fromHtml(html);if(t)return t}
  return fromCells(text)||text;
}
let plain=false; // Ctrl+Shift+V pastes the words exactly as they are
window.addEventListener("keydown",e=>{if(e.key.toLowerCase()==="v")plain=e.shiftKey},true);
export function smartPaste(e){
  const text=e.clipboardData.getData("text/plain"),html=e.clipboardData.getData("text/html");if(!text.trim())return;
  if(plain){plain=false;return}
  const out=convert(text,html);if(out===text.replace(/\r/g,""))return;
  const t=e.target,multi=/\n/.test(out);e.preventDefault();
  // whole blocks start on their own line
  const before=t.value.slice(0,t.selectionStart),lead=multi&&before&&!before.endsWith("\n")?"\n":"";
  document.execCommand("insertText",false,lead+out);
}
