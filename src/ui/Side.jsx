import{useMemo}from"react";
import{useApp,set}from"../app/store.js";
import{figLines}from"../app/figures.js";
import{FIGS}from"../engine/figures.js";
import{Tabs}from"./bits.jsx";
import ContentTab from"./tabs/ContentTab.jsx";
import FiguresTab from"./tabs/FiguresTab.jsx";
import StyleTab from"./tabs/StyleTab.jsx";
import PromptTab from"./tabs/PromptTab.jsx";
import GuideTab from"./tabs/GuideTab.jsx";

const PANELS=[["content",ContentTab],["figs",FiguresTab],["style",StyleTab],["prompt",PromptTab],["help",GuideTab]];
export default function Side(){
  const tab=useApp(s=>s.tab),text=useApp(s=>s.text);useApp(s=>s.figVer);
  const figs=useMemo(()=>figLines(text),[text]),missing=figs.filter(f=>!FIGS[f.id]).length;
  const badge=figs.length>0&&<> <span className={"badge"+(missing?" warn":"")} id="figBadge" title={missing?`${missing} without a picture yet`:undefined}>{missing||figs.length}</span></>;
  return <aside className="side">
    <nav className="tabs seg" role="tablist" aria-label="Editor sections"><Tabs prefix="p" value={tab} onChange={t=>set({tab:t})}
      tabs={[{id:"content",label:"Content"},{id:"figs",label:"Figures",extra:badge},{id:"style",label:"Style"},{id:"prompt",label:"Prompt"},{id:"help",label:"Guide"}]}/></nav>
    {PANELS.map(([id,Panel])=><section key={id} className="panel" role="tabpanel" id={"p-"+id} aria-labelledby={"pt-"+id} hidden={tab!==id}><Panel figs={id==="figs"?figs:undefined}/></section>)}
  </aside>;
}
