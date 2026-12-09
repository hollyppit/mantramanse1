// 주제 마지막 장 끝 후기 남기기(report/v2/chapter-review.js, 2026-12-09) 검사
//  1) viewer 가 알려 준 마지막 장에서만 ReadingText 끝에 후기 상자가 붙는다(다른 장에는 없음)
//  2) 보낸 주제는 '고마워요'만, 이름은 이스케이프, 서버·관리자·연결 코드가 제자리에 있다
const fs = require('fs'), vm = require('vm'), path = require('path'), assert = require('assert/strict');
const ROOT = path.join(__dirname, '..');
global.window = globalThis;
const store = {}; globalThis.localStorage = { getItem: k => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); }, removeItem: k => { delete store[k]; } };
for (const f of ['engine.js', 'report/v2/saju-data.js', 'report/v2/reading-flow.js', 'report/v2/plain-copy.js', 'report/v2/reading-text.js', 'report/v2/chapter-review.js']) vm.runInThisContext(fs.readFileSync(path.join(ROOT, f), 'utf8'));
const R = ReportV2, CR = R.ChapterReview;
const sd = R.SajuData.build(Manse.compute({ year: 1992, month: 5, day: 14, hour: 10, minute: 0, gender: 'F', calendar: 'solar', city: '서울' }), { now: Date.UTC(2026, 11, 9) }); sd.name = '테스트';
const mk = id => ({ id, editorialContractId: id, editorialTopicId: 'wealth', title: '시험 장', readingVisualData: sd, readingCore: { title: '돈이 들어오는 길을 먼저 정하세요.', reality: '월급날 바로 떼어 두는 돈부터 정해 보세요.' } });
CR.setLast({ timeline_wealth_15: { world: 'w2', name: '재물운 심화' } }, sd);
const last = R.ReadingText.html(mk('timeline_wealth_15'), 15), mid = R.ReadingText.html(mk('timeline_wealth_06'), 6);
assert.ok(last.includes('class="cr-box"') && last.includes('data-cr-world="w2"'), '마지막 장에 후기 상자');
assert.ok(last.includes('「재물운 심화」를 끝까지 읽으셨어요') && last.includes('쓰지 않아도 괜찮아요'), '선택이라고 말함');
assert.equal((last.match(/data-cr-star="/g) || []).length, 5, '별 5개');
assert.ok(!mid.includes('cr-box'), '중간 장에는 없음');
assert.ok(last.indexOf('cr-box') > last.lastIndexOf('reading-hook'), '본문 뒤에 붙음');
localStorage.setItem('mt_review_done', JSON.stringify({ w2: 1 }));
const after = CR.html(mk('timeline_wealth_15'), s => s);
assert.ok(after.includes('고마워요') && !after.includes('data-cr-star'), '보낸 주제는 고마워요만');
CR.setLast({ x: { world: 'w9', name: '<b>"' } });
assert.ok(!CR.html({ id: 'x' }, s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]))).includes('<b>'), '이름 이스케이프');
// 연결: 화면·서버·관리자
const V = fs.readFileSync(path.join(ROOT, 'report/v2/viewer.js'), 'utf8'), IDX = fs.readFileSync(path.join(ROOT, 'report/v2/index.html'), 'utf8');
assert.ok(V.includes('R.ChapterReview.setLast(last, S.sd)') && V.includes("sceneId: 'cr-review'"), 'viewer 연결(마지막 장·직접 그리는 장)');
assert.ok(/chapter-review\.js\?v=/.test(IDX), 'index 스크립트');
const API = fs.readFileSync(path.join(ROOT, 'functions/api/review.js'), 'utf8');
assert.ok(API.includes('reading_reviews') && /rating >= 1 && rating <= 5/.test(API) && API.includes('GUEST_DAY') && API.includes('ownedWorlds'), '서버: 별점·한도·구매 확인');
assert.ok(!/birth|email/.test(API.replace(/\/\/.*$/gm, '')), '생일·이메일 저장 안 함');
const ADM = fs.readFileSync(path.join(ROOT, 'functions/api/commerce/review-admin.js'), 'utf8');
assert.ok(/isAdmin\(request, env\)/.test(ADM) && ADM.split('isAdmin(request, env)').length === 3, '관리자 API 두 곳 모두 인증');
const AI = fs.readFileSync(path.join(ROOT, 'report/admin/index.html'), 'utf8'), AC = fs.readFileSync(path.join(ROOT, 'report/admin/v2-commerce.js'), 'utf8');
assert.ok(/v2-reviews\.js\?v=/.test(AI) && AC.includes('V2Reviews.open'), '관리자 화면 후기 카드');
assert.ok(fs.existsSync(path.join(ROOT, 'supabase/migrations/20261209_reading_reviews.sql')), '마이그레이션');
console.log('✓ chapter-review-sim 통과 — 마지막 장에만 후기 상자·선택·보낸 뒤 고마워요·서버 한도·관리자 카드');
