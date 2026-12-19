// 2026-12-20 지난 일을 넘겨짚는 말투를 낮추는 층. 사용자: "'--했을 거예요'라는 식의 말투는 안 맞을 경우 이탈이 클 거 같다. '--했을 가능성이 커요'라는 식으로 바꾸자."
// index.mjs 맨 바깥(applyFlow 바깥)에 적용한다. 조건·근거(basis)·안내(notice)는 건드리지 않는다.
//  1) "~했을 거예요" → "~했을 가능성이 커요 / 수 있어요 / 했을지도 몰라요", "적 있을 거예요" → "적 있지 않나요?"
//  2) "적 있죠? / 있었죠? / 기억나죠?" → "적 있지 않나요?"
//  3) 사례(example)에서 지난 일을 사실처럼 이야기한 문장(~했죠/~했어요)은 첫 문장과 마지막 문장을 가능성으로 말한다. 지어낸 이야기(cr*, s36-*)는 그대로 둔다.
const FIELDS = ['core', 'example', 'positive', 'negative', 'advice', 'reinforce'], FICTION = /^(?:cr\d|s36-)/;
const jong = c => (c.charCodeAt(0) - 0xAC00) % 28, past = c => c >= '가' && c <= '힣' && jong(c) === 20 && c !== '있' && c !== '겠';
const hash = s => { let h = 7; for (const c of s) h = (h * 33 + c.charCodeAt(0)) >>> 0; return h >>> 3; };
const END = ['을 가능성이 커요', '을 수 있어요', '을지도 몰라요'];
// 따옴표 밖의 마침표에서만 나눈다
export function splitOut(t) {
  const out = []; let s = 0, dq = false, sq = false;
  for (let i = 0; i < t.length; i++) {
    const c = t[i];
    if (c === '"') dq = !dq; else if (c === "'") sq = !sq; else if (c === '“') dq = true; else if (c === '”') dq = false;
    if (!dq && !sq && /[.?!\n]/.test(c) && (i + 1 >= t.length || /\s/.test(t[i + 1]))) { let j = i + 1; while (j < t.length && /\s/.test(t[j])) j++; out.push(t.slice(s, j)); s = j; i = j - 1; }
  }
  if (s < t.length) out.push(t.slice(s)); return out;
}
export function softText(t, scene) {
  const S = splitOut(t), flat = [];
  let last = -1; const pick = seed => { let k = seed % 4; k = k === 3 ? 0 : k; if (k === last) k = (k + 1) % 3; last = k; return END[k]; };
  S.forEach((x, i) => { if (/([가-힣])(?:죠|어요)\.\s*$/.test(x) && past(x.match(/([가-힣])(?:죠|어요)\.\s*$/)[1])) flat.push(i); });
  const hit = new Set(scene && flat.length ? [flat[0], flat[flat.length - 1]] : []);
  return S.map((x, i) => {
    const w = x.match(/\s*$/)[0]; let b = x.slice(0, x.length - w.length);
    if (/(?:적|기억|경험|순간|날|밤|때)(?:이|도)?,? (?:한 번쯤 |꽤 |몇 번 )?있(?:을 거예요\.|(?:었)?죠\?)$/.test(b)) b = b.replace(/있(?:을 거예요\.|(?:었)?죠\?)$/, '있지 않나요?');
    else if (/([가-힣])을 거예요\.$/.test(b)) { const c = b.match(/([가-힣])을 거예요\.$/)[1]; if (jong(c) === 20 && c !== '겠' && !(c === '있' && !/(?:적|경험|기억|날|일)[이도은]? 있을 거예요\.$/.test(b))) b = b.replace(/을 거예요\.$/, pick(hash(b)) + '.'); }
    else if (hit.has(i)) b = b.replace(/(?:죠|어요)\.$/, pick(hash(b)) + '.');
    b = b.replace(/([가-힣])을 거고요/g, (m, c) => past(c) ? c + '을 수 있고요' : m);
    return b + w;
  }).join('');
}
export function applySoft(list) {
  return list.map(e => { if (FICTION.test(e.id)) return e; let n = e; for (const k of FIELDS) if (typeof e[k] === 'string') { const r = softText(e[k], k === 'example'); if (r !== e[k]) { if (n === e) n = { ...e }; n[k] = r; } } return n; });
}
