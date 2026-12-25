// Text typed in the Text section -> list of blocks.
// The words of a line. Word formatting counts them, so "$x + 1$" and "~~two words~~" are one word each.
export function tokens(text){return text.match(/~~[^~]+~~|[^\s$]*\$[^$]+\$[^\s$]*|\S+/g)||[]}
export const wordsOf=line=>tokens(parseDoc(line||"")[0]?.text||"");
export function parseDoc(text){
  const lines=text.replace(/\r/g,"").split("\n"),out=[];let fig=0,line=0;
  // the line number is hidden from JSON, so moving a block does not change its handwriting
  const add=b=>{Object.defineProperty(b,"line",{value:line});out.push(b)};
  const clean=s=>s.replace(/\*\*/g,"").replace(/(^|\s)\*(\S[^*]*)\*/g,"$1$2").replace(/`/g,"").replace(/\[([^\]]+)\]\([^)]*\)/g,"$1").replace(/[“”]/g,'"').replace(/[‘’]/g,"'").replace(/–|—/g,"-");
  for(let i=0;i<lines.length;i++){
    line=i;const raw=lines[i],t=raw.trim();let m;
    if(!t){add({t:"gap"});continue}
    if(m=t.match(/^TITLE:\s*(.*)$/i)){add({t:"title",text:clean(m[1])});continue}
    if(/^(---+|\*\*\*+|___+)$/.test(t)){add({t:"page"});continue}
    if(m=t.match(/^\[\[\s*(?:figure|fig|diagram|image)\s*:?\s*(.*?)\]\]$/i)){add({t:"fig",id:fig++,desc:m[1]});continue}
    if(m=t.match(/^(#{1,6})\s+(.*)$/)){const l=m[1].length;add({t:l===1?"h1":l===2?"h2":"h3",text:clean(m[2])});continue}
    if(t.startsWith("$$")){
      let body=t.slice(2);
      if(body.trim().endsWith("$$"))body=body.trim().slice(0,-2);
      else{while(++i<lines.length&&!lines[i].includes("$$"))body+=" "+lines[i];if(i<lines.length)body+=" "+lines[i].replace(/\$\$.*/,"")}
      for(const part of body.split(/\\\\/))if(part.trim())add({t:"eq",tex:part.replace(/&/g,"").trim()});
      continue;
    }
    if(t.startsWith("```")){const lang=t.slice(3).trim().toLowerCase();const code=[];while(++i<lines.length&&!lines[i].trim().startsWith("```"))code.push(lines[i].replace(/\t/g,"    ").replace(/\s+$/,""));
      if(/^(graph|chart|plot)$/.test(lang))add({t:"graph",lines:code});
      else if(/^(flow|flowchart|diagram|mermaid)$/.test(lang))add({t:"flow",lines:code});
      else add({t:"code",lines:code});continue}
    if(t.startsWith("|")){
      const rows=[];
      while(i<lines.length&&lines[i].trim().startsWith("|")){
        const r=lines[i].trim().replace(/^\||\|$/g,"").split("|").map(c=>clean(c.trim()));
        if(!r.every(c=>/^:?-{2,}:?$/.test(c)||c===""))rows.push(r);i++;
      }
      i--;add({t:"table",rows});continue;
    }
    if(m=t.match(/^[-*•+]\s+(.*)$/)){add({t:"p",bullet:true,text:clean(m[1])});continue}
    add({t:"p",text:clean(t)});
  }
  return out;
}
