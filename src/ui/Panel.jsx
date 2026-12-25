// The open section, next to the sidebar. All sections stay loaded, so nothing typed is lost when switching.
import{useApp,setPref}from"../app/store.js";
import{Icon,Spacer}from"./bits.jsx";
import ContentTab from"./tabs/ContentTab.jsx";
import FiguresTab from"./tabs/FiguresTab.jsx";
import PromptTab from"./tabs/PromptTab.jsx";
import GuideTab from"./tabs/GuideTab.jsx";
import{Styles,Paper,Pens,Items,Scan}from"./tabs/Look.jsx";
const PANELS=[["content","Your text",ContentTab],["figs","Figures",FiguresTab],["prompt","Prompt for ChatGPT or Claude",PromptTab],["help","How to write it",GuideTab],
  ["styles","Styles",Styles],["paper","Paper",Paper],["pens","Pens and handwriting",Pens],["items","Headings and layout",Items],["scan","Scan look",Scan]];
export default function Panel({figs}){
  const tab=useApp(s=>s.tab),open=useApp(s=>s.prefs.panel);
  return <aside className="side" hidden={!open} aria-label="Section">
    {PANELS.map(([id,title,Body])=><section key={id} className="panel" id={"p-"+id} hidden={tab!==id} aria-labelledby={"ph-"+id}>
      <header><h2 id={"ph-"+id}>{title}</h2><Spacer/><button type="button" className="btn ghost icon sm" title="Close this section" aria-label="Close this section" onClick={()=>setPref("panel",false)}><Icon name="chevron-left"/></button></header>
      <div className="pbody"><Body figs={id==="figs"?figs:undefined}/></div></section>)}
  </aside>;
}
