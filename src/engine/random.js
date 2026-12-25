// Seeded randomness: the same text and seed always give the same page.
export let seed=20240611;
export const setSeed=v=>{seed=v};
export function mulberry(s){return()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
export const hash=str=>{let h=2166136261;for(let i=0;i<str.length;i++){h^=str.charCodeAt(i);h=Math.imul(h,16777619)}return h>>>0};
export let R=mulberry(1);
export const N=()=>(R()+R()+R()-1.5)/1.5;
export const reseed=k=>{R=mulberry(hash(k)^seed)};
