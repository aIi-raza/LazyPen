// TTF/OTF files: base64 and the list of characters they contain.
export const b64ToBuf=b64=>{const s=atob(b64),u=new Uint8Array(s.length);for(let i=0;i<s.length;i++)u[i]=s.charCodeAt(i);return u.buffer};
export const bufToB64=buf=>{const u=new Uint8Array(buf);let s="";for(let i=0;i<u.length;i+=0x8000)s+=String.fromCharCode.apply(null,u.subarray(i,i+0x8000));return btoa(s)};

// Which characters a TTF/OTF font contains (reads its cmap table, formats 4 and 12)
export function fontChars(buf){
  const v=new DataView(buf),n=v.getUint16(4);let cmap=-1;
  for(let i=0;i<n;i++){const o=12+i*16;if(String.fromCharCode(v.getUint8(o),v.getUint8(o+1),v.getUint8(o+2),v.getUint8(o+3))==="cmap")cmap=v.getUint32(o+8)}
  if(cmap<0)throw new Error("no cmap");
  const nt=v.getUint16(cmap+2),subs=[];
  for(let i=0;i<nt;i++){const o=cmap+4+i*8;subs.push({p:v.getUint16(o),e:v.getUint16(o+2),off:cmap+v.getUint32(o+4)})}
  const pick=subs.find(s=>v.getUint16(s.off)===12)||subs.find(s=>s.p===3&&(s.e===1||s.e===10))||subs.find(s=>s.p===0)||subs[0];
  const out=new Set(),o=pick.off,fmt=v.getUint16(o);
  if(fmt===4){const sc=v.getUint16(o+6)/2,ends=o+14,starts=ends+sc*2+2,deltas=starts+sc*2,ranges=deltas+sc*2;
    for(let i=0;i<sc;i++){const end=v.getUint16(ends+i*2),st=v.getUint16(starts+i*2),dl=v.getInt16(deltas+i*2),ro=v.getUint16(ranges+i*2);
      for(let c=st;c<=end&&c!==0xFFFF;c++){let gid;if(ro===0)gid=(c+dl)&0xFFFF;else{gid=v.getUint16(ranges+i*2+ro+(c-st)*2);if(gid)gid=(gid+dl)&0xFFFF}if(gid)out.add(String.fromCodePoint(c))}}}
  else if(fmt===12){const ng=v.getUint32(o+12);for(let i=0;i<ng;i++){const g0=o+16+i*12,st=v.getUint32(g0),end=v.getUint32(g0+4),sg=v.getUint32(g0+8);for(let c=st;c<=end&&c<st+5000;c++)if(sg+(c-st))out.add(String.fromCodePoint(c))}}
  out.delete(" ");return out;
}
