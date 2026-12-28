/* 관리자 "패널 이미지" — 무빙툰 컷(이미지 + 글)에 쓰는 삽화 75장(오행 5 × 주제 15)을 AI 로 만든다.
   모델: OpenAI gpt-image-2 → 안 되면 Gemini 이미지 모델(/api/panel-art 가 키 있는 쪽을 차례로 시도). 만들어진 컷은 R2 에 저장되고 미디어 라이브러리에 태그와 함께 등록돼
   뷰어의 조합 규칙(오행·주제 점수)이 장면마다 알맞은 컷을 고른다. 이 화면은 만들기·다시 만들기만 한다. index.html 의 showTab 이 V2Panel.open('panelart', 비밀번호) 를 부른다. */
(function () {
  'use strict';
  var C = window.V2Content, esc = C.esc, toast = C.toast, PANE = null, G = { d: null, busy: false, stop: false, provider: '', log: [], sel: {}, selK: '', phase: 'daily', topic:'all' };
  var EL = { wood: '木 목', fire: '火 화', earth: '土 토', metal: '金 금', water: '水 수' }, TH = { identity: '나는 누구', talent: '재능', career: '일', wealth: '돈·재테크', love: '사랑', relationship: '관계', family: '가족', shadow: '약점', daewoon: '대운·전환', remedy: '회복', marriage: '결혼·동반자', children: '자식운·자녀', sewoon: '올해 흐름', monthly: '월별 흐름', action: '실천·변화' };
  var $ = function (s) { return PANE.querySelector(s); };
  var css = document.createElement('style');
  css.textContent = '.pa-grid-wrap{overflow-x:auto;overscroll-behavior-x:contain;padding-bottom:8px}.pa-grid{display:grid;grid-template-columns:70px repeat(15,minmax(94px,1fr));gap:6px;align-items:stretch;margin-top:12px}.pa-h{font-size:.72rem;color:var(--ink3);text-align:center;align-self:end}.pa-r{font-size:.82rem;color:var(--gold);align-self:stretch;display:flex;align-items:center;position:sticky;left:0;background:var(--panel);z-index:1}' +
    '.pa-c{aspect-ratio:3/4;border:1px dashed var(--line);border-radius:8px;background:#000 center/cover;display:flex;align-items:flex-end;justify-content:center;font-size:.7rem;color:var(--ink3);cursor:pointer;position:relative;overflow:hidden}.pa-c.has{border:1px solid var(--line)}.pa-c.run{outline:2px solid var(--gold)}' +
    '.pa-c b{background:rgba(0,0,0,.6);width:100%;text-align:center;padding:2px 0;font-weight:400}.pa-log{font-size:.8rem;color:var(--ink2);max-height:160px;overflow:auto;margin-top:10px;line-height:1.6}@media(max-width:900px){.pa-grid{grid-template-columns:50px repeat(15,94px)}}';
  css.textContent += '.pa-c.sel{outline:3px solid var(--gold);outline-offset:-3px}.pa-c.sel::after{content:"✓";position:absolute;top:4px;right:4px;width:20px;height:20px;border-radius:50%;background:var(--gold);color:#000;font-size:.8rem;font-weight:700;display:grid;place-items:center}.pa-selmode .pa-h,.pa-selmode .pa-r{cursor:pointer;text-decoration:underline dotted}.pa-selbar{gap:8px;align-items:center;flex-wrap:wrap;margin-top:10px;padding:8px 10px;border:1px solid var(--gold);border-radius:8px}';
  css.textContent += '.pa-rf{display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin-top:6px}.pa-rf .rf{width:64px;height:96px;border-radius:6px;border:1px solid var(--line);background:#000 center/cover;position:relative}.pa-rf .rf button{position:absolute;top:-6px;right:-6px;width:20px;height:20px;border-radius:50%;padding:0;line-height:1;font-size:.7rem}';
  document.head.appendChild(css);

  // 패널 목록 + Kling 영상 생성 상태(키 설정 여부 · 진행 중 작업). Kling 쪽이 실패해도 목록은 그대로 보여 준다.
  function load() { return Promise.all([C.api('/api/panel-art'), C.api('/api/panel-video').catch(function () { return { enabled: false, tasks: [] }; })]).then(function (a) { G.d = a[0]; G.vid = a[1]; (G.d.presets||[]).forEach(function(p){if(p.phase&&p.phase!=='base')TH[p.theme]=p.topicName||p.title;}); }); }
  function jpegOf(url) { // 현재 이미지를 JPEG 로 바꾼다(Kling 은 JPG·PNG 만 받는다. 같은 출처 이미지라 캔버스가 막히지 않는다)
    return new Promise(function (ok, no) { var im = new Image(); im.onload = function () { var c = document.createElement('canvas'); c.width = im.naturalWidth; c.height = im.naturalHeight; c.getContext('2d').drawImage(im, 0, 0); c.toBlob(function (b) { b ? ok(b) : no(new Error('이미지를 JPEG 로 바꾸지 못했습니다')); }, 'image/jpeg', 0.95); }; im.onerror = function () { no(new Error('현재 이미지를 불러오지 못했습니다')); }; im.src = url; });
  }
  function klingCard(p, cur) {
    var h = '<div class="card" style="padding:10px"><b style="color:var(--gold)">Kling 으로 영상 만들기 (이 칸의 현재 이미지 → 영상)</b>';
    return h +
      '<label class="muted" style="display:block">영상 프롬프트 (영어, 고쳐 쓸 수 있어요)<textarea id="peKP" rows="5" style="width:100%">' + esc(p.tools ? p.tools.kling : '') + '</textarea></label>' +
      '<label class="muted" style="display:block;margin-top:6px">피할 것 (네거티브 · 영어 · 기본 네거티브에 덧붙음)<input id="peKN" maxlength="300" style="width:100%" placeholder="예: no camera shake, no extra people, no sudden lighting change"></label><div class="row" style="gap:8px;align-items:center;flex-wrap:wrap;margin-top:6px"><label class="muted">품질 <select id="peKM"><option value="std">표준 (720p)</option><option value="pro">고화질 (1080p · 크레딧 더 사용)</option><option value="4k">초고화질 (4K · 크레딧 가장 많이 사용)</option></select></label><label class="muted">동작·감정 <select id="peKA">' + C.motionOptions() + '</select></label><label class="muted">길이 <select id="peKD"><option value="5">5초</option><option value="10">10초</option><option value="15">15초</option></select></label><button type="button" class="btn" id="peKGo"' + (cur ? '' : ' disabled') + '>' + (p.video ? 'Kling 으로 영상 다시 만들기' : 'Kling 으로 영상 만들기') + '</button></div><p class="muted" id="peKMsg" style="margin-top:6px;font-size:.8rem">' + (cur ? '' : '이 칸에 이미지가 먼저 있어야 합니다.') + '</p><div id="peVidBox" style="margin-top:10px"></div></div>';
  }
  function open(tab, pw) { C.setPw(pw); PANE = document.getElementById('t-panelart'); PANE.innerHTML = '<p class="muted">불러오는 중…</p>'; load().then(draw).catch(function (e) { PANE.innerHTML = '<p class="err">' + esc(e.message) + '</p><button type="button" class="btn" id="paRetry">다시 불러오기</button>'; var b = document.getElementById('paRetry'); if (b) b.onclick = function () { open(tab, pw); }; }); }
  function log(t) { G.log.unshift(t); G.log = G.log.slice(0, 40); var b = $('.pa-log'); if (b) b.innerHTML = G.log.map(esc).join('<br>'); }
  /* 용도 둘: 본문 컷(글과 함께 나오는 삽화) · 배경(화면 전체 뒤에 깔리는 장면). 각각 오행 5 × 주제 15 = 75칸. 서버는 id 접두사(panel- / panelbg-)로 구분한다. */
  var KIND = {
    panel: { title: '패널 이미지 · 본문 컷', desc: '무빙툰 본문에서 <b>글과 함께 나오는 삽화</b>(이미지 + 글 한 컷)입니다. 오행(5) × 이야기 주제(14)별로 한 장씩 만들고, 뷰어가 사용자의 오행과 챕터 주제에 맞는 컷을 골라 글 옆에 보여 줍니다. <b>돈·재테크</b>는 예산·투자 검토·주거 자산·분산 관리·현금 흐름 장면입니다. 기존 돈 이미지는 해당 열을 선택해 다시 만들면 새 방향이 반영됩니다. 칸을 누르면 <b>세부 수정</b>(프롬프트 편집 · 추가 요청 · 현재 이미지를 바탕으로 수정)이나 <b>영상 업로드</b>로 교체할 수 있습니다.' },
    bg: { title: '배경 이미지 · 무빙툰 배경', desc: '무빙툰 화면 <b>전체 뒤에 깔리는 배경</b>입니다. 글이 올라가도 읽히도록 어둡고 차분하게, 뚜렷한 초점 없이 만듭니다. 오행(5) × 이야기 주제(14)별로 한 장씩 만들면 뷰어가 장면에 맞는 배경을 고르고, 이 칸이 비어 있으면 기존 클립 라이브러리의 배경을 씁니다. 칸을 누르면 세부 수정이나 <b>반복 재생 배경 영상</b> 업로드로 교체할 수 있습니다. (본문 컷과 서로 섞이지 않습니다.)' } };
  // 본문 컷은 여성·남성 주인공 칸으로 나눠 만든다(공용 = 성별 무관 예전 칸). 뷰어는 사용자의 성별에 맞는 칸을 쓰고, 비어 있으면 공용 칸을 쓴다.
  var GEN = { panelF: '여성 주인공', panelM: '남성 주인공', panel: '공용(성별 무관)' }, LBL = { bg: '[배경] ', panelF: '[본문·여성] ', panelM: '[본문·남성] ', panel: '[본문·공용] ' };
  ['panelF', 'panelM'].forEach(function (k) { KIND[k] = { title: '패널 이미지 · 본문 컷 · ' + GEN[k], desc: KIND.panel.desc + ' <b>' + GEN[k] + '</b> 칸입니다: 뷰어가 사용자의 성별에 맞는 칸을 쓰고, 이 칸이 비어 있으면 공용 칸으로 대신합니다.' }; });
  KIND.panel = { title: '패널 이미지 · 본문 컷 · 공용(성별 무관)', desc: KIND.panel.desc + ' 성별 칸이 비어 있을 때 대신 쓰는 <b>공용</b> 칸입니다. 기존 50장은 유지되며 새 주제는 빈 칸으로 추가됩니다.' };
  function tabsOf(cur) {
    return '<div class="row" style="gap:6px;margin:0 0 10px;flex-wrap:wrap">' + ['panelF', 'panelM'].map(function (k) { var l = G.d.presets.filter(function (p) { return inScope(p,k); }), h = l.filter(function (p) { return p.url; }).length; return '<button type="button" class="pa-tab btn' + (k === cur ? ' gold' : '') + '" data-pg="' + k + '">' + GEN[k] + ' · ' + h + '/' + l.length + '</button>'; }).join('') + (G.phase === 'base' && G.d.commonCount ? '<button type="button" class="btn pa-delcommon"' + (G.busy ? ' disabled' : '') + '>공용 컷 ' + G.d.commonCount + '장 삭제</button>' : '') + '</div>';
  }
  function inScope(p,kind){if(p.kind!==kind)return false;if(G.phase==='base')return (p.phase||'base')==='base';var topics=G.topic==='support'?['health','creative','remedy']:G.topic==='all'?['self','wealth','career','love']:[G.topic];if(kind==='bg')return p.phase==='seal'&&topics.includes(p.topic);return p.phase===G.phase&&topics.includes(p.topic);}
  function keysOf(kind){return Array.from(new Set(G.d.presets.filter(function(p){return inScope(p,kind);}).map(function(p){return p.theme;})));}
  function sceneCard(){return '<div class="card"><h3>봉인 해독형 패널 구성 · 4주제 65장</h3><p>본문 120칸 = 4주제 × 생활 장면·갈등·실천 × 오행5 × 성별2. 공간 배경 20칸 = 4주제 × 오행5(성별 공용). 65장은 이 공통 컷을 풀이에 맞게 조합하며, 장별 전용 컷은 봉인 장면 관리에서 연결합니다.</p><p class="muted">본문은 행동과 상황을, 배경은 인물 없는 낮은 대비의 공간을 표현합니다. 질문·계산 근거에는 상징 컷을 강제로 반복하지 않습니다. 건강·전생·개운 실천은 종합풀이의 보조 컷으로 별도 유지합니다.</p><label>제작 장면 <select id="paPhase"'+(G.busy?' disabled':'')+'>'+[['daily','생활 속 장면 · 본문 40칸'],['conflict','갈등·조건 · 본문 40칸'],['practice','변화·실천 · 본문 40칸'],['base','기존 기본 패널·배경 보관함']].map(function(x){return '<option value="'+x[0]+'"'+(x[0]===G.phase?' selected':'')+'>'+x[1]+'</option>';}).join('')+'</select></label><label>주제 <select id="paTopic"'+(G.busy?' disabled':'')+'>'+[['all','현재 4개 주제 전체'],['self','종합풀이 · 20장'],['wealth','재물운 · 15장'],['career','커리어운 · 15장'],['love','인연운 · 15장'],['support','종합 보조 · 건강·전생·개운 실천']].map(function(x){return '<option value="'+x[0]+'"'+(x[0]===G.topic?' selected':'')+'>'+x[1]+'</option>';}).join('')+'</select></label><p class="muted">일괄 제작은 화면에 표시된 장면·주제·성별에만 적용됩니다. 이미지는 자동으로 생성되지 않습니다. 기존 원본 파일은 보존합니다.</p></div>';}
  function cardOf(kind) {
    var d = G.d, pv = d.providers, list = d.presets.filter(function (p) { return inScope(p,kind); }), have = list.filter(function (p) { return p.url; }).length, I = KIND[kind];
    if(kind!=='bg'&&G.phase!=='base')I={title:I.title+' · '+({daily:'평소 모습',conflict:'갈등·약점',practice:'변화·실천'}[G.phase]),desc:'선택한 주제 × 오행 5의 성별별 본문 장면입니다. 칸을 눌러 이미지 생성·수정 또는 이미지·영상 업로드를 할 수 있습니다. 등록하면 같은 주제·오행·성별의 본문에서 이 단계에 사용합니다.'};
    if(kind==='bg'&&G.phase!=='base')I={title:'봉인 공간 배경 · 성별 공용',desc:'4주제별 오행 공간 배경입니다. 인물·강한 초점 없이 중앙 글 영역 전체를 낮은 대비로 비웁니다. 생활·갈등·실천에 동일한 공간의 여운을 사용하며 본문 삽화와 섞지 않습니다.'};
    var sm = G.selK === kind, nsel = list.filter(function (p) { return G.sel[p.id]; }).length;
    var cells = '<span></span>' + keysOf(kind).map(function (t) { return '<span class="pa-h"' + (sm ? ' data-selcol="' + t + '" title="이 주제 열 전체 선택/해제"' : '') + '>' + esc(TH[t]) + '</span>'; }).join('');
    Object.keys(EL).forEach(function (e) {
      cells += '<span class="pa-r"' + (sm ? ' data-selrow="' + e + '" title="이 오행 줄 전체 선택/해제"' : '') + '>' + esc(EL[e]) + '</span>' + keysOf(kind).map(function (t) {
        var p = list.filter(function (x) { return x.element === e && x.theme === t; })[0];if(!p)return '<span></span>';
        return '<div class="pa-c' + (p.url ? ' has' : '') + (sm && G.sel[p.id] ? ' sel' : '') + '" data-id="' + p.id + '" data-k="' + kind + '" data-e="' + e + '" data-t="' + t + '" title="' + esc(p.title) + ' — 눌러서 ' + (p.url ? '다시 만들기' : '만들기') + '"' + (p.url ? ' style="background-image:url(\'' + esc(p.url) + '\')"' : '') + '>' + (p.url ? (p.video ? '<b>▶ 영상</b>' : '') : '<b>비어 있음</b>') + '</div>';
      }).join('');
    });
    return '<div class="card" style="margin-top:12px"><b style="color:var(--gold)">' + I.title + ' · ' + have + ' / ' + list.length + '장</b><p class="muted" style="margin:6px 0 10px">' + I.desc + '</p>' + (kind !== 'bg' ? tabsOf(kind) : '') +
      '<div class="row" style="gap:8px;align-items:center;flex-wrap:wrap"><label class="muted">모델 <select class="paProv"><option value="">GPT 우선 · 실패 시 Gemini 로 자동 전환</option><option value="openai"' + (G.provider === 'openai' ? ' selected' : '') + (pv.openai ? '' : ' disabled') + '>OpenAI ' + esc(d.models.openai) + (pv.openai ? '' : ' (키 없음)') + '</option><option value="gemini"' + (G.provider === 'gemini' ? ' selected' : '') + (pv.gemini ? '' : ' disabled') + '>Gemini ' + esc(d.models.gemini) + (pv.gemini ? '' : ' (키 없음)') + '</option></select></label>' +
      '<button class="btn pa-run" data-run="missing" data-k="' + kind + '"' + (G.busy ? ' disabled' : '') + '>이 화면의 빈 칸 만들기</button><button class="btn pa-run" data-run="all" data-k="' + kind + '"' + (G.busy ? ' disabled' : '') + '>이 화면 다시 만들기</button><button class="btn pa-bv" data-k="' + kind + '"' + (G.busy ? ' disabled' : '') + '>영상 일괄 만들기</button><button class="btn pa-sel' + (sm ? ' gold' : '') + '" data-k="' + kind + '"' + (G.busy ? ' disabled' : '') + '>' + (sm ? '선택 끝내기' : '선택해서 다시 만들기') + '</button><button class="pa-stop"' + (G.busy ? '' : ' disabled') + '>중지</button></div>' +
      (sm ? '<div class="row pa-selbar" data-k="' + kind + '"><span class="muted">다시 만들 칸을 누르세요(오행·주제 이름을 누르면 줄/열 전체). <b class="pa-selcnt" style="color:var(--gold)">' + nsel + '</b>장 선택</span><button type="button" class="pa-selall" data-k="' + kind + '">전체 선택</button><button type="button" class="pa-selnone" data-k="' + kind + '">선택 해제</button><button type="button" class="btn gold pa-runsel" data-k="' + kind + '"' + (G.busy || !nsel ? ' disabled' : '') + '>선택한 ' + nsel + '장 다시 만들기</button></div>' : '') +
      (kind !== 'bg' && !d.r2 ?'<p class="err">R2(CLIPS_R2)가 연결되지 않아 저장할 수 없습니다.</p>' : '') + (kind !== 'bg' && !pv.openai && !pv.gemini ?'<p class="err">OPENAI_API_KEY 또는 GEMINI_API_KEY 가 없습니다. Cloudflare 환경 변수에 추가하세요.</p>' : '') +
      '<div class="pa-grid-wrap" role="region" aria-label="오행별 패널 이미지 목록" tabindex="0"><div class="pa-grid' + (sm ? ' pa-selmode' : '') + '" style="grid-template-columns:60px repeat('+keysOf(kind).length+',minmax(94px,1fr))">' + cells + '</div></div></div>';
  }
  // 선택해서 다시 만들기: 칸을 여러 개 골라 한 번에 새로 만든다(runList 와 같은 방식 — 성공한 칸만 교체, 연속 실패 3회면 멈춤).
  function cardEl(kind) { var g = PANE.querySelector('.pa-grid .pa-c[data-k="' + kind + '"]'); return g ? g.closest('.card') : null; }
  function syncSel(kind) {
    var card = cardEl(kind); if (!card) return; var n = 0;
    [].forEach.call(card.querySelectorAll('.pa-c'), function (c) { var on = !!G.sel[c.dataset.id]; c.classList.toggle('sel', on); if (on) n++; });
    var cnt = card.querySelector('.pa-selcnt'), go = card.querySelector('.pa-runsel'); if (cnt) cnt.textContent = n; if (go) { go.textContent = '선택한 ' + n + '장 다시 만들기'; go.disabled = G.busy || !n; }
  }
  function selWhere(kind, fn, on) { G.d.presets.forEach(function (p) { if (inScope(p,kind) && fn(p)) { if (on) G.sel[p.id] = true; else delete G.sel[p.id]; } }); syncSel(kind); }
  function runSel(kind) {
    var todo = G.d.presets.filter(function (p) { return inScope(p,kind) && G.sel[p.id]; }); if (!todo.length) { toast('선택한 칸이 없습니다'); return; }
    if (!confirm((LBL[kind] || '').replace(/[\[\]]/g, '') + ' 선택한 ' + todo.length + '장을 현재 비주얼 디렉션으로 다시 만듭니다.\n이미지 비용이 장당 발생하고, 성공한 칸의 보존 대상 원본은 유지되고 새 이미지로 연결됩니다. 계속할까요?')) return;
    var custom = todo.filter(function (p) { return p.custom; }).length, reset = false;
    if (custom) reset = confirm('선택한 칸 중 직접 고쳐 저장한 프롬프트가 ' + custom + '개 있습니다.\n[확인] 그 프롬프트를 버리고 현재 디렉션으로 만듭니다.\n[취소] 고친 프롬프트를 그대로 사용합니다.');
    G.sel = {}; runList(todo, reset, true);
  }
  function draw() {
    PANE.innerHTML = dirCard(G.d) + '<div id="obaBox"></div>' + sceneCard() + cardOf(G.pg || 'panelF') + cardOf('bg') + '<div class="card" style="margin-top:12px"><div class="pa-log"></div></div><div id="taBox"></div><div id="ichBox"></div><div id="asBox"></div><div id="tnBox"></div>';
    $('#paPhase').onchange=function(){if(G.busy)return;G.phase=this.value;G.sel={};G.selK='';draw();};
    $('#paTopic').onchange=function(){if(G.busy)return;G.topic=this.value;G.sel={};G.selK='';draw();};
    bindDir(); if (window.V2OnboardArt) window.V2OnboardArt.open(PANE.querySelector('#obaBox')); if (window.V2Tarot) window.V2Tarot.open(PANE.querySelector('#taBox')); if (window.V2IchingArt) window.V2IchingArt.open(PANE.querySelector('#ichBox')); if (window.V2Assets) window.V2Assets.open(PANE.querySelector('#asBox')); if (window.V2Toon) window.V2Toon.open(PANE.querySelector('#tnBox'));
    [].forEach.call(PANE.querySelectorAll('.paProv'), function (sel) { sel.onchange = function () { G.provider = this.value; [].forEach.call(PANE.querySelectorAll('.paProv'), function (o) { o.value = G.provider; }); }; });
    [].forEach.call(PANE.querySelectorAll('.pa-run'), function (b) { b.onclick = function () { (b.dataset.run === 'all' ? runAll : runMissing)(b.dataset.k); }; });
    [].forEach.call(PANE.querySelectorAll('.pa-bv'), function (b) { b.onclick = function () {
      if (G.busy) return; var kind = b.dataset.k;
      var cells = G.d.presets.filter(function (p) { return inScope(p,kind) && p.url; }).map(function (p) { return { id: p.id, label: TH[p.theme] + ' · ' + EL[p.element], imageUrl: p.url, hasVideo: !!p.video, body: { kind: kind, element: p.element, theme: p.theme },
        apply: function (key) { return C.api('/api/panel-art', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ kind: kind, element: p.element, theme: p.theme, uploadVideo: key, uploadPoster: '' }) }).then(function (r) { p.video = r.video; return r; }); } }; });
      if (!cells.length) { toast('이미지가 있는 칸이 없습니다'); return; }
      window.V2Batch.open({ title: '영상 일괄 만들기 · ' + (KIND[kind] ? KIND[kind].title : kind), cells: cells, onClose: function () { load().then(draw); } }); }; });
    [].forEach.call(PANE.querySelectorAll('.pa-delcommon'), function (b) { b.onclick = function () { if (G.busy || !confirm('공용(성별 무관) 본문 컷 ' + G.d.commonCount + '장을 이미지·영상 파일까지 모두 삭제합니다. 되돌릴 수 없습니다. 계속할까요?')) return; C.api('/api/panel-art?kind=panel', { method: 'DELETE' }).then(function (r) { toast('공용 컷 ' + r.removed + '장을 삭제했습니다'); return load().then(draw); }).catch(function (e) { toast(e.message); }); }; });
    [].forEach.call(PANE.querySelectorAll('.pa-tab'), function (b) { b.onclick = function () { if (G.busy) return; G.pg = b.dataset.pg; draw(); }; });
    [].forEach.call(PANE.querySelectorAll('.pa-stop'), function (b) { b.onclick = function () { G.stop = true; log('중지 요청 — 진행 중인 한 장이 끝나면 멈춥니다'); }; });
    [].forEach.call(PANE.querySelectorAll('.pa-c'), function (c) { c.onclick = function () {
      if (G.busy) return; if (G.selK === c.dataset.k) { if (G.sel[c.dataset.id]) delete G.sel[c.dataset.id]; else G.sel[c.dataset.id] = true; syncSel(c.dataset.k); return; }
      editor(c.dataset.e, c.dataset.t, c.dataset.k); }; });
    [].forEach.call(PANE.querySelectorAll('.pa-sel'), function (b) { b.onclick = function () { if (G.busy) return; var k = b.dataset.k; G.selK = G.selK === k ? '' : k; G.sel = {}; draw(); }; });
    [].forEach.call(PANE.querySelectorAll('.pa-selall'), function (b) { b.onclick = function () { selWhere(b.dataset.k, function () { return true; }, true); }; });
    [].forEach.call(PANE.querySelectorAll('.pa-selnone'), function (b) { b.onclick = function () { selWhere(b.dataset.k, function () { return true; }, false); }; });
    [].forEach.call(PANE.querySelectorAll('.pa-runsel'), function (b) { b.onclick = function () { if (!G.busy) runSel(b.dataset.k); }; });
    [].forEach.call(PANE.querySelectorAll('[data-selrow],[data-selcol]'), function (h) { h.onclick = function () {
      var k = G.selK, row = h.dataset.selrow, col = h.dataset.selcol, f = function (p) { return row ? p.element === row : p.theme === col; };
      var all = G.d.presets.filter(function (p) { return inScope(p,k) && f(p); }).every(function (p) { return G.sel[p.id]; }); selWhere(k, f, !all); }; });
    log('');
  }
  /* 컷 하나 세부 수정: 프롬프트·추가 요청으로 여러 번 미리 만들어 보고, 마음에 드는 결과만 이 칸에 확정한다(안 고른 결과는 닫을 때 지운다). */
  // 외부 도구(Leonardo 이미지)용 프롬프트 상자: 읽기 전용 + 복사 버튼
  function toolBox(title, text, id) { return '<label class="muted" style="display:block;margin-top:6px">' + esc(title) + '<textarea readonly rows="4" id="' + id + '" style="width:100%">' + esc(text) + '</textarea></label><button type="button" class="pe-copy" data-for="' + id + '" style="margin-top:2px">복사</button>'; }
  function editor(e, t, kind) {
    var p = G.d.presets.filter(function (x) { return x.kind === kind && x.element === e && x.theme === t; })[0], pv = G.d.providers, cur = p.url, previews = [], shown = cur, busy = false;
    var d = document.createElement('dialog'); d.className = 'v2dlg'; d.style.width = 'min(920px,96vw)';
    d.innerHTML = '<h3>' + esc(p.title) + ' <small class="muted">' + esc(p.id) + '</small></h3><div style="display:grid;grid-template-columns:minmax(0,300px) minmax(0,1fr);gap:16px" class="pe-grid">' +
      '<div><div id="peImg" style="aspect-ratio:2/3;background:#000 center/cover;border:1px solid var(--line);border-radius:10px;display:grid;place-items:center;color:var(--ink3);font-size:.82rem"></div><div id="peTh" style="display:flex;gap:6px;flex-wrap:wrap;margin-top:8px"></div><p class="muted" id="peMsg" style="margin-top:8px;font-size:.8rem"></p></div>' +
      '<div style="display:grid;gap:10px;align-content:start"><label class="muted">추가 요청 <small>(예: 달을 더 크게, 더 어둡고 쓸쓸하게, 인물을 작게)</small><textarea id="peExtra" rows="2" placeholder="바꾸고 싶은 점을 한두 문장으로"></textarea></label>' +
      '<label class="muted">방식 <select id="peMode"><option value="new">처음부터 다시 그리기 (프롬프트 + 추가 요청)</option><option value="edit"' + (cur ? '' : ' disabled') + '>지금 이미지를 바탕으로 수정 (추가 요청만 반영, 구도 유지)</option></select></label>' +
      '<label class="muted">모델 <select id="peProv"><option value="">GPT 우선 · 실패 시 Gemini 로 자동 전환</option><option value="openai"' + (pv.openai ? '' : ' disabled') + '>OpenAI ' + esc(G.d.models.openai) + '</option><option value="gemini"' + (pv.gemini ? '' : ' disabled') + '>Gemini ' + esc(G.d.models.gemini) + '</option></select></label>' +
      '<details><summary class="muted" style="cursor:pointer">프롬프트 전체 보기·편집' + (p.custom ? ' <b style="color:var(--gold)">(수정됨)</b>' : '') + '</summary><textarea id="pePrompt" rows="9" style="width:100%;margin-top:6px"></textarea><div class="row" style="gap:6px;margin-top:4px"><button type="button" id="peReset">기본 프롬프트로 되돌리기</button><label class="muted" style="display:flex;gap:4px;align-items:center"><input type="checkbox" id="peSave"> 확정할 때 이 프롬프트를 이 칸의 기본으로 저장</label></div></details>' +
      '<div class="card" style="padding:10px"><b style="color:var(--gold)">직접 만든 이미지로 교체 (Leonardo 등)</b><p class="muted" style="margin:4px 0 8px;font-size:.8rem">아래 프롬프트를 복사해 Leonardo 에서 이미지를 만든 뒤 올리면 이 칸이 그 이미지로 바뀝니다(jpg·png·webp, 15MB 이하). 칸에 영상이 있으면 영상은 그대로 두고 정지 이미지만 바뀝니다.</p>' + (p.tools ? toolBox('Leonardo 이미지 프롬프트 (영어)', p.tools.leo, 'peT1') + toolBox('네거티브 프롬프트', p.tools.leoNeg, 'peT2') + '<p class="muted" style="font-size:.78rem;margin:4px 0">권장 크기 ' + esc(p.tools.leoSize) + '</p>' : '') + '<input type="file" id="peImgUp" accept="image/jpeg,image/png,image/webp"> <button type="button" class="btn" id="peImgGo">이미지 올려 교체</button><p class="muted" id="peImgMsg" style="margin-top:6px;font-size:.8rem"></p></div>' +
      klingCard(p, cur) + '<div class="card" style="padding:10px"><b style="color:var(--gold)">영상으로 교체 (업로드)</b>' + '' + '<p class="muted" style="margin:4px 0 8px;font-size:.8rem">' + (kind === 'bg' ? 'mp4·webm 파일을 올리면 이 칸이 <b>반복 재생되는 배경 영상</b>이 됩니다(소리 없이 무한 반복). 글이 올라가도 읽히도록 어둡고 움직임이 잔잔한 영상이 좋습니다. 정지 이미지(포스터)는 영상의 첫 장면으로 자동 만들거나 직접 올릴 수 있습니다.' : 'mp4·webm 파일을 올리면 이 칸이 영상 컷이 됩니다. 정지 이미지(포스터)는 영상의 첫 장면으로 자동 만들거나, 아래에서 직접 올릴 수 있습니다. 소리는 꺼진 채 화면에 들어오면 재생됩니다.') + '</p><input type="file" id="peVid" accept="video/mp4,video/webm,video/quicktime"> <label class="muted" style="display:block;margin-top:6px">포스터 이미지(선택) <input type="file" id="pePoster" accept="image/*"></label><div class="row" style="gap:8px;margin-top:8px;flex-wrap:wrap"><button type="button" class="btn" id="peUp">영상 올리고 교체</button><button type="button" id="peUnvid"' + (p.video ? '' : ' disabled') + '>영상 빼고 이미지로 되돌리기</button></div><p class="muted" id="peUpMsg" style="margin-top:6px;font-size:.8rem">' + (p.video ? '현재 이 칸은 영상입니다.' : '') + '</p></div>' +
      '<div class="row" style="gap:8px;flex-wrap:wrap"><button type="button" class="btn" id="peGo">미리 만들기</button><button type="button" class="btn gold" id="peOk" disabled>이 이미지로 교체</button><button type="button" id="peClose">닫기</button></div></div></div>';
    document.body.appendChild(d); d.showModal();
    var q = function (s) { return d.querySelector(s); }; q('#pePrompt').value = p.prompt;
    function show(url, label) { shown = url; var im = q('#peImg'); im.style.backgroundImage = url ? 'url(\'' + url + '\')' : 'none'; im.textContent = url ? '' : '아직 이미지가 없습니다'; q('#peMsg').textContent = label || ''; q('#peOk').disabled = !previews.some(function (x) { return x.url === url; }); thumbs(); }
    var pend = null; // Kling 으로 만든 뒤 아직 확정하지 않은 영상 { key, url }
    function vtag(u, poster) { return '<video controls loop muted playsinline preload="metadata" poster="' + esc(poster || '') + '" src="' + esc(u) + '" style="width:100%;margin-top:6px;border:1px solid var(--line);border-radius:10px;background:#000"></video>'; }
    function discardPend() { if (pend) { C.api('/api/clipfile?k=' + encodeURIComponent(pend.key), { method: 'DELETE' }).catch(function () { }); pend = null; } }
    function vidBox() { var b = q('#peVidBox'); if (!b) return; var h = '';
      if (pend) h += '<b style="color:var(--gold);font-size:.82rem">새로 만든 영상 (미리보기)</b>' + vtag(pend.url, cur) + '<div class="row" style="gap:8px;margin-top:6px;flex-wrap:wrap"><button type="button" class="btn gold" id="peVOk">이 영상으로 교체</button><button type="button" id="peVNo">버리고 다시 만들기</button></div>';
      if (p.video) h += '<div style="margin-top:10px"><b style="color:var(--gold);font-size:.82rem">현재 영상</b>' + vtag(p.video, cur) + '</div>';
      b.innerHTML = h;
      if (q('#peVOk')) q('#peVOk').onclick = function () {
        if (busy || !pend) return; if (p.video && !confirm('이 칸의 현재 영상을 새 영상으로 교체합니다. 이전 영상은 삭제됩니다. 계속할까요?')) return; busy = true; q('#peVOk').disabled = true;
        C.api('/api/panel-art', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ kind: kind, element: e, theme: t, uploadVideo: pend.key, uploadPoster: '' }) })
          .then(function (r) { cur = r.url; p.video = r.video; pend = null; q('#peKMsg').textContent = '교체했습니다.'; q('#peKGo').textContent = 'Kling 으로 영상 다시 만들기'; q('#peUnvid').disabled = false; toast('영상으로 교체했습니다'); vidBox(); })
          .catch(function (er) { toast(er.message, true); q('#peVOk') && (q('#peVOk').disabled = false); }).then(function () { busy = false; });
      };
      if (q('#peVNo')) q('#peVNo').onclick = function () { discardPend(); q('#peKMsg').textContent = '버렸습니다. 프롬프트를 고쳐 다시 만들 수 있습니다.'; vidBox(); };
    }
    function thumbs() { vidBox(); var h = cur ? '<button type="button" data-u="' + esc(cur) + '" title="현재 이미지" style="width:46px;height:68px;padding:0;border:2px solid ' + (shown === cur ? 'var(--gold)' : 'var(--line)') + ';border-radius:6px;background:#000 url(\'' + esc(cur) + '\') center/cover"></button>' : '';
      previews.forEach(function (x, i) { h += '<button type="button" data-u="' + esc(x.url) + '" title="새 결과 ' + (i + 1) + '" style="width:46px;height:68px;padding:0;border:2px solid ' + (shown === x.url ? 'var(--gold)' : 'var(--line)') + ';border-radius:6px;background:#000 url(\'' + esc(x.url) + '\') center/cover"></button>'; });
      q('#peTh').innerHTML = h; [].forEach.call(q('#peTh').querySelectorAll('button'), function (b) { b.onclick = function () { show(b.dataset.u, b.dataset.u === cur ? '현재 이미지' : '새 결과'); }; }); }
    function finish() { discardPend(); previews.forEach(function (x) { if (!x.used) C.api('/api/panel-art', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ discard: x.key }) }).catch(function () { }); }); d.remove(); load().then(draw); }
    q('#peReset').onclick = function () { q('#pePrompt').value = p.defaultPrompt; };
    q('#peGo').onclick = function () {
      if (busy) return; busy = true; q('#peGo').disabled = true; q('#peMsg').textContent = '만드는 중… (보통 20~60초)'; var edit = q('#peMode').value === 'edit';
      C.api('/api/panel-art', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ kind: kind, element: e, theme: t, preview: true, prompt: q('#pePrompt').value, extra: q('#peExtra').value, fromCurrent: edit, provider: q('#peProv').value }) })
        .then(function (r) { previews.push({ key: r.preview, url: r.url, provider: r.provider + ' ' + r.model }); show(r.url, '새 결과 · ' + r.provider + ' ' + r.model + ' — 마음에 들면 "이 이미지로 교체"'); })
        .catch(function (er) { q('#peMsg').textContent = '실패: ' + er.message; toast(er.message, true); }).then(function () { busy = false; q('#peGo').disabled = false; });
    };
    q('#peOk').onclick = function () {
      var x = previews.filter(function (v) { return v.url === shown; })[0]; if (!x || busy) return; if (cur && !confirm('현재 이미지를 이 결과로 교체합니다. 이전 이미지는 삭제됩니다. 계속할까요?')) return; busy = true;
      C.api('/api/panel-art', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ kind: kind, element: e, theme: t, accept: x.key, by: x.provider, prompt: q('#peSave').checked ? q('#pePrompt').value : '' }) })
        .then(function (r) { x.used = true; cur = r.url; previews = previews.filter(function (v) { return v !== x; }); toast('교체했습니다'); show(cur, '교체 완료 — 현재 이미지'); })
        .catch(function (er) { toast(er.message, true); }).then(function () { busy = false; });
    };
    function upFile(file, name) { return C.api('/api/clipfile?name=' + encodeURIComponent(name), { method: 'POST', headers: { 'content-type': file.type || 'application/octet-stream' }, body: file }).then(function (r) { if (!r.key) throw new Error('업로드 응답에 키가 없습니다'); return r.key; }); }
    function frameOf(file) { // 영상의 첫 장면을 webp 이미지로 뽑는다
      return new Promise(function (ok, no) { var v = document.createElement('video'), u = URL.createObjectURL(file); v.muted = true; v.playsInline = true; v.preload = 'auto'; v.src = u; var bye = function () { URL.revokeObjectURL(u); };
        v.onerror = function () { bye(); no(new Error('영상에서 첫 장면을 뽑지 못했습니다. 포스터 이미지를 직접 올려 주세요')); };
        v.onloadeddata = function () { try { v.currentTime = Math.min(0.2, (v.duration || 1) / 2); } catch (e) { } }; v.onseeked = function () { try { var c = document.createElement('canvas'); c.width = v.videoWidth; c.height = v.videoHeight; c.getContext('2d').drawImage(v, 0, 0); c.toBlob(function (b) { bye(); b ? ok(b) : no(new Error('첫 장면 변환 실패')); }, 'image/webp', 0.9); } catch (e) { bye(); no(e); } }; });
    }
    q('#peUp').onclick = function () {
      var f = q('#peVid').files[0], pf = q('#pePoster').files[0], msg = q('#peUpMsg'); if (!f || busy) { msg.textContent = '영상 파일을 먼저 고르세요'; return; }
      if (cur && !confirm('이 칸을 올린 영상으로 교체합니다. 계속할까요?')) return; busy = true; q('#peUp').disabled = true; msg.textContent = '영상 올리는 중… (파일이 크면 시간이 걸립니다)';
      var vk; upFile(f, (kind === 'bg' ? 'panelbg-' : 'panel-') + e + '-' + t + '-' + f.name).then(function (k) { vk = k; msg.textContent = '포스터 준비 중…'; if (pf) return upFile(pf, 'panel-poster-' + pf.name); if (cur) return ''; return frameOf(f).then(function (b) { return upFile(b, 'panel-poster.webp'); }); })
        .then(function (pk) { return C.api('/api/panel-art', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ kind: kind, element: e, theme: t, uploadVideo: vk, uploadPoster: pk || '' }) }); })
        .then(function (r) { cur = r.url; p.video = r.video; msg.textContent = '교체했습니다 — 이 칸은 이제 영상입니다.'; q('#peUnvid').disabled = false; toast('영상으로 교체했습니다'); show(cur, '현재 이미지(영상의 포스터)'); })
        .catch(function (er) { msg.textContent = '실패: ' + er.message; toast(er.message, true); }).then(function () { busy = false; q('#peUp').disabled = false; });
    };
    q('#peUnvid').onclick = function () { if (busy || !confirm('영상을 빼고 정지 이미지로 되돌립니다. 영상 파일은 삭제됩니다. 계속할까요?')) return; busy = true; C.api('/api/panel-art', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ kind: kind, element: e, theme: t, clearVideo: true }) }).then(function () { p.video = ''; vidBox(); q('#peUnvid').disabled = true; q('#peUpMsg').textContent = '이미지로 되돌렸습니다.'; toast('이미지로 되돌렸습니다'); }).catch(function (er) { toast(er.message, true); }).then(function () { busy = false; }); };
    [].forEach.call(d.querySelectorAll('.pe-copy'), function (b) { b.onclick = function () { var ta = q('#' + b.dataset.for); ta.select(); try { navigator.clipboard.writeText(ta.value).then(function () { toast('복사했습니다'); }, function () { document.execCommand('copy'); toast('복사했습니다'); }); } catch (er) { document.execCommand('copy'); toast('복사했습니다'); } }; });
    q('#peImgGo').onclick = function () {
      var f = q('#peImgUp').files[0], msg = q('#peImgMsg'); if (!f || busy) { msg.textContent = '이미지 파일을 먼저 고르세요'; return; }
      if (cur && !confirm('현재 이미지를 올린 이미지로 교체합니다. 이전 이미지는 삭제됩니다. 계속할까요?')) return; busy = true; q('#peImgGo').disabled = true; msg.textContent = '올리는 중…';
      upFile(f, (kind === 'bg' ? 'panelbg-' : 'panel-') + e + '-' + t + '.' + (f.name.split('.').pop() || 'webp')).then(function (k) { return C.api('/api/panel-art', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ kind: kind, element: e, theme: t, uploadImage: k }) }); })
        .then(function (r) { cur = r.url; p.video = r.video; msg.textContent = '교체했습니다.'; toast('이미지로 교체했습니다'); show(cur, '교체 완료 — 현재 이미지'); })
        .catch(function (er) { msg.textContent = '실패: ' + er.message; toast(er.message, true); }).then(function () { busy = false; q('#peImgGo').disabled = false; });
    };
    // Kling 영상 만들기: 현재 이미지 → JPEG 시작 프레임 업로드 → 서버가 Kling 에 제출 → 8초마다 상태 확인(창을 닫아도 서버에 작업이 남아 다시 열면 이어서 확인)
    var kb = false;
    function kPoll() {
      var msg = q('#peKMsg'), n = 0; kb = true; q('#peKGo').disabled = true;
      (function tick() {
        if (!d.isConnected) return;
        C.api('/api/panel-video?id=' + encodeURIComponent(p.id)).then(function (r) {
          if (r.status === 'processing') { n++; msg.textContent = 'Kling 이 영상을 만드는 중… ' + (n * 8) + '초 경과 (보통 1~5분)'; if (n > 110) { msg.textContent = '아직 처리 중입니다. 창을 닫았다가 나중에 이 칸을 다시 열면 이어서 확인합니다.'; kb = false; q('#peKGo').disabled = false; return; } setTimeout(tick, 8000); return; }
          kb = false; q('#peKGo').disabled = false; G.vid.tasks = (G.vid.tasks || []).filter(function (x) { return x.id !== p.id; });
          if (r.status === 'done') { if (pend) discardPend(); pend = { key: r.preview, url: r.video }; msg.textContent = '영상이 만들어졌습니다. 왼쪽 미리보기로 확인하고, 마음에 들면 "이 영상으로 교체"를 누르세요. 아니면 "버리고 다시 만들기".'; toast('영상이 만들어졌습니다 — 미리보기를 확인하세요'); vidBox(); }
          else { msg.textContent = '실패: ' + (r.error || '알 수 없는 오류'); toast(r.error || 'Kling 영상 생성에 실패했습니다', true); }
        }).catch(function (er) { kb = false; q('#peKGo').disabled = false; msg.textContent = '확인 실패: ' + er.message; });
      })();
    }
    if (q('#peKGo')) {
      if ((G.vid.tasks || []).some(function (x) { return x.id === p.id; })) { q('#peKMsg').textContent = 'Kling 이 이 칸의 영상을 만드는 중입니다…'; kPoll(); }
      q('#peKGo').onclick = function () {
        if (kb || busy) return; var msg = q('#peKMsg'); if (!cur) { msg.textContent = '이 칸에 이미지가 먼저 있어야 합니다'; return; }
        if (!confirm('이 칸의 현재 이미지로 Kling 영상을 만듭니다.\nKling 크레딧이 사용되고(고화질은 더 많이) 1~5분 걸립니다. 계속할까요?')) return;
        kb = true; q('#peKGo').disabled = true; msg.textContent = '시작 프레임 준비 중…';
        jpegOf(cur).then(function (b) { return upFile(b, 'panel-start-' + e + '-' + t + '.jpg'); })
          .then(function (k) { msg.textContent = 'Kling 에 제출하는 중…'; return C.api('/api/panel-video', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ kind: kind, element: e, theme: t, startKey: k, prompt: q('#peKP').value + (C.motionText(q('#peKA').value) ? ' ' + C.motionText(q('#peKA').value) : '') + (q('#peExtra').value.trim() ? ' Additional direction: ' + q('#peExtra').value.trim() : ''), negativeExtra: q('#peKN').value, mode: q('#peKM').value, duration: Number(q('#peKD').value) }) }); })
          .then(function () { G.vid.tasks = (G.vid.tasks || []).concat({ id: p.id }); kb = false; kPoll(); })
          .catch(function (er) { kb = false; q('#peKGo').disabled = false; msg.textContent = '실패: ' + er.message; toast(er.message, true); });
      };
    }
    q('#peClose').onclick = function () { d.close(); }; d.addEventListener('close', finish); show(cur, cur ? '현재 이미지' : '');
  }
  /* 비주얼 디렉션: 감성(화풍) · 배경(세계관) · 분위기 · 인물 + 한 줄 추가. 저장하면 이후 새로 만드는 모든 이미지의 프롬프트에 들어간다(이미 만든 이미지·칸별로 직접 고친 프롬프트는 그대로). */
  function dirCard(d) {
    var O = d.directionOptions, v = d.direction, h = '<div class="card"><b style="color:var(--gold)">비주얼 디렉션</b><button type="button" id="paOccultPreset" class="btn" style="margin-left:12px">한국형 초현실 오컬트 프리셋</button><p class="muted" style="margin:6px 0 10px">모든 컷에 공통으로 적용되는 감성·배경 설정입니다. 저장한 뒤 새로 만들거나 다시 만드는 이미지부터 반영됩니다.</p><div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:10px">';
    Object.keys(O).forEach(function (k) { h += '<label class="muted">' + esc(O[k].label) + '<select data-dir="' + k + '">' + Object.keys(O[k].items).map(function (i) { return '<option value="' + i + '"' + (v[k] === i ? ' selected' : '') + '>' + esc(O[k].items[i]) + '</option>'; }).join('') + '</select></label>'; });
    h += '</div>'; var ru = d.refUse || {};
    h += '<div style="margin-top:12px"><b class="muted">그림체 레퍼런스 (최대 3장)</b> <small class="muted">마음에 드는 컷을 올리면 새로 만드는 모든 컷(본문 컷·배경)이 그 그림체를 따라 통일됩니다. 올리거나 빼면 바로 저장됩니다.</small><div class="pa-rf" id="paRefs"></div><label class="muted" style="display:inline-block;margin-top:8px">참고 방식 <select data-dir="refUse">' + Object.keys(ru).map(function (k) { return '<option value="' + k + '"' + ((v.refUse || 'style') === k ? ' selected' : '') + '>' + esc(ru[k]) + '</option>'; }).join('') + '</select></label></div>';
    return h + '<label class="muted" style="display:block;margin-top:10px">추가 방향 <small>(예: 비 오는 밤 위주로, 보라색 계열 조명, 80년대 필름 느낌)</small><input data-dir="extra" value="' + esc(v.extra || '') + '" maxlength="300" style="width:100%"></label><div class="row" style="margin-top:10px;gap:8px;align-items:center"><button class="btn" id="paDirSave">디렉션 저장</button><span class="muted" id="paDirMsg"></span></div></div>';
  }
  // 그림체 레퍼런스 이미지 업로드(/api/clipfile, 관리자 전용 R2) → '/api/clipfile?k=키'
  function refUpload(file) {
    if (!/^image[/](webp|png|jpeg|jpg)$/.test(file.type) && !/[.](webp|png|jpe?g)$/i.test(file.name)) return Promise.reject(new Error('이미지 파일(webp·png·jpg)만 올릴 수 있습니다'));
    var ext = ((file.name.match(/[.](webp|png|jpe?g)$/i) || [])[1] || file.type.split('/')[1] || 'png').toLowerCase().replace('jpeg', 'jpg');
    return C.api('/api/clipfile?name=' + encodeURIComponent('panel-ref.' + ext), { method: 'POST', headers: { 'content-type': file.type || 'image/png' }, body: file }).then(function (d) { if (!d.key) throw new Error('업로드 응답에 key 가 없습니다'); return '/api/clipfile?k=' + encodeURIComponent(d.key); });
  }
  function readDir() { var v = {}; [].forEach.call(PANE.querySelectorAll('[data-dir]'), function (e) { v[e.dataset.dir] = e.value; }); v.refs = (G.d.direction.refs || []).slice(); return v; }
  function saveDir(v, msg) {
    return C.api('/api/panel-art', { method: 'PUT', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ direction: v }) }).then(function (r) { G.d.direction = r.direction; var m = $('#paDirMsg'); if (m) m.textContent = msg; paintRefs(); });
  }
  function paintRefs() {
    var box = $('#paRefs'); if (!box) return; var refs = G.d.direction.refs || [];
    box.innerHTML = refs.map(function (u, i) { return '<span class="rf" style="background-image:url(\'' + esc(u) + '\')"><button type="button" data-rmref="' + i + '" title="빼기">✕</button></span>'; }).join('') + (refs.length < 3 ? '<label class="navbtn" style="cursor:pointer;padding:6px 12px;font-size:.8rem">+ 레퍼런스 올리기<input type="file" id="paRefUp" accept="image/png,image/jpeg,image/webp" multiple hidden></label>' : '');
    [].forEach.call(box.querySelectorAll('[data-rmref]'), function (b) { b.onclick = function () { var v = readDir(); v.refs = refs.filter(function (_, i) { return i !== +b.dataset.rmref; }); saveDir(v, '레퍼런스를 뺐습니다 — 지금부터 새로 만드는 이미지에 적용됩니다').catch(function (e) { toast(e.message, true); }); }; });
    var up = $('#paRefUp'); if (up) up.onchange = function () {
      var fs = [].slice.call(up.files).slice(0, 3 - refs.length), n = $('#paDirMsg'); if (!fs.length) return; n.textContent = '올리는 중…';
      Promise.all(fs.map(refUpload)).then(function (us) { var v = readDir(); v.refs = refs.concat(us).slice(0, 3); return saveDir(v, '레퍼런스를 저장했습니다 — 지금부터 새로 만드는 이미지가 이 그림체를 따릅니다'); }).catch(function (e) { n.textContent = e.message; toast(e.message, true); });
    };
  }
  function bindDir() {
    paintRefs();
    var preset=$('#paOccultPreset');if(preset)preset.onclick=function(){var v={art:'webtoonInk',feel:'cinematic',world:'koreanOccult',mood:'dreamy',people:'face',motif:'threshold',surreal:'subtle'};Object.keys(v).forEach(function(k){var e=PANE.querySelector('[data-dir="'+k+'"]');if(e)e.value=v[k];});$('#paDirMsg').textContent='프리셋을 골랐습니다. 디렉션 저장 후 새로 제작할 컷에 반영됩니다.';};
    $('#paDirSave').onclick = function () {
      var v = readDir(); $('#paDirSave').disabled = true;
      C.api('/api/panel-art', { method: 'PUT', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ direction: v }) }).then(function (r) { G.d.direction = r.direction; $('#paDirMsg').textContent = '저장했습니다 — 지금부터 새로 만드는 이미지에 적용됩니다'; toast('비주얼 디렉션을 저장했습니다'); return load(); })
        .catch(function (e) { toast(e.message, true); }).then(function () { var b = $('#paDirSave'); if (b) b.disabled = false; });
    };
  }
  function one(kind, e, t, redraw, useDefault) {
    var cell = PANE.querySelector('.pa-c[data-k="' + kind + '"][data-e="' + e + '"][data-t="' + t + '"]'); if (cell) cell.classList.add('run'); G.busy = true; log((LBL[kind] || '') + EL[e] + ' · ' + TH[t] + ' 만드는 중… (보통 20~60초)');
    return C.api('/api/panel-art', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ kind: kind, element: e, theme: t, provider: G.provider, useDefault: !!useDefault }) })
      .then(function (r) { log('✓ ' + EL[e] + ' · ' + TH[t] + ' — ' + r.provider + ' ' + r.model); if (cell && !redraw) { cell.classList.remove('run'); cell.classList.add('has'); cell.style.backgroundImage = 'url(\'' + r.url + '\')'; cell.innerHTML = ''; } return true; })
      .catch(function (er) { if (cell) cell.classList.remove('run'); log('✗ ' + EL[e] + ' · ' + TH[t] + ' — ' + er.message); toast(er.message, true); return false; })
      .then(function (ok) { G.busy = false; return ok; });
  }
  function runMissing(kind) { runList(G.d.presets.filter(function (p) { return inScope(p,kind) && !p.url; }), false); }
  // 모두 다시 만들기: 이미 있는 컷까지 현재 비주얼 디렉션으로 전부 새로 만든다. 새로 만드는 데 성공한 칸만 교체되고(실패하면 옛 이미지 유지) 옛 파일은 지워진다.
  function runAll(kind) {
    var all = G.d.presets.filter(function (p) { return inScope(p,kind); }), n = all.length, custom = all.filter(function (p) { return p.custom; }).length; if (!confirm((LBL[kind] || '').replace(/[\[\]]/g, '') + ' ' + n + '장 전체를 현재 비주얼 디렉션(화풍·감성·세계관…)으로 다시 만듭니다.\n이미지 비용이 장당 발생하고 30분 이상 걸릴 수 있으며, 성공한 칸은 새 파일로 연결되고 보존 대상 원본은 유지됩니다. 계속할까요?')) return;
    var reset = false; if (custom) reset = confirm('칸별로 직접 고쳐 저장한 프롬프트가 ' + custom + '개 있습니다.\n[확인] 그 프롬프트를 버리고 현재 디렉션으로 만듭니다.\n[취소] 고친 프롬프트를 그대로 사용합니다.');
    runList(all, reset, true);
  }
  function runList(todo, useDefault, skipConfirm) {
    if (!todo.length) { toast('만들 칸이 없습니다'); return; }
    if (!skipConfirm && !confirm('빈 칸 ' + todo.length + '장을 차례로 만듭니다. 이미지 비용이 장당 발생합니다. 계속할까요?')) return;
    G.stop = false; [].forEach.call(PANE.querySelectorAll('.pa-run'), function (b) { b.disabled = true; }); [].forEach.call(PANE.querySelectorAll('.pa-stop'), function (b) { b.disabled = false; }); var fails = 0;
    (function next(i) {
      if (G.stop || i >= todo.length || fails >= 3) { log(fails >= 3 ? '연속 실패 3회로 멈춥니다. 위 오류를 확인하세요.' : G.stop ? '중지했습니다.' : '모두 끝났습니다.'); G.busy = false; load().then(draw); return; }
      log((i + 1) + ' / ' + todo.length); one(todo[i].kind, todo[i].element, todo[i].theme, false, useDefault).then(function (ok) { fails = ok ? 0 : fails + 1; G.busy = true; next(i + 1); });
    })(0);
  }
  window.V2Panel = { open: open };
})();
