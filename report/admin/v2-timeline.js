/* 타임라인과 동일한 세계 정의·실제 문서 조립기로 구성과 편집을 연결한다. */
(function () {
  'use strict';
  var R = window.ReportV2, C = window.V2Content, X = R.Explore, esc = C.esc;
  var state = { worlds: [], chapters: [], selected: 'w1', dirty: false, loaded: false, generation: 0 };
  (window.AdminDirty = window.AdminDirty || {})['타임라인 구성'] = function () { return state.dirty; };
  function settings(w, id) { w.chapterSettings = w.chapterSettings || {}; return w.chapterSettings[id] || (w.chapterSettings[id] = {}); }
  function list(w) { return placeAfter(state.chapters.filter(function (c) { return X.worldFor(c, state.worlds) === w.id; }).sort(function (a,b) {
    var sa = (w.chapterSettings || {})[a.id] || {}, sb = (w.chapterSettings || {})[b.id] || {};
    return (sa.order == null ? state.chapters.indexOf(a) : sa.order) - (sb.order == null ? state.chapters.indexOf(b) : sb.order);
  })); }
  // 엔진으로 만든 장(flow-chapters.js: 오행 흐름·격국)은 사용자 화면(explore.js placeAfter)처럼 지정한 장 바로 뒤에 고정한다
  // 인연운 궁합 장(love-compat.js, placeLast)은 사용자 화면처럼 그 주제의 마지막에 고정한다
  function placeAfter(arr) {
    var last = arr.filter(function (c) { return c.placeLast; });
    if (last.length) arr = arr.filter(function (c) { return !c.placeLast; });
    var moved = arr.filter(function (c) { return c.placeAfter && arr.some(function (o) { return o.id === c.placeAfter; }); });
    if (!moved.length) return arr.concat(last);
    var rest = arr.filter(function (c) { return moved.indexOf(c) < 0; });
    moved.forEach(function (c) { var k = rest.findIndex(function (o) { return o.id === c.placeAfter; }); rest.splice(k + 1, 0, c); });
    return rest.concat(last);
  }
  var loveCompatP = null;
  function loveCompatScript() { if (R.LoveCompat) return Promise.resolve(); return loveCompatP || (loveCompatP = new Promise(function (ok) { var s = document.createElement('script'); s.src = '../v2/love-compat.js?v=20261211-veil3'; s.onload = ok; s.onerror = ok; setTimeout(ok, 4000); document.head.appendChild(s); })); }
  function titleOf(id) { var c = state.chapters.find(function (x) { return x.id === id; }); return c ? c.title : id; }
  function build(box) {
    var token = ++state.generation;
    box.querySelector('[data-document]').textContent = '사용자 화면과 같은 목차를 구성하는 중…';
    var date = box.querySelector('[data-date]').value.split('-').map(Number), time = box.querySelector('[data-time]').value.split(':').map(Number), gender = box.querySelector('[data-gender]').value;
    C.engine().then(function (M) {
      var now = Date.now(), ch = M.compute({ year:date[0], month:date[1], day:date[2], hour:time[0], minute:time[1], calendar:'solar', gender:gender, city:'서울' });
      var sd = R.SajuData.build(ch, { now:now }), pack = R.Compose.fromSaved(C.ST.saved, C.ST.media || [], 'full');
      var rep = R.Compose.build(sd, pack.lib, pack.cfg, { name:'' });
      var H = { M:M, ch:ch, sd:sd, now:now, name:'', interest:'', rep:rep, assets:{}, videos:{}, soc:R.StoryDirector.social(M,ch,sd,now), plan:null };
      if (R.Deep) R.Deep.augment(rep,H);
      H.plan = (rep.chapters.find(function(c){return c.plan;}) || {}).plan || null;
      return (R.IKDeep ? R.IKDeep.load(M,ch,sd,6000) : Promise.resolve(null)).then(async function(ik) {
        H.ik=ik; var doc=R.LifeDoc.build(H);
        var intro=R.CharIntro && R.CharIntro.chapter(sd,'',{},(doc.acts[0] || {}).id);
        if(intro) {
          var keep={'ci-head':1,'ci-v1':1,'ci-t1':1,'ci-v2':1,'ci-t3':1,'ci-end':1}, main=[], more=[];
          intro.scenes.forEach(function(s){(keep[s.sceneId]?main:more).push(s);});
          doc.chapters.unshift(Object.assign({},intro,{scenes:main.length?main:intro.scenes}));
          if(more.length && main.length) { var at=doc.chapters.findIndex(function(c){return c.id==='life_here';}); doc.chapters.splice(at>=0?at+1:1,0,Object.assign({},intro,{id:'c-char-more',base:'c-char-more',title:'일간·일주 더 깊이 읽기',scenes:more})); }
        }
        if(token!==state.generation)return;
        var catalog=null;if(R.Editorial){try{catalog=await C.api('/api/reading-editorial');}catch(e){}if(token!==state.generation)return;doc=R.Editorial.prepare(doc,catalog,sd);}
        // 사용자 화면(viewer.js)과 같이 오행 흐름·격국 장(flow-chapters.js)을 끼운다. 스위치가 꺼져 있어도 위치를 보여 주고 상태를 표시한다
        // 전성기 장(reading-peak.js)도 사용자 화면처럼 흐름·격국 장보다 먼저, '전체 인생 흐름' 바로 뒤에 끼운다(순서·노출은 다른 장처럼 바꿀 수 있음)
        if(R.PeakReading){try{if(R.WeaponChapters&&R.WeaponChapters.readyWithin)await R.WeaponChapters.readyWithin(2500);doc=R.PeakReading.add(doc,sd,'',{M:M,ch:ch,now:Date.now()});}catch(e){}}   // 2026-11-28 사용자 화면처럼 주특기 칼날을 전성기 순위에 반영
        state.flowOn=null;if(R.FlowChapters){try{state.flowOn=await R.FlowChapters.ready();doc=R.FlowChapters.add(doc,sd,'',M,ch);}catch(e){}}state.healthOn=null;if(R.HealthChapters){try{state.healthOn=await R.HealthChapters.ready();doc=R.HealthChapters.add(doc,sd,'',M,ch);}catch(e){}}state.aptOn=null;if(R.AptChapters){try{state.aptOn=await R.AptChapters.ready();doc=R.AptChapters.add(doc,sd,'',M,ch);}catch(e){}}try{await loveCompatScript();if(R.LoveCompat)doc=R.LoveCompat.add(doc,sd,'',M,ch);}catch(e){}if(token!==state.generation)return;
        state.sd=sd; state.past=null; state.chapters=doc.chapters; draw(box);
      });
    }).catch(function(e){ if(token===state.generation) box.querySelector('[data-document]').textContent='목차를 구성하지 못했습니다: '+e.message; });
  }
  function draw(box) {
    var host=box.querySelector('[data-document]'), w=state.worlds.find(function(w){return w.id===state.selected;}) || state.worlds[0]; state.selected=w.id;
    host.innerHTML='<div class="cols"><div class="card">'+state.worlds.map(function(topic){var items=list(topic);return '<button type="button" class="pjc'+(topic.id===w.id?' on':'')+'" style="width:100%;text-align:left" data-topic="'+esc(topic.id)+'"><b>'+esc(topic.name)+'</b><small>'+esc(topic.line || '')+'</small><span>'+items.length+'개 챕터'+(topic.enabled===false?' · 비공개':'')+'</span></button>';}).join('')+'</div><div class="card"><h3>'+esc(w.name)+'</h3><p>'+esc(w.desc || '')+'</p><div class="row"><a class="btn" target="_blank" rel="noopener" href="/report/v2/?from=hub&amp;world='+esc(w.id)+'">사용자 화면 열기 ↗</a><button type="button" data-prologue>이 주제 프롤로그</button><button type="button" data-world>이름·이미지·주제 순서</button></div><p class="muted">아래는 선택한 테스트 사주로 조립한 실제 목차입니다. 제목·노출·순서를 저장하면 새로 여는 사용자 화면에 적용됩니다. 원본의 문구·모듈은 원본 편집에서, 생성 풀이의 근거는 풀이 지식에서 관리합니다.</p>'+list(w).map(function(c,i){var s=(w.chapterSettings || {})[c.id] || {}, base=c.base || c.id;return '<div class="card" style="margin:8px 0;padding:12px" data-chapter="'+esc(c.id)+'"><div class="row"><label><input type="checkbox" data-visible'+(s.enabled!==false?' checked':'')+'> 노출</label><b>'+(i+1)+'</b><input data-title aria-label="챕터 제목" value="'+esc(s.title || c.title)+'" style="flex:1;min-width:160px"><button type="button" data-move="-1"'+(i===0||c.flowChapter||c.healthChapter||c.loveCompat?' disabled':'')+'>↑</button><button type="button" data-move="1"'+(i===list(w).length-1||c.flowChapter||c.healthChapter||c.loveCompat?' disabled':'')+'>↓</button></div><small class="muted">'+esc(c.id)+' · '+(c.loveCompat?'궁합 장(만세력 궁합 엔진) · 위치 고정: 이 주제의 마지막 장 · 인연운 심화 보유 기간(12개월) 동안 사용자당 하루 10회 · 노출·제목은 여기서 바꿀 수 있어요':c.id==='timeline_self_peak'?'엔진 조립 장(전성기) · 처음 자리: “전체 인생 흐름” 바로 뒤 · 순서·노출은 다른 장처럼 바꿀 수 있어요':c.healthChapter?'엔진 조립 장(건강·사고수) · 위치 고정: “'+esc(titleOf(c.placeAfter))+'” 바로 뒤 · 스위치 healthChapters '+(state.healthOn?'<b style="color:#62C2AE">켜짐</b>':'<b style="color:#E0BC74">꺼짐 — 사용자 화면에 안 보임</b>'):c.flowChapter?'엔진 조립 장(오행 흐름·격국) · 위치 고정: “'+esc(titleOf(c.placeAfter))+'” 바로 뒤 · 스위치 flowChapters '+(state.flowOn?'<b style="color:#62C2AE">켜짐</b>':'<b style="color:#E0BC74">꺼짐 — 사용자 화면에 안 보임</b>'):(/^life_|^deep_|^c-char/.test(c.id)?'주제별 조립 챕터':'원본 연결 챕터'))+'</small><div class="row" style="margin-top:8px"><button type="button" data-preview>내용 확인</button>'+(c.flowChapter||c.healthChapter||c.loveCompat||c.id==='timeline_self_peak'?'':'<button type="button" data-source="'+esc(base)+'">원본 편집</button>')+'</div><div data-body hidden></div></div>';}).join('')+'</div></div>';
    var right=host.querySelector('.cols > .card:last-child'), preview=document.createElement('div'); preview.innerHTML=storyPreview(w); right.insertBefore(preview,right.children[2]);
    box.querySelector('[data-save]').disabled=!state.dirty;
  }
  function storyPreview(w) {
    if(w.id==='w5')return '<details style="margin:16px 0"><summary>원국별 전생 단편</summary><p class="muted">선택한 테스트 사주의 풀이 근거로 인물·사건·갈등·결말을 구성하고 검토합니다. 완성한 이야기는 같은 원국에서 다시 불러옵니다.</p><button type="button" data-past-generate>전생 단편 생성·검토</button><div data-past-result></div></details>';
    var model=R.ShortStory && R.ShortStory.build(w,state.sd,null); if(!model)return '';
    return '<details style="margin:16px 0"><summary>무빙툰 단편 · '+esc(model.title)+'</summary><p class="muted">'+esc(model.notice)+'</p>'+model.frames.map(function(f){return '<h4>'+esc(f.cap)+'</h4>'+f.paras.map(function(p){return '<p>'+esc(p)+'</p>';}).join('');}).join('')+'</details>';
  }
  function open(box) {
    if(state.dirty && state.loaded){ shell(box); draw(box); return; }
    box.innerHTML='<div class="card">타임라인 설정을 불러오는 중…</div>';
    Promise.all([C.load(), C.reloadMedia(), C.api('/api/worlds')]).then(function(a){state.worlds=X.mergeWorlds(a[2].worlds || []);state.loaded=true;state.dirty=false;shell(box);build(box);}).catch(function(e){box.innerHTML='<div class="card">'+esc(e.message)+'</div>';});
  }
  function shell(box) {
    box.classList.add('timeline-admin');
    box.innerHTML='<div class="card"><h3>운명의 타임라인 · 주제와 챕터</h3><p>사용자 타임라인과 같은 주제·분류를 기준으로 관리합니다. 사주 조건에 따라 추가 풀이와 챕터 수는 달라질 수 있습니다.</p><div class="row"><label>테스트 생일 <input type="date" data-date value="1992-06-23"></label><label>시각 <input type="time" data-time value="01:30"></label><label>성별 <select data-gender><option value="M">남성</option><option value="F">여성</option></select></label><button type="button" data-rebuild>목차 다시 구성</button><button type="button" class="pri" data-save disabled>주제별 챕터 저장</button><button type="button" data-legacy>기존 상품 원본 관리</button></div><p data-status class="muted"></p></div><div data-document></div>';
    box.onchange=function(e){var row=e.target.closest('[data-chapter]');if(!row)return;var w=state.worlds.find(function(w){return w.id===state.selected;}),s=settings(w,row.dataset.chapter);if(e.target.matches('[data-title]'))s.title=e.target.value.trim();if(e.target.matches('[data-visible]'))s.enabled=e.target.checked;state.dirty=true;box.querySelector('[data-save]').disabled=false;};
    box.onclick=function(e){var b=e.target.closest('button');if(!b)return;
      if(b.hasAttribute('data-past-generate')){b.disabled=true;var output=box.querySelector('[data-past-result]');output.textContent='기획·집필·검토를 진행하고 있습니다…';C.api('/api/past-story',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(R.PastStory.payload(state.sd))}).then(function(data){var model=data.story;state.past=model;output.innerHTML='<h4>'+esc(model.title)+'</h4>'+model.frames.map(function(f){return '<h4>'+esc(f.cap)+'</h4>'+f.paras.map(function(p){return '<p>'+esc(p)+'</p>';}).join('');}).join('')+(data.audit?'<details><summary>기획·검토·원문 근거</summary><pre style="white-space:pre-wrap">'+esc(JSON.stringify(data.audit,null,2))+'</pre></details>':'');}).catch(function(err){output.textContent=err.message;}).finally(function(){b.disabled=false;});return;}
      if(b.hasAttribute('data-topic')){state.selected=b.dataset.topic;draw(box);return;}
      if(b.hasAttribute('data-rebuild')){build(box);return;}
      if(b.hasAttribute('data-world')){window.AdminShowTab('v2world');return;}
      if(b.hasAttribute('data-legacy')){window.AdminShowTab('v2proj','legacy');return;}
      if(b.hasAttribute('data-prologue')){window.AdminShowTab('v2intro',{world:state.selected});return;}
      if(b.hasAttribute('data-save')){
        b.disabled=true;C.api('/api/worlds',{method:'PUT',headers:{'content-type':'application/json'},body:JSON.stringify({worlds:state.worlds})}).then(function(){state.dirty=false;box.querySelector('[data-status]').textContent='저장했습니다. 타임라인과 사용자 본문에 같은 설정을 적용합니다.';}).catch(function(err){b.disabled=false;C.toast(err.message,true);});return;
      }
      var row=b.closest('[data-chapter]');if(!row)return;
      var w=state.worlds.find(function(w){return w.id===state.selected;}),items=list(w),at=items.findIndex(function(c){return c.id===row.dataset.chapter;}),c=items[at];
      if(b.hasAttribute('data-move')){items=items.filter(function(x){return !x.flowChapter;});at=items.findIndex(function(x){return x.id===row.dataset.chapter;});if(at<0)return;var to=at+(+b.dataset.move);if(to<0 || to>=items.length)return;var old=items[at];items[at]=items[to];items[to]=old;items.forEach(function(c,i){settings(w,c.id).order=i;});state.dirty=true;draw(box);return;}
      if(b.hasAttribute('data-source')){var source=R.Chapters.libraryOf(C.ST.saved).find(function(x){return x.project==='full' && (x.id===c.id || x.base===b.dataset.source || x.id===b.dataset.source);});if(source)window.AdminShowTab('v2chap',{source:source.id});else window.AdminShowTab('ikknow');return;}
      if(b.hasAttribute('data-preview')){var body=row.querySelector('[data-body]');body.hidden=!body.hidden;if(!body.hidden){var scratch=document.createElement('div');scratch.innerHTML=(c.scenes || []).map(function(s){return s.html || s.body || s.narration || s.text || '';}).join('\n');body.textContent=scratch.textContent || (c.readingParagraphs || []).map(function(p){return p.text;}).filter(Boolean).join('\n\n') || c.meaning || '도표·영상 중심 챕터입니다. 사용자 화면에서 확인하세요.';body.style.cssText='white-space:pre-wrap;line-height:1.8;padding:16px 0;max-height:400px;overflow:auto';} }
    };
  }
  window.V2Timeline={open:open};
  var style=document.createElement('style');style.textContent='.timeline-admin input:not([type=checkbox]),.timeline-admin select{background:#080b14;color:#eee5d5;border:1px solid #353b50;border-radius:6px;padding:8px;color-scheme:dark}.timeline-admin [data-body]{word-break:keep-all;overflow-wrap:anywhere}.timeline-admin [data-chapter] input[type=checkbox]{width:auto}.timeline-admin a.btn{color:#d5b97f;text-decoration:none}';document.head.appendChild(style);
})();
