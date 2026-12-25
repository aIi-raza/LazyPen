import sample from"../text/sample.txt?raw";
import prompt from"../text/llm_prompt.txt?raw";
import guide from"../text/guide.txt?raw";
const lf=s=>s.replace(/\r\n/g,"\n"); // git on Windows may check the files out with CRLF
export const SAMPLE=lf(sample).replace(/^\n/,"");
export const LLM_PROMPT=lf(prompt).trim()+"\n\n";
export const DEFAULT_GUIDE=lf(guide).replace(/^\n/,"");
export const REPO_URL=__REPO__,APP_VERSION=__VERSION__;
