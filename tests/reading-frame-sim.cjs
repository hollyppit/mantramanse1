// 틀 문장·반복 검사:  node tests/reading-frame-sim.cjs
// 2026-12-04 「나의 타고난 강점과 약점」 장(timeline_self_25)에서 '일상에서는 이렇게 · 나에게 비추어 읽기' 소제목이 연달아 나오고
// 본문이 '강점과 부담에서는…', '강점과 부담의 조건이 맞을 때…'처럼 장 이름을 끼운 같은 틀이었다(deep_proscons → ReadingFlow.card).
//   1. ReadingFlow.card: 본문 칸에 장 이름 틀이 없고, 해요체·마침표, 여러 장에 같은 문장이 되풀이되지 않음
//   2. deep_proscons: 사주별 장점·단점 짝, 해요체, 명리 용어 없이
//   3. 화면 전체(tools/reading-frame-audit.cjs, 사주 8개 × 모든 장): 장 이름 틀 0, '나에게 비추어 읽기' 0,
//      timeline_self_25 는 반복·틀·마침표 문제 0, 나머지 장의 같은 문장 반복·마침표 빠짐은 지금보다 늘지 않음(줄이면 아래 기준값도 낮출 것)
const fs = require('fs'), path = require('path'), vm = require('vm');
const root = path.join(__dirname, '..');
const fails = [], ok = (c, m) => { if (!c) fails.push(m); };
// 남은 반복 기준값(사주 8개, 2026-12-04 고친 뒤). 늘면 실패, 줄이면 이 값을 낮춘다.
const MAX = { dupSent: 140 /* 2026-12-06 순위 카드 점수 줄을 조건 있는 행만·칩 묶음으로 바꿔 134로 줄어 기준을 낮춤. 2026-12-05 용어를 쉬운 말로 풀면서 '재성/관성 기운이 N%' 같은 틀 문장이 한 묶음으로 세어져 +10(새 반복 아님) */, noStop: 1, capTail: 20 };

