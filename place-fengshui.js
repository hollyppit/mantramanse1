/* 장소 풍수 분석 (2026-12-13) — '장소 쪽' 모듈(사주를 모름)
   관리자가 출처와 함께 등록한 명당 자료만 읽어 풍수 특성을 나눈다. 자료가 없는 항목은 추정하지 않고 '자료 없음'으로 둔다.
   · 산세: 봉우리 모양 오성(shape) → 오행
   · 수세: 임수·물이 감싸 돎(환포)·샘(+) / 물이 등지고 빠짐(반궁)(−)
   · 형세: 배산·장풍·트임·맥·안산·남향·옛 기록·기도처(+) / 깎인 절벽·센 바람(−)
   · 좌향: 출처가 있는 24산 좌향(jwa, 예 '임좌병향')만. 8방위 향(facing)만 있으면 방향만 표시
   · 현공(시간 변화): ① 지금 원운(삼원구운, 2024~2043 = 9운 이화) ② 좌향과 지은(중건) 해가 모두 확인된 곳만 운반·격국(왕산왕향 등)
                      ③ 찾아가는 사람 기준, 그 장소가 놓인 방위에 그해·그달 들어오는 별(오황·이흑 조심, 8·9·1 길)
   공간 엔진 MantraFengshui 를 그대로 쓰고, 점수를 새로 지어내지 않는다. */
