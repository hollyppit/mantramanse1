/* 운 흐름 겹쳐 보기 그림(2026-12-24, index.html 에서 옮김) — 만세력 궁합 탭과 만트라 포춘 궁합 결과가 같이 쓴다. 표시 전용(점수는 compat-flow.js)
 *  · 기간: 앞뒤 15년 · 30년 · 60년 · 평생. 31년보다 길면 한 해 폭을 고정해 좌우로 밀어 보고, 세로 눈금은 붙박아 둔다
 *  · 색은 CSS 변수(--accent·--surface·--ink·--ink-2·--ink-3·--line·--seal·--sg-good·--sg-care·--samjae)를 화면 쪽에서 정한다
 *  브라우저: window.MantraPairFlowView
 */
(function (root) {
  'use strict';
  if (!root.document) return;
  var document = root.document, window = root;
  const NS = 'http://www.w3.org/2000/svg';
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const SPANS = [['near', '앞뒤 15년'], ['long', '30년'], ['y60', '60년'], ['life', '평생']];
  const SERIES = [{ col: 'var(--accent)', dash: false, shape: 'dot' }, { col: '#D6336C', dash: true, shape: 'sq' }, { col: '#0E9AA7', dash: false, shape: 'sq' }, { col: '#E08A00', dash: true, shape: 'dot' }, { col: '#7B61FF', dash: false, shape: 'sq' }, { col: '#8C6D1F', dash: true, shape: 'dot' }];
  const spanKey = k => SPANS.some(q => q[0] === k) ? k : 'near';
  // 평생: 모두 태어난 해부터 가장 먼저 태어난 사람의 90세까지(적어도 올해+10년)
  function range(span, chs, curY) {
    if (span === 'life') { const ys = chs.map(c => c && c.solar && c.solar.y).filter(Boolean); if (ys.length) return { curY, from: Math.max(...ys), to: Math.max(curY + 10, Math.min(...ys) + 90) }; }
    return { curY, from: curY - 5, to: curY + (span === 'y60' ? 55 : span === 'long' ? 25 : 10) };
  }
  const seg = (span, attr) => `<div class="seg pf-seg" role="group" aria-label="기간">${SPANS.map(([k, n]) => `<button type="button" ${attr}="${k}" aria-pressed="${span === k}">${n}</button>`).join('')}</div>`;
  const isNarrow = () => (root.innerWidth || 1000) < 560;
  let pos = {};   // 좌우로 밀어 본 위치
  const reset = () => { pos = {}; };

  // 공용 그림: G = { from, to, attr, rows:[{year,kind,move,topCol,tip}], series:[{name,col,dash,shape,vals:[point|null],dm:[{year}]}], crosses:[{x,v}], focus, label }
  function svg(M, G, curY, sel) {
    const narrow = isNarrow(), fs = narrow ? 11 : 10, n = G.rows.length, ns = G.series.length;
    const DM = G.series.some(q => q.dm && q.dm.length) ? 14 + ns * 10 : 0;
    // PC 는 30년 남짓까지, 휴대폰은 18해까지 화면 폭에 맞춰 줄이고, 더 길면 한 해 폭을 고정해 좌우로 밀어 본다(점·표시·눈금이 뭉치지 않게)
    const wide = n > (narrow ? 18 : 31), L = 30, R = 10, T = 22, B = 24 + DM, H = (narrow ? 236 : 242) + DM;
    const W = wide ? L + R + n * 20 : narrow ? 326 : 680;
    const step = (W - L - R) / Math.max(1, n), x = Y => L + step * (Y - G.from + 0.5);
    const RG = 60, y = v => T + (RG - Math.max(-RG, Math.min(RG, v))) / (2 * RG) * (H - T - B);   // 운세 흐름 그래프와 같은 ±60 세로축
    const C = (M.LUCK_CFG && M.LUCK_CFG.condition) || { tailwind: 18, caution: -12 };
    const halo = 'paint-order:stroke;stroke:var(--surface);stroke-width:3px';
    let s = `<svg class="pf-svg${wide ? ' pf-wide' : ''}" xmlns="${NS}" viewBox="0 0 ${W} ${H}"${wide ? ` style="width:${W}px;height:${H}px"` : ''} role="img" aria-label="${esc(G.label)}">`;
    // 함께 좋음·함께 조심·섞임 기둥(배경)
    G.rows.forEach(r => { if (!r.kind || r.kind === 'mixed') return; const c = r.kind === 'both' || r.kind === 'many' ? 'var(--sg-good)' : r.kind === 'care' ? 'var(--sg-care)' : 'var(--samjae)'; s += `<rect x="${(x(r.year) - step / 2).toFixed(1)}" y="${T}" width="${step.toFixed(1)}" height="${H - T - B}" style="fill:${c};opacity:${r.kind === 'split' ? .07 : .11}"/>`; });
    // 등급 기준선(좋음 +18 · 조심 −12)과 0
    s += `<line x1="${L}" x2="${W - R}" y1="${y(0)}" y2="${y(0)}" style="stroke:var(--ink-3);stroke-width:1"/>`;
    s += `<line x1="${L}" x2="${W - R}" y1="${y(C.tailwind)}" y2="${y(C.tailwind)}" style="stroke:var(--sg-good)" stroke-dasharray="4 4"/><text class="${G.plain ? 'pf-yl' : ''}" x="${G.plain ? L - 4 : W - R}" y="${y(C.tailwind) + (G.plain ? 4 : -4)}" text-anchor="end" style="fill:var(--sg-good);font-size:${fs}px;font-weight:700;${halo}">${G.plain ? '좋음' : '좋음 +' + C.tailwind}</text>`;
    s += `<line x1="${L}" x2="${W - R}" y1="${y(C.caution)}" y2="${y(C.caution)}" style="stroke:var(--sg-care)" stroke-dasharray="4 4"/><text class="${G.plain ? 'pf-yl' : ''}" x="${G.plain ? L - 4 : W - R}" y="${y(C.caution) + (G.plain ? 4 : 12)}" text-anchor="end" style="fill:var(--sg-care);font-size:${fs}px;font-weight:700;${halo}">${G.plain ? '조심' : '조심 ' + C.caution}</text>`;
    for (const g of [60, 30, -30, -60]) s += `<line x1="${L}" x2="${W - R}" y1="${y(g)}" y2="${y(g)}" style="stroke:var(--line)"/>`;
    if (!G.plain) for (const g of [60, 30, 0, -30, -60]) s += `<text class="pf-yl" x="${L - 5}" y="${y(g) + 3.5}" text-anchor="end" style="fill:var(--ink-3);font-size:${fs}px">${g > 0 ? '+' + g : g}</text>`;
    // 연도 눈금
    const every = n > 24 ? 5 : narrow ? 2 : 1;
    G.rows.forEach(r => { if (r.year !== curY && (wide ? r.year % (narrow ? 2 : 5) || Math.abs(r.year - curY) < 2 : (r.year - G.from) % every)) return; s += `<text x="${x(r.year)}" y="${H - B + 14}" text-anchor="middle" style="fill:${r.year === curY ? 'var(--seal)' : 'var(--ink-3)'};font-size:${fs}px;font-weight:${r.year === curY ? 800 : 400}">${!wide && (narrow || every > 1) ? "'" + String(r.year).slice(2) : r.year}</text>`; });
    // 대운이 바뀌는 해(사람마다 한 줄, 각자 색 삼각형)
    if (DM) { G.series.forEach((q, k) => (q.dm || []).forEach(d => { const cx = x(d.year), cy = H - B + 24 + k * 10; s += `<path d="M${cx - 4} ${cy + 4}L${cx + 4} ${cy + 4}L${cx} ${cy - 3}Z" style="fill:${q.col};opacity:${G.focus >= 0 && G.focus !== k ? .3 : 1}"/>`; })); s += `<text class="pf-yl" x="${L - 5}" y="${H - B + 28}" text-anchor="end" style="fill:var(--ink-3);font-size:${fs - 1}px">${G.plain ? '10년' : '대운'}</text>`; }
    // 올해 선·고른 해
    if (curY >= G.from && curY <= G.to) s += `<line x1="${x(curY)}" x2="${x(curY)}" y1="${T}" y2="${H - B}" style="stroke:var(--seal);stroke-width:1.3" stroke-dasharray="4 3"/><text x="${x(curY) + 4}" y="${T - 7}" style="fill:var(--seal);font-size:${fs}px;font-weight:700">올해</text>`;
    if (sel != null) s += `<rect x="${(x(sel) - step / 2).toFixed(1)}" y="${T}" width="${step.toFixed(1)}" height="${H - T - B}" style="fill:none;stroke:var(--ink-2);stroke-width:1.2" rx="3"/>`;
    // 곡선(빈 해는 끊는다) — 부드러운 곡선(Catmull-Rom). 고른 사람이 있으면 그 사람만 진하게, 맨 위에
    const curve = (q, k) => {
      const segs = []; let cur = [];
      q.vals.forEach((p, i) => { if (p) cur.push([x(G.rows[i].year), y(p.v)]); else if (cur.length) { segs.push(cur); cur = []; } }); if (cur.length) segs.push(cur);
      const dim = G.focus >= 0 && G.focus !== k, sw = G.focus === k ? 3.4 : ns > 2 ? 2.2 : 2.6;
      let out = `<g style="opacity:${dim ? .22 : 1}">`;
      segs.forEach(P => {
        let d = `M${P[0][0].toFixed(1)} ${P[0][1].toFixed(1)}`;
        for (let i = 0; i < P.length - 1; i++) { const p0 = P[i - 1] || P[i], p1 = P[i], p2 = P[i + 1], p3 = P[i + 2] || p2; d += `C${(p1[0] + (p2[0] - p0[0]) / 6).toFixed(1)} ${(p1[1] + (p2[1] - p0[1]) / 6).toFixed(1)} ${(p2[0] - (p3[0] - p1[0]) / 6).toFixed(1)} ${(p2[1] - (p3[1] - p1[1]) / 6).toFixed(1)} ${p2[0].toFixed(1)} ${p2[1].toFixed(1)}`; }
        out += `<path d="${d}" style="fill:none;stroke:${q.col};stroke-width:${sw};stroke-linecap:round;stroke-linejoin:round"${q.dash ? ' stroke-dasharray="7 4"' : ''}/>`;
      });
      q.vals.forEach((p, i) => { if (!p) return; const Y = G.rows[i].year, cx = x(Y), cy = y(p.v), r = (ns > 2 ? 2.6 : 3) + (Y === sel ? 1.5 : 0);
        out += q.shape === 'dot' ? `<circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="${r}" style="fill:${q.col};stroke:var(--surface);stroke-width:1.5"/>` : `<rect x="${(cx - r).toFixed(1)}" y="${(cy - r).toFixed(1)}" width="${2 * r}" height="${2 * r}" style="fill:${q.col};stroke:var(--surface);stroke-width:1.5"/>`; });
      return out + '</g>';
    };
    G.series.forEach((q, k) => { if (k !== G.focus) s += curve(q, k); }); if (G.focus >= 0 && G.series[G.focus]) s += curve(G.series[G.focus], G.focus);
    // 교차 지점(두 사람 보기만)
    (G.crosses || []).forEach(c => { const cx = L + step * (c.x - G.from + 0.5), cy = y(c.v);
      s += `<circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="6" style="fill:var(--surface);stroke:var(--ink);stroke-width:1.6"/><path d="M${cx - 2.5} ${cy - 2.5}L${cx + 2.5} ${cy + 2.5}M${cx + 2.5} ${cy - 2.5}L${cx - 2.5} ${cy + 2.5}" style="stroke:var(--ink);stroke-width:1.4"/>`; });
    // 방향이 엇갈리는 해(⇅) · 맨 위 사람이 바뀌는 해(★, 새로 맨 위가 된 사람 색)
    G.rows.forEach(r => { if (r.move === 'diverge') s += `<text x="${x(r.year)}" y="${T + 11}" text-anchor="middle" style="fill:var(--samjae);font-size:12px;font-weight:800">⇅</text>`; if (r.topCol) s += `<text x="${x(r.year)}" y="${T + 11}" text-anchor="middle" style="fill:${r.topCol};font-size:11px;font-weight:800;${halo}">★</text>`; });
    // 누르는 자리
    G.rows.forEach(r => { s += `<rect class="hit" x="${(x(r.year) - step / 2).toFixed(1)}" y="0" width="${step.toFixed(1)}" height="${H}" style="fill:transparent;cursor:pointer" data-${G.attr}="${r.year}" data-tip="${esc(r.tip)}"/>`; });
    s += '</svg>';
    if (!wide) return s;
    // 세로 눈금은 왼쪽에 붙박아 둔다
    let ax = `<svg class="pf-axis" xmlns="${NS}" viewBox="0 0 ${L} ${H}" width="${L}" height="${H}" aria-hidden="true"><rect x="0" y="0" width="${L}" height="${H}" style="fill:var(--surface)"/>`;
    if (G.plain) ax += `<text x="${L - 4}" y="${y(C.tailwind) + 3}" text-anchor="end" style="fill:var(--sg-good);font-size:${fs}px;font-weight:700">좋음</text><text x="${L - 4}" y="${y(C.caution) + 3}" text-anchor="end" style="fill:var(--sg-care);font-size:${fs}px;font-weight:700">조심</text>`;
    else for (const g of [60, 30, 0, -30, -60]) ax += `<text x="${L - 5}" y="${y(g) + 3.5}" text-anchor="end" style="fill:var(--ink-3);font-size:${fs}px">${g > 0 ? '+' + g : g}</text>`;
    if (DM) ax += `<text x="${L - 5}" y="${H - B + 28}" text-anchor="end" style="fill:var(--ink-3);font-size:${fs - 1}px">${G.plain ? '10년' : '대운'}</text>`;
    requestAnimationFrame(place);
    const center = x(sel != null ? sel : curY);
    return `<div class="pf-wrap"><div class="pf-scroll" data-pfscroll="${G.attr}" data-center="${center.toFixed(0)}">${s}</div>${ax}</svg></div><p class="small muted pf-swipe xs-hide">← 좌우로 밀어 더 먼 해까지 볼 수 있어요 →</p>`;
  }
  // 밀어 본 위치(pos)를 다시 그려도 유지. 처음에는 고른 해가 가운데. 궁합 탭이 숨어 있으면 보일 때 맞춘다
  const seen = window.ResizeObserver ? new ResizeObserver(es => es.forEach(e => set(e.target))) : null;
  function set(el) { if (!el.clientWidth) return; const k = el.getAttribute('data-pfscroll'); el.scrollLeft = pos[k] != null ? pos[k] : Math.max(0, +el.getAttribute('data-center') - el.clientWidth / 2); }
  function place() { document.querySelectorAll('.pf-scroll').forEach(el => { set(el); if (seen) seen.observe(el); }); }
  document.addEventListener('scroll', ev => { const t = ev.target; if (t && t.classList && t.classList.contains('pf-scroll') && t.clientWidth) pos[t.getAttribute('data-pfscroll')] = t.scrollLeft; }, true);

  const css = '.pf-chart{width:100%}.pf-svg{display:block;width:100%;height:auto;overflow:visible}'
    + '.pf-wrap{position:relative}.pf-scroll{overflow-x:auto;overscroll-behavior-x:contain;-webkit-overflow-scrolling:touch}.pf-svg.pf-wide{max-width:none;overflow:hidden}.pf-axis{position:absolute;left:0;top:0;pointer-events:none}.pf-swipe{margin:0;text-align:center}'
    // 내보내기(.xs)는 밀 수 없으니 전체 기간을 폭에 맞춰 담는다
    + '@media (max-width:560px){.pf-seg.pf-seg{display:grid;grid-template-columns:repeat(4,1fr);width:100%}.pf-seg.pf-seg button{min-height:40px;padding:6px 2px;white-space:nowrap}}'
    // 밀어 보는 그림의 세로 글씨는 붙박이 눈금이 대신한다(가장자리에 글씨 조각이 비치지 않게)
    + '.pf-wide .pf-yl{visibility:hidden}.xs .pf-wide .pf-yl{visibility:visible}'
    + '.xs .pf-scroll{overflow:visible}.xs .pf-svg.pf-wide{width:100%!important;height:auto!important}.xs .pf-axis{display:none!important}';
  { const st = document.createElement('style'); st.id = 'pf-view-style'; st.textContent = css; document.head.appendChild(st); }

  root.MantraPairFlowView = { SPANS, SERIES, spanKey, range, seg, svg, reset, isNarrow };
})(typeof window !== 'undefined' ? window : globalThis);
