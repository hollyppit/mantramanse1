/* 운명 세계 지도 — 기존 챕터를 6개 테마 세계에 매핑하고, 세계별 탐험 상태·읽기 진행을 기기에 저장한다.
   챕터 내용·순서·ID 는 바꾸지 않는다. 세계 정의는 코드 기본값(DEFAULT_WORLDS) 위에 서버 저장본(/api/worlds, 관리자 편집)을 덮어 쓴다.
   ACT(각성·해독·운명 지도·선택·여정)는 전체 이용 흐름의 상위 개념으로 유지하고, 세계는 탐험 콘텐츠의 내비게이션이다.
   R.Explore.worldsModel(chapters, worlds, ended, last) → [{ world, items, done, total, state }]
   R.Explore.html(model, esc)  → 세계 지도 / 세계 상세 HTML          검증: node tests/explore-sim.js */
(function (root) {
  var R = root.ReportV2 = root.ReportV2 || {};
  var ACTS = [
    { id: 1, roman: 'ACT 01', title: '각성', line: "나의 기운이 깨어납니다" },
    { id: 2, roman: 'ACT 02', title: '해독', line: "저는 어떤 사람일까요?" },
    { id: 3, roman: 'ACT 03', title: '운명 지도', line: '내 인생의 흐름' },
    { id: 4, roman: 'ACT 04', title: '선택', line: '내 인생의 주요 질문' },
    { id: 5, roman: 'ACT 05', title: '여정', line: '앞으로의 나침반' },
  ];
  // 기존 문서의 막(life-doc act id) → ACT. 일주 캐릭터 영상(c-char)은 ACT 01.
  var LIFE_ACT = { 1: 3, 2: 2, 3: 2, 4: 4, 5: 3, 6: 5 }, CLASSIC_ACT = { 1: 2, 2: 4, 3: 4, 4: 3, 5: 5 };
  function actOf(c, flow) {
    if (c && c.id === 'c-char') return 1;
    return (flow === 'classic' ? CLASSIC_ACT : LIFE_ACT)[c && c.act] || (flow === 'classic' ? 4 : 2);
  }

  /* ── 세계 기본 정의. match: 챕터 base/id 를 검사하는 정규식 문자열(첫 번째로 맞는 세계). chapters: 관리자가 직접 연결한 챕터 ID(우선). ── */
  var DEFAULT_WORLDS = [
    { id: 'w1', order: 1, bgImage:'/report/hub/quest/archive.webp', name: '종합풀이', line: '나의 사주 전체를 한 번에', desc: '타고난 기질과 인생 흐름, 강점과 약점, 일, 인연, 재물, 건강, 전생, 개운법까지 차례로 읽습니다.', color: '#1B2347', accent: '#8FA6E8', icon: '命',
      match: ['^c-char', '^c0[1-5]$', '^life_(self_who|tengods|stars)$', '^deep_(car|proscons|stages)$', '^life_ik_SELF'] },
    { id: 'w2', order: 2, bgImage:'/report/hub/quest/office.webp', name: '재물운 심화', line: '돈 그릇 · 맞는 사람 · 타이밍 · 개운법', desc: '돈을 버는 성향, 수입과 지출, 재물 관리와 시기별 재물 흐름을 읽습니다.', color: '#3A2C0E', accent: '#E3B341', icon: '財',
      match: ['^c08$', '^life_(money_nature|money_timing)$', '^deep_wealth$', '^life_ik_MONEY'] },
    { id: 'w7', order: 2.5, bgImage:'/report/hub/quest/archive.webp', name: '커리어운 심화', line: '적성 · 맞는 사람 · 타이밍 · 개운법', desc: '직업 적성, 잘 맞는 일의 방식, 업종 선택과 독립, 커리어 변화와 성공 방향을 읽습니다.', color: '#182B38', accent: '#81B7DE', icon: '業',
      match: ['^c0[67]$', '^life_(career_style|career_timing)$', '^deep_jobs$', '^life_ik_CAREER'] },
    { id: 'w3', order: 3, bgImage:'/report/hub/quest/reeds.webp', name: '인연운 심화', line: '관계 · 맞는 사람 · 타이밍 · 개운법', desc: '연애 성향, 결혼과 배우자, 대인관계, 가족과 자녀, 궁합을 읽습니다.', color: '#3A1B2A', accent: '#E58AA8', icon: '緣',
      match: ['^c(09|1[0-3])$', '^life_(love_style|marriage_who|relation_style|love_timing|marriage_timing|relation_timing)$', '^deep_(love|spouse|marriage|children|ilju)$', '^life_ik_(LOVE|MARRIAGE|RELATIONSHIP)'] },
    { id:'w8',enabled:false,order:4,bgImage:'/report/hub/quest/paths.webp',name:'건강 및 사고수',line:'생활 균형과 안전',desc:'전통적인 주의 개념을 생활 습관과 안전 점검으로 연결합니다. 질병이나 사고 발생을 예측하지 않습니다.',color:'#102B33',accent:'#6FD0D8',icon:'安',match:['^deep_health$','^timeline_health_'] },
    { id: 'w5', enabled: false, order: 5, bgImage:'/report/hub/quest/mirror.webp', name: '전생 체험', line: '전생과 상징적 서사', desc: '전생의 정체와 업보를 현재의 기질과 이어서 읽는 상징적 이야기입니다. 역사적 사실이나 검증된 개인 정보가 아닙니다.', color: '#241636', accent: '#B58CF0', icon: '憶',
      notice: '사주 상징을 모티브로 한 창작 판타지 콘텐츠입니다.', match: ['^c14$', '^deep_past$'] },
    { id: 'w6', enabled: false, order: 6, bgImage:'/report/hub/quest/courtyard.webp', name: '개운법', line: '앞으로의 선택과 행동', desc: '개운법, 운동·자기계발, 행운 명소, 생활 습관과 종합 행동 가이드를 정리합니다.', color: '#12301F', accent: '#7ED69A', icon: '路',
      match: ['^c(19|20)$', '^life_(action|actions)$', '^deep_(remedy|places|health)$', '^life_ik_ACTION'] },
  ];
  // 어느 세계에도 안 맞는 챕터가 사라지지 않도록, 막 기준 대체 세계
  var FOLDED_WORLDS = ['w5', 'w6', 'w8'];
  var FALLBACK_WORLD = { 1: 'w1', 2: 'w1', 3: 'w1', 4: 'w2', 5: 'w1', 6: 'w6' };

  function mergeWorlds(saved) {
    var by = {}; DEFAULT_WORLDS.forEach(function (w) { by[w.id] = Object.assign({ enabled: true, access: 'free', chapters: [] }, w); });
    (saved || []).forEach(function (s) {
      if (!s || !s.id) return;
      if(s.id==='w4'){by.w1.chapterSettings=Object.assign({},s.chapterSettings || {},by.w1.chapterSettings || {});return;}
      var b = by[s.id] || { id: s.id, enabled: true, access: 'free', chapters: [], match: [], order: 99 };
      Object.keys(s).forEach(function (k) { if (s[k] !== '' && s[k] != null && !(Array.isArray(s[k]) && !s[k].length && k === 'chapters')) b[k] = s[k]; });
      if (s.enabled === false) b.enabled = false; if (s.access === 'paid') b.access = 'paid';
      if (Array.isArray(s.chapters) && s.chapters.length) b.match = []; // 관리자가 챕터를 직접 연결하면 기본 규칙 대신 그것만 쓴다
      var oldNames = { w1:'천명의 서고', w2:'황금의 성채', w5:'윤회의 문', w6:'개운의 성역' };
      var previousNames={w1:'봉인된 서고',w2:'재물의 누각',w3:'인연의 정원',w5:'기억 너머의 문',w6:'새벽의 마당'};
      var def = DEFAULT_WORLDS.filter(function (w) { return w.id === s.id; })[0];
      if (def && /^(재물운|커리어운|인연운)$/.test(b.name || '')) b.name = def.name; // 심화로 이름을 바꾸기 전의 저장본
      if (def && (b.name === oldNames[s.id] || b.name === previousNames[s.id] || s.id === 'w1' && b.name === '본래의 나')) { b.name = def.name; b.icon = def.icon; }
      by[s.id] = b;
    });
    // 기존 저장본의 재물운 분류에서도 커리어 항목을 분리한다.
    var money = by.w2, career = by.w7;
    if (money) {
      if (money.line === '직업 · 재물 · 성공') money.line = '수입 · 소비 · 재물 관리';
      if (/직업 적성, 유리한 업종/.test(money.desc || '')) money.desc = DEFAULT_WORLDS[1].desc;
      var moved = (money.chapters || []).filter(isCareer);
      money.chapters = (money.chapters || []).filter(function (id) { return !isCareer(id); });
      money.match = DEFAULT_WORLDS[1].match;
      if (career && moved.length) career.chapters = Array.from(new Set((career.chapters || []).concat(moved)));
    }
    FOLDED_WORLDS.forEach(function (id) { if (by[id]) by[id].enabled = false; }); // 건강·전생·개운법은 종합풀이 챕터로 합쳤다. 예전 저장본이 켜 두어도 다시 나타나지 않는다.
    return Object.keys(by).map(function (k) { return by[k]; }).sort(function (a, b) { return (a.order || 0) - (b.order || 0); });
  }
  function isCareer(id) { return /^(c0[67]|life_career_(style|timing)|deep_jobs|life_ik_CAREER.*)$/.test(id); }
  // 관리자와 사용자 화면이 같은 제목·노출·순서를 사용한다.
  function applyTopics(chapters, worlds) {
    var groups = {};
    worlds.forEach(function (w) { groups[w.id] = []; });
    (chapters || []).forEach(function (c, i) {
      var wid = worldFor(c, worlds), w = worlds.filter(function (x) { return x.id === wid; })[0];
      if (!w || w.enabled === false) return;
      var setting = (w.chapterSettings || {})[c.id] || {};
      if (setting.enabled === false) return;
      groups[wid].push({ chapter: setting.title ? Object.assign({}, c, { title: setting.title }) : c, order: setting.order == null ? i : +setting.order, index: i });
    });
    var out = [];
    worlds.forEach(function (w) { placeAfter(groups[w.id].sort(function (a,b) { return a.order-b.order || a.index-b.index; }).map(function (x) { return x.chapter; })).forEach(function (c) { out.push(c); }); });
    if (R.ChapterMerge && R.ChapterMerge.on) out = R.ChapterMerge.order(out);   // 장 합치기(chapter-merge.js): 묶음 장을 대표 장 바로 뒤로
    return out;
  }
  // 엔진으로 만든 장(flow-chapters.js 등)은 관리자 순서 설정이 없으니, c.placeAfter 에 적힌 장 바로 뒤로 옮긴다(그 장이 같은 세계에 있을 때만)
  // placeLast(love-compat.js '그 사람과 나의 궁합'): 관리자 순서와 상관없이 그 세계의 마지막 장
  function placeAfter(arr) {
    var last = arr.filter(function (c) { return c.placeLast; });
    if (last.length) arr = arr.filter(function (c) { return !c.placeLast; });
    var moved = arr.filter(function (c) { return c.placeAfter && arr.some(function (o) { return o.id === c.placeAfter; }); });
    if (!moved.length) return arr.concat(last);
    var rest = arr.filter(function (c) { return moved.indexOf(c) < 0; });
    moved.forEach(function (c) { var k = rest.findIndex(function (o) { return o.id === c.placeAfter; }); rest.splice(k + 1, 0, c); });
    return rest.concat(last);
  }

  // 합쳐진 세계(건강·전생·개운법)로 가던 예전 문서의 챕터는 종합풀이로 보낸다.
  function worldFor(c, worlds, flow) { var id = worldForRaw(c, worlds, flow); return FOLDED_WORLDS.indexOf(id) >= 0 ? 'w1' : id; }
  function worldForRaw(c, worlds, flow) {
    var id = c.id, base = c.base || c.id, i, w, j;
    var editorial={self:'w1',wealth:'w2',career:'w7',love:'w3',relationships:'w3',timing:'w1',health:'w1',creative:'w1',remedy:'w1'};if(c.editorialTopicId && editorial[c.editorialTopicId])return editorial[c.editorialTopicId];
    if(/^(c(00|1[5-8])|deep_(daewoon|seun|wolun)|life_(prologue|here|future))$/.test(id))return 'w1';
    if ((isCareer(id) || isCareer(base) || c.readingSection === 5) && worlds.some(function (w) { return w.id === 'w7'; })) return 'w7';
    for (i = 0; i < worlds.length; i++) if (worlds[i].chapters && worlds[i].chapters.indexOf(id) >= 0) return worlds[i].id;
    for (i = 0; i < worlds.length; i++) {
      w = worlds[i]; if (w.chapters && w.chapters.length) continue;
      for (j = 0; j < (w.match || []).length; j++) { var re = new RegExp(w.match[j]); if (re.test(id) || re.test(base)) return w.id; }
    }
    if (c.readingSection) return ['w1','w1','w1','w1','w7','w2','w3','w3','w8','w1','w1','w1','w1','w6','w6'][c.readingSection-1] || 'w1';
    if (worldForRaw.trace) worldForRaw.trace.fallback = true;   // 규칙이 아니라 막 번호로 추측한 배정(품질 점검이 '규칙 밖 장'으로 보고)
    return FALLBACK_WORLD[c.act] || 'w1';
  }
  // 품질 점검용: 최종 세계와, 규칙 없이 막 번호로 추측했는지(2026-11-16). 판정 자체는 worldFor 와 같다
  function worldTrace(c, worlds, flow) { var t = { fallback: false }; worldForRaw.trace = t; try { return { id: worldFor(c, worlds, flow), fallback: t.fallback }; } finally { worldForRaw.trace = null; } }

  /* 세계별 챕터·진행. 비활성 세계의 챕터는 가장 가까운 활성 세계로 옮기지 않고 숨긴다(관리자가 끈 것). */
  function worldsModel(chapters, worlds, ended, last) {
    var by = {}; worlds.forEach(function (w) { by[w.id] = []; });
    (chapters || []).forEach(function (c, i) {
      var wid = worldFor(c, worlds, 'life'); if (!by[wid]) wid = worlds.length ? worlds[0].id : null; if (!wid || c.mergedInto) return;
      by[wid].push({ index: i, id: c.id, no: c.no || i + 1, title: c.title || '', sub: c.subtitle || c.headline || '' });
    });
    return worlds.filter(function (w) { return w.enabled !== false && by[w.id].length; }).map(function (w) {
      var items = by[w.id], done = items.filter(function (x) { return ended && ended[x.id]; }).length, touched = done > 0 || items.some(function (x) { return x.index === last; });
      return { world: w, items: items, done: done, total: items.length, state: done === items.length ? 'done' : touched ? 'doing' : 'new' };
    });
  }

  /* ── 진행 저장: 기기 안에서만(서버로 보내지 않는다) ── */
  var PREFIX = 'mt_v2_xp_';
  function load(key) {
    var o = null; try { o = JSON.parse(localStorage.getItem(PREFIX + key) || 'null'); } catch (e) { o = null; }
    return { ended: (o && o.ended && typeof o.ended === 'object') ? o.ended : {}, seen: (o && o.seen && typeof o.seen === 'object') ? o.seen : {}, introSeen: (o && o.introSeen && typeof o.introSeen === 'object') ? o.introSeen : {}, checks: (o && o.checks && typeof o.checks === 'object') ? o.checks : {}, last: o && typeof o.last === 'number' ? o.last : -1, auto: !!(o && o.auto === true) };
  }
  function save(key, st) { try { localStorage.setItem(PREFIX + key, JSON.stringify({ ended: st.ended || {}, seen: st.seen || {}, introSeen: st.introSeen || {}, checks: st.checks || {}, last: st.last, auto: st.auto !== false, t: Date.now() })); } catch (e) { /* 저장이 막혀도 읽기는 계속된다 */ } }

  function progress(chapters, ended) {
    var total = (chapters || []).length, done = (chapters || []).filter(function (c) { return ended && ended[c.id]; }).length;
    return { done: done, total: total, pct: total ? Math.round(done / total * 100) : 0 };
  }
  // 이어 읽을 위치: 마지막 챕터(안 끝났으면) → 그 뒤 첫 미완료 → 처음부터 첫 미완료 → 모두 읽었으면 -1
  function resumeIndex(chapters, st) {
    var ended = (st && st.ended) || {}, last = st && typeof st.last === 'number' ? st.last : -1, n = chapters.length, i;
    if (last >= 0 && last < n && !ended[chapters[last].id]) return last;
    for (i = Math.max(last + 1, 0); i < n; i++) if (!ended[chapters[i].id]) return i;
    for (i = 0; i < n; i++) if (!ended[chapters[i].id]) return i;
    return -1;
  }

  var E = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var WORLD_ART_BASE = '/report/hub/quest/', WORLD_ART = { w1: 'courtyard', w2: 'archive', w3: 'mirror', w4: 'paths', w5: 'portal', w6: 'letter' }; // 타임라인 주제 타일과 같은 기본 에셋
  var artOf = function (w) { return w.bgImage || (WORLD_ART_BASE + (WORLD_ART[w.id] || 'archive') + '.webp'); }; // 세계 지도·운명의 타임라인이 같은 이미지를 쓴다
  var STATE = { new: '탐험 가능', doing: '탐험 중', done: '탐험 완료' };
  var wstyle = function (w) { return ' style="--wc:' + E(w.color || '#1B2347') + ';--wa:' + E(w.accent || '#D5B97F') + (w.bgImage ? ';--wbg:url(' + E(w.bgImage) + ')' : '') + '"'; };

  function html(m, esc) {
    esc = esc || E; var p = m.progress, nm = m.name ? esc(m.name) + '님의 운명 세계' : '나의 운명 세계', h = '<div class="xp' + (m.mode === 'world' ? ' xp-wv' : '') + '">';
    if (m.mode === 'world') {
      var g = m.current, w = g.world;
      var nx = g.items.filter(function (x) { return !m.ended[x.id]; })[0] || g.items[0];
      // 읽기 버튼은 제목 바로 아래(설명·위젯보다 위)에 붉은색으로 둔다 — 긴 설명을 내려 읽지 않아도 바로 시작할 수 있게.
      h += '<section class="xp-wd"' + wstyle(w) + '><p class="kicker">WORLD ' + esc(String(w.order || '')) + '</p><h2 class="xp-h">' + esc(w.icon || '') + ' ' + esc(w.name) + '</h2><p class="xp-sum">' + esc(w.line) + '</p>' +
        (nx ? '<div class="xp-cta xp-cta-top"><button type="button" class="btn big xp-red" data-xgo="' + nx.index + '">' + (g.done ? '이어서 읽기' : '읽기 시작하기') + '</button></div>' : '') +
        (w.desc ? '<p class="xp-desc">' + esc(w.desc) + '</p>' : '') + (w.notice ? '<p class="xp-note" role="note">' + esc(w.notice) + '</p>' : '') + (m.widget || '') +
        '<p class="xp-pn">' + g.done + ' / ' + g.total + '개 챕터 읽음 · 위쪽 탭에서 챕터를 바로 고를 수 있습니다</p>';
      h += '<ol class="xp-chapters" aria-label="챕터 목록">'+g.items.map(function(x,i){return '<li><button type="button" data-xgo="'+x.index+'"><span>'+String(i+1).padStart(2,'0')+'</span> '+esc(x.title)+(R.Paywall&&R.Paywall.lockedIndex(x.index)?'<span class="xp-lock" role="img" aria-label="구매 후 열림">🔒</span>':'')+'</button></li>';}).join('')+'</ol>';
      return h + '</section></div>';
    }
    h += '<p class="kicker">運路 · WORLD MAP</p><h2 class="xp-h">' + nm + '</h2><p class="xp-sum">가고 싶은 세계를 골라 탐험하세요. 순서는 정해져 있지 않습니다.</p>' +
      '<div class="xp-prog" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' + p.pct + '" aria-label="전체 탐험 진행률"><i style="width:' + p.pct + '%"></i></div><p class="xp-pn">' + p.done + ' / ' + p.total + '개 챕터 읽음</p>';
    h += '<div class="xp-cta">' + (m.resume >= 0 ? '<button type="button" class="btn big xp-red" data-xgo="' + m.resume + '">' + (p.done ? '이어서 읽기' : '처음부터 읽기') + '</button>' : '<button type="button" class="btn big xp-red" data-xgo="0">처음부터 다시 읽기</button>') + '</div>';
    h += '<label class="xp-auto"><input type="checkbox" id="xAuto"' + (m.auto ? ' checked' : '') + '><span>자동으로 넘겨 읽기' + (m.rate && m.rate > 1 ? ' (' + m.rate + '배속)' : '') + '</span></label><ol class="xp-map">';
    m.worlds.forEach(function (g) {
      var w = g.world;
      var pct = g.total ? Math.round(g.done / g.total * 100) : 0;
      // 운명의 타임라인(허브 #/timeline)의 주제 타일과 같은 모양: 이미지 + 어두운 그라데이션 + 제목·한 줄 설명 + 상태 배지. 이미지는 세계에 올려 둔 배경(bgImage)이 있으면 그것, 없으면 기본 에셋.
      h += '<li><button type="button" class="xp-w st-' + g.state + '" data-xw="' + esc(w.id) + '"' + wstyle(w) + '><img class="xp-wimg" src="' + esc(artOf(w)) + '" alt="" loading="lazy" decoding="async">' +
        '<span class="xp-wb"><i class="xp-st">' + STATE[g.state] + '</i>' + (w.access === 'paid' ? '<i class="xp-paid">유료</i>' : '') + '</span>' +
        '<span class="xp-wt"><b><span class="xp-wi" aria-hidden="true">' + esc(w.icon || '') + '</span>' + esc(w.name) + '</b><small>' + esc(w.line) + '</small><em>' + g.done + '/' + g.total + '</em></span>' +
        '<i class="xp-wbar" aria-hidden="true"><s style="width:' + pct + '%"></s></i></button></li>';
    });
    return h + '</ol><p class="fine">사주는 참고용 콘텐츠이며 미래를 단정하지 않습니다.</p></div>';
  }

  R.Explore = { applyTopics: applyTopics, artOf: artOf, ACTS: ACTS, DEFAULT_WORLDS: DEFAULT_WORLDS, actOf: actOf, mergeWorlds: mergeWorlds, worldFor: worldFor, worldTrace: worldTrace, worldsModel: worldsModel, load: load, save: save, progress: progress, resumeIndex: resumeIndex, html: html };
})(typeof window !== 'undefined' ? window : globalThis);
