// 용어 각주 오탐 전수 검사(2026-11-30):  node tools/term-notes-false-audit.cjs [--list 지지] [--out 파일.json]
// 상세풀이·타임라인 화면이 쓰는 TermNotes.markText 를 report/·editorial/·루트 .js 의 한글 문자열 전부에 돌려,
// 각주 단추가 일상어(척 지지 않기·정서적 지지·계획을 세운·일주일·월간 점검·3년간·무관심·아무 상관 없는·비가 개고 …)에
// 붙은 곳을 찾는다. 하나라도 있으면 종료 코드 1. --list 용어 로 그 용어가 단추가 된 모든 문맥을 본다(새 일상어 찾기용).
const fs = require('fs'), path = require('path'), vm = require('vm');
const root = path.join(__dirname, '..');
const arg = k => { const i = process.argv.indexOf('--' + k); return i > 0 ? process.argv[i + 1] : null; };
globalThis.window = globalThis;
vm.runInThisContext(fs.readFileSync(path.join(root, 'report/v2/term-notes-data.js'), 'utf8'));
vm.runInThisContext(fs.readFileSync(path.join(root, 'report/v2/term-notes.js'), 'utf8'));
const T = globalThis.ReportV2.TermNotes;
const SKIP_DIR = /^(?:node_modules|\.git|output|validation|docs|tests|tools|admin|\.claude)$/;
const files = [];
function walk(d) { for (const f of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, f.name); if (f.isDirectory()) { if (!SKIP_DIR.test(f.name)) walk(p); } else if (/\.(m?js|cjs)$/.test(f.name) && !/term-notes|\.min\./.test(f.name)) files.push(p); } }
walk(path.join(root, 'report')); walk(path.join(root, 'editorial'));
for (const f of fs.readdirSync(root)) if (/\.js$/.test(f)) files.push(path.join(root, f));
// 일상어로 알려진 모양 — 단추가 여기 붙으면 오탐
const FALSE = [
  /\[지지\](?:\s?(?:않|말[고아]|마[라세])|받|자|대|형)/, /(?:정서적인?|응원과|격려와|주변의|동료의|가족의|곁의|배움과|준비와|척) \[지지\]/, /\[지지\][와를] (?:격려|응원|안정|인정|기대)/,
  /\[일주\]일/, /\[무관\]심/, /성별 \[무관\]/, /지키던 \[무관\]/,
  /(?:[을를] |처음 |혼자 |먼저 |그때 |스스로 )\[세운\]/, /\[세운\] (?:계획|목표|기준|규칙|원칙|사람)/,
  /(?:\d|몇 |수천 |최근 \d?)\[(?:년간|월간|일간)\]/, /\[월간\] (?:일정|점검|목표|지표|평가|성과|리포트|결산)/,
  /(?:아무|큰) \[상관\] 없/, /(?:비가|비바람이|비) \[개고\]/, /관세사·\[통관\]/, /(?:기운의|마음의|마음을) \[정화\]/, /\[계수\]나무/, /\[편인\](?:가요|인데|데|지)/, /(?:회사|법인) \[정관\]/
];
const LIT = /'((?:[^'\\\n]|\\.)*)'|"((?:[^"\\\n]|\\.)*)"|`((?:[^`\\]|\\.)*)`/g, BTN = /<button[^>]*data-tn="([^"]+)"[^>]*>([^<]*)<\/button>/g;
const byTerm = {}, bad = [];
for (const f of files) {
  const src = fs.readFileSync(f, 'utf8'), rel = path.relative(root, f).replace(/\\/g, '/');
  for (const m of src.matchAll(LIT)) {
    const s = m[1] ?? m[2] ?? m[3]; if (!s || !/[가-힣]/.test(s)) continue;
    const out = T.mark(s); if (out === s) continue;
    const flatM = out.replace(BTN, '⟦$2⟧').replace(/<[^>]+>/g, ''), flat = flatM.replace(/⟦/g, '[').replace(/⟧/g, ']');
    for (const re of FALSE) { const hit = flat.match(re); if (hit) { const i = hit.index; bad.push(rel + ': …' + flat.slice(Math.max(0, i - 20), i + 30) + '…'); } }
    // 문맥은 단추를 [용어]로 바꾼 글(flat)에서 뽑는다(BTN 을 루프 안에서 replace 에 쓰면 lastIndex 가 0 으로 돌아가 끝나지 않음)
    let b, at = 0; const re = /⟦([^⟧]+)⟧/g, keys = [...out.matchAll(BTN)].map(x => x[1]);
    while ((b = re.exec(flatM)) && at < keys.length) { const i = b.index; (byTerm[keys[at]] = byTerm[keys[at]] || []).push((flatM.slice(Math.max(0, i - 14), i) + '[' + b[1] + ']' + flatM.slice(i + b[0].length, i + b[0].length + 14)).replace(/[⟦⟧]/g, '') + '  @' + rel); at++; }
  }
}
const list = arg('list');
if (list) { const seen = new Set(); (byTerm[list] || []).forEach(x => { if (!seen.has(x)) { seen.add(x); console.log(x); } }); }
if (arg('out')) fs.writeFileSync(path.join(root, arg('out')), JSON.stringify(byTerm, null, 1));
const total = Object.values(byTerm).reduce((a, v) => a + v.length, 0);
console.log('파일 ' + files.length + '개, 용어 ' + Object.keys(byTerm).length + '종, 각주 단추 ' + total + '곳, 일상어 오탐 ' + bad.length + '곳');
if (bad.length) { [...new Set(bad)].forEach(x => console.log('  ✗ ' + x)); process.exit(1); }
