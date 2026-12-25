import{useApp}from"../../app/store.js";
import{setText,loadSample,shuffle}from"../../app/projects.js";
import{SAMPLE}from"../../app/texts.js";
import{Icon,Spacer}from"../bits.jsx";
export default function ContentTab(){
  const text=useApp(s=>s.text),ready=useApp(s=>s.ready);
  return <>
    {text===SAMPLE&&<p className="callout" id="sampleNote"><Icon name="file-text"/><span>This is a sample. Copy the <b>LLM prompt</b>, send it to ChatGPT or Claude with your assignment, then paste the answer here.</span></p>}
    <div className="editor">
      <textarea id="txt" spellCheck={false} aria-label="Content to write" placeholder="Paste the answer from ChatGPT or Claude here…" readOnly={!ready} value={text} onChange={e=>setText(e.target.value)}/>
      <div className="edfoot">
        <span className="hint" id="wc">{(text.match(/\S+/g)||[]).length} words</span><Spacer/>
        <button className="btn sm ghost" id="loadSample" title="Replace the content with the sample assignment" onClick={loadSample}><Icon name="file-text"/>Sample</button>
        <button className="btn sm ghost" id="shuffle" title="Same text, fresh natural variation" onClick={shuffle}><Icon name="dices"/>New variation</button>
      </div>
    </div>
  </>;
}
