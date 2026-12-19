// 2026-12-19 이어 읽히는 문안 층(사용자: "단순히 표현을 바꾸는 게 아니라 문장이 전체적으로 자연스럽게 이어졌으면"). index.mjs 맨 바깥(applyEasy 바깥)에 적용한다.
// 항목의 칸 하나를 통째로 바꾼다. 자료는 flow-20261219-*.json: [{id,k,old,new}] — old 가 지금 글과 다르면 checkFlowUsed 가 멈춘다. 조건·근거(basis)·안내(notice)는 건드리지 않는다.
import fs from 'node:fs';
const dir = new URL('./', import.meta.url), FIELDS = new Set(['core', 'example', 'positive', 'negative', 'advice', 'reinforce']);
const FIX = fs.readdirSync(dir).filter(f => /^flow-20261219-[\w-]+\.json$/.test(f)).sort().flatMap(f => JSON.parse(fs.readFileSync(new URL(f, dir), 'utf8')));
const BY = new Map(), USED = new Set();
FIX.forEach(x => { if (!FIELDS.has(x.k)) throw new Error('flow-20261219: 고칠 수 없는 칸 ' + x.id + '.' + x.k); const key = x.id + '|' + x.k; if (BY.has(key)) throw new Error('flow-20261219: 같은 칸이 두 번 ' + key); BY.set(key, x); });
export function applyFlow(list) {
  return list.map(e => { let n = e; for (const k of FIELDS) { const x = BY.get(e.id + '|' + k); if (x && e[k] === x.old) { if (n === e) n = { ...e }; n[k] = x.new; USED.add(x.id + '|' + k); } } return n; });
}
export function checkFlowUsed() { const miss = [...BY.keys()].filter(k => !USED.has(k)); if (miss.length) throw new Error('flow-20261219: 원문이 달라 못 바꾼 칸 ' + miss.length + '개 — ' + miss.slice(0, 5).join(', ')); }
