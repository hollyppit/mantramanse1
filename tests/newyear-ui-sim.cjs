// 신년운세 화면 정적 검사: 파일 연결·구매 창 공개 함수·내 구매 내역 연결·맛보기 표시 규칙. 브라우저 동작 확인은 로컬 미리보기로 따로 한다.
const assert = require('assert/strict');
const fs = require('fs'), path = require('path'), vm = require('vm');
const root = path.join(__dirname, '..'), rd = p => fs.readFileSync(path.join(root, p), 'utf8');

// 1) index.html 이 부르는 파일이 모두 있다
const html = rd('report/newyear/index.html');
for (const m of html.matchAll(/(?:src|href)="([^"]+?)(?:\?[^"]*)?"/g)) {
  const u = m[1].split('#')[0]; if (!u || /^https?:|^\/\//.test(u) || u === '/report/my/' || /^\/report\/legal\//.test(u)) continue;
  const p = u.startsWith('/') ? u.slice(1) : 'report/newyear/' + u;
  assert.ok(fs.existsSync(path.join(root, p)), '없는 파일: ' + u);
}
assert.ok(fs.existsSync(path.join(root, 'report/legal/refund.html')) && fs.existsSync(path.join(root, 'report/legal/products.html')));
assert.match(html, /viewport-fit=cover/); assert.doesNotMatch(html, /ny-pdf|ny-print|PDF/, 'PDF 내보내기 제거(2026-11-21)'); assert.match(html, /id="ny-prev"/);

// 2) 화면 스크립트 문법·구매 창 공개 함수
new vm.Script(rd('report/newyear/newyear-app.js'));
const pw = rd('report/v2/paywall.js');
assert.match(pw, /login: login, logout: logout, buy: buy, toast: toast/, '구매 창 로그인·결제 함수 공개');
const app = rd('report/newyear/newyear-app.js');
assert.match(app, /PW\(\)\.buy\(PRODUCT/); assert.doesNotMatch(app, /id="pw-save"/, '읽지 않는 저장 체크박스 없음(2026-12-07)'); assert.match(app, /마이페이지·다른 기기에서도 바로 다시 볼 수 있어요/, '구매하면 계정 저장 안내');
assert.match(app, /__ny: true/); assert.match(app, /mt_v2_input/, '구매 창이 남긴 무빙툰 이어 읽기 값 정리');
assert.match(app, /mt_ny_input/); assert.match(app, /ny-retry|data-reload/);

// 3) 내 구매 내역: tjYYYY 권한이 있는 사주에 '신년운세 보기' 버튼, 무빙툰 버튼은 세계 권한이 있을 때만
const my = rd('report/my/index.html');
assert.match(my, /data-newyear=/); assert.match(my, /mt_ny_input/); assert.match(my, /\/report\/newyear\/\?from=my/);

// 4) 맛보기 표시 규칙: 잠긴 장은 본문 없이 제목만(서버 teaserOf 와 화면이 같은 모양을 기대)
const ny = rd('functions/_newyear.js');
assert.match(ny, /locked: true/); assert.match(app, /c\.locked/);

// 5) PDF 내보내기 제거(2026-11-21): 인쇄 함수·인쇄용 펼침 스타일 없음
const css = rd('report/newyear/newyear.css');
assert.doesNotMatch(css, /\.ny-print/); assert.doesNotMatch(app, /printAll|root\.print\(|ny-pdf/);
assert.match(css, /prefers-reduced-motion/);

// 6) 2026-12-03: 입력·읽기·안내 화면 어디서든 운명의 타임라인으로 돌아가기, 돌아오면 읽던 장·달·스크롤 위치로 이어 읽기,
//    로그인 토큰이 늦게 잡혀도(카카오 로그인 복귀) 회원 상태가 바뀌면 풀이를 다시 받는다
assert.equal((html.match(/href="\/report\/#\/timeline" data-tl/g) || []).length, 3, '타임라인으로 돌아가기 링크 3곳(입력·안내·읽기)');
assert.match(html, /id="ny-home"/, '다른 생년월일로 보기(목차 안)');
assert.match(app, /onChange: memberChanged/); assert.match(app, /seq !== S\.loadSeq/, '로그인 전·후 겹친 요청은 최근 답만');
assert.match(app, /mt_ny_resume_/); assert.match(app, /pagehide/); assert.match(app, /S\.restoreY/);

// 7) 2026-12-04: 타임라인 입구 카드는 유료라 '오늘 무료로 보기'가 아니라 '지금 나의 운' 맨 위. 가격은 상품표 값, 산 회원은 '구매함 · 이어 읽기'
const tl = rd('report/hub/hub-timeline.js');
const fnBody = name => { const i = tl.indexOf('function ' + name + '()'); assert.ok(i > 0, name); return tl.slice(i, tl.indexOf('\n    }', i)); };
assert.doesNotMatch(fnBody('freeHtml'), /id="tqNy"|nyEntryHtml\(\)/, '무료 칸에 신년운세 카드 없음');
// 2026-12-13 사용자: 신년운세는 주제별 상세풀이 상품 목록 안 카드로(지금 나의 운 맨 위 띠는 없앰)
assert.doesNotMatch(fnBody('nowHtml'), /id="tqNy"|nyEntryHtml\(\)/, '지금 나의 운 맨 위 띠 없음');
assert.match(fnBody('themesHtml'), /newyearCardHtml\(\)/, '상세풀이 목록 안 신년운세 카드');
assert.match(tl, /이어 읽기/); assert.match(tl, /'x-member-token': tok/); assert.match(tl, /·\\s\*무료\\s\*\$/, '유료·구매함이면 무료 글자 지움');
assert.doesNotMatch(tl.slice(tl.indexOf('function nyEntryHtml'), tl.indexOf('function nyEntryHtml') + 900), /할인|특별가|한정/);

console.log('newyear-ui-sim ok: 파일 연결·구매 창 연동·내 구매 내역 연결·맛보기·PDF 없음·타임라인 돌아가기·이어 읽기·로그인 뒤 다시 받기·입구 카드 자리·가격·구매함');
