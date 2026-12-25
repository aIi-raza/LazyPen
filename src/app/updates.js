// Update notice: compares this copy with version.json in the GitHub repo.
import{set}from"./store.js";
import{REPO_URL,APP_VERSION}from"./texts.js";
const newerThan=(a,b)=>{const x=String(a).split(".").map(Number),y=String(b).split(".").map(Number);for(let i=0;i<3;i++){const d=(x[i]||0)-(y[i]||0);if(d)return d>0}return false};
export async function checkUpdate(manual){
  const m=REPO_URL.match(/github\.com\/([^/]+)\/([^/#?]+)/),msg=t=>{if(manual)set({updateMsg:t})};
  msg("Checking…");
  try{const ac=new AbortController(),to=setTimeout(()=>ac.abort(),7000);
    const r=await fetch(`https://raw.githubusercontent.com/${m[1]}/${m[2]}/main/version.json?t=${Date.now()}`,{signal:ac.signal,cache:"no-store"});clearTimeout(to);
    if(!r.ok)throw new Error(r.status);const v=await r.json();
    if(newerThan(v.version,APP_VERSION)){set({update:v});msg(`Version ${v.version} is available${v.notes?": "+v.notes:"."}`)}
    else msg(`You have the latest version (${APP_VERSION}).`);
  }catch(e){msg("Couldn't reach GitHub. Check your internet connection and try again.")}
}
