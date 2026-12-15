// 2026-12-07 사용자 요청 "만트라 포춘 운명의 타임라인, 상세풀이에서 '만세력' 관련 설명 문구는 빼. 사용자는 만세력의 존재를 몰라."
//   + "만세력 궁합 탭과 이 사이트가 연결되면 안 돼. 서로 다른 공간이야."  검증: node tests/no-manse-wording-sim.cjs
//   1) 고객 화면 코드(report/v2·report/hub·report/story)의 주석이 아닌 줄에 '만세력'이 없다(내부 전용 2곳만 예외)
//   2) 게시 문안(DB)에 남은 '만세력이 계산한' 같은 말은 화면 정리 규칙이 바꾼다
//   3) 풀이는 만세력 저장 공간(궁합 상대·집·지역)을 읽지 않는다
const assert = require('assert/strict'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..');
const ALLOW = { 'report/v2/director.js': 1, 'report/v2/ik-timeline-map.js': 1 };   // AI 연출 지시문·관리자 실험실 설명(고객 화면 아님)
const bad = [];
// 타임라인·상세풀이가 불러 쓰는 공용 모듈(저장소 맨 위)도 함께 본다
const SHARED = ['luck-layers-view.js', 'element-strategy.js', 'natal-overview.js', 'luck-overlay.js', 'luck-env.js', 'ten-god-roles.js', 'amhap.js', 'luck-grade.js', 'luck-element-theme.js', 'signal-colors.js', 'samjae-copy.js', 'gaewoon.js', 'job-weapon.js', 'weapon.js', 'gyeok-structure.js', 'aptitude-view.js', 'compat-natal.js', 'compat-flow.js'];
for (const dir of ['report/v2', 'report/hub', 'report/story', '.']) {
  for (const f of fs.readdirSync(path.join(root, dir)).filter(x => /\.js$/.test(x) && (dir !== '.' || SHARED.includes(x)))) {
    const rel = (dir === '.' ? '' : dir + '/') + f; if (ALLOW[rel]) continue;
    let inBlock = false;
    fs.readFileSync(path.join(root, rel), 'utf8').split(/\r?\n/).forEach((line, i) => {
      let s = line, out = '';
      while (s.length) {
        if (inBlock) { const e = s.indexOf('*/'); if (e < 0) { s = ''; break; } s = s.slice(e + 2); inBlock = false; continue; }
        const b = s.indexOf('/*'), l = s.search(/(^|[^:])\/\//);
        if (l >= 0 && (b < 0 || l < b)) { out += s.slice(0, l + 1); s = ''; break; }
        if (b >= 0) { out += s.slice(0, b); s = s.slice(b + 2); inBlock = true; continue; }
        out += s; s = '';
      }
      if (/^\s*\*/.test(line)) return;
      if (rel === 'report/story/content.js' && /^\s*page(Title|Desc):/.test(out)) return;   // 검색 제목·설명의 '알기 쉬운 만세력'은 2026-12-12 사용자가 정한 검색어(화면 본문 아님)
      if (dir === 'report/v2' && /(만세력|타임라인)[^'"]{0,12}(과|와) 같은 (기준|계산|판정|문장)/.test(out) && !/\[\//.test(out)) bad.push(rel + ':' + (i + 1) + ' (타임라인 비교 문구) ' + out.trim().slice(0, 120));   // 2026-12-07 "'타임라인' 관련 설명 문구 지워"
      if (out.includes('만세력') &&!/\[\/만세력|\|만세력에서 계산\|/.test(out)) /* 정리 규칙·걸러 내는 정규식은 화면 글자가 아님 */ bad.push(rel + ':' + (i + 1) + ' ' + out.trim().slice(0, 120));
    });
  }
}
assert.deepEqual(bad, [], '고객 화면 코드에 만세력 문구가 남음:\n' + bad.join('\n'));

// 2) 화면 정리 규칙
const rt = fs.readFileSync(path.join(root, 'report/v2/reading-text.js'), 'utf8');
assert.ok(rt.includes("[/만세력(?:이|에서) 계산한 /g,'사주로 계산한 ']"), '게시 문안의 만세력이 계산한 → 사주로 계산한');
assert.ok(rt.indexOf("[/만세력 엔진이 계산한 /g,'']") < rt.indexOf("[/엔진이 계산한 /g,'']"), '만세력 엔진이 계산한 은 엔진이 계산한 보다 먼저 지움');

// 3) 저장 공간 분리
const td = fs.readFileSync(path.join(root, 'report/v2/topic-deep.js'), 'utf8').replace(/\/\*[\s\S]*?\*\/|\/\/[^\n]*/g, '');
for (const k of ['mantra-manse-v1-partners', 'mantra-space-v1', 'mantra-region-v1']) assert.ok(!td.includes("'" + k + "'"), '풀이가 만세력 저장 공간을 읽음: ' + k);
assert.ok(td.includes("'mantra-report-v1-partners'"), '풀이 전용 궁합 목록');
const hub = fs.readFileSync(path.join(root, 'report/hub/hub.js'), 'utf8');
assert.ok(!/data-p="manse_app"/.test(hub), '허브에 만세력 링크 없음');
console.log('no-manse-wording-sim ok: 고객 화면 만세력 문구 0, 게시 문안 정리 규칙, 저장 공간 분리(궁합·집·지역), 허브 링크 제거');