(function (G) {
  'use strict';
  var EL = ['목', '화', '토', '금', '수'];
  var MT_KO = ['자', '계', '축', '간', '인', '갑', '묘', '을', '진', '손', '사', '병', '오', '정', '미', '곤', '신', '경', '유', '신', '술', '건', '해', '임'];
  var MT_HJ = ['子', '癸', '丑', '艮', '寅', '甲', '卯', '乙', '辰', '巽', '巳', '丙', '午', '丁', '未', '坤', '申', '庚', '酉', '辛', '戌', '乾', '亥', '壬'];
  var DIR8 = ['북', '북동', '동', '남동', '남', '남서', '서', '북서'];
  var WATER = { imsu: 1, hwanpo: 1, spring: 1, banggung: -1 };
  var idxOf = function (ch) { var a = []; MT_KO.forEach(function (k, i) { if (k === ch) a.push(i); }); MT_HJ.forEach(function (k, i) { if (k === ch && a.indexOf(i) < 0) a.push(i); }); return a; };
  // '임좌병향' / '壬坐丙向' → 향 각도(24산 중심). 신(申·辛)처럼 겹치는 글자는 맞은편 좌로 가린다.
  function parseJwa(s) {
    var m = /^\s*(.)\s*[좌坐]\s*(.)\s*[향向]\s*$/.exec(String(s || '')); if (!m) return null;
    var zs = idxOf(m[1]), xs = idxOf(m[2]), pair = null;
    zs.forEach(function (z) { xs.forEach(function (x) { if ((z + 12) % 24 === x) pair = [z, x]; }); });
    if (!pair) return null;
    var deg = pair[1] * 15;
    return { text: MT_KO[pair[0]] + '좌' + MT_KO[pair[1]] + '향', sit: pair[0], face: pair[1], facingDeg: deg, facing8: DIR8[Math.round(deg / 45) % 8] };
  }
  function analyze(sp, opts) {
    opts = opts || {}; var WS = G.MantraWishSpots, F = G.MantraFengshui, evalYear = opts.evalYear || new Date().getFullYear();
    var SH = WS && WS.SHAPE || {}, FM = WS && WS.FORM || {}, form = (sp.form || []).filter(function (k) { return FM[k]; });
    var mountain = sp.shape && SH[sp.shape] ? { label: SH[sp.shape][0], el: SH[sp.shape][1], elK: EL[SH[sp.shape][1]] } : null;
    var water = form.filter(function (k) { return WATER[k] != null; }).map(function (k) { return { key: k, label: FM[k][0], good: WATER[k] > 0 }; });
    var other = form.filter(function (k) { return WATER[k] == null; }).map(function (k) { return { key: k, label: FM[k][0], good: FM[k][1] > 0 }; });
    var jwa = parseJwa(sp.jwa), facing8 = jwa ? jwa.facing8 : DIR8.indexOf(sp.facing) >= 0 ? sp.facing : '';
    var era = null, xk = null;
    if (F) {
      var p = F.periodOfYear(evalYear), r = F.periodRange(p);
      var PEL = { 1: 4, 2: 2, 3: 0, 4: 0, 5: 2, 6: 3, 7: 3, 8: 2, 9: 1 }, PDIR = { 1: '북', 2: '남서', 3: '동', 4: '남동', 6: '북서', 7: '서', 8: '북동', 9: '남' };
      era = { period: p, from: r[0], to: r[1], el: PEL[p], elK: EL[PEL[p]], dir: PDIR[p] || '', text: '지금은 ' + p + '운(' + r[0] + '~' + r[1] + ')으로, 현공에서는 ' + EL[PEL[p]] + ' 기운과 ' + (PDIR[p] || '중앙') + '쪽이 때를 얻은(당령) 시기로 봅니다.' };
      if (jwa && sp.built && (+sp.built < 1864 || +sp.built > 2103)) xk = { ok: false, why: sp.built + '년에 지은 건물이라 현공 운반은 계산하지 않았습니다(이 앱의 삼원구운 계산 범위는 1864~2103년).' };
      else if (jwa && sp.built) {
        try {
          var c = F.xuankong({ facingDeg: jwa.facingDeg, builtYear: +sp.built, evalYear: evalYear });
          xk = { ok: true, period: c.period, nowPeriod: c.nowPeriod, pattern: c.pattern.name, patternNow: c.patternNow.name, text: c.patternNow.text, good: c.patternNow.id === 'wangsan-wanghyang' ? 1 : c.patternNow.id === 'sangsan-hasu' ? -1 : 0, warnings: c.warnings };
        } catch (e) { xk = { ok: false, why: '현공 운반을 계산할 수 없습니다(' + e.message + ').' }; }
      } else xk = { ok: false, why: jwa ? '지은(중건) 해 자료가 없어 운반은 계산하지 않았습니다.' : '확인된 좌향 자료가 없어 운반은 계산하지 않았습니다.' };
    }
    var els = []; if (mountain) els.push({ el: mountain.el, why: '봉우리 모양: ' + mountain.label });
    if (water.some(function (w) { return w.good; }) || sp.type === 'sea' || sp.type === 'spring') els.push({ el: 4, why: sp.type === 'sea' ? '바다' : sp.type === 'spring' ? '계곡·약수' : '터를 적시는 물' });
    if (!mountain && sp.type === 'mountain') els.push({ el: 2, why: '산(봉우리 모양 자료 없음, 산의 기본 기운 토)' });
    var lines = [];
    lines.push('산세: ' + (mountain ? mountain.label + ' → ' + mountain.elK : '봉우리 모양 자료 없음'));
    lines.push('수세: ' + (water.length ? water.map(function (w) { return w.label; }).join('·') : '물 관련 자료 없음'));
    if (other.length) lines.push('형세: ' + other.map(function (o) { return o.label; }).join('·'));
    lines.push('좌향: ' + (jwa ? jwa.text + '(' + jwa.facing8 + '향)' : facing8 ? facing8 + '향' : '자료 없음') + (sp.built ? ' · 지은(중건) 해 ' + sp.built : ''));
    if (era) lines.push('현공 원운: ' + era.text);
    if (xk) lines.push('현공 운반: ' + (xk.ok ? xk.period + '운 건물 · 지금 운 기준 ' + xk.patternNow + ' — ' + xk.text : xk.why));
    if (sp.hyeongguk) lines.push('전해지는 형국: ' + sp.hyeongguk);
    return { mountain: mountain, water: water, form: other, jwa: jwa, facing8: facing8, built: sp.built || null, els: els, era: era, xk: xk, lines: lines };
  }
  // 찾아가는 사람(base)에게서 본 장소 방위에 그해·그달 들어오는 별. 연비성·월비성은 공간 엔진 그대로.
  var STAR_TONE = { 5: [-2, '오황(五黃) — 막힘·사고를 조심하는 별'], 2: [-1, '이흑(二黑) — 몸이 지치기 쉬운 별'], 8: [1, '팔백(八白) — 재물·안정의 별'], 9: [1, '구자(九紫) — 경사·명예의 별(지금 9운의 당령성)'], 1: [1, '일백(一白) — 인연·지혜의 별'] };
  function timeAt(base, sp, Y, mIdx) {
    var F = G.MantraFengshui, RG = G.MantraRegion; if (!F || !RG || !RG.directionFrom || !base) return null;
    var dr = RG.directionFrom(base, sp); if (dr.center) return { dir: '중앙', tone: 0, text: '기준 지역과 아주 가까워 방위 별을 따지지 않습니다.' };
    var o = F.overlay(null, Y, mIdx || null), cell = o.cells.filter(function (c) { return c.dir === dr.direction; })[0]; if (!cell) return null;
    var ys = STAR_TONE[cell.yearStar], ms = mIdx && STAR_TONE[cell.monthStar];
    var tone = (ys ? ys[0] : 0) + (ms ? ms[0] * 0.6 : 0);
    return { dir: dr.direction, yearStar: cell.yearStar, monthStar: cell.monthStar, tone: tone,
      text: dr.direction + '쪽 · ' + Y + '년 ' + (ys ? ys[1] : cell.yearStar + '번 별(보통)') + (mIdx ? ' · 그달 ' + (ms ? ms[1] : cell.monthStar + '번 별(보통)') : '') };
  }
  G.MantraPlaceFengshui = { VERSION: 'place-fengshui-20261213', parseJwa: parseJwa, analyze: analyze, timeAt: timeAt, DIR8: DIR8,
    NOTE: '장소 풍수는 출처가 확인된 산 모양·물·형세·좌향 자료와 현공풍수(삼원구운·연비성·월비성)로 읽은 전통 해석이며, 자료가 없는 항목은 계산하지 않았습니다.' };
})(typeof window !== 'undefined' ? window : globalThis);