(async () => {
  const audit = require(path.join(root, 'tools/reading-frame-audit.cjs'));
  // 3을 먼저: 화면 스크립트 전체를 이 프로세스에 싣는다(1·2도 같은 모듈을 쓴다)
  const r = await audit.run(8);
  const R = globalThis.ReportV2, M = globalThis.Manse, F = R.ReadingFlow, D = R.Deep;

  console.log('1. ReadingFlow.card 틀 문장');
  const CONTEXT_RE = /^(핵심 선택|일상 반응|강점과 부담|반복되는 어려움|업무 역할|자원 배분|가까운 관계|사람 사이 거리|생활 리듬|긴 시간의 변화|10년 단위 환경|해마다의 준비|올해의 일정|공간과 활동|지속 가능한 실천)(에서|의|에 )/;
  const births = [[1992, 6, 23, 7, 'M'], [1985, 11, 2, 14, 'F'], [1970, 3, 9, 7, 'M'], [2001, 8, 30, 22, 'F'], [1960, 1, 15, 3, 'F'], [1997, 4, 4, 9, 'M']];
  const sds = births.map(([y, mo, d, h, g]) => R.SajuData.build(M.compute({ year: y, month: mo, day: d, hour: h, minute: 0, calendar: 'solar', leap: false, gender: g, city: '서울' }), { now: Date.UTC(2026, 11, 4) }));
  const LIVE = [0, 1, 2, 7, 8];   // subjectCard 가 대신하지 않는 장
  sds.forEach((sd, si) => {
    const seen = {};
    LIVE.forEach(i => {
      const c = F.card(sd, i);
      ['why', 'reality', 'strength', 'risk', 'reinforce', 'practice', 'evidence'].forEach(k => {
        const t = String(c[k] || ''); if (!t) return;
        ok(!CONTEXT_RE.test(t), si + '/' + i + '.' + k + ' 장 이름 틀: ' + t.slice(0, 40));
        ok(/[.?!]$/.test(t), si + '/' + i + '.' + k + ' 마침표 없음: ' + t.slice(-30));
        ok(!/(습니다|합니다|입니다)[.\s]/.test(t), si + '/' + i + '.' + k + ' 합니다체: ' + t.slice(0, 60));
        ok(!/(니다|요) [가-힣]/.test(t.replace(/[.?!] /g, '|')), si + '/' + i + '.' + k + ' 마침표 빠짐: ' + t.slice(0, 80));
        if (k !== 'why' && k !== 'evidence') { ok(!seen[t], si + ' 같은 문장이 장 ' + seen[t] + '·' + i + '에 반복: ' + t.slice(0, 40)); seen[t] = seen[t] || String(i); }
      });
      const caps = F.scenes(c, 'x').map(s => (s.html.match(/<div class="cap">([^<]*)<\/div>/) || [])[1] || '');
      ok(caps.every(x => !/ · /.test(x)), si + '/' + i + ' 소제목 꼬리: ' + caps.join(' / '));
    });
  });

  console.log('2. deep_proscons 장점·단점 짝');
  const TERM = /비겁|식상|재성|관성|인성|신강|신약|일간|십성|용신/;
  sds.forEach((sd, si) => {
    const o = D.SECTIONS.deep_proscons({ M, sd, now: Date.UTC(2026, 11, 4), name: '', assets: {} });
    const html = o.scenes.map(s => s.html).join(''), text = html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
    ok(!/나에게 비추어 읽기|강점과 부담에서|조건이 맞을 때/.test(text), si + ' deep_proscons 에 틀 문장: ' + text.slice(0, 80));
    const pros = (html.match(/<div class="dp-pro">[\s\S]*?<\/ol>/) || [''])[0].match(/<li>/g) || [], cons = (html.match(/<div class="dp-con">[\s\S]*?<\/ol>/) || [''])[0].match(/<li>/g) || [];
    ok(pros.length >= 4 && pros.length === cons.length, si + ' 장점·단점 짝 수: ' + pros.length + '/' + cons.length);
    const spans = [...html.matchAll(/<span>([^<]*)<\/span>/g)].map(m => m[1]);
    ok(spans.every(t => /요$/.test(t)), si + ' 해요체 아님: ' + spans.filter(t => !/요$/.test(t)).join(' / '));
    ok(spans.every(t => !TERM.test(t)), si + ' 본문에 명리 용어: ' + spans.filter(t => TERM.test(t)).join(' / '));
    ok(new Set(spans).size === spans.length, si + ' 같은 장점·단점 문장 반복');
  });

  console.log('3. 화면 전체(사주 ' + r.charts + '개, 장 ' + r.pages + ')');
  const n = k => (r.by[k] || []).length, self25 = r.rows.filter(x => x.id === 'timeline_self_25');
  ok(r.pages >= 8 * 100, '그린 장이 너무 적음: ' + r.pages);
  ok(!r.errs.length, '그리기 오류: ' + r.errs.slice(0, 3).join(' / '));
  ok(n('ctxFrame') === 0, '장 이름 끼운 틀 ' + n('ctxFrame') + '건: ' + ((r.by.ctxFrame || [])[0] || {}).s);
  ok(!self25.length, 'timeline_self_25 문제 ' + self25.length + '건: ' + self25.slice(0, 3).map(x => x.k + ' ' + x.s).join(' / '));
  ok(!r.rows.some(x => x.k === 'capTail' && /나에게 비추어 읽기|사주와의 연결|생활에 적용하기|해석의 범위/.test(x.s)), '소제목 꼬리(나에게 비추어 읽기 등)가 남음');
  Object.keys(MAX).forEach(k => ok(n(k) <= MAX[k], k + ' ' + n(k) + '건 > 기준 ' + MAX[k]));
  console.log('   같은 문장 반복 ' + n('dupSent') + ' · 마침표 빠짐 ' + n('noStop') + ' · 소제목 꼬리 ' + n('capTail') + ' · 같은 머리말 ' + n('frame') + '(참고)');

  if (fails.length) { console.log('\n실패 ' + fails.length + '건'); fails.slice(0, 30).forEach(f => console.log(' - ' + f)); process.exit(1); }
  console.log('\n통과');
  process.exit(0);
})().catch(e => { console.error(e); process.exit(1); });
