import{useApp,setPref}from"../../app/store.js";
import{draw}from"../../app/preview.js";
import{backup,restore,wipe}from"../../app/projects.js";
import{checkUpdate}from"../../app/updates.js";
import{Icon,Spacer,Select,Check,FileButton}from"../bits.jsx";
const THEMES=[["system","monitor","System"],["light","sun","Light"],["dark","moon","Dark"]];
export default function General(){
  const p=useApp(s=>s.prefs),stale=useApp(s=>s.stale),msg=useApp(s=>s.updateMsg);
  return <>
    <header><h3>General</h3><p className="hint">Appearance, speed and your saved data.</p></header>
    <div className="sect"><h3>Theme</h3>
      <div className="seg" role="radiogroup" aria-label="Theme" id="themeSeg">{THEMES.map(([v,icon,t])=><button key={v} type="button" role="radio" aria-checked={p.theme===v} onClick={()=>setPref("theme",v)}><Icon name={icon}/>{t}</button>)}</div>
      <div style={{marginTop:8}}><Check id="prefSplash" label="Show the sleeping cat when LazyPen opens" checked={p.splash!==false} onChange={v=>setPref("splash",v)}/></div>
    </div>
    <div className="sect"><h3>Performance</h3>
      <div className="grid"><label className="wide">Preview quality<Select id="prefPreview" value={p.preview} onChange={v=>{setPref("preview",v);draw()}} options={[["fast","Fast, lightest on the laptop"],["balanced","Balanced (recommended)"],["sharp","Sharp, slower"]]}/></label></div>
      <div style={{marginTop:8}}><Check id="prefAuto" label="Update the preview while I type" checked={p.auto} onChange={v=>{setPref("auto",v);if(v&&stale)draw()}}
        hint={<>For very long assignments, turn this off and press <b>Update preview</b> or <kbd>Ctrl</kbd> <kbd>Enter</kbd>. The PDF is always made at full quality.</>}/></div>
    </div>
    <div className="sect"><h3>Export</h3>
      <div className="grid"><label>Resolution<Select id="prefDpi" value={p.dpi} onChange={v=>setPref("dpi",v)} options={[["150","Standard (150 dpi)"],["200","High (200 dpi)"]]}/></label>
        <label>JPEG quality<Select id="prefQ" value={p.q} onChange={v=>setPref("q",v)} options={[["0.8","Smaller files"],["0.9","Better quality"]]}/></label></div>
    </div>
    <div className="sect"><h3>Updates</h3>
      <Check id="prefUpd" label="Check for a new version when LazyPen opens" hint="Looks at the LazyPen page on GitHub. Nothing about you or your work is sent." checked={p.updates!==false} onChange={v=>setPref("updates",v)}/>
      <div className="row" style={{marginTop:6}}><button type="button" className="btn sm" id="updCheck" onClick={()=>checkUpdate(true)}><Icon name="refresh-cw"/>Check now</button><span className="hint" id="updMsg">{msg}</span></div>
    </div>
    <div className="sect"><h3>Your data</h3><p className="hint">Projects and your profile are stored only in this browser on this computer.</p>
      <div className="row"><button type="button" className="btn sm" id="backupBtn" onClick={backup}><Icon name="archive"/>Back up everything</button>
        <FileButton className="btn sm" id="restoreBtn" accept=".json,application/json" onFiles={f=>restore(f[0])}><Icon name="upload"/>Restore backup</FileButton><Spacer/>
        <button type="button" className="btn sm ghost danger" id="wipeBtn" onClick={wipe}><Icon name="trash-2"/>Delete all data</button></div>
    </div>
  </>;
}
