// Formatting of single items ("only this one") is remembered by line number.
// When the text is edited, the marks move with their lines.
import{wordsOf}from"../engine/parse.js";
// Word formatting inside an edited line: follow the words
function moveWords(w,before,after){
  const a=wordsOf(before),b=wordsOf(after),n=Math.min(a.length,b.length),out={};let p=0,s=0;
  while(p<n&&a[p]===b[p])p++;while(s<n-p&&a[a.length-1-s]===b[b.length-1-s])s++;
  for(const k in w){const i=+k;if(i<p)out[i]=w[k];else if(i>=a.length-s)out[i+b.length-a.length]=w[k];
    else if(a.length===b.length)out[i]=w[k];else{const j=b.findIndex((x,j)=>x===a[i]&&j>=p&&j<b.length-s&&!out[j]);if(j>=0)out[j]=w[k]}}
  return out;
}
export function moveMarks(marks,before,after,lost){
  const keys=Object.keys(marks);if(!keys.length&&!lost.size)return marks;
  const a=before.replace(/\r/g,"").split("\n"),b=after.replace(/\r/g,"").split("\n"),out={},used=new Set();
  const mn=Math.min(a.length,b.length);let p=0,s=0;
  while(p<mn&&a[p]===b[p])p++;while(s<mn-p&&a[a.length-1-s]===b[b.length-1-s])s++;
  const endA=a.length-s,endB=b.length-s,move=(i,j)=>{let m=marks[i];used.add(j);if(m.w&&a[i]!==b[j]){const{w,...rest}=m,nw=moveWords(w,a[i],b[j]);m=Object.keys(nw).length?{...rest,w:nw}:rest;if(!Object.keys(m).length)return}out[j]=m};
  const mid=[];
  for(const k of keys){const i=+k;if(i<p)move(i,i);else if(i>=endA)move(i,i+b.length-a.length);else mid.push(i)}
  const free=[];for(let j=p;j<endB;j++)free.push(j);
  const left=mid.sort((x,y)=>x-y).filter(i=>{ // same text elsewhere in the edited part: nearest one, in order
    const j=free.filter(j=>!used.has(j)&&b[j]===a[i]).sort((x,y)=>Math.abs(x-i)-Math.abs(y-i))[0];if(j==null)return true;move(i,j);return false});
  for(const i of left){
    // an edited line keeps its marks; a line that was split passes them to its first part
    const j=endA-p===endB-p?i:endA-p===1?free.find(j=>b[j].trim()):null;
    if(j!=null&&!used.has(j)&&b[j]?.trim())move(i,j);else if(a[i].trim())lost.set(a[i],marks[i]);
  }
  for(const j of free)if(!used.has(j)&&lost.has(b[j])){out[j]=lost.get(b[j]);lost.delete(b[j])} // undo, or cut and paste
  return out;
}
