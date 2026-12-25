import{useApp}from"../app/store.js";
import{REPO_URL}from"../app/texts.js";
import{Spacer}from"./bits.jsx";
export default function StatusBar(){
  const status=useApp(s=>s.status),stats=useApp(s=>s.stats),update=useApp(s=>s.update);
  return <footer className="status"><span id="status" role="status">{status}</span>
    {update&&<a id="updNote" target="_blank" rel="noopener" href={REPO_URL+"#use-it"} title={update.notes||""}>LazyPen {update.version} is available. Get the update</a>}
    <Spacer/><span id="stats">{stats}</span></footer>;
}
