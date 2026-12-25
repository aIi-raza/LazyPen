import{defineConfig}from"vite";
import react from"@vitejs/plugin-react";
import{viteSingleFile}from"vite-plugin-singlefile";
import{readFileSync,writeFileSync}from"node:fs";

const file=p=>new URL(p,import.meta.url);
const read=p=>readFileSync(file(p),"utf8");
const VERSION=read("src/VERSION").trim(),NOTES=read("src/NOTES").trim();

// jsPDF and JSZip are used exactly as published, as plain scripts (window.jspdf, window.JSZip).
const vendor=()=>({name:"lazypen-vendor",transformIndexHtml:()=>["jspdf.umd.min.js","jszip.min.js"].map(f=>
  ({tag:"script",children:read("src/vendor/"+f).replaceAll("</script","<\\/script"),injectTo:"body"}))});

// The finished app is one offline file in the main folder.
const output=()=>({name:"lazypen-output",enforce:"post",writeBundle(_,bundle){
  const extra=Object.keys(bundle).filter(f=>f!=="index.html");
  if(extra.length)this.error("Not everything fitted into one file: "+extra.join(", "));
  // styles and scripts go to the end, so the opening animation shows while the rest still loads
  let html=String(bundle["index.html"].source).replace(/\r\n/g,"\n"),late="";
  const cut=html.indexOf("</head>"),head=html.slice(0,cut).replace(/<style[^>]*>[\s\S]*?<\/style>\s*|<script[^>]*>[\s\S]*?<\/script>\s*/g,m=>{late+=m;return""});
  const end=html.lastIndexOf("</body>");html=head+html.slice(cut,end)+late+html.slice(end);
  writeFileSync(file("LazyPen.html"),html);
  writeFileSync(file("version.json"),`{"version": ${JSON.stringify(VERSION)}, "notes": ${JSON.stringify(NOTES)}}`);
  console.log(`\nLazyPen ${VERSION}: wrote LazyPen.html`);
}});

export default defineConfig({
  root:"src",
  plugins:[react(),vendor(),viteSingleFile(),output()],
  define:{__VERSION__:JSON.stringify(VERSION),__REPO__:JSON.stringify("https://github.com/aIi-raza/LazyPen")},
  build:{outDir:"../dist",emptyOutDir:true}
});
