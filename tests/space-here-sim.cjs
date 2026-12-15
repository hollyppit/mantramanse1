// 내 위치 풍수(space-here.js, 2026-12-16) 검증
//   node tests/space-here-sim.cjs [차트 수=80]
//   · 좌표 → 시·군·구/읍·면·동 추정, 주소·동네 이름 검색, 자동 판정(땅 기운·고을 형세·기후·방위·근처 명당), 고른 항목 판정
//   · 개인정보: 모듈이 네트워크를 쓰지 않음, 화면 코드가 좌표를 서버로 보내지 않음, 저장은 '기억하기'를 켰을 때만 약 100m로 줄여서
//   · 엔진(사주 계산 결과)을 바꾸지 않음
const fs = require('fs'), path = require('path'), vm = require('vm');
const root = path.join(__dirname, '..');
const eng = fs.readFileSync(path.join(root, 'engine.js'), 'utf8'), a0 = eng.indexOf('var MANSE_DATA'), b0 = eng.indexOf('})(typeof window', a0);
vm.runInThisContext(eng.slice(a0, eng.indexOf('\n', b0)));
globalThis.window = globalThis; let netCalls = 0; globalThis.fetch = () => { netCalls++; throw new Error('network call'); }; globalThis.XMLHttpRequest = function () { netCalls++; throw new Error('network call'); };
for (const f of ['region-gu-data.js', 'region-dong-data.js', 'region-data.js', 'region-reading-data.js', 'region-reading.js', 'region-terrain-data.js', 'region-climate-data.js', 'fengshui-data.js', 'fengshui-engine.js', 'ten-god-roles.js', 'wish-spots.js', 'space-here.js'])
  vm.runInThisContext(fs.readFileSync(path.join(root, f), 'utf8'), { filename: f });
const M = globalThis.Manse, SH = globalThis.MantraSpaceHere, RG = globalThis.MantraRegion;
const fails = [], ok = (c, m) => { if (!c) fails.push(m); };
const rnd = (() => { let s = 24680; return () => (s = (s * 1664525 + 1013904223) % 4294967296) / 4294967296; })();
const mk = () => { for (;;) { try { return M.compute({ year: 1940 + Math.floor(rnd() * 80), month: 1 + Math.floor(rnd() * 12), day: 1 + Math.floor(rnd() * 28), hour: Math.floor(rnd() * 24), minute: 0, gender: rnd() < .5 ? 'M' : 'F', calendar: 'solar', school: 'auto' }); } catch (e) { } } };

// 1) 위치 추정: 잘 알려진 지점
const PTS = [
  [37.5735, 126.979, '서울 종로구'],   // 광화문(종로구 남쪽 끝, 시·군·구 중심만 쓰면 중구로 나오던 곳)
  [35.1587, 129.1604, '부산 해운대구'], // 해운대 해수욕장
  [33.4996, 126.5312, '제주'],          // 제주시청
  [36.3504, 127.3845, '대전'],
  [37.7519, 128.8761, '강릉'],
];
PTS.forEach(([la, lo, want]) => { const l = SH.locate(la, lo); ok(l && l.inKorea, '국내인데 밖으로 봄 ' + want); ok(l && l.name.indexOf(want) >= 0, `위치 ${la},${lo} → ${l && l.name} (기대 ${want})`); ok(l && l.dong && l.dong.name, '동네 이름 없음 ' + want); });
ok(!SH.locate(35.0, 131.5).inKorea, '동해 바다 한가운데를 국내로 봄');
ok(!SH.locate(40.7128, -74.006).inKorea, '뉴욕을 국내로 봄');
// 고친 구(사용자 선택)가 있으면 그 구를 따른다
ok(SH.locate(37.5735, 126.979, 'gu:11020').guId === 'gu:11020', '사용자가 고른 구를 무시함');

