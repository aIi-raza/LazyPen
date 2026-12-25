import{useApp,setPref}from"../../app/store.js";
import{draw}from"../../app/preview.js";
import{backup,restore,wipe}from"../../app/projects.js";
import{canPick,pickFolder,stopBackup,resumeBackup}from"../../app/backup.js";
import{checkUpdate}from"../../app/updates.js";
import{Icon,Spacer,Select,Check,FileButton}from"../bits.jsx";
const THEMES=[["system","monitor","System"],["light","sun","Light"],["dark","moon","Dark"]];
function AutoBackup(){
  const b=useApp(s=>s.backup),at=b.at?new Date(b.at).toLocaleString(undefined,{day:"numeric",month:"short",hour:"2-digit",minute:"2-digit"}):null;
  if(!canPick)return <p className="hint" id="autoBackup">This browser can't save to a folder by itself, so LazyPen reminds you once a week. In Chrome or Edge it happens automatically.</p>;
  return <div className="pcard" id="autoBackup"><div style={{flex:1}}><b>Automatic backup</b><small>{!b.folder?"Pick a folder once, for example in OneDrive or Google Drive. LazyPen saves a copy there after every change.":b.error?`Couldn't write to “${b.folder}”.`:b.paused?`Paused. Your browser needs your OK again for “${b.folder}”.`:`On, in the folder “${b.folder}”.${at?" Last copy: "+at+".":""}`}</small></div>
    {b.folder&&(b.paused||b.error)&&<button type="button" className="btn sm main" onClick={resumeBackup}>Turn on</button>}
    <button type="button" className={"btn sm"+(b.folder?"":" main")} id="pickBackup" onClick={pickFolder}>{b.folder?"Change folder":"Choose folder"}</button>
    {b.folder&&<button type="button" className="btn sm ghost" id="stopBackup" onClick={stopBackup}>Turn off</button>}</div>;
}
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
    <div className="sect"><h3>Your data</h3><p className="hint">Projects and your profile are stored only in this browser on this computer. If you clear the browser's data they are gone, so keep a backup.</p>
      <AutoBackup/>
      <div className="row" style={{marginTop:12}}><button type="button" className="btn sm" id="backupBtn" onClick={backup}><Icon name="archive"/>Back up everything</button>
        <FileButton className="btn sm" id="restoreBtn" accept=".json,application/json" onFiles={f=>restore(f[0])}><Icon name="upload"/>Restore backup</FileButton><Spacer/>
        <button type="button" className="btn sm ghost danger" id="wipeBtn" onClick={wipe}><Icon name="trash-2"/>Delete all data</button></div>
    </div>
  </>;
}
