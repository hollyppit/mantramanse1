// 사주의 집(saju-house-scene.js) 검증 — 2026-12-10 움직임 없는 쉬운 그림(만세력 원국 탭·상세풀이 공용)
//   node tests/saju-house-scene-sim.cjs
// 1) 실제 원국 수천 개 그려 보기(오류·NaN·undefined 없음, 태그 짝 맞음, 차트 불변)
// 2) 그림이 명세를 따르는지: 기둥 수 = 비겁 세력, 창 수 = 식상 세력, 지붕 없음 = 인성 0, 담 없음 = 관성 0, 식상생재면 물이 물독으로, 금빛 = 용신·희신
// 3) 같은 명세 → 같은 그림 4) 화면·스위치·관리자 연결(기본 꺼짐), 관리자 스크립트 문법
const fs = require('fs'), path = require('path'), vm = require('vm');
const root = path.join(__dirname, '..');
const eng = fs.readFileSync(path.join(root, 'engine.js'), 'utf8'); const ea = eng.indexOf('var MANSE_DATA'), eb = eng.indexOf('})(typeof window', ea);
vm.runInThisContext(eng.slice(ea, eng.indexOf('\n', eb))); const M = globalThis.Manse;
require(path.join(root, 'ten-god-roles.js'));
const HS = require(path.join(root, 'saju-house.js')), SC = require(path.join(root, 'saju-house-scene.js'));
const fails = [], ok = (c, m) => { if (!c && fails.length < 60) fails.push(m); if (!c) ok.n = (ok.n || 0) + 1; };
const count = (s, re) => (s.match(re) || []).length;
const tagBalance = s => { const st = []; const re = /<(\/?)([a-zA-Z]+)[^>]*?(\/?)>/g; let m; while ((m = re.exec(s))) { if (m[3]) continue; if (m[1]) { if (st.pop() !== m[2]) return false; } else st.push(m[2]); } return st.length === 0; };
let n = 0; const seen = { ix: new Set(), pat: new Set(), f: [new Set(), new Set(), new Set(), new Set(), new Set()] };
const start = Date.UTC(1940, 0, 3);
for (let i = 0; i < 3000; i++) {
  const t = new Date(start + i * 7.1 * 86400000), hour = (i * 7) % 24, unk = i % 13 === 0;
  const input = { year: t.getUTCFullYear(), month: t.getUTCMonth() + 1, day: t.getUTCDate(), hour: unk ? null : hour, minute: 0, gender: i % 2 ? 'M' : 'F', calendar: 'solar' };
  if (unk) input.hourUnknown = true;
  let ch; try { ch = M.compute(input); } catch (e) { continue; }
  if (!ch || !ch.pillars || !ch.pillars.day) continue;
  const before = JSON.stringify({ p: ch.pillars, w: ch.weights, u: ch.unified && ch.unified.roles });
  const spec = HS.fromChart(M, ch); ok(spec, '명세 없음 ' + JSON.stringify(input)); if (!spec) continue;
  const id = `${input.year}-${input.month}-${input.day} ${input.hour}`, sc = HS.scene(spec);
  const svg = SC.svg(spec, { uid: 't' + i });
  ok(JSON.stringify({ p: ch.pillars, w: ch.weights, u: ch.unified && ch.unified.roles }) === before, '차트가 바뀜 ' + id);
  ok(/^<svg [^>]*class="hss mss"/.test(svg) && svg.endsWith('</svg>'), 'SVG 틀 ' + id);
  ok(!/NaN|undefined|Infinity/.test(svg), 'SVG에 NaN·undefined ' + id);
  ok(tagBalance(svg.replace(/<style>[\s\S]*?<\/style>/, '')), '태그 짝 ' + id);
  ok(svg === SC.svg(spec, { uid: 't' + i }), '같은 명세 같은 그림 ' + id);
  const P = sc.parts;
  // 2026-12-10 움직임 없는 쉬운 그림(3판: 집 그림 + 힘이 도는 순서 칸 줄): 애니메이션·% 없음, 칸 다섯 = 쉬운 이름 + 많음·보통·적음·없음, 넘침·필요는 한 번씩
  ok(!/animation|@keyframes|hss-flow|hss-rays/.test(svg), '움직임 없음 ' + id);
  ok(!/\d%/.test(svg.replace(/<style>[\s\S]*?<\/style>/, '')), '그림에 % 숫자 없음 ' + id);
  ok(count(svg, /class="hss-tag"/g) === 5, `이름표 다섯 ${id}`);
  P.forEach((p, k) => ok(new RegExp('data-part="' + k + '">(?:(?!</g>).)*>' + ['내 힘', '퍼내는 힘', '모은 돈', '지키는 틀', '채워 주는 힘'][k] + '<(?:(?!</g>).)*>' + (p.p < 0.5 ? '없음' : p.p < 10 ? '적음' : p.p < 30 ? '보통' : '많음') + '<').test(svg), `이름표 양 낱말 ${k} ${id}`));
  ok(count(svg, />넘침</g) <= 1 && count(svg, />필요</g) === 1, `넘침·필요 표시 ${id}`);
  ok(count(svg, /stroke-dasharray="5 5"/g) === P.filter(p => p.absent).length + (P[0].absent ? 1 : 0), `없는 부분은 점선 ${id}`);
  const svgP = SC.svg(spec, { uid: 'p' + i, plain: true }); ok(!/(비겁|식상|재성|관성|인성|용신|희신|기신|구신)/.test(svgP.replace(/<title>[\s\S]*?<\/title>/, '').replace(/aria-label="[^"]*"/, '')), `고객 그림에 명리 용어 없음 ${id}`);
  const tg = [...svg.matchAll(/<g class="hss-tag" data-part="\d"><rect x="([\d.]+)" y="([\d.]+)" width="([\d.]+)"/g)].map(m => m.slice(1).map(Number));
  ok(tg.every((r, x) => r[0] >= 0 && r[0] + r[2] <= 640 && tg.every((q, y) => y <= x || Math.abs(r[1] - q[1]) >= 58 || r[0] >= q[0] + q[2] || q[0] >= r[0] + r[2])), `이름표 겹침 없음 ${id}`);
  const T = SC.text(spec); ok(T && T.headline && !/undefined|NaN/.test(T.headline + T.sub + T.scene), `문안 ${id}`);
  const L = SC.legend(spec); ok(L.length >= 6 && L.every(x => x.k && x.t && !/undefined/.test(x.t)), `읽는 법 ${id}`);
  sc.ix.forEach(o => seen.ix.add(o.k)); sc.pats.forEach(p => seen.pat.add(p)); P.forEach((p, k) => seen.f[k].add(p.f));
  n++;
}
ok(n > 2500, '그려 본 원국 수 ' + n);
ok(seen.f.every(s => s.size >= 4), '부분마다 세력 단계 여러 개 나옴');
ok(seen.ix.size >= 6, '구조 여러 가지 나옴 ' + [...seen.ix].join(','));
ok(!/animation|keyframes/.test(SC.CSS), '움직임 CSS 없음');
{ const T0 = SC.text(HS.fromChart(M, M.compute({ year: 1992, month: 6, day: 23, hour: 1, minute: 0, gender: 'M', calendar: 'solar' })), { plain: true }); ok(!/%|\(\)/.test(T0.sub + T0.scene) && T0.keys.length === 5 && T0.keys.every(k => / · (많음|보통|적음|없음)$/.test(k)), '문장·열쇠말에 % 없음'); }
ok(SC.svg(null) === '' && SC.text(null) === null, '잘못된 명세는 빈 결과');
// ── 화면·스위치 연결 ──
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
ok(/<script src="saju-house.js"><\/script>\s*<script src="saju-house-scene.js\?v=20261210-easy"><\/script>/.test(html), 'index.html 모듈 로드');
ok(/\$\{sceneCard\(ch\)\}\s*\$\{houseSceneCard\(ch\)\}/.test(html), '원국 탭: 물상 풍경 아래 집 카드');
ok(/hssOn = \(\) => [^\n]*houseScene === true/.test(html), '스위치가 켜졌을 때만');
ok(/'houseScene', 'mulsangArt', 'sajuHouse', 'mulsangScene'\]/.test(html), '운영 스위치 받기');
ok(/houseScene: false/.test(fs.readFileSync(path.join(root, 'feature-flags.js'), 'utf8')), '기본 꺼짐');
ok(/'houseScene'/.test(fs.readFileSync(path.join(root, 'functions/api/luck-flags.js'), 'utf8')), '/api/luck-flags 허용');
const adm = fs.readFileSync(path.join(root, 'report/admin/v2-luckenv.js'), 'utf8');
ok(/id="leHS"/.test(adm) && /\$\('#leHS'\)\.onclick/.test(adm) && /houseScene: v/.test(adm), '관리자 스위치');
let admOk = true; try { new Function(adm); } catch (e) { admOk = false; } ok(admOk, '관리자 운세 환경 스크립트 문법');
if (fails.length) { console.log(`실패 ${ok.n}건 (처음 ${fails.length}개)`); fails.forEach(f => console.log(' ✗ ' + f)); process.exit(1); }
console.log(`통과 — 원국 ${n}개, 구조 ${seen.ix.size}가지·모양 ${seen.pat.size}가지, 화면·스위치·관리자 연결`);
