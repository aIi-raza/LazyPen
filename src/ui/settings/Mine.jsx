import{copyText}from"../../app/profile.js";
import{REPO_URL}from"../../app/texts.js";
import{Icon}from"../bits.jsx";
import{ImportButton}from"./Profile.jsx";
const STEP1=`Please make a handwriting font for my LazyPen tool.
Read and follow the guide at ${REPO_URL}/blob/main/claude/FONT.md step by step.
I've attached a photo of my handwriting: the alphabet (A–Z, a–z), digits 0–9 and punctuation, written 2–3 times with my normal pen on plain paper.
Give me the finished .ttf font file(s) and a glyph sheet image so I can check every letter.`;
const STEP2=`Now please make my LazyPen profile.
Read and follow the guide at ${REPO_URL}/blob/main/claude/PROFILE.md.
I've attached photos of assignments I wrote by hand. Study exactly how I lay out a page (name / roll number, title, question headings, sub-parts, labels, bullets, equations, tables, spacing) and how I write answers.
Use the font file(s) you made for me (or the ones I attach), and give me one …-lazypen-profile.json file to import into LazyPen.`;
const Copy=({id,text})=><div className="cpbox"><pre className="cp" id={id}>{text}</pre><button type="button" className="btn sm icon" title="Copy prompt" aria-label="Copy prompt" onClick={()=>copyText(text,"Copied. Paste it into Claude with your photos.")}><Icon name="copy"/></button></div>;
export default function Mine(){
  return <>
    <header><h3>Make it yours</h3><p className="hint">In about 15 minutes, Claude can turn LazyPen into <b>your</b> handwriting and <b>your</b> format. You need a Claude account at claude.ai.</p></header>
    <ol className="steps">
      <li className="step"><b>Make your handwriting font</b>
        <p className="hint">On plain white paper, with your normal pen, write A–Z, a–z, 0–9 and <code>{`! ? . , : ; ( ) [ ] " ' - + = / % &`}</code> <b>2–3 times</b> at your normal size, letters not touching. Photograph it in daylight from straight above and send the original photo, not a WhatsApp copy.</p>
        <p className="hint">Open a new chat at claude.ai, attach the photo and paste:</p><Copy id="cp1" text={STEP1}/></li>
      <li className="step"><b>Make your profile</b>
        <p className="hint">In the same chat, attach photos of 2–4 pages of assignments you wrote by hand (ideally with headings, a table or a calculation), and paste:</p><Copy id="cp2" text={STEP2}/></li>
      <li className="step"><b>Import it</b>
        <p className="hint">Claude gives you one <code>…-lazypen-profile.json</code> file. Download it and import it. Your fonts, layout, prompt and guide all change at once.</p><ImportButton id="mineImport"/></li>
    </ol>
    <p className="hint">Full guide and source code: <a id="repoLink" target="_blank" rel="noopener" href={REPO_URL}>{REPO_URL.replace(/^https?:\/\//,"")}</a></p>
  </>;
}
