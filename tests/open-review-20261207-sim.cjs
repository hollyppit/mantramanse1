// 2026-12-07 사용자 "최종 오픈하기 전에 사용자 흐름 검토해 봐. 오류나 모순이 없는지": 운영 화면 전수 검토에서 고친 것들이 되돌아가지 않게 묶는다
//   검증: node tests/open-review-20261207-sim.cjs
const assert = require('assert/strict'), fs = require('fs'), path = require('path');
const R = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');

// 1. 무료 타임라인·캘린더 '한눈에 보기'(plain): 범례는 '좋고 나쁨이 아니라'인데 '부담이 되는 기운(기신)'·'같은 부담 방향'이 보이던 것
const lv = R('luck-layers-view.js');
assert.match(lv, /RP\[role\] && !opt\.plain \?/, 'plain 이면 용신·기신 역할 문장을 빼야 함');
assert.match(lv, /if \(LE && F\.luckEnv && kind !== 'daeun' && !opt\.plain\)/, "plain 이면 '큰 운과'(도움·부담 방향) 줄을 빼야 함");
assert.match(lv, /if \(opt\.plain\) cTxt = cTxt\.replace\(\/\^원국 /, "plain 이면 '원국 월지와 卯子형' 같은 용어 대신 뜻으로");
// 파일 안의 정규식을 그대로 꺼내 시험한다(2026-12-07 배포본에서 '\S' 의 역슬래시가 빠져 'S+' 로 바뀌어 아무것도 못 바꾸던 것)
const mRe = lv.match(/if \(opt\.plain\) cTxt = cTxt\.replace\(\/(.+?)\/, '/); assert.ok(mRe, 'plain 바뀌는 점 정규식');
const re = new RegExp(mRe[1]);
assert.equal('원국 일지와 子午(자오)충 관계가 새로 생겨 x'.replace(re, 'OK'), 'OK x');
assert.equal('원국 월지와 卯子(묘자)형(무례지형) 관계가 새로 생겨 생활 기반이 움직이는 신호예요.'.replace(re, '타고난 사주와 새로 맞물리는 자리가 생겨'), '타고난 사주와 새로 맞물리는 자리가 생겨 생활 기반이 움직이는 신호예요.');
['report/hub/hub-timeline.js', 'report/hub/hub-saju.js', 'report/v2/luck-layer-blocks.js'].forEach(f => assert.match(R(f), /\?v=20261207-mob3'/, f + ' 공용 모듈 캐시 꼬리표'));
assert.match(R('report/story/story.js'), /HV = '\?v=20261208-topics'/, '/report/ 가 싣는 허브 파일 꼬리표');

// 2. '흐름이 당신 편인 10년' → 쉬운 말 층이 '편인'을 십성으로 읽어 '흐름이 당신 직감 10년'으로 깨지던 것
assert.ok(!/당신 편인 /.test(R('report/v2/life-narrative-data.js')), "'당신 편인' 문장이 남아 있음");
assert.ok(!/내 편인 시기/.test(R('macro-era-bridge.js')), "'내 편인 시기' 문장이 남아 있음");

// 3. 신년운세: 달 칸(사주 '좋음')과 '다음 달도 조심'(토정 원문)이 엇갈려 보이던 것 · 머리 줄 '부담' vs 비교 '버팀' · 지수 '50 안팎이 보통'
const cp = R('report/newyear/compose.js'), na = R('report/newyear/newyear-app.js');
assert.match(cp, /if \(kind === 'dd'\) return \('다음 달\(' \+ n \+ '\)도 토정비결 ' \+ WDN/);
assert.equal((cp.match(/다음 달\(' \+ n \+ '\)[도은에는]+ 토정비결 /g) || []).length, 5, '다음 달 문장 다섯 갈래 모두 토정비결 기준을 밝혀야 함');
assert.match(cp, /DIR_KO\[sj\.prevYear\.direction\]/, '작년 흐름도 방향 이름(버팀·조심)으로');
assert.match(na, /\[y\.direction\] \|\| y\.band/, '올해 사주 흐름 머리 줄을 방향 이름으로');
assert.ok(!/50 안팎이 보통/.test(na), "분야마다 등급 구간이 달라 '50 안팎이 보통' 설명과 글자가 어긋남");
assert.ok(!/2027년 안에 몇 번이든/.test(na), '이용 기간은 결제일부터 12개월(서버 ACCESS_MONTHS)');
assert.match(R('report/newyear/index.html'), /newyear-app\.js\?v=20261207-op5/);

// 4. 상품 안내: 실제 구매 창 결제 수단(KPN 카드·간편결제, 이니시스 카드, 실시간 계좌이체)과 신년운세 이용 기간
const pr = R('report/legal/products.html');
assert.match(pr, /<tr><th>결제 수단<\/th><td>카드·간편결제\(카카오페이 등\), 신용·체크카드, 실시간 계좌이체<\/td><\/tr>/);
assert.ok(!/2027년 안에 다시 볼 수/.test(pr));

// 5. 첫 화면 단추: 관리자가 넓은 화면에서 정한 가로 위치가 폰에서 단추를 화면 밖으로 밀던 것
assert.match(R('report/index.html'), /\.cv-bw \{ left: clamp\(calc\(-50vw \+ 126px\), var\(--cv-bx, 0px\), calc\(50vw - 126px\)\); \}/);
assert.match(R('report/index.html'), /story\/story\.js\?v=20261208-topics/);
// 6. 각성 문구 '일지 자의'(자의 = 낱말처럼 읽힘) → 상징 이름 + 한자
{ const g = {}; g.window = g; new Function('window', 'globalThis', R('report/v2/intro-text.js'))(g, g); const T = g.ReportV2.IntroText;
  const c = T.ijuCard('병자', '', 'F'); assert.equal(c.film, '"깊은 밤의 물가"(子) 기운 위에 앉은 태양 같은 기질을 타고난 여자.');
  T.all60().forEach(p => { assert.ok(!/일지 .의/.test(T.ijuCard(p, '', 'M').film + T.iju(p).join(' ')), p); }); }
assert.match(R('report/v2/index.html'), /intro-text\.js\?v=20261207-mob3/); assert.match(R('report/hub/hub.js'), /FX = '\?v=20261207-mob3'/);
// 7. 연도 칸: 처음엔 1900년부터, '1899년 이전…'으로 1000년까지
assert.match(R('report/hub/hub-onboard.js'), /opt\(full \? 1000 : 1900, now, sel/); assert.match(R('report/hub/hub-onboard.js'), /1899년 이전…/);
assert.match(R('report/hub/hub-saju.js'), /minY = sy < 1900 \? 1000 : 1900/); assert.match(R('report/hub/hub-saju.js'), /opts\(1000, y, 1899, '년'\)/);
// 8. 신년운세를 주소로 바로 열면 타임라인의 지금 사람이 먼저(예전 저장 사람 X)
assert.match(R('report/newyear/newyear-app.js'), /var hp = hubPerson\(\);\s*if \(hp && !\(r && sameBirth\(r\.birth, hp\)\)\)/);
console.log('open-review-20261207-sim ok: 무료 화면 판정 문장·깨진 문장·신년운세 기준 표기·결제 수단·폰 첫 화면 단추·각성 문구·연도 칸·신년운세 사람');
// 9. 신년운세: 둘째 장부터 본문 없이 로그인·결제(서버 맛보기는 여는 장만), 마이페이지 저장 사주에 산 해마다 신년운세 보기 버튼
assert.match(R('functions/_newyear.js'), /export const TEASER_ALLOWED = \['open'\];/); assert.match(R('functions/_newyear.js'), /teaser: \['open'\], intro/);
assert.match(R('report/hub/hub-me.js'), /tj\.map\(function \(w\) \{ return '<button type="button" class="btn sm' \+ \(v2 \? ' ghost' : ''\)/);
assert.match(R('report/hub/index.html'), /hub-me\.js\?v=20261208-gate/);
console.log('open-review-20261207-sim ok(9): 신년운세 둘째 장 잠금·마이페이지 신년운세 보기');
// 10. 신년운세 결제 흐름을 상세풀이와 같게: 잠긴 장으로는 넘어가지 않고 같은 구매 창(paywall.show), 연도 상품(annual)도 그 창에서 판다
{ const na2 = R('report/newyear/newyear-app.js'), pw = R('report/v2/paywall.js');
  assert.match(na2, /function go\(i\) \{ var n = chapters\(\)\.length; if \(!n\) return; var t = \(i \+ n\) % n; if \(t !== S\.idx && gateTo\(t\)\) return;/);
  assert.match(na2, /pw\.show\(\{ id: 'ny_' \+ c\.id, title: c\.title, readingLocked: \{ world: PRODUCT \} \}/);
  assert.match(na2, /if \(wc && !wc\.locked\) S\.idx = \+want;/); assert.match(na2, /setTimeout\(function \(\) \{ gateTo\(\+want\); \}, 300\)/);
  assert.ok(pw.includes("if (!products.length && /^tj\\d{4}$/.test(lk.world)) products = (d.annual || [])"), "연도 상품도 같은 구매 창");
  assert.match(R('report/newyear/index.html'), /paywall\.js\?v=20261208-mpcp/); assert.match(R('report/v2/index.html'), /paywall\.js\?v=20261208-mpcp/); }
console.log('open-review-20261207-sim ok(10): 신년운세 결제 흐름 = 상세풀이');
// 11. 모바일 결제 창(2026-12-08): 결제 방법 창에 상품·금액, 금액 적힌 결제 버튼을 창 아래에 붙임, 입력 칸 '다음'으로 다음 칸,
//     안내 문장이 세 칸으로 쪼개지지 않게, 워터마크가 결제 창을 덮지 않게, 창을 닫으면 원래 버튼 글자
{ const pw = R('report/v2/paywall.js');
  assert.ok(pw.includes("askPay(payChannels(), prod)") && pw.includes("prod = [].concat((d && d.products) || [], (d && d.annual) || []"));   // 쿠폰 작업과 합친 뒤(prod 를 buy 에서 한 번 찾음)
  assert.ok(pw.includes("cp ? won(cp.amount) + ' 결제하기' : prod && prod.price ? won(prod.price) + ' 결제하기' : '결제 계속'"));
  assert.ok(pw.includes("'<p class=\"pw-what\"><span>' + esc(prod.name || '') + '</span><b>' + won(prod.price) + '</b></p>'"));
  assert.ok(pw.includes("'<div class=\"pw-bfoot\"><p class=\"pw-berr\" role=\"alert\"></p><button type=\"submit\" class=\"pw-btn pw-buy pw-bgo\">' + (prod && prod.price ? won(prod.price) + ' 결제하기' : '결제 계속')"));
  assert.ok(pw.includes('.pw-bform.pw-card{padding-bottom:0}.pw-bfoot{position:sticky;bottom:0'));
  assert.ok(pw.includes("'p.pw-save{display:block}'"));
  assert.equal((pw.match(/enterkeyhint="next"/g) || []).length, 2); assert.ok(pw.includes('enterkeyhint="go"'));
  assert.ok(pw.includes("if (k >= 0 && k < ins.length - 1) { e.preventDefault(); ins[k + 1].focus(); }"));
  assert.ok(pw.includes("btn.textContent = e && (e.code === 'USER_CANCEL' || e.message === 'user-cancel') && label ? label : '다시 시도';")); }
console.log('open-review-20261207-sim ok(11): 모바일 결제 창');