// 2) 주소·동네 이름 검색
const S1 = (q) => SH.search(q, 8);
const top = q => (S1(q)[0] || {}).name || '';
ok(top('청운효자동') === '서울 종로구 청운효자동', '동 이름 검색 ' + top('청운효자동'));
ok(top('해운대') === '부산 해운대구', '구 이름 검색 ' + top('해운대'));
ok(S1('부산 해운대구 우동').every(r => /해운대구 우\d동/.test(r.name)), '우동 → 우1·2·3동');
ok(top('대전').indexOf('대전광역시') >= 0, '시·도 이름(대전)이 담양 대전면으로 감: ' + top('대전'));
ok(S1('중구').length >= 4 && S1('중구').every(r => / 중구$/.test(r.name)), '여러 중구');
{ const r = S1('서울 종로구 세종대로 175')[0]; ok(r && r.name === '서울 종로구' && r.dropped.join(' ') === '세종대로 175', '도로명·번지는 dropped 로'); ok(r && r.guId === 'gu:11010', '검색 결과 guId'); }
{ const r = S1('서울시 강남구 역삼동 123-4'); ok(r.length === 2 && r.every(x => /역삼\d동/.test(x.name) && x.dropped[0] === '123-4'), '역삼동 번지'); }
ok(S1('asdf').length === 0 && S1('').length === 0, '엉뚱한 말·빈 칸은 결과 없음');
S1('수원 장안구').concat(S1('강릉시 주문진읍'), S1('제주')).forEach(r => { ok(SH.validCoord(r.lat, r.lon) && /^gu:\d{5}$/.test(r.guId), '검색 결과 좌표·구 ' + r.name); });

// 3) 자동 판정: 여러 사주 × 여러 지점
const spots = [
  { id: 'a', name: '가 산사', type: 'temple', lat: 37.60, lon: 126.98, source: { url: 'https://example.org', name: 'x' } },
  { id: 'b', name: '나 바다', type: 'sea', lat: 35.16, lon: 129.17, source: { url: 'https://example.org', name: 'x' } },
  { id: 'c', name: '출처 없음', type: 'other', lat: 37.57, lon: 126.98 },
  { id: 'd', name: '꺼짐', type: 'other', lat: 37.57, lon: 126.98, on: false, source: { url: 'https://example.org', name: 'x' } },
];
const N = +process.argv[2] || 80; let landSeen = 0, climSeen = 0, dirGrades = {};
for (let i = 0; i < N; i++) {
  const ch = mk(), snap = JSON.stringify([ch.pillars, ch.weights, ch.yongAll, ch.unified && ch.unified.roles]);
  const [la, lo] = PTS[i % PTS.length], home = RG.get(['gu:11230', 'gu:21090', 'gu:25040'][i % 3]), birth = RG.REGIONS[i % RG.REGIONS.length];
  const an = SH.analyze({ M, ch, lat: la, lon: lo, acc: 25, home, birth, spots });
  ok(!an.error && an.place && an.place.inKorea, '판정 실패 ' + i);
  ok(an.land && an.land.grade && /좋음|보통|아쉬움/.test(an.land.grade.t), '땅 기운 등급');
  ok(an.form && an.form.grade && Array.isArray(an.form.plus), '고을 형세');
  if (an.land && !an.land.none) landSeen++;
  if (an.climate && an.climate.grade) climSeen++;
  ok(an.dirs.length === 2 && an.dirs.every(d => d.center || (d.direction && d.element && d.toneLabel && /good|mid|bad/.test(d.grade))), '방위 2개(사는 곳·출생지)');
  an.dirs.forEach(d => { if (!d.center) dirGrades[d.grade] = (dirGrades[d.grade] || 0) + 1; });
  ok(an.spots.every(s => s.id === 'a' || s.id === 'b'), '출처 없거나 꺼진 장소가 근처 명당에 섞임');
  ok(an.spots.every((s, k, a) => !k || a[k - 1].distKm <= s.distKm), '근처 명당 거리순');
  ok(!/"score"|점수/.test(JSON.stringify(an)), '판정에 숫자 점수(말 등급만 써야 함)');
  // 고른 항목
  const c0 = { form: {}, hazards: [], facing: '' };
  const h0 = SH.house({ ch, choices: c0 }); ok(h0.form.tone === 'unknown' && !h0.an, '아무것도 안 고르면 판단 보류');
  ok(SH.missing(c0).length === 7, '모르는 항목 7개');
  const c1 = { form: { back: 'mountain', front: 'open', water: 'embrace' }, hazards: [], facing: '180' };
  const h1 = SH.house({ ch, choices: c1 }); ok(h1.form.tone === 'good' && h1.an && h1.an.xuankong && h1.an.bazhai, '고르면 형세·현공·팔택 판정');
  ok(SH.missing(c1).length === 3, '고른 뒤 모르는 항목 수');
  const h2 = SH.house({ ch, choices: { form: { back: 'cliff', front: 'blocked', road: 'rush' }, hazards: ['flood'], facing: '' } }); ok(h2.form.tone === 'caution' && !h2.an, '나쁜 형세 조심');
  ok(JSON.stringify([ch.pillars, ch.weights, ch.yongAll, ch.unified && ch.unified.roles]) === snap, '사주 계산 결과가 바뀜');
}
ok(landSeen > 0 && climSeen >= 0, '땅 기운이 한 번도 안 나옴');
ok(Object.keys(dirGrades).length >= 2, '방위 등급이 한쪽으로만: ' + JSON.stringify(dirGrades));
// 국내 밖: 땅·형세·기후는 지어내지 않는다
{ const an = SH.analyze({ M, ch: mk(), lat: 40.7128, lon: -74.006 }); ok(!an.land && !an.form && !an.climate && an.notes.length, '해외 좌표에 땅 기운을 지어냄'); }
ok(SH.analyze({ lat: 'x', lon: 1 }).error, '잘못된 좌표 거부');
ok(SH.roundCoord(37.573512) === 37.574 && SH.roundCoord(126.97949) === 126.979, '저장 좌표 줄이기');
ok(netCalls === 0, '네트워크 호출 ' + netCalls);

