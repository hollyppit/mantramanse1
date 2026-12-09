// 2026-12-09 팩폭 문안 층. index.mjs 조립의 맨 끝(applyNatural2 바깥)에 적용한다. 규칙: docs/FACTBOMB_STYLE_2026-12-09.md
// factbomb/out-*.json = { [entry id]: { core, example, positive, negative, advice, reinforce } } — 화면에 보이는 칸만 바꾼다.
// reinforce: 직장·사업·프리랜서 세 줄(applications) 대신 이 주제에 맞는 한두 문장. 판정·조건(when/unless)·근거(basis)·안내(notice)는 건드리지 않는다.
// 바꾼 문안이 없는 항목은 그대로 둔다. json에 있는데 묶음에 없는 id 는 오류로 멈춘다(조용히 빠지는 일 방지).
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const DIR=path.join(path.dirname(fileURLToPath(import.meta.url)),'factbomb');
const FIELDS=['core','example','positive','negative','advice','reinforce'];
const MAP=new Map();
for(const f of fs.existsSync(DIR)?fs.readdirSync(DIR).filter(f=>/^out-.*\.json$/.test(f)).sort():[]){
 const o=JSON.parse(fs.readFileSync(path.join(DIR,f),'utf8'));
 for(const [id,v] of Object.entries(o)){if(MAP.has(id))throw new Error(`factbomb: id ${id} 가 두 파일에 있어요 (${f})`);MAP.set(id,v);}
}
const used=new Set();
export function applyFactbomb(list){
 return list.map(e=>{const v=MAP.get(e.id);if(!v)return e;used.add(e.id);const n={...e};
  for(const k of FIELDS){if(typeof v[k]==='string'&&v[k].trim())n[k]=v[k].trim();}
  if(n.reinforce)n.factbomb=true;return n;});
}
export function checkFactbombUsed(){const miss=[...MAP.keys()].filter(id=>!used.has(id));if(miss.length)throw new Error('factbomb: 묶음에 없는 id '+miss.slice(0,10).join(', '));}
export const factbombCount=()=>MAP.size;
