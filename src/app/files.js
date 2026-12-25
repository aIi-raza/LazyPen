// Saving files, and making the PDF / images.
import{get,set,say}from"./store.js";
import{CFG,SIZES,configure}from"../engine/config.js";
import{parseDoc}from"../engine/parse.js";
import{render}from"../engine/render.js";
import{finish}from"../engine/scan.js";
import{frame}from"./preview.js";

let dl=null; // used when LazyPen runs as a Claude artifact
if(window.claude&&window.claude.use)window.claude.use("downloads").then(d=>{dl=d}).catch(()=>{});
export async function saveFile(blob,name){
  if(dl){await dl.save({filename:name,data:blob});return}
  const a=document.createElement("a");a.href=URL.createObjectURL(blob);a.download=name;document.body.append(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},4000);
}
const fileName=()=>((parseDoc(get().text).filter(b=>b.t==="title").map(b=>b.text).join(" ")||get().project?.name||"handwritten").replace(/[^\w\s-]/g,"").trim().replace(/\s+/g,"-").slice(0,60)||"handwritten");

export let exporting=false;
async function exportPages(onPage){ // renders every page at export quality, one at a time
  const{prefs,settings,text,style,marks}=get();configure(settings,text,style,marks);
  const sc=(+prefs.dpi||150)/200,q=+prefs.q||.8,inks=render(sc),n=inks.length;
  for(let i=0;i<n;i++){set({status:`Preparing page ${i+1} of ${n}…`,progress:Math.round((i+1)/n*100)});
    await frame();await onPage(finish(inks[i],i,inks,sc),i,n,q)}
  set({progress:0});return n;
}
async function exportAs(run){
  if(exporting)return;exporting=true;
  try{await run()}catch(e){console.error(e);set({progress:0,status:"Download was cancelled or blocked."})}finally{exporting=false}
}
export const exportPdf=()=>exportAs(async()=>{
  let pdf;const n=await exportPages(async(c,i,n,q)=>{const mm=(SIZES[CFG.pageSize]||SIZES.a4).mm;
    if(!pdf)pdf=new window.jspdf.jsPDF({unit:"mm",format:mm,compress:true});else pdf.addPage(mm);
    pdf.addImage(c.toDataURL("image/jpeg",q),"JPEG",0,0,mm[0],mm[1])});
  say("Saving PDF…");await saveFile(pdf.output("blob"),fileName()+".pdf");say(`PDF saved (${n} pages) to your Downloads folder.`);
});
export const exportImages=()=>exportAs(async()=>{
  const z=new window.JSZip(),nm=fileName();
  const n=await exportPages(async(c,i,n,q)=>{const b=await new Promise(r=>c.toBlob(r,"image/jpeg",q));z.file(`${nm}-page-${i+1}.jpg`,b)});
  say("Saving images…");await saveFile(await z.generateAsync({type:"blob"}),nm+"-pages.zip");say(`${n} page images saved (ZIP).`);
});