// 4) 화면 코드: 좌표를 서버로 보내지 않음·저장은 기억하기 켤 때만
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8'), s0 = html.indexOf('// ───────────── 내 위치 풍수'), s1 = html.indexOf('function renderSpace(force)', s0), ui = html.slice(s0, s1);
ok(s0 > 0 && s1 > s0, '화면 코드 구간 못 찾음');
ok(!/XMLHttpRequest|sendBeacon|gtag\(|dataLayer/.test(ui), '위치 화면 코드에 서버 전송·분석 호출');
// 서버 호출은 카카오 주소 찾기(/api/geocode) 두 곳뿐: 상태 확인(GET, 보내는 값 없음)과 단추를 눌렀을 때 적은 주소 글자만(POST { q })
{ const calls = ui.match(/fetch\([^)]*\)?/g) || []; ok(calls.length === 2 && calls.every(c => /^fetch\('\/api\/geocode'/.test(c)), '위치 화면의 서버 호출이 /api/geocode 말고도 있음: ' + calls.join(' | '));
  ok(/body: JSON\.stringify\(\{ q: String\(q\)\.slice\(0, 80\) \}\)/.test(ui), '카카오로 보내는 값이 주소 글자(q) 하나가 아님');
  ok(/if \(g\.dataset\.shGeo\) return shGeoFind\(shTgtQ\(g\.dataset\.shGeo\), g\.dataset\.shGeo\)/.test(ui) && (ui.match(/shGeoFind\(/g) || []).length === 2, '카카오 찾기는 단추를 눌렀을 때만');
// 우리 집·가게 후보 위치: 기억하기를 켰을 때만 저장(끄면 loc 를 빼고 저장), 좌표는 줄여 둠
ok(/JSON\.stringify\(SP\.keepLoc \? SP : Object\.assign\(\{\}, SP, \{ home: SP\.home\.map\(spNoLoc\), biz: SP\.biz\.map\(spNoLoc\) \}\)\)/.test(html), '후보 위치를 기억하기 없이 저장');
ok(/c\.loc = \{ lat: r\(o\.lat\), lon: r\(o\.lon\)/.test(ui), '후보 위치 좌표를 줄이지 않음');
ok(/if \(!v\.keepLoc && c\) delete c\.loc/.test(html), '기억하기 꺼진 예전 저장분의 위치를 지우지 않음');
  ok(!/HERE\.lat[^;]*\/api\/geocode|\/api\/geocode[^;]*HERE\.lat/.test(ui), '좌표를 서버로 보냄'); }
{ const pv = fs.readFileSync(path.join(root, 'report/legal/privacy.html'), 'utf8'); ok(/공간·명당 위치 풍수/.test(pv) && /주소를 지도 좌표로 바꾸기/.test(pv), '개인정보처리방침에 위치·주소 찾기 안내 없음'); }
ok(/HERE\.keep && HERE\.lat != null \? \{ keep: true, lat: r\(HERE\.lat\)/.test(ui), '기억하기 켤 때만 좌표 저장(줄여서)');
ok(/: \{ choices: HERE\.choices \}/.test(ui), '기억하기 끄면 고른 항목만 저장');
ok(/enableHighAccuracy/.test(ui) && /e && e\.code === 1 \? 'denied'/.test(ui), '권한 거부 처리');
ok(html.indexOf('<script src="space-here.js') > 0, 'index.html 에 space-here.js 없음');

if (fails.length) { console.log('실패 ' + fails.length + '건'); [...new Set(fails)].slice(0, 40).forEach(f => console.log(' - ' + f)); process.exit(1); }
console.log(`space-here-sim 통과 — 사주 ${N}개, 지점 ${PTS.length}곳, 땅 기운 있음 ${landSeen}, 기후 판정 ${climSeen}, 방위 등급 ${JSON.stringify(dirGrades)}`);
