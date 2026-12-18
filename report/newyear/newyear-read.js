/* 신년운세 읽는 화면(2026-12-18 사용자 "신년운세 장 너무 읽기 불편해, 전수적으로 다시 정리").
   예전: 문단마다 이름표·카드('이런 장면'·'이렇게 해 보세요')와 안내 문구가 붙어 한 장에 작은 제목이 10개 넘게 나오고 글이 조각났다.
   지금: 결론 한 문장 → 이어지는 글 → 표 하나(언제) → 따로 챙길 것 → 할 일 → 근거 접기(장 끝에 한 번). 제목은 한 층만 쓴다.
   문장은 바꾸지 않는다. 순서·묶음·겉모양만 여기서 정한다. 색은 compose 가 준 구조 값(dirs·tones·side·tone)에서만 온다.
   초록 왼쪽 줄 = 해 볼 일. 그 밖의 문단은 꾸밈 없는 본문. */
(function (root) {
  'use strict';
  var D = ['', '一', '二', '三', '四', '五', '六', '七', '八', '九'];
  function han(n) { return n < 10 ? D[n] : (n < 20 ? '' : D[Math.floor(n / 10)]) + '十' + D[n % 10]; }
  // 문장 나누기: 「…」 안에서 끝난 문장(옛 글귀 인용)은 자르지 않는다
  function sents(t) {
    var out = [], buf = '';
    String(t).split(/(?<=[.!?])\s+/).forEach(function (s) { buf = buf ? buf + ' ' + s : s; if (buf.split('「').length === buf.split('」').length) { out.push(buf); buf = ''; } });
    if (buf) out.push(buf); return out;
  }
  // 세 문장이 넘고 긴 문단은 두 문장씩 나눈다
  function chunk(t) { var s = sents(t); if (s.length < 3 || String(t).length < 100) return [s.join(' ')]; var o = []; for (var i = 0; i < s.length; i += 2) o.push(s.slice(i, i + 2).join(' ')); if (s.length % 2 && o[o.length - 1].length < 26) { var z = o.pop(); o[o.length - 1] += ' ' + z; } return o; }

  root.NewyearRead = function (h) {
    var S = h.S, esc = h.esc, emph = h.emph, chip = h.chip, TONE = h.TONE, no = 0, basis = [];
    var plain = function (t) { return h.PT(h.stripHj(String(t == null ? '' : t))); };
    var para = function (t, cls) { return chunk(t).map(function (c) { return '<p class="nr-p' + (cls ? ' ' + cls : '') + '">' + emph(c) + '</p>'; }).join(''); };
    var sec = function (title, body, cls) { return body ? '<section class="nr-sec' + (cls ? ' ' + cls : '') + '"><p class="nr-no" lang="ko-Hant" aria-hidden="true">第' + han(++no) + '條</p><h3 class="nr-t">' + esc(title) + '</h3>' + body + '</section>' : ''; };
    // 문단 목록 → 쉬운 문장만. 근거는 모아 두었다가 장 끝에 한 번
    function take(list) { var sp = h.plainFirst(list); basis = basis.concat(sp.basis); return sp.main.length ? sp.main : sp.basis.map(function (x) { return Object.assign({}, x, { text: h.PT(x.text), role: 'body' }); }); }
    // 계산 설명에서 온 쉬운 문장이 바로 다음 문단과 같은 말이면(작년과 비교·결이 바뀌는 달) 근거로 보낸다
    function tight(list) { return list.filter(function (x) { if (x.role !== 'body') return true; keep(x); return false; }); }
    function keep(x) { basis.push(Object.assign({}, x, { role: 'basis' })); }
    function lead(t) { var s = sents(t); return '<p class="nr-lead">' + emph(s[0]) + '</p>' + (s.length > 1 ? para(s.slice(1).join(' ')) : ''); }
    // 이어지는 글: 결론(hook)은 흰 글씨, 할 일(advice)은 초록 줄, 나머지는 본문
    function prose(list, big) {
      return list.map(function (x) {
        if (x.verses) return h.verseBox(x);
        if (x.role === 'hook') { if (big) { big = false; return lead(x.text); } return para(x.text, 'is-key'); }
        if (x.role === 'advice' || x.role === 'do') return para(x.text, 'is-do');
        if (x.role === 'rows') { keep({ text: (x.label ? x.label + ': ' : '') + String(x.text).split('\n').join(' · ') }); return ''; }   // 글자끼리 맞물리는 목록은 근거로
        var m = /^(양력 \d+월 무렵(?:\([^)]*\))?에는) ([\s\S]+)$/.exec(x.text);
        if (m) { var c = chunk(m[2]); return '<p class="nr-p nr-when"><b>' + esc(m[1].replace(/\([^)]*\)/, '')) + '</b> ' + emph(c[0]) + '</p>' + c.slice(1).map(function (t) { return '<p class="nr-p">' + emph(t) + '</p>'; }).join(''); }
        return para(x.text);
      }).join('');
    }
    function fold() {
      var b = basis; basis = []; if (!b.length) return '';
      return '<details class="nr-fold"><summary>명리 근거 보기</summary>' + b.map(function (x) { return '<p>' + emph(x.text) + '</p>'; }).join('') + '</details>';
    }
    // 이름 + 내용 표(분기·이달 네 가지·한 장 요약·낱말이 모두 같은 모양)
    function table(rows) { return '<dl class="nr-tb">' + rows.map(function (r) { return '<div class="' + (r.cls || '') + '"><dt>' + esc(r.k) + (r.small ? '<small>' + esc(r.small) + '</small>' : '') + '</dt><dd>' + (r.tag ? '<em>' + esc(r.tag) + '</em>' : '') + emph(r.v) + '</dd></div>'; }).join('') + '</dl>'; }
    function quarters(x) {
      return table(String(x.text).split('\n').filter(Boolean).map(function (t, i) { var m = /^([1-4]분기)\(([^)]*)\): ([\s\S]*)$/.exec(t), d = (x.dirs || [])[i]; return m ? { k: m[1], small: m[2], v: m[3], cls: TONE[d], tag: h.QLAB[d] } : { k: '', v: t }; }));
    }
    function todo(lines) { return '<ol class="nr-todo">' + lines.map(function (t) { return '<li>' + emph(t) + '</li>'; }).join('') + '</ol>'; }
    function score(name, v, band, cls, why) {
      if (v == null) return '';
      return '<div class="nr-score ' + cls + '"><p><span>' + esc(name) + ' 지수</span><b>' + esc(v) + '</b><em>' + esc(band || '') + '</em></p><div class="nr-bar" aria-hidden="true"><i style="width:' + Math.max(3, Math.min(100, +v || 0)) + '%"></i></div>' + (why ? '<p class="nr-cap">' + emph(plain(why)) + '</p>' : '') + '</div>';
    }
    // 토정비결 분야 칸: 달 목록은 한눈 표로(같은 말의 문장은 근거에), 좋게 보는 말·조심하라는 말은 이름 붙인 줄
    function tojeong(list) {
      return list.map(function (x) {
        if (x.verses) return h.verseBox(x);
        if (x.gq || x.cq) return table([x.gq && { k: '좋은 말', v: plain(x.gq), cls: 'is-good' }, x.cq && { k: '조심할 말', v: plain(x.cq), cls: 'is-warn' }].filter(Boolean));
        var ms = function (a) { return '음력 ' + a.slice().sort(function (p, q) { return p - q; }).join('·') + '월'; }, b = x.bright || [], d = x.dark || [], m = x.mid || [];
        if (b.length + d.length + m.length > 1) { keep(x); return table([b.length && { k: '밝은 달', v: ms(b), cls: 'is-good' }, d.length && { k: '조심할 달', v: ms(d), cls: 'is-warn' }, m.length && { k: '보통 달', v: ms(m) }].filter(Boolean)); }
        if (x.role === 'good') return '<p class="nr-lab is-good">좋은 점</p>' + para(x.text);
        if (x.role === 'caution') return '<p class="nr-lab is-warn">조심할 점</p>' + para(x.text);
        return para(x.text);
      }).join('');
    }
    // 솔직 판정 + 마음 다루기: 이름표(색) / 요지 / 설명 / 할 일
    function honest(cards, note) {
      return cards.map(function (c) { var t = c.tone === 'good' ? 'is-good' : c.tone === 'calm' ? '' : 'is-warn';
        return '<div class="nr-item"><p class="nr-lab ' + t + '">' + esc(c.label) + '</p><p class="nr-p is-key">' + esc(plain(c.key)) + '</p>' + (c.text ? para(plain(c.text)) : '') + (c.tip ? para(plain(c.tip), 'is-do') : '') + '</div>'; }).join('') + (note ? '<p class="nr-cap">' + esc(note) + '</p>' : '');
    }
    function mind(x) {
      return (x.items || []).map(function (c) {
        return '<div class="nr-item"><p class="nr-lab ' + (c.tone === 'good' ? 'is-good' : 'is-warn') + '">' + esc(c.label) + '</p><p class="nr-p is-key">' + esc(c.key) + '</p>' +
          ((c.emo || []).length ? '<p class="nr-cap">올라오기 쉬운 마음: ' + c.emo.map(esc).join(' · ') + '</p>' : '') + '<ul class="nr-ul">' + (c.mind || []).concat(c.act || []).map(function (t) { return '<li>' + esc(t) + '</li>'; }).join('') + '</ul></div>'; }).join('') + (x.note ? '<p class="nr-cap">' + esc(x.note) + '</p>' : '');
    }
    var raw = function (s) { return (s && s.paras || []).filter(function (x) { return !x.merged; }); };
    var note = function (ch) { return ch.note ? '<p class="nr-cap nr-note">' + esc(ch.note) + '</p>' : ''; };

    // ── 여는 장
    function open(ch) {
      var t = S.data.reading.tojeong, first = [], verse = [], weave = [], notes = [], words = null;
      take(ch.paras).forEach(function (x) {
        if (x.verses) verse.push(x); else if (x.role === 'note') notes.push(x); else if (/^올해 나를 [세두] 낱말로 말하면/.test(x.text)) words = x; else (words ? weave : first).push(x);
      });
      var ws = words ? (words.text.match(/「[^」]+」/g) || []).map(function (w) { return w.slice(1, -1); }) : [], k = ws.length === 3 ? ['올해 들어오는 기운', '토정비결 괘', '한 해 흐름'] : ['올해 들어오는 기운', '한 해 흐름'];
      return prose(first, true) +
        sec('올해 나의 ' + (ws.length === 3 ? '세' : '두') + ' 낱말', ws.length ? '<dl class="nr-words">' + ws.map(function (w, i) { return '<div><dt>' + k[i] + '</dt><dd>' + esc(w) + '</dd></div>'; }).join('') + '</dl>' : '') +
        sec('두 풀이를 함께 보면', prose(weave)) +
        sec('내가 받은 괘', '<div class="ny-gua"><div class="num">' + esc(t.gua) + '</div><div class="zy">' + esc(t.zhouyi || '보충본 괘') + (t.source === 'nl-supplement' ? ' · 국립중앙도서관 필사본 보충' : ' · 규장각본') + '</div></div>' + prose(verse)) +
        (S.data.intro ? '<p class="nr-cap">' + esc(S.data.intro) + '</p>' : '') + fold() +
        '<details class="nr-fold"><summary>이 풀이 읽는 법</summary>' + notes.map(function (x) { return '<p>' + esc(x.text) + '</p>'; }).join('') + '<p>초록은 힘이 실리는 때와 해 볼 일, 빨강은 속도를 늦추고 챙길 때예요. 왼쪽에 초록 줄이 있는 글이 해 볼 일이에요.</p><p>지수는 0~100으로 매겨요. 분야마다 기준이 달라서 숫자보다 옆의 평가 글자로 봐 주세요.</p></details>' + h.mvCard();
    }
    // ── 총운
    function total(ch) {
      var by = {}; (ch.sections || []).forEach(function (s) { by[s.id] = s; });
      var y = S.data.reading.saju && S.data.reading.saju.year, DN = { good: '좋음', neutral: '보통', caution: '조심', burden: '버팀' }, used = { core: 1, me: 1, change: 1, opportunity: 1, tojeong: 1, halves: 1, compare: 1 };
      var body = function (id) { return by[id] ? prose(take(raw(by[id]))) : ''; }, html = '';
      if (y && y.band) html += '<p class="nr-state">올해 사주 흐름 ' + chip(TONE[y.direction] || 'is-mid', DN[y.direction] || y.band) + '</p>';
      html += prose(take(raw(by.core)), true) + sec('나에게 정미년은', body('me')) + sec('작년과 달라지는 점', by.change ? prose(tight(take(raw(by.change)))) : '') + h.panel(ch, 1) + sec('기회와 위기', body('opportunity')) +
        sec('토정비결이 말하는 올해', by.tojeong ? tojeong(take(raw(by.tojeong))) : '');
      if (by.halves) html += sec('상반기와 하반기', strip(by.halves.timeline) + prose(tight(take(raw(by.halves)))));
      html += sec('두 풀이가 만나는 지점', body('compare'));
      (ch.sections || []).forEach(function (s) { if (!used[s.id]) html += sec(s.title, prose(take(raw(s)))); });
      var cs = h.chapters(), doms = ['wealth', 'career', 'love', 'health'].map(function (id) { var i = cs.findIndex(function (c) { return c.id === id; }); return i >= 0 && cs[i].score != null && !cs[i].locked ? { i: i, c: cs[i] } : null; }).filter(Boolean);
      if (doms.length) html += sec('네 분야로 나눠 보면', '<div class="nr-doms">' + doms.map(function (d) { return '<button type="button" class="' + h.gaugeCls(+d.c.score, d.c.level, false) + '" data-go="' + d.i + '"><span>' + esc(h.GNAME[d.c.id]) + '</span><b>' + esc(d.c.score) + '</b><u class="nr-dbar" aria-hidden="true"><s style="width:' + Math.max(3, Math.min(100, +d.c.score || 0)) + '%"></s></u><em>' + esc(d.c.band || '') + '</em><i aria-hidden="true">›</i></button>'; }).join('') + '</div>');
      return html + fold();
    }
    function strip(tl) { return tl && tl.length ? '<ol class="ny-tones">' + tl.map(function (t) { return '<li class="t-' + esc(t.tone || 'none') + '" title="' + esc(t.theme || '') + '"><b>' + t.m + '월</b><span>' + esc(h.DIR[t.tone] || '-') + '</span></li>'; }).join('') + '</ol>' : ''; }
    // ── 분야 장(재물·일·인연·건강)
    var DT = { wealth: '돈', career: '일', love: '인연', health: '몸' };
    function domain(ch) {
      var top = h.scoreWhy(ch.paras), by = {}, html = score(h.GNAME[ch.id] || ch.title, ch.score, ch.band, h.gaugeCls(+ch.score, ch.level, false), top.why), w = DT[ch.id] || ch.title;
      (ch.sections || []).forEach(function (s) { by[s.id] = s; });
      html += prose(take(top.rest), true);
      var cards = raw(by.honest)[0], calm = cards && (cards.cards || []).length && cards.cards.every(function (c) { return c.tone === 'calm'; });
      // 걸리는 신호가 없다는 한 줄짜리 판정은 따로 장을 만들지 않고 내 사주 글 끝에 잇는다
      html += sec('내 사주와 올해 ' + w, by.me ? prose(take(raw(by.me))) + (calm ? cards.cards.map(function (c) { return para(sents(plain(c.key) + '.').join(' ').replace(/([.!?])\.$/, '$1') + (c.text ? ' ' + plain(c.text) : '')) + (c.tip ? para(plain(c.tip), 'is-do') : ''); }).join('') : '') : '');
      html += sec('토정비결이 말하는 올해 ' + w, by.tojeong ? tojeong(take(raw(by.tojeong))) : '') + h.panel(ch, 1);
      html += sec('언제 움직이고 언제 지킬까', by.quarters ? raw(by.quarters).map(function (x) { return quarters(Object.assign({}, x, { text: plain(x.text) })); }).join('') : '');
      if (by.safety) { var sw = h.scoreWhy(by.safety.paras); html += sec('사고·안전', score(h.GNAME.safety, by.safety.score, by.safety.band, h.gaugeCls(+by.safety.score, null, true), sw.why) + '<p class="nr-cap">낮을수록 걱정이 적은 해예요.</p>' + prose(take(sw.rest))); }
      if (cards && !(calm && by.me)) html += sec('솔직하게, 올해 ' + w, honest(cards.cards || [], cards.note));
      if (by['honest-mind']) html += sec(by['honest-mind'].title, raw(by['honest-mind']).map(mind).join(''));
      (ch.sections || []).forEach(function (s) { if (!/^(tojeong|me|quarters|safety|honest|honest-mind|tips)$/.test(s.id)) html += sec(s.title, prose(take(raw(s)))); });
      html += sec('올해 이렇게 해 보세요', by.tips ? todo(raw(by.tips).map(function (x) { return plain(x.text).split('\n').filter(Boolean); }).reduce(function (a, b) { return a.concat(b); }, [])) : '');
      return html + note(ch) + fold();
    }
    // ── 12개월
    function months(ch) {
      var ms = ch.months || [], m = ms[S.month] || ms[0], html = '<div class="nr-months" role="tablist" aria-label="음력 달 고르기">' + ms.map(function (x, i) { return '<button type="button" role="tab" class="' + (x.direction ? 'm-' + esc(x.direction) : '') + '" data-m="' + i + '" aria-selected="' + (i === S.month) + '" aria-current="' + (i === S.month) + '"><b>' + x.lunarMonth + '월</b>' + (x.direction ? '<small>' + esc(h.DIR[x.direction] || '') + '</small>' : '') + '</button>'; }).join('') + '</div>';
      if (!m) return html;
      var head = '<p class="nr-when2">' + esc(m.label) + ' <span>양력 ' + esc(h.fd(m.solar)) + '</span></p>';
      if (m.locked) return html + head + h.lockCard(ch);
      var list = take(m.paras), body = [], dos = [], verse = '', four = null, next = '';
      list.forEach(function (x) {
        if (x.verses) verse += h.verseBox(x);
        else if (x.role === 'do' || x.role === 'avoid') { var lb = /^(해 볼 것|조심할 것|피할 것): /.exec(x.text); dos.push({ k: lb ? lb[1] : x.role === 'do' ? '해 볼 것' : '피할 것', v: lb ? x.text.slice(lb[0].length) : x.text, cls: x.role === 'do' ? 'is-good' : 'is-warn' }); }
        else if (x.role === 'rows' && x.label === '사주로 본 이달 네 가지') four = x;
        else if (x.role === 'next') next += para(x.text, 'nr-next'); else body.push(x);
      });
      var dom = body.filter(function (x) { return x.role === 'domain' && /^\S{1,4} — /.test(x.text); }), free = body.filter(function (x) { return dom.indexOf(x) < 0; });
      var f = ''; if (four) {
        var rows = [], sum = []; String(four.text).split('\n').filter(Boolean).forEach(function (t) { var q = /^(재물|일|관계|건강) — ([\s\S]*)$/.exec(t), tn = (four.tones || [])[rows.length]; if (q) rows.push({ k: q[1], v: q[2], cls: TONE[tn], tag: h.RLAB[tn] }); else sum.push(t); });
        var g = rows.some(function (r) { return r.cls === 'is-good'; }), w = rows.some(function (r) { return r.cls === 'is-warn'; });
        f = table(rows) + (four.dir === 'bad' && g ? '<p class="nr-cap">초록은 이달 들어오는 기운의 쓰임새가 좋다는 뜻이에요. 이달 전체 흐름은 무거운 편이라 아래 한 줄을 먼저 지켜 주세요.</p>' : four.dir === 'good' && w ? '<p class="nr-cap">이달 전체 흐름은 좋은 편이라도, 빨간 칸은 따로 챙겨 주세요.</p>' : '') + (sum.length ? para(sum.join(' '), 'is-key') : '');
      }
      html += head + '<p class="nr-state">사주 흐름 ' + chip(TONE[m.direction], h.DIR[m.direction] || '') + (m.tojeongTone ? ' 토정비결 ' + chip(TONE[m.tojeongTone], h.DIR[m.tojeongTone] || '') : '') + '</p>' +
        (m.hook ? '<p class="nr-lead">' + emph(plain(m.hook)) + '</p>' : '') + prose(free) +
        sec('토정비결이 말하는 이달', verse + (dom.length ? table(dom.map(function (x) { var q = /^(\S{1,4}) — ([\s\S]*)$/.exec(x.text); return { k: q[1], v: q[2] }; })) : '')) +
        sec('이달에 할 일', dos.length ? table(dos) : '') + sec('사주로 본 이달 네 가지', f) + next;
      if (m.saju && m.saju.paras) m.saju.paras.forEach(keep);
      return html + fold() + h.monthNav(ms) + note(ch);
    }
    // ── 결정적 시기
    function peak(ch) {
      var list = take(ch.paras).filter(function (x) { return !/^가장 (힘이 실리는|조심할) 때:/.test(x.text); }), hi = list.filter(function (x) { return x.side === 'hi'; }), lo = list.filter(function (x) { return x.side === 'lo'; }), rest = list.filter(function (x) { return !x.side; });
      var dates = function (l, cls) { return '<p class="nr-dates">' + (l || []).slice().sort(function (a, b) { return a.solarStart < b.solarStart ? -1 : 1; }).map(function (q) { return chip(cls, h.fd(q.solarStart) + ' ~ ' + h.fd(q.solarEnd)); }).join('') + '</p>'; };
      return (hi.length ? sec(ch.highMild ? '비교적 나은 때' : '힘이 실리는 때', dates(ch.high, 'is-good') + prose(hi), 'is-good') : '') + (lo.length ? sec('한 박자 쉬어 갈 때', dates(ch.low, 'is-warn') + prose(lo), 'is-warn') : '') + prose(rest) + fold() + note(ch);
    }
    // ── 행동 지침
    function action(ch) {
      var list = take(ch.paras), d = [], a = [], rest = [], q = '', y = '';
      list.forEach(function (x) {
        if (x.label === '분기별로 할 일') q += quarters(x);
        else if (x.label === '올해를 한 장으로') y += table(String(x.text).split('\n').filter(Boolean).reduce(function (o, t) { return o.concat(t.split(/, (?=조심할 기운: )/)); }, []).map(function (t) { var m = /^([^:]{2,14}): ([\s\S]*)$/.exec(t), k = m ? m[1] : ''; return { k: k, v: m ? m[2] : t, cls: /힘이 실리는|힘이 되는/.test(k) ? 'is-good' : /숨 고를|조심할/.test(k) ? 'is-warn' : '' }; }));
        else if (x.side === 'do' || x.tone === 'good') d.push(x); else if (x.side === 'avoid' || x.tone === 'warn') a.push(x); else rest.push(x);
      });
      return sec('이쪽으로 가면 편해요', prose(d), 'is-good') + sec('이럴 땐 한 박자 쉬어요', prose(a), 'is-warn') + prose(rest) + sec('분기마다 하나씩', q) + sec('올해를 한 장으로', y) + fold() + note(ch);
    }
    return {
      chapter: function (ch) {
        no = 0; basis = [];
        var html = '<h2 class="nr-ch">' + esc(ch.title) + '</h2>', shut = ch.locked && !(ch.sections && ch.sections.length);
        if (ch.id === 'months') return html + h.panel(ch, 0) + months(ch);
        if (shut) return html + h.lockCard(ch);
        html += h.panel(ch, 0);
        html += ch.id === 'open' ? open(ch) : ch.id === 'total' ? total(ch) : ch.id === 'peak' ? peak(ch) : ch.id === 'action' ? action(ch) : ch.score != null ? domain(ch) :
          prose(take(ch.paras), true) + (ch.sections || []).map(function (s) { return sec(s.title, prose(take(raw(s)))); }).join('') + fold() + note(ch);
        return html + (ch.locked ? h.lockCard(ch) : '');
      }
    };
  };
  root.NewyearRead.han = han; root.NewyearRead.sents = sents; root.NewyearRead.chunk = chunk;
})(typeof window !== 'undefined' ? window : globalThis);
