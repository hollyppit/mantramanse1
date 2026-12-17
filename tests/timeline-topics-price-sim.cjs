// 2026-12-08 사용자 "홈에서 주제별 유료 상세풀이는 사용자 입장에서 더 잘 보이게 디자인하고 구성하고 배치해 줘. 가격도 보이고"
//   검증: node tests/timeline-topics-price-sim.cjs
const assert = require('assert/strict'), fs = require('fs'), path = require('path');
const R = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const js = R('report/hub/hub-timeline.js'), css = R('report/hub/timeline.css'), mist = R('report/hub/theme-mist.css'), idx = R('report/hub/index.html');
// 1) 옆으로 넘기는 슬라이드 대신 한눈에 다 보이는 목록, 주제마다 가격·구매함·무료, 위에 전체 열기 묶음
assert.ok(!js.includes('<div class="tq-topics"') && js.includes('<div class="tq-tlist">'), '슬라이드 → 목록');
// 1-1) 2026-12-18 사용자 "상품 구성 더 확 꽂히게, 가격은 빼자"(모바일·PC 모두): 목록·묶음·바로가기에 금액 없음, 구매함·무료·첫 장 무료는 그림 위 띠
{ const th = js.slice(js.indexOf('function themeBundle('), js.indexOf('/* ── 맨 위: 오늘')); assert.ok(th.length > 1000 && !th.includes('won(') && !th.includes('tq-t-price') && !th.includes('전체 \' + tag') && !th.includes("'부터'"), '목록에 금액 없음'); }
assert.ok(js.includes('<i class="tq-t-badge is-own">구매함</i>') && js.includes('<i class="tq-t-badge is-free">무료</i>')  && !js.includes('<i class="tq-t-badge">첫 장 무료</i>'), '그림 위 띠(첫 장 무료 띠는 2026-12-18 사용자 요청으로 뺌)');
assert.ok(css.includes('line-height: 1.6; font-weight: 400;'), '맞춤 문장 보통 굵기');
assert.ok(js.includes("'<em>따로 사는 것보다 아껴요</em>'"), '묶음은 금액 없이 아낀다는 말만');
assert.ok(js.includes("fetch('/api/commerce/access'") && js.includes('TP = { w: w, bundle: bundle, compat: (d.compat || [])[0] || null }; redraw(\'themes\');'), '가격은 구매 창과 같은 응답');
assert.ok(js.includes("if (!d || !d.worlds) { TP = false; redraw('themes'); return; }"), '못 받으면 가격 줄만 비움');
// 2) 배치: 간단 보기 4번째(명부 바로 아래), 기본 3번째, 이름 '주제별 상세풀이', 한눈에 보는 나 아래 바로가기
assert.ok(js.includes("SEC_ORDER = ['free', 'glance', 'themes', 'birth', 'now', 'mine']") && js.includes("var SEC_ORDER = ['glance', 'now', 'themes', 'birth', 'free', 'flow', 'mine']"));
assert.ok(js.includes("themes: ['주제별 상세풀이',"));
assert.ok(js.includes("id === 'glance' && !PREVIEW && !SIMPLE && secs.some(function (x) { return x.id === 'themes'; }) ? h + themePromoHtml() : h"), '한눈에 보는 나 아래 바로가기(간단 보기는 목록이 바로 아래라 생략, 2026-12-10)');
assert.ok(js.includes('data-z="themes"'), '바로가기는 같은 화면 안 이동(data-z)');
// 3) 화면 규칙: 두 테마 모두, 모바일 한 줄
for (const s of ['#hub .tq-tlist{', '#hub .tq-bundle{', '#hub .tq-promo{', '@media (max-width: 720px){ #hub .tq-tlist{ grid-template-columns: 1fr; } }']) assert.ok(css.includes(s), s);
for (const s of ['html.theme-mist #hub .tq-t{', 'html.theme-mist #hub .tq-bundle{', 'html.theme-mist #hub #tq .tq-bundle p > b{', 'html.theme-mist #hub .me-gate .me-card{']) assert.ok(mist.includes(s), s);
// 3-1) 2026-12-10 모바일(960px 이하): 작은 그림+이름 / 맞춤 한 줄 전체 폭 / 가격·버튼 한 줄, 어두운 화면 글자·버튼 대비
for (const s of ["@media (max-width: 960px){", 'grid-template-areas: "img h" "img l" "me me" "f f"',"#hub .tq-t-b{ display: contents; }", "min-height: 44px", "#hub .tq-t-me{ color: var(--ink-2, #B9B2A6); }", "html.theme-mist #hub .tq-t-me{ color: #4A4038; }"]) assert.ok(css.includes(s), s);
// 3-2) 2026-12-10 사용자 "% 숫자도 쉬운 말로": 주제 카드 맞춤 한 줄(topicMe)에 % 숫자 없음
{ const tm = js.slice(js.indexOf('function topicMe('), js.indexOf('function themesHtml(')); assert.ok(tm.length > 100 && !/%[예로]/.test(tm) && !tm.includes("+ '%"), 'topicMe % 없음'); assert.ok(tm.includes('센 편이에요') && tm.includes('가장 두드러져요')); }
// 3-3) 주제별 버튼 문구: 버튼은 주제마다 알게 되는 것(2026-12-10)
assert.ok(js.includes("(p && p.owned && paid ? '바로 읽기' : topicGo(w))"), '주제별 버튼');
// 3-4) 2026-12-18 포스터형 카드(손그림): 왼쪽 세로 큰 그림이 카드 높이를 채우고 오른쪽 제목·소개·버튼, 앞의 960px 이하 격자를 덮음
for (const s of ['#hub .tq-tlist .tq-t{ display: grid; grid-template-columns: min(34%, 160px) minmax(0, 1fr); grid-template-areas: none;', '#hub .tq-tlist .tq-t-b{ display: flex;', 'align-self: stretch;', '#hub .tq-t-badge{', '#hub .tq-tlist .tq-t-go{ width: 100%;']) assert.ok(css.includes(s), s);
for (const s of ['내 돈 그릇 확인하기', '나에게 맞는 일 보기', '나와 맞는 사람 보기', '내 인생 전성기 보기', '내 풀이 펼쳐 보기', '그 사람과 궁합 보기']) assert.ok(js.includes("'" + s + "'"), s);
assert.ok(!js.includes("'첫 장 무료로 읽기'") && !js.includes("'점수 무료로 보기'") && !js.includes('점수 무료') && !js.includes('점수는 먼저 무료'), '공통 문구 제거·궁합 점수 무료 문구 없음(2026-12-11 미구매자 점수 가림)');
// 4) 캐시 꼬리표: 허브와 /report/(story.js) 둘 다
//   고정 값 대신 서로 같은지 본다(2026-12-11: 꼬리표를 올릴 때마다 이 시험이 깨지던 것)
{ const tv = (idx.match(/hub-timeline\.js\?v=([\w-]+)/) || [])[1];
  assert.ok(tv && idx.includes('timeline.css?v=' + tv), 'hub-timeline·timeline.css 같은 꼬리표'); assert.match(idx, /theme-mist\.css\?v=\d{8}-/);
  assert.ok(R('report/story/story.js').includes("HV = '?v=" + tv + "'"), 'story.js HV = 허브 꼬리표'); assert.match(R('report/index.html'), /story\/story\.js\?v=\d{8}-[\w-]+/); }
console.log('timeline-topics-price-sim ok: 상세풀이 목록·가격 없음·포스터 카드·묶음·배치·바로가기·두 테마·꼬리표');
