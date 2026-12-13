// 거주지 고을 형세·기후 자료 만들기 (2026-12-13)
//   조사 결과 JSON(출처 주소+인용이 있는 항목만)을 region-terrain-data.js 의 FEAT 표와 region-climate-data.js 의 관측소 표로 옮기고,
//   근거 원문을 docs/region-feature-evidence-20261213.json · docs/region-climate-sources-20261213.json 에 남긴다.
// 사용: node tools/region-feature-build.cjs <조사폴더>
//   조사폴더 안: ws-reg-maek.json, ws-reg-hapsu-rec.json, ws-reg-jinsan1.json, ws-reg-jinsan2.json, ws-reg-climate.json (없는 파일은 건너뜀)
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const root = path.join(__dirname, '..'), dir = process.argv[2];
if (!dir) { console.error('조사 폴더를 주세요'); process.exit(1); }
vm.runInThisContext(fs.readFileSync(path.join(root, 'region-gu-data.js'), 'utf8'));
const GU = new Map(globalThis.MantraRegionGu.GU.map(g => [g[0], g]));
const read = f => { const p = path.join(dir, f); return fs.existsSync(p) ? JSON.parse(fs.readFileSync(p, 'utf8')) : null; };
const hasEv = (o, k) => !!(o && o.evidence && Array.isArray(o.evidence[k]) && o.evidence[k].some(e => e && /^https?:\/\//.test(e.url || '') && String(e.quote || '').trim()));
const clean = s => String(s || '').replace(/[<>]/g, '').replace(/\s+/g, ' ').trim();
const FEAT = {}, EV = {}, bad = [];
const put = (code, k, v, ev) => { if (!GU.has(code)) { bad.push(code + ' 없는 코드'); return; } (FEAT[code] = FEAT[code] || {})[k] = v; (EV[code] = EV[code] || { name: GU.get(code)[1], evidence: {} }).evidence[k] = ev; };
const maek = read('ws-reg-maek.json') || {};
for (const [code, o] of Object.entries(maek)) { if (!(o.tags || []).includes('maek')) continue; if (!hasEv(o, 'maek')) { bad.push(code + ' maek 근거 없음'); continue; } put(code, 'maek', clean(o.ridge).slice(0, 24) || '대간·정맥', o.evidence.maek); }
const hr = read('ws-reg-hapsu-rec.json') || {};
for (const [code, o] of Object.entries(hr)) {
  // 30자를 넘으면 괄호·따옴표가 반쯤 잘리지 않게 앞 이름만 남긴다(예: '택리지(…긴 설명…)' → '택리지')
  const short = t => { if (t.length <= 30) return t; const h = t.replace(/\s*[(（].*$/, '').replace(/\s*[—-].*$/, '').trim(); return h && h.length <= 30 ? h : t.slice(0, 30).replace(/[\s(,'"·]+[^\s(,'"·]*$/, ''); };
  for (const k of ['hapsu', 'recorded']) { if (!(o.tags || []).includes(k)) continue; if (!hasEv(o, k)) { bad.push(code + ' ' + k + ' 근거 없음'); continue; } put(code, k, short(clean(o[k])) || (k === 'hapsu' ? '큰 물' : '옛 기록'), o.evidence[k]); }
}
for (const f of ['ws-reg-jinsan1.json', 'ws-reg-jinsan2.json']) {
  const j = read(f) || {};
  for (const [code, o] of Object.entries(j)) {
    if (!o.jinsan) continue; if (!hasEv(o, 'jinsan')) { bad.push(code + ' 진산 근거 없음'); continue; }
    const lore = clean(o.lore).slice(0, 60);
    if (/부자|성공|이루어|대박|보장/.test(lore)) { bad.push(code + ' 진산 문구 약속 표현'); continue; }
    put(code, 'jinsan', clean(o.jinsan).slice(0, 20), o.evidence.jinsan); if (lore) FEAT[code].lore = lore;
  }
}
// 기후
const cl = read('ws-reg-climate.json'), ST = [], CSRC = [];
if (cl) for (const s of cl.stations || []) {
  const ok = s && s.name && Number.isFinite(+s.lat) && Number.isFinite(+s.lon) && Number.isFinite(+s.temp) && s.src && /^https?:\/\//.test(s.src.url || '') && String(s.src.quote || '').trim();
  if (!ok) { bad.push('관측소 ' + (s && s.name) + ' 값·근거 부족'); continue; }
  const hum = s.hum == null || !Number.isFinite(+s.hum) ? null : Math.round(+s.hum * 10) / 10;
  ST.push([clean(s.name), Math.round(+s.lat * 1e4) / 1e4, Math.round(+s.lon * 1e4) / 1e4, Math.round(+s.temp * 10) / 10, hum]);
  CSRC.push({ name: clean(s.name), no: s.no || null, temp: +s.temp, hum, src: s.src });
}
// 파일 쓰기
const sub = (file, a, b, text) => { const p = path.join(root, file); let s = fs.readFileSync(p, 'utf8'); const i = s.indexOf(a), j = s.indexOf(b, i); if (i < 0 || j < 0) throw new Error(file + ' 표시 없음'); s = s.slice(0, i + a.length) + text + s.slice(j); fs.writeFileSync(p, s); };
const keys = Object.keys(FEAT).sort();
sub('region-terrain-data.js', '/*FEAT-BEGIN*/', '/*FEAT-END*/', '{\n' + keys.map(k => '    ' + JSON.stringify(k) + ': ' + JSON.stringify(FEAT[k])).join(',\n') + '\n  }');
if (cl) {
  sub('region-climate-data.js', '/*ST-BEGIN*/', '/*ST-END*/', '[\n' + ST.map(r => '    ' + JSON.stringify(r)).join(',\n') + '\n  ]');
  sub('region-climate-data.js', '/*PERIOD*/', '\';', JSON.stringify(String(cl.period || '')).replace(/^"|"$/g, "'").slice(0, -1));
  fs.writeFileSync(path.join(root, 'docs/region-climate-sources-20261213.json'), JSON.stringify({ period: cl.period || '', stations: CSRC }, null, 1) + '\n');
}
fs.writeFileSync(path.join(root, 'docs/region-feature-evidence-20261213.json'), JSON.stringify({ note: '거주지 고을 형세 근거(열어 본 출처·인용). maek 큰 산줄기, hapsu 큰 물이 만남, recorded 옛 기록, jinsan 진산(설명만).', regions: EV }, null, 1) + '\n');
const cnt = k => keys.filter(c => FEAT[c][k]).length;
console.log({ regions: keys.length, maek: cnt('maek'), hapsu: cnt('hapsu'), recorded: cnt('recorded'), jinsan: cnt('jinsan'), stations: ST.length, bad });
