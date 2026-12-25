// The opening animation is in index.html, so it shows before anything else has loaded.
// Once the app is ready and the animation had its time, the cat moves to its place in the sidebar.
import{drawRest}from"./preview.js";
const TIME=2500;
export function endSplash(){
  const s=document.getElementById("splash");if(!s||s.end)return;let t;
  s.end=()=>{clearTimeout(t);s.end=()=>{};
    const from=s.querySelector("svg").getBoundingClientRect(),to=document.querySelector(".brand svg")?.getBoundingClientRect(),k=to&&to.width/(from.width*212/240);
    if(k)s.style.setProperty("--to",`translate(${to.left-from.left-from.width*14/240*k}px,${to.top-from.top+from.width*2/240*k}px) scale(${k})`);
    s.classList.add("out");setTimeout(()=>{s.remove();drawRest()},500)};
  t=setTimeout(s.end,s.skipped||matchMedia("(prefers-reduced-motion:reduce)").matches?0:Math.max(0,TIME-(performance.now()-s.start)));
}
