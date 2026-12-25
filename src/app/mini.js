// A small picture of one item in the project's handwriting, for the forms.
import{get}from"./store.js";
import{withConfig}from"../engine/config.js";
import{render}from"../engine/render.js";
export function miniature(src,sc=.5){
  const{settings,style}=get();
  return withConfig({...settings,nameblock:"",paper:"plain",margins:"none",tired:false,penChange:false,mistakes:"0"},src,style,{},()=>{
    const p=render(sc)[0],w=p.width,h=p.height,d=p.getContext("2d").getImageData(0,0,w,h).data;let x0=w,y0=h,x1=0,y1=0;
    for(let y=0,i=3;y<h;y++)for(let x=0;x<w;x++,i+=4)if(d[i]>20){if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;y1=y}
    if(x1<=x0)return null;const P=12,c=document.createElement("canvas");c.width=x1-x0+P*2;c.height=y1-y0+P*2;
    c.getContext("2d").drawImage(p,P-x0,P-y0);return c});
}
