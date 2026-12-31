/* 종합풀이 장에 "심화 풀이 블록"을 끼운다 — 점수 순위표·이미지·이유가 있는 깊이 풀이(Deep)를 새 풀이 화면(ReadingText)에서도 보여 준다.
   계산은 하지 않는다. deep*.js 의 SECTIONS 가 이미 만든 화면 조각을 장 질문에 맞는 것만 골라 붙이고, 장소 순위만 여기서 규칙으로 점수를 매긴다.
   입력: c.readingFeature = { M, ch, sd, now, name, assets, videos } (viewer.js 가 장마다 붙인다. 열거되지 않는 속성이라 저장·해시에 섞이지 않는다.)
   결과: { lead, rest } — lead 는 후킹 바로 아래(대표 이미지), rest 는 첫 풀이 문단 뒤. 해당 장이 아니거나 재료가 없으면 null. */
(function(root){'use strict';var R=root.ReportV2=root.ReportV2||{};
var esc=function(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];});};
// 장 → 붙일 조각. sec: Deep.SECTIONS 이름, take: 그 섹션의 화면 조각 번호, match: 화면 조각 글에 이 말이 있는 것만, custom: 이 파일이 만드는 조각, lead: 앞의 몇 개를 후킹 바로 아래에 둘지.
var SPEC={
 timeline_self_02:{title:'내 차의 사양 · 부품별 점검',parts:[{sec:'deep_car',take:[1,2,3,4]}]},
 timeline_self_20:{title:'내 에너지의 리듬 · 12운성',parts:[{sec:'deep_stages',take:[0,1,2]}]},
 timeline_self_25:{title:'솔직하게 · 장점과 단점',parts:[{sec:'deep_proscons'}]},
 timeline_self_26:{title:'타고난 강점과 맞는 일',parts:[{custom:'talent'},{sec:'deep_jobs',skip:/일하는 방식의 성향|솔직하게, 힘들 수 있는 일/}]},
 timeline_self_27:{title:'인연이 열리는 곳 · 순위',parts:[{custom:'places'},{sec:'deep_love',match:/인연이 붙는 추천 행동|만남이 이뤄질 것 같은 (해|달)/}]},
 timeline_self_28:{title:'맞는 일주 · 끌리는 일주 · 부딪히는 일주',parts:[{sec:'deep_ilju',skip:/서로 끌리는 (?:일주|사람) TOP 5/}]},
 timeline_self_29:{title:'미래 배우자 더 자세히',lead:1,parts:[{sec:'dossier_spouse'},{sec:'deep_spouse',skip:/미래 연인 · 배우자 추정/}]},
 timeline_self_36:{title:'전생 이야기 · 네 장면',lead:1,parts:[{sec:'dossier_past'},{sec:'deep_past',skip:/전생 · 이걸 드라마로/}]},
 // 2026-12-06 그릇 비유는 한 장에 하나만: 핵심 성향 문단이 이미 그릇 비유(계량컵·물레방아…)를 쓰므로 심화의 그릇 그림(돼지 저금통·옹기 독…)은 이 장에 붙이지 않는다(심화 화면에는 그대로)
 timeline_self_31:{title:'내 재물 그릇 자세히 보기',parts:[{sec:'deep_wealth',match:/② 재물의 성질|④ 재물 인연/}]},
 timeline_self_32:{title:'돈 버는 방식 · 점수표',parts:[{sec:'deep_wealth',match:/나에게 유리한 돈 버는 방식/}]},
 timeline_self_34:{title:'내 자식 자리 자세히 보기',lead:1,parts:[{sec:'deep_children',take:[0,1,2,3]}]},
 timeline_self_35:{title:'몸과 일상을 챙길 타이밍',parts:[{custom:'healthmap'},{custom:'lnmap',topic:'health'},{sec:'deep_health',skip:/내 생활에 해당하는 예방 행동/}]},
 // 2026-12-06 건강·스트레스·사고·삼재 장 타이밍 그래프(healthTiming — 엔진 evaluateDomainLuck 값)
 timeline_self_h2:{title:'언제 쉽게 지칠까 · 타이밍',parts:[{custom:'htime',metric:'load',scope:'month'},{custom:'htime',metric:'load',scope:'year'}]},
 timeline_self_h3:{title:'긴장이 쌓이기 쉬운 때 · 타이밍',parts:[{custom:'htime',metric:'stress',scope:'month'},{custom:'htime',metric:'stress',scope:'year'}]},
 timeline_self_h4:{title:'올해·이번 달 몸 챙길 때 · 타이밍',parts:[{custom:'htime',metric:'body',scope:'month'},{custom:'htime',metric:'body',scope:'year'}]},
 timeline_self_h5:{title:'사고 조심 신호 · 타이밍',parts:[{custom:'htime',metric:'caution',scope:'month'}]},   // 10년 그래프는 다음 장(h6, 삼재와 함께)
 timeline_self_h6:{title:'앞으로 10년 안전 흐름 · 삼재',parts:[{custom:'htime',metric:'caution',scope:'year',samjae:true}]},
 timeline_self_37:{title:'생활 속 개운법 · 근거',parts:[{sec:'deep_remedy'}]},
 timeline_self_24:{title:'움직이기 좋은 달 TOP 3',parts:[{custom:'timing',kind:'career',scope:'month'},{custom:'lnmap',topic:'move'}]},
 timeline_self_33:{title:'50대 이후 대운 · 말년의 흐름',parts:[{custom:'late'},{custom:'lnmap',topic:'late'}]},
 // ───── 재물운·커리어운·인연운 심화: 그 장의 질문에 해당하는 조각만. 같은 조각은 한 장에만 둔다.
 timeline_wealth_01:{title:'그릇의 힘과 사양표',parts:[{sec:'deep_wealth',match:/① 그릇의 힘|그릇 사양/}]},
 timeline_wealth_02:{title:'이렇게 벌면 편해요',parts:[{sec:'deep_wealth',match:/이렇게 벌면 편(?:합니다|해요)/},{custom:'es',lens:'wealth'}]},
 timeline_wealth_03:{title:'돈이 새는 자리 점검',parts:[{sec:'deep_wealth',match:/③ 보관과 누수/}]},
 timeline_wealth_05:{title:'돈을 다루는 나의 성향',parts:[{sec:'deep_wealth',match:/돈을 다루는 나의 성향/}]},
 timeline_wealth_06:{title:'큰돈 기회가 몰리는 해 TOP 3',parts:[{custom:'timing',kind:'wealth',scope:'year'}]},
 timeline_wealth_07:{title:'이 그릇의 장점과 조심할 점',parts:[{sec:'deep_wealth',match:/이 그릇의 장점과 조심할 점/}]},
 timeline_wealth_10:{title:'재물이 유리한 달 TOP 3',parts:[{custom:'timing',kind:'wealth',scope:'month'}]},
 timeline_wealth_14:{title:'앞으로 10년 재물 흐름 그래프',parts:[{custom:'timing',kind:'wealth',scope:'chart'}]},
 timeline_career_01:{title:'일하는 방식 성향',parts:[{sec:'deep_jobs',match:/일하는 방식의 성향/},{custom:'es',lens:'career'}]},
 timeline_career_06:{title:'부담이 큰 일과 환경',parts:[{sec:'deep_jobs',match:/솔직하게, 힘들 수 있는 일/}]},
 timeline_career_08:{title:'일의 흐름이 좋은 해 TOP 3',parts:[{custom:'timing',kind:'career',scope:'year'}]},
 timeline_career_14:{title:'앞으로 10년 일의 흐름 그래프',parts:[{custom:'timing',kind:'career',scope:'chart'}]},
 timeline_love_05:{title:'서로 끌리는 일주 TOP 5',parts:[{sec:'deep_ilju',match:/서로 끌리는 (?:일주|사람) TOP 5/}]},
 timeline_love_08:{title:'결혼 이야기를 꺼내기 좋은 때',parts:[{sec:'deep_marriage',match:/결혼 이야기를 꺼내기 좋은 해|이야기를 나누기 좋은 달/}]},
 timeline_love_09:{title:'결혼 생활의 약한 고리와 예방',parts:[{sec:'deep_marriage',match:/결혼 생활에서 드러날|위험 요소|특히 조심할 시기|예방 처방/}]},
 timeline_love_11:{title:'부모가 되면 생기는 장면',parts:[{sec:'deep_children',take:[4,5]}]},
 timeline_love_14:{title:'앞으로 10년 인연 흐름 그래프',parts:[{custom:'timing',kind:'love',scope:'chart'}]}
};
/* ───── 인연이 열리는 장소 순위 ─────
   장소 10곳을 배우자성 오행·도화·신강약·배우자성 비중으로 점수화한다. 사건 예측이 아니라 "어떤 자리가 편한가"의 상대 순위다. */
var PLACE_EL={class:'목',nature:'목',intro:'토',event:'화',online:'수',work:'토',local:'토',gym:'금',trip:'수',bar:'화'};
var GEN={목:'화',화:'토',토:'금',금:'수',수:'목'};
var EL_HJ={목:'木',화:'火',토:'土',금:'金',수:'水'};
var EL_MOOD={목:'자라고 배우는',화:'밝고 들뜬',토:'편안하고 믿음 가는',금:'정돈되고 분명한',수:'흐르고 넓게 이어지는'};
function hasDohwa(sd){var s=sd.sinsal12||{};return s.day==='연살'||s.hour==='연살'||(sd.specialStars||[]).some(function(x){return x.name==='홍염살'&&(x.pillar==='day'||x.pillar==='hour');});}
function placeRank(H){var D=R.Deep,L=R.DeepLove;if(!D||!L||!L.PLACES)return null;var sd=H.sd,P=L.partnerOf(sd),band=sd.strength&&sd.strength.band,ds=hasDohwa(sd),pct=Math.round(P.pct||0),rows=Object.keys(PLACE_EL).map(function(k,i){
  var el=PLACE_EL[k],score=38,why=[];
  if(el===P.el){score+=30;why.push('이곳은 '+EL_MOOD[el]+' '+el+'('+EL_HJ[el]+') 기운의 자리예요. 내 사주에서 배우자를 뜻하는 기운(배우자성)도 '+el+'이라, 이런 곳에서 결이 맞는 사람을 만나기 쉬워요');}
  else if(GEN[el]===P.el){score+=20;why.push('이곳의 '+el+'('+EL_HJ[el]+') 기운은 배우자를 뜻하는 '+P.el+'('+EL_HJ[P.el]+') 기운을 키워 주는 관계(상생)라, 인연의 기운이 살아나는 자리예요');}
  else if(GEN[P.el]===el){score+=8;why.push('배우자를 뜻하는 '+P.el+'('+EL_HJ[P.el]+') 기운이 이곳의 '+el+' 기운으로 자연스럽게 흘러가서(상생), 무리 없이 마음을 열기 좋아요');}
  if(ds&&(k==='event'||k==='bar')){score+=12;why.push('사주에 사람의 눈길을 끄는 기운(도화·홍염)이 있어서, 사람 많고 화려한 자리에서 인연이 붙기 쉬워요');}
  if(band==='신약'&&(k==='intro'||k==='local'||k==='work')){score+=k==='intro'?8:5;why.push('힘이 여린 사주라 믿을 만한 사람을 통해 천천히 알아 가는 자리가 안전해요');}
  if(band==='신강'&&(k==='event'||k==='trip'||k==='gym')){score+=k==='trip'?6:5;why.push('힘이 센 사주라 내가 먼저 움직이는 자리에서 더 잘 풀려요');}
  if(pct<10&&(k==='online'||k==='class'||k==='intro')){score+=5;why.push('배우자를 뜻하는 기운이 사주에 적은 편이라, 가만히 있으면 인연이 안 와요. 만날 기회를 직접 만드는 자리가 유리해요');}
  return {k:k,i:i,score:Math.max(20,Math.min(96,score)),why:why};}).sort(function(a,b){return b.score-a.score||a.i-b.i;}).slice(0,5);
 var out='<section class="dp-embed dp"><div class="cap">'+esc('인연이 열리기 쉬운 곳 TOP 5')+'</div><p class="lead">'+esc((D.who(H))+'의 사주에서 '+(P.male?'아내를':'남편을')+' 뜻하는 기운(배우자성)은 ')+'<b>'+esc(P.grp+' · '+P.el+'('+EL_HJ[P.el]+')')+'</b>'+esc('이에요. 그래서 '+EL_MOOD[P.el]+' 분위기의 자리일수록 인연이 편하게 열려요. 자주 가는 장소 10곳을 이 기준으로 견줘 순서를 매겼어요. 누구를 만날지 맞히는 점수가 아니라, 어디서 마음이 잘 열리는지 보는 순위예요.')+(ds?esc(' 도화 기운이 있어 사람이 모이는 자리도 함께 올렸어요.'):'')+'</p>'+'<ol class="rk-board">'+rows.map(function(r,n){return '<li class="rk-row'+(n===0?' is-top':'')+'"><b class="rk-n">'+(n+1)+'</b><span class="rk-name">'+esc(L.PLACES[r.k][0])+'</span><span class="rk-bar" aria-hidden="true"><i style="width:'+r.score+'%"></i></span><b class="rk-s">'+r.score+'<small>점</small></b></li>';}).join('')+'</ol></section>';   // 2026-12-06 한눈 순위판
 var seenWhy={};rows.forEach(function(r,n){var p=L.PLACES[r.k];out+='<section class="dp-embed dp rk-card'+(n===0?' is-top':'')+' dp-job"><div class="dp-jobrow">'+D.fig(H,'place:'+r.k,'place',p[0],'dp-thumb')+'<div class="dp-jobtxt"><small class="dp-rank rk-badge">'+(n+1)+'위</small><h4>'+esc(p[0])+'</h4><div class="dp-meter"><span>인연 열림 <b>'+r.score+'점</b></span>'+D.bar('',r.score,{cls:'dp-slim',color:'#D9869A',text:''})+'</div><p class="dp-tlb">'+esc(p[1])+'</p></div></div><p class="dp-pl">＋ '+esc(p[2])+'</p>'+(r.why.length?whyLine(r.why,seenWhy):'')+'</section>';});
 return out;}
/* ───── 앞으로 10년 시기 순위·그래프 ─────
   엔진이 세운마다 주는 값만 읽는다: 재물·인연은 evaluateDomainLuck 의 wealth/love 지수, 커리어는 엔진 운 점수(deep_seun 과 같은 환산).
   사건 예측이 아니라 "어느 해·달에 힘이 실리는가"의 상대 비교다. */
var UNIT_GO={'재물':'돈이','인연':'인연이','일':'일이'};
var KIND={wealth:{name:'재물 지수',color:'#E6B866',unit:'재물'},love:{name:'인연 지수',color:'#D9869A',unit:'인연'},career:{name:'일 흐름 지수',color:'#5FBF9A',unit:'일'}};
// 2026-12-05 엔진 요약 문장(…시기입니다)은 화면에서 해요체로(엔진 문자열은 다른 화면도 써서 그대로 둔다). 등급 문장과 반대되는 요약은 위에서 뺀다
function heyo(t){return String(t||'').replace(/시기입니다/g,'시기예요').replace(/아닙니다/g,'아니에요').replace(/흐름입니다/g,'흐름이에요').replace(/([가-힣])입니다/g,function(m,a){var c=a.charCodeAt(0)-0xAC00;return a+(c>=0&&c%28?'이에요':'예요');}).replace(/합니다/g,'해요');}
function rowsOf(H,kind,scope){var D=R.Deep,M=H.M,ch=H.ch,sd=H.sd,Y=sd.nowYear,list=[],lv=scope==='month'?'wolun':'seun';
 if(scope==='month'){var all=M.wolun(ch,Y).concat(M.wolun(ch,Y+1)),now=H.now||Date.now(),ci=0;all.forEach(function(x,i){if(x.startMs<=now)ci=i;});list=all.slice(ci,ci+12);}else list=M.seunRange(ch,Y,Y+9);
 return list.map(function(x,i){var v,why='',d=null;
  if(kind==='career'){v=D.pct10(D.scoreOf(x));why=(D.TG_DO[x.stemTG]||'새 흐름을 맞는')+' 시기';if(R.AgeFit&&R.AgeFit.odd(why,R.AgeFit.band(H.sd)))why='새 흐름을 맞는 시기';}
  else{try{d=M.evaluateDomainLuck(ch,x,lv);}catch(e){}var o=d&&d[kind];if(!o)return null;v=Math.max(0,Math.min(100,Math.round(o.score)));why=o.summary||o.band||'';try{var LGm=root.MantraLuckGrade,LTm=root.MantraLuckTheme;if(LGm&&LTm&&LTm.gradeLine){var gk=LGm.metric(kind,o.score).k,hk=LTm.gradeLine(kind,gk);if(hk)why=hk+((/무난|뚜렷한 쏠림이 없/.test(why)&&gk!=='ok')||!why||(gk==='good'&&/아닙니다|잠잠하지만|부담도 큰|변동 신호가 큰/.test(why))||(gk!=='good'&&/유리한 시기/.test(why))?'':' '+why);}}catch(e){}why=heyo(easySum(why));}
  var kd=new Date(x.startMs+9*3600e3),label=scope==='month'?((kd.getUTCMonth()+1)+'월 '+kd.getUTCDate()+'일~'):(x.year+'년');   // 2026-12-06 절기 이름(11월 · 입동) 대신 실제 날짜 — '12월인데 왜 11월?' 혼동 방지
 return {i:i,v:v,label:label,why:why,y:scope==='month'?kd.getUTCFullYear():x.year,m:scope==='month'?kd.getUTCMonth()+1:null,d:scope==='month'?kd.getUTCDate():null,gz:M.gzNameK(x)};}).filter(Boolean);}
// 서사 엔진(life-narrative.js)이 '좋은 해·달'을 고를 때 그래프·후킹과 같은 점수를 쓰게 한다. 높은 순.
function rank(M,ch,now,kind,scope){try{var H={M:M,ch:ch,now:now,sd:{nowYear:M.yearPillarAt(now).sajuYear}};return rowsOf(H,kind,scope).slice().sort(function(a,b){return b.v-a.v||a.i-b.i;});}catch(e){return null;}}
function timingRank(H,kind,scope){var D=R.Deep,K=KIND[kind];if(!D||!K||!H.M)return null;var rows=rowsOf(H,kind,scope);if(rows.length<3)return null;
 var top=rows.slice().sort(function(a,b){return b.v-a.v||a.i-b.i;}).slice(0,3),star=top.map(function(r){return r.i;}),uu=scope==='month'?'wolun':'seun',out='<section class="dp-embed dp u-unitbox u-'+uu+'"><div class="cap"><i class="u-chip u-'+uu+'">'+(uu==='wolun'?'1달 운':'1년 운')+'</i> '+esc(scope==='chart'?'앞으로 10년 '+K.unit+' 흐름':scope==='month'?'앞으로 12개월 중 '+UNIT_GO[K.unit]+' 잘 풀리는 달':'앞으로 10년 중 '+UNIT_GO[K.unit]+' 잘 풀리는 해')+'</div><p class="dp-lead2">'+esc(K.name+'는 어느 때가 더 잘 풀리는지 비교해 본 점수예요. 꼭 그 일이 생긴다는 뜻은 아니에요.'+(scope==='chart'?' 초록색 ★는 점수가 가장 높은 3개, 빨간 글자는 40점 아래로 덜 풀리는 때예요.':''))+'</p>';
 if(scope==='chart'){out+='<div class="dp-bars">'+rows.map(function(r){return D.bar((star.indexOf(r.i)>=0?'★'+(star.indexOf(r.i)+1)+'위 ':'')+r.label,r.v,{text:r.v+'점',color:star.indexOf(r.i)>=0?'#5cc98f':'',cls:star.indexOf(r.i)>=0?'td-star':r.v<40?'td-g-care':''});}).join('')+'</div>';
  // 2026-12-06 그래프 아래 한눈 요약: 힘이 실리는 해(초록 굵게)·약한 해(빨강 굵게)
  var lowR=rows.slice().sort(function(a,b){return a.v-b.v||a.i-b.i;}).filter(function(r){return r.v<45;}).slice(0,2);
  out+='<div class="ch-sum"><p class="ch-good"><span>잘 풀리는 때</span>'+top.map(function(r,n){return '<b>'+(n+1)+'위 '+esc(r.label)+'</b><small>'+r.v+'점</small>';}).join('')+'</p>'+(lowR.length?'<p class="ch-bad"><span>덜 풀리는 때</span>'+lowR.map(function(r){return '<b>'+esc(r.label)+'</b><small>'+r.v+'점</small>';}).join('')+'</p>':'')+'</div>';}
 // 2026-12-06 읽기 쉽게: 순위판(이름·막대·점수) + 해마다 한 줄. 같은 설명이 되풀이돼 2·3위 뒤가 비던 것을 '앞 순위와 같은 흐름' 한 줄로 채운다
 else{out+='<ol class="rk-board">'+top.map(function(r,n){return '<li class="rk-row'+(n===0?' is-top':'')+'"><b class="rk-n">'+(n+1)+'</b><span class="rk-name">'+esc(r.label)+(r.gz&&scope!=='month'?' <small>'+esc(r.gz)+'</small>':'')+'</span><span class="rk-bar" aria-hidden="true"><i style="width:'+Math.max(4,Math.min(100,r.v))+'%"></i></span><b class="rk-s">'+r.v+'<small>점</small></b></li>';}).join('')+'</ol><ul class="dp-ul rk-why">'+(function(){var said={},first=null;return top.map(function(r,n){var w=String(r.why||'').split(/(?<=[.!?])\s+/).filter(function(t){t=t.trim();if(!t||said[t])return false;said[t]=1;return true;}).join(' ');if(!w&&n>0)w=top[0].label+(function(c){c=String(c).replace(/[^가-힣]+$/,'');c=c.charCodeAt(c.length-1)-0xAC00;return c>=0&&c<11172&&c%28?'과':'와';})(top[0].label)+' 비슷하게 흘러가요.';return '<li><span class="rk-badge2">'+(n+1)+'위</span><b>'+esc(r.label)+'</b>'+(w?' — '+esc(w):'')+'</li>';}).join('');})()+'</ul>';}
 return out+'</section>';}
/* ───── 사주 값으로 점수를 매기는 순위·순서 블록 ─────
   문안은 reading-feature-data-*.js(MantraFeatureData). 특징키: b:신강약 · t:가장 큰 십성군 · l:가장 작은 십성군 · e:일간 오행 또는 천간 · g:성별.
   점수 = 40 + 맞는 특징의 가산점. 사건 예측이 아니라 "내 구조에서 어느 쪽이 더 두드러지거나 편한가"의 상대 순서다. */
var WHY_TG={비겁:'내 방식·주도성',식상:'표현·실행',재성:'돈·결과',관성:'약속·책임',인성:'배움·준비'},WHY_ST={갑목:'곧은 큰 나무',을목:'부드러운 풀',병화:'환한 해',정화:'따뜻한 촛불',무토:'묵직한 산',기토:'기름진 밭',경금:'단단한 쇠',신금:'반짝이는 보석',임수:'큰 물',계수:'맑은 빗물'};
// 2026-12-04: 명리 용어를 모르는 사람도 읽게 — 십성·일간 이름을 쉬운 말로(데이터는 그대로, 보여 줄 때만)
function whyPlain(t){return t.replace(/(비겁|식상|재성|관성|인성)\(([^)]+)\)(이|가|은|는)/g,function(m,k,x){return x+' 쪽 기운이';}).replace(/(비겁|식상|재성|관성|인성)(이|가|은|는)/g,function(m,k){return WHY_TG[k]+' 쪽 기운이';}).replace(/(비겁|식상|재성|관성|인성)\(([^)]+)\)/g,function(m,k,x){return x+' 쪽 기운';}).replace(/([갑을병정무기경신임계][목화토금수]) 일간이라/g,function(m,k){return (WHY_ST[k]||k)+' 같은 기운을 타고나';}).replace(/([목화토금수]\([^)]+\)) 일간이라/g,function(m,k){return k+' 기운을 타고나';}).replace(/일간/g,'타고난 기운').replace(/쪽 기운 기운/g,'쪽 기운').replace(/약속·책임 쪽 기운이 큰 사주라 약속과 책임을/g,'약속·책임 쪽 기운이 큰 사주라 이 둘을');}
function whySentence(t){t=whyPlain(String(t||'').trim().replace(/[.。]$/,''));if(!t)return '';t=t.replace(/(이)?(라서요|이어서요)$/,'이에요').replace(/되어서요$/,'돼요').replace(/서요$/,'요');return t+'.';}
// 순위 목록에서 같은 이유 문장이 줄마다 되풀이되지 않게, 한 목록 안에서 이미 쓴 문장은 뺀다(2026-12-04)
function whyLine(list,seen,lab){var x=(list||[]).map(whySentence).filter(function(t){if(!t)return false;if(seen){if(seen[t])return false;seen[t]=1;}return true;});return x.length?'<p class="dp-mi">'+esc(x.join(' '))+'</p>':'';}
function featuresOf(sd){var f={},st=sd.dayMaster||{};if(sd.strength&&sd.strength.band)f['b:'+sd.strength.band]=1;if(sd.dominantGroup)f['t:'+sd.dominantGroup]=1;if(sd.weakestGroup)f['l:'+sd.weakestGroup]=1;if(st.el)f['e:'+st.el]=1;if(st.stem)f['e:'+st.stem]=1;if(sd.gender)f['g:'+sd.gender]=1;
 // 2026-12-06 y:<필요한 오행> · k:<부담 오행> — 「업종 대장」(fate-blocks)과 같은 용신·기신 판정을 읽어, 순위가 맞는/힘든 업종과 엇갈리지 않게
 // s:<십성군> — 비율이 15% 미만인 작은 기운(가장 작은 하나만 보는 l: 보다 넓게). 예: 관성 11%인데 '평가 압박'이 1순위로 오르지 않게
 if(sd.groups)Object.keys(sd.groups).forEach(function(g){if((+sd.groups[g]||0)<15)f['s:'+g]=1;});
 try{var FB=R.FateBlocks;if(FB&&FB.base){var b=FB.base({sd:sd});if(b.yong)f['y:'+b.yong]=1;if(b.gi&&b.gi!==b.yong)f['k:'+b.gi]=1;if(b.hee&&b.hee!==b.yong)f['h:'+b.hee]=1;}}catch(e){}
 // 2026-12-06 tx:<가장 큰 십성군> — 그 기운이 기신·구신이면 표시. 직업 장(yongFirst)은 '많은 기운'보다 '오래 가는 기운'을 앞세운다(직업 추천 3판과 같은 원칙)
 if(sd.dominantGroup){var tel=(sd.groupEl||{})[sd.dominantGroup],rr=(sd.usefulElements||{}).roles||{};if(/기신|구신/.test(String(rr[tel]||'')))f['tx:'+sd.dominantGroup]=1;}
 return f;}
// 2026-12-05 순위 머리말은 순위 종류(label)에 맞게: 조심·반복·마찰 순위에 '나와 잘 맞는데'를 쓰지 않는다
var KEY_LEAD={'어울림':'점수가 높을수록 나와 잘 맞는데, ','따뜻함':'점수가 높을수록 나를 따뜻하게 해 주는 조건인데, ','가까움':'점수가 높을수록 내게 자연스러운 관계 방식인데, ','값어치':'점수가 높을수록 돈이 되기 쉬운 재능인데, ','남는 힘':'점수가 높을수록 곁에 오래 남기 쉬운 조건인데, ','맡기 쉬움':'점수가 높을수록 내가 맡기 쉬운 역할인데, ','기울기 쉬움':'점수가 높을수록 힘들 때 그쪽으로 기울기 쉬운데, ','조심 정도':'점수가 높을수록 더 조심할 곳인데, ','마찰 정도':'점수가 높을수록 마찰이 생기기 쉬운 곳인데, ','부딪힘 정도':'점수가 높을수록 마찰이 생기기 쉬운 곳인데, ','영향':'점수가 높을수록 발목을 크게 잡는 습관인데, ','반복 정도':'점수가 높을수록 되풀이하기 쉬운 실수인데, ','눈에 띄는 정도':'점수가 높을수록 남의 눈에 잘 띄는 면인데, ','드러나는 정도':'점수가 높을수록 사랑할 때 잘 드러나는 모습인데, '};
// 2026-12-06 같은 돈 버는 방식이 장마다 다른 점수로 보이지 않게(self_30 투자 64점 ↔ self_32 투자 8점): 항목에 m(DeepWealth.modes 키)이 있으면 그 점수를 그대로 쓴다.
// 50점 아래면 '잘 맞는 이유' 대신 그 방식의 조심할 점을 이유로 보인다.
function modeScores(sd){try{var W=R.DeepWealth;if(!W||!W.modes||!W.profile)return null;var o={};W.modes(W.profile(sd),sd).forEach(function(m){o[m.key]=m;});return o;}catch(e){return null;}}
// 2026-12-07 커리어 판정 단일 출처: 커리어 장의 분야·업종 순위는 직업 추천(/job-weapon.js)의 '일하는 방식'으로 보정한다(01장 직업 TOP 과 엇갈리지 않게)
function JWF(id,H,name){if(!/^timeline_career_/.test(id||''))return null;var J=root.MantraJobWeapon,WCo=R.WeaponChapters;if(WCo&&WCo.on===false)return null;if(!J||!J.nameFit||!H||!H.M||!H.ch)return null;try{return J.nameFit(H.M,H.ch,name);}catch(e){return null;}}
function rankBlock(id,H){var D=R.Deep,data=root.MantraFeatureData&&root.MantraFeatureData[id];if(!D||!data||!H.sd)return null;var f=featuresOf(H.sd),steps=data.mode==='steps',ms=data.items.some(function(it){return it.m;})?modeScores(H.sd):null,TX=function(w){return data.yongFirst&&w[0].slice(0,2)==='t:'&&f['tx:'+w[0].slice(2)]?Math.round(w[1]*0.35):w[1];},rows=data.items.map(function(it,i){var hit=(it.w||[]).map(function(w){if(f[w[0]])return [w[0],TX(w),w[2]];if(data.yongFirst&&w[0].slice(0,2)==='y:'&&f['h:'+w[0].slice(2)])return [w[0],Math.round(w[1]/2),({목:'나무',화:'불',토:'흙',금:'쇠',수:'물'}[w[0].slice(2)]||w[0].slice(2))+' 기운이 나를 도와줘서 오래 해도 덜 지쳐요'];return null;}).filter(Boolean),pts=hit.reduce(function(a,w){return a+w[1];},0)-(it.p||[]).reduce(function(a,q){return a+(f[q[0]]?q[1]:0);},0);hit.sort(function(a,b){return b[1]-a[1];});var pen=(it.p||[]).filter(function(q){return f[q[0]]&&q[1];}),allHit=hit.filter(function(w){return w[1]>0;});hit=hit.filter(function(w){return w[1]>0&&w[2];});var mo=ms&&it.m&&ms[it.m];if(mo)return {it:it,i:i,score:mo.v,why:mo.v>=50?hit.slice(0,2).map(function(w){return w[2];}):[],warn:mo.v>=50?'':mo.warn};var jf=JWF(id,H,it.n),why2=hit.slice(0,2).map(function(w){return w[2];});if(jf&&jf.adj){if(jf.adj>0){allHit=allHit.concat([['jw:'+jf.way,jf.adj,'일하는 방식 ‘'+jf.wayName+'’과 같은 쪽']]);why2=['나에게 맞는 일하는 방식이 ‘'+jf.wayName+'’이라서요'].concat(why2).slice(0,2);}else pen=pen.concat([['jw:'+jf.way,-jf.adj,'득이 안 되는 방식 ‘'+jf.wayName+'’ 쪽']]);pts+=jf.adj;}var sc=Math.max(35,Math.min(96,52+pts));if(jf&&jf.lock==='good')sc=Math.max(sc,60);if(jf&&jf.lock==='ok')sc=Math.max(sc,53);if(jf&&jf.lock==='bad')sc=Math.min(sc,51);return {it:it,i:i,score:sc,why:why2,calc:{plus:allHit,minus:pen,raw:52+pts}};}).sort(function(a,b){return steps?a.i-b.i:b.score-a.score||a.i-b.i;});
 // 점수 기준 한 줄: 장마다 그 목록의 실제 항목 이름을 넣어(장 사이 같은 문장 반복 금지 — report-repeat-sim) 52점 기본·최고 96점을 알려 준다
 var JO=function(w,a,b){var c=String(w).replace(/[^가-힣]+$/,'');c=c.charCodeAt(c.length-1)-0xAC00;return (c>=0&&c<11172&&c%28)?a:b;};   // 조사 받침 맞춤(2026-12-05 「뒤에서 받치는 참모」이 → 가)
 var topT=steps||!rows.length?[]:rows.filter(function(r){return r.score===rows[0].score;}),coTop=function(r){return topT.length>=2&&r.score===rows[0].score;},tie=steps?[]:rows.filter(function(r){return r.score===52&&!coTop(r);}).map(function(r){return '「'+r.it.n+'」';}),lab=String(data.label||'어울림'),key=steps||!rows.length?'':(KEY_LEAD[lab]||(/어울림/.test(lab)?KEY_LEAD['어울림']:'점수가 높을수록 '+lab+'이 큰 쪽인데, '))+(topT.length>=2?topT.map(function(r){return '「'+r.it.n+'」';}).join('·')+JO(topT[topT.length-1].it.n,'이','가')+' '+rows[0].score+'점으로 함께 가장 높아 공동 1위예요.':'「'+rows[0].it.n+'」'+JO(rows[0].it.n,'이','가')+' '+rows[0].score+'점으로 가장 높아요.');   // 2026-12-07 공동 1위·기본 점수 동점은 한 줄로
 // 2026-12-06 읽기 쉽게: 맨 위에 순위 전체를 한 판(이름·막대·점수)으로 먼저 보이고, 아래 카드는 '무엇인지 → 왜 나에게 → 해볼 일' 순서로 짧게.
 //   카드는 3위까지 펼치고 4위부터는 접는다(순서대로 보기(steps)는 모두 펼침).
 var lab0=esc(data.label||'어울림'),WARN=/조심|위험|마찰|부딪힘|영향|반복|기울기/.test(data.label||'')?' rk-warn':'',board=steps?'<ol class="rk-board rk-steps">'+rows.map(function(r,n){return '<li class="rk-row no-s'+(n===0?' is-top':'')+'"><b class="rk-n">'+(n+1)+'</b><span class="rk-name">'+esc(r.it.n)+'</span></li>';}).join('')+'</ol>':'<ol class="rk-board'+WARN+'" aria-label="'+lab0+' 순위">'+rows.map(function(r,n){return '<li class="rk-row has-b'+(n===0||coTop(r)?' is-top':'')+'"><b class="rk-n">'+(coTop(r)?1:n+1)+'</b><span class="rk-name">'+nameHtml(r.it.n)+'</span><span class="rk-bar" aria-hidden="true"><i style="width:'+Math.max(4,Math.min(100,r.score))+'%"></i></span><b class="rk-s">'+r.score+'<small>점</small></b>'+band(r.score)+'</li>';}).join('')+'</ol>';
 var howTo=steps&&!FORK&&!rows.some(function(r){return /^[0-9]+~[0-9]+년/.test(r.it.n);})?'<p class="rk-howto"><b>쓰는 법</b> '+esc(rows.length+'가지를 한꺼번에 하지 말고 「'+rows[0].it.n+'」부터 2주쯤 이어 가요. 몸에 붙으면 「'+(rows[1]?rows[1].it.n:rows[0].it.n)+'」를 더하는 식으로, 내 사주에서 가볍게 시작할 수 있는 것부터 놓았어요.')+'</p>':FORK&&steps?'<p class="rk-howto is-fork"><b>보는 법</b> '+esc('「'+rows[0].it.n+'」부터 차례로, 흐름이 갈리기 쉬운 순간이에요. 빨간 줄이 그 순간, 초록 줄이 그때 할 한 가지예요.')+'</p>':'',two=rows.some(function(r){return r.it.n.indexOf('↔')>0;}),out='<section class="dp-embed dp"><p class="lead">'+esc(data.lead)+'</p>'+(key?'<p class="dp-mi dp-key">'+esc(key)+'</p>':'')+(two?'<p class="rk-legend">항목마다 같은 성질의 두 얼굴이에요. <b class="rk-pos">왼쪽(초록)</b>은 사람들이 좋게 볼 때, <b class="rk-neg">오른쪽(빨강)</b>은 불편하게 볼 때 모습이에요. 점수가 높을수록 두 얼굴이 모두 잘 드러나요.</p>':'')+board+howTo+'</section>';
 // 2026-12-06 직장·사업 순위: '직장인이냐 사업가냐'로 끊지 않게 — 1위 구조에 맞춰 반대쪽을 원할 때 유리한 방식을 보충
 if(id==='timeline_career_03'&&rows.length){var org=/조직/.test(rows[0].it.n);out+='<div class="em-line is-good"><b>'+esc(org?'조직형이라도 사업을 하고 싶다면':'사업형이라도 꼭 회사를 나와야 하는 건 아니에요')+'</b>'+(org?'<ul class="em-ul"><li><b>법인으로 시작하기</b> — 역할·규칙·회계가 갖춰진 형태가 내 결과 맞아요. 대표 혼자 다 하는 구조보다 일을 나누는 체계를 먼저 세우세요.</li><li><b>소속과 병행하기</b> — 지금 자리를 지키면서 부업·프로젝트로 시장 반응을 먼저 확인한 뒤 옮기는 쪽이 안전해요.</li><li><b>전문성으로 계약하기</b> — 자격·기술을 앞세워 계약·위탁으로 일을 받는 1인 전문 사업이 조직의 장점을 가장 많이 남겨요.</li></ul>':'<ul class="em-ul"><li><b>사내에서 새 일 맡기</b> — 신규 사업·프로젝트 책임처럼 내 판단으로 움직이는 역할이 이 결을 살려요.</li><li><b>성과형 자리</b> — 고정 급여보다 성과에 따라 보상받는 자리도 사업가 결을 쓰는 방법이에요.</li><li><b>준비가 된 뒤 독립</b> — 고객·자금·함께할 사람이 갖춰졌을 때 나오면 시행착오가 줄어요.</li></ul>')+'</div>';}   // 2026-11-27 점수 기준 안내
 var seenWhy={},card=function(r,n){return '<section class="dp-embed dp dp-job rk-card'+(steps?' rk-step':WARN)+(n===0?' is-top':'')+'"><div class="rk-head"><small class="dp-rank rk-badge">'+(steps?'솔루션 '+(n+1):coTop(r)?'공동 1위':(n+1)+'위')+'</small><h4>'+nameHtml(r.it.n)+yrsOf(r.it.n)+'</h4>'+(steps&&!FORK&&!yrsOf(r.it.n)?'<span class="rk-when">'+(n===0?'이번 주부터':'앞의 '+n+'가지가 익으면 · 약 '+(n*2)+'주 뒤')+'</span>':'')+(steps?'':'<span class="rk-score">'+lab0+' <b>'+r.score+'점</b></span>')+'</div>'+(steps?(FORK?'<p class="rk-d rk-moment">':'<p class="rk-d rk-habit">'):'<p class="rk-d">')+esc(r.it.d)+'</p>'+(steps?'':lvLine(r))+whyOr(r,n)+(steps?'':calcLine(r))+(r.warn?'<p class="dp-mi">다만 '+esc(r.warn)+'</p>':'')+'<p class="dp-pl rk-do">'+esc(r.it.t)+'</p></section>';};
 // 2026-12-06 이유 줄이 비는 카드(같은 이유는 위에서 이미 말함·기본 점수)도 왜 이 순위인지 한 줄로 알려 준다
 var whyOr=function(r,n){var w=whyLine(r.why,seenWhy,steps?'왜 나에게 필요할까':'');if(w||r.warn||(!steps&&r.score===52&&tie.length<2&&!coTop(r)))return w;if(steps)return '<p class="dp-mi">'+esc('「'+r.it.n+'」'+JO(r.it.n,'은','는')+' '+(n===0?'가장 먼저, 가장 가볍게 시작할 수 있는 것이라 맨 앞에 두었어요. 거창한 것부터 잡으면 사흘 만에 접어요. 이것 하나만 몇 주 이어 가도 나머지가 훨씬 쉬워져요.':'앞의 '+n+'가지가 몸에 붙은 뒤에 더하면 효과가 커지는 순서라 '+(n+1)+'번째에 두었어요. 한꺼번에 하지 말고 하나씩 더해 가세요.'))+'</p>';var top=rows[0].score,gap=top-r.score,firstTie=rows.filter(function(x){return x.score===52&&!coTop(x);})[0],t=coTop(r)?(n===0?'「'+r.it.n+'」'+JO(r.it.n,'은','는')+' 다른 항목과 점수가 같아 공동 1위예요.':'「'+rows[0].it.n+'」'+JO(rows[0].it.n,'과','와')+' 같은 점수라 공동 1위예요.'):r.score===52?(tie.length>=2?(r===firstTie?'「'+r.it.n+'」'+JO(r.it.n,'은','는')+' 보통이에요. 해볼 일만 챙기면 충분해요.':null):'「'+r.it.n+'」'+JO(r.it.n,'은','는')+' 보통이에요. 특별히 잘 맞지도 안 맞지도 않으니 해볼 일만 챙기면 충분해요.'):r.score<52?(WARN?'나한테는 덜 나타나는 편이에요.':'나와 안 맞는 점이 있어서 순위가 낮아요. 함께할 땐 해볼 일을 먼저 챙기세요.'):(r.why&&r.why.length?'위 순위와 같은 이유로 잘 맞아요. ':'')+(gap>0?(WARN?'다만 1위보다 '+gap+'점 낮아, 한 단계 덜 챙겨도 돼요.':'다만 1위보다 '+gap+'점 낮아, 맞는 정도가 한 단계 덜해요.'):'1위와 같은 점수라 함께 봐도 좋아요.');if(t===null)return '';return '<p class="dp-mi">'+esc(t)+'</p>';};
 // 2026-12-06 점수가 무슨 뜻인지 카드마다 한 줄(52점 = 내 사주에서 보통). 조심형 순위는 '얼마나 먼저 챙길지', 어울림형은 '얼마나 맞는지'로
 // 2026-12-06 '1~2년'처럼 상대 기간인 단계는 실제 해(올해부터)를 옆에 적는다
 var Y0=(H.sd&&H.sd.nowYear)||new Date().getFullYear(),yrsOf=function(n){var m=/^(\d+)~(\d+)년/.exec(n||'');return m?' <small class="rk-yrs">'+(Y0+(+m[1])-1)+'~'+(Y0+(+m[2])-1)+'년</small>':'';};
 var lvLine=function(r){var v=r.score,w=!!WARN,t=v>=60?(w?'나한테 뚜렷하게 나타나요. 이것부터 막아야 해요.':'나와 잘 맞아요. 아끼지 말고 밀어붙이세요.'):v>52?(w?'평소엔 괜찮다가 피곤하거나 급할 때 불쑥 튀어나와요.':'꽤 잘 맞아요. 조건만 갖춰지면 확실히 도움이 돼요.'):v===52?'보통이에요. 타고난 것보다 어떻게 쓰느냐에 달렸어요.':(w?'나한테는 덜한 편이라 크게 신경 쓰지 않아도 돼요.':'솔직히 덜 맞아요. 굳이 할 거라면 해볼 일부터 챙기세요.');if(v===52&&tie.length>=2&&!coTop(r))return '';   /* 2026-12-07 점수는 카드 머리(rk-score)에 이미 있어 다시 쓰지 않고, 기본 점수 동점은 맨 위 한 줄이 설명 */
  return '<p class="rk-lv'+(w?' is-warn':v>=60?' is-good':'')+'">'+esc('「'+r.it.n+'」'+JO(r.it.n,'은','는')+' '+t)+'</p>';};
 // 2026-12-06 보충 설명: 점수가 어떻게 나왔는지(기본 52점 + 내 사주 조건별 더하기·빼기)를 카드마다 한 줄로
 var EL={갑:'갑목',을:'을목',병:'병화',정:'정화',무:'무토',기:'기토',경:'경금',신:'신금',임:'임수',계:'계수'},EW={목:'나무',화:'불',토:'흙',금:'쇠',수:'물'},shortWhy=function(w){var k=String(w[0]),v=k.slice(2);if(/^e:/.test(k))return '태어난 날 기운 · '+(EL[v]||(EW[v]?EW[v]+'('+v+')':v));if(/^y:/.test(k)&&EW[v])return '가장 필요한 '+EW[v]+' 기운';if(/^h:/.test(k)&&EW[v])return EW[v]+' 기운이 거들어 줌';if(/^jw:/.test(k))return String(w[2]||'');   /* 2026-12-07 '+10 내 사주에'·'+8 흙 타고난 나'처럼 잘리던 칩 이름 */var t=String(w[2]||''),m=/^(.+?)(이라|라|이어서|여서) /.exec(t);return m?m[1]:t.split(' ').slice(0,2).join(' ')||String(w[0]).replace(/^[a-z]+:/,'');};
 var calcLine=function(r){var c=r.calc;if(!c)return '';if(!c.plus.length&&!c.minus.length)return '';return '<div class="rk-calc"><b class="rk-k">점수 계산</b><span class="rk-c0">기본 52</span> '+c.plus.map(function(w){return '<span class="rk-cp">+'+w[1]+' '+esc(shortWhy(w))+'</span>';}).join(' ')+(c.plus.length&&c.minus.length?' ':'')+c.minus.map(function(q){return '<span class="rk-cm">−'+q[1]+' '+esc(q[2]?shortWhy(q):'덜 맞는 조건')+'</span>';}).join(' ')+' <span class="rk-c0">= '+r.score+'점'+(c.raw!==r.score?' (최고·최저 범위에 맞춤)':'')+'</span></div>';};   // 2026-12-06 칩 묶음은 문장이 아니라 div(조건 없는 행은 lvLine 이 52점 뜻을 말하므로 빼서 장마다 같은 줄 반복을 없앰)
 function nameHtml(n){var k=String(n).indexOf('↔');if(k<1)return esc(n);return '<span class="rk-pos">'+esc(String(n).slice(0,k).trim())+'</span> ↔ <span class="rk-neg">'+esc(String(n).slice(k+1).trim())+'</span>';};
 var FORK=/갈림길/.test(data.title||'');
 function band(v){var w=!!WARN,k=v>=60?'hi':v>52?'up':v===52?'mid':'lo',t={hi:w?'먼저 챙길 것':'잘 맞음',up:w?'챙길 것':'꽤 맞음',mid:'보통',lo:w?'가벼움':'덜 맞음'}[k];return '<span class="rk-band is-'+k+(w?' is-w':'')+'">'+t+'</span>';}
 var OPEN=steps?rows.length:3;rows.slice(0,OPEN).forEach(function(r,n){out+=card(r,n);});
 if(rows.length>OPEN)out+='<details class="rk-more"><summary>'+(OPEN+1)+'위부터 '+rows.length+'위까지 설명 더 보기</summary>'+rows.slice(OPEN).map(function(r,k){return card(r,OPEN+k);}).join('')+'</details>';
 return out;}
/* 말년: 50세 이후 대운을 나이대별로 보여 준다(엔진이 계산한 대운 계절·십성만 읽는다). */
function lateLuck(H){var D=R.Deep,dw=((H.sd&&H.sd.daewoon)||[]).filter(function(x){return x.startAge>=50&&x.startAge<=75;}).slice(0,4);if(!D||!dw.length)return null;
 return '<section class="dp-embed dp"><div class="cap">'+esc('50대 이후 대운 · 나이대별 흐름')+'</div><p class="dp-lead2">'+esc('나이 들어서의 삶도 10년마다 분위기가 달라져요. 50대부터 나이대별로 어떤 때인지 적었어요. 건강이나 수명을 말하는 표는 아니에요.')+'</p><ul class="dp-ul">'+dw.map(function(x){return '<li><b>'+esc(D.ageSpan(x.startAge,x.startAge+9))+'</b> — '+esc((D.TG_DO[x.stemTG]||'새 흐름을 맞는')+' 시기예요.')+(D.SEA_MOOD[x.season]?esc(' 이 10년은 '+D.SEA_MOOD[x.season]+' 때예요. '+(LATE_HINT[x.season]||'흐름에 맞춰 속도를 고르세요.')):'')+'</li>';}).join('')+'</ul></section>';}
// 2026-12-06 '터뜨리는 시기 · 조용히 쌓아 두는 쪽'처럼 두 말이 반대로 들리지 않게, 바탕 흐름은 속도·무게를 알려 주는 말로 잇는다
var LATE_HINT={opportunity:'새로 시작하는 일이 잘 풀려요.',expansion:'활동 폭을 넓히기 좋아요.',harvest:'그동안 쌓은 것을 거두기 좋아요.',accumulation:'드러내는 일도 서두르지 않고 차근차근 하는 게 맞아요.',transition:'하는 일이나 사는 곳이 바뀌기 쉬워요.',defense:'새로 벌이지 말고 있는 걸 지키세요.'};
/* ───── 타고난 강점 분야 ─────
   원국의 십성 비율(엔진 weights.tgPct = sd.tenGods)에서 가장 큰 두 십성과 월지 십성(사회에서 쓰는 자리)을 읽어, 어떤 분야에서 강점이 드러나기 쉬운지 풀어 준다. 점수를 새로 만들지 않는다. */
var TALENT={
 비견:['내 영역을 직접 꾸리는 일','스스로 정한 기준대로 끝까지 밀고 가는 힘','1인 사업·프리랜서','운동·코칭','전문 기술 자영업'],
 겁재:['경쟁과 협업 속에서 성과를 내는 일','사람을 모으고 승부처에서 버티는 힘','영업·세일즈','공동 창업·팀 프로젝트','스포츠·현장 리더'],
 식신:['한 가지 기술을 꾸준히 다듬는 일','익숙한 것을 깊게 파서 품질로 보여 주는 힘','요리·제조·공예','교육·콘텐츠 연재','기술 전문직'],
 상관:['말과 표현으로 바꾸고 고치는 일','남이 못 본 문제를 짚고 더 나은 방법을 내놓는 힘','기획·마케팅','방송·작가·강연','컨설팅·변론'],
 편재:['사람과 기회를 넓게 굴리는 일','흐름을 빨리 읽고 판을 키우는 힘','영업·유통·무역','사업 개발·투자','이벤트·중개'],
 정재:['숫자와 살림을 꼼꼼히 관리하는 일','들어오고 나가는 것을 정확히 맞추는 힘','재무·회계','구매·운영 관리','안정적인 장사·관리직'],
 편관:['급한 문제를 맡아 해결하는 일','압박 속에서도 결단하고 책임지는 힘','군경·보안·응급','현장 관리·문제 해결','감사·위기 대응'],
 정관:['조직과 규칙 안에서 신뢰를 쌓는 일','맡은 역할을 지키며 차근차근 올라가는 힘','공공기관·대기업','법무·인사·행정','관리직·품질 관리'],
 편인:['남다른 관점과 전문 지식을 쓰는 일','깊이 파고들어 나만의 해석을 만드는 힘','연구·IT·데이터','심리·상담','디자인·특수 기술'],
 정인:['배우고 가르치며 자격으로 인정받는 일','배운 것을 정리해 믿을 만한 답을 내는 힘','교육·학술','자격 전문직(의료·법·회계)','문서·출판·인증']
};
// 태어난 달(월지 정기)의 성향은 평소의 '기본값'. 가장 많은 두 성향과 달라도 따로 알려 준다(2026-12-30)
var MONTH_SELF={
 비견:'직함이나 서열에 크게 눌리지 않고, 내가 납득한 대로 솔직하게 움직이려는 쪽이에요. 속마음을 속여 가며 맞추는 일은 오래 못 해요.',
 겁재:'겨룰 상대나 넘어야 할 기록이 있으면 눈빛이 달라져요. 앞서고 싶은 마음이 큰 힘이 되지만, 지기 싫어서 판을 키우고 있지는 않은지 한 번씩 살펴 주세요.',
 식신:'급하게 몰아붙이기보다 흐름을 타며 내 속도로 가는 게 편해요. 여유가 있을 때 솜씨가 가장 잘 나와요. 느긋해지기 쉬우니 끝낼 날만은 정해 두세요.',
 상관:'앞뒤가 안 맞는 일은 그냥 못 넘기고 바꾸자고 말하는 쪽이에요. 감정의 폭이 커서 신날 때와 실망할 때의 차이도 큰 편이에요. 지적할 때 다른 방법 하나를 같이 내놓으면 말에 힘이 실려요.',
 편재:'안 해 본 것을 시험해 보고 기회를 넓게 찾아다닐 때 살아나요. 대신 돈이 잘 풀릴 때 시험도 같이 와요. 쉽게 들어온 돈을 전부 내 실력으로 여기거나, "이번은 달라" 하며 판을 키우느라 서류 확인을 건너뛰지 않게 조심하세요.',
 정재:'미리 준비해 두고 앞이 내다보이는 길을 편하게 느껴요. 차분히 쌓는 데 강하지만, 확실해질 때까지 기다리다 때를 넘기지 않게 작게 먼저 해 보세요.',
 정관:'규칙과 맡은 역할이 분명한 틀 안에서 믿음을 쌓으며 성과를 내는 쪽이에요. 기준이 자꾸 바뀌면 남들보다 더 지쳐요.',
 편관:'어려운 일을 만나면 피하기보다 "이걸 넘으면 내가 는다"고 여기는 쪽이에요. 지기 싫은 마음과 버티는 힘이 큰 만큼, 쉬는 날도 일정에 넣어 두세요.',
 편인:'관심의 폭은 넓지 않아도, 한번 꽂히면 아주 깊게 파요. 남과 다른 내 방식과 내 세계가 중요한 사람이에요. 혼자 쌓은 것을 밖에 내놓는 날을 정해 두면 좋아요.',
 정인:'배우고 인정받을 때 힘이 나요. 자격이나 기록, 평판처럼 오래 남는 것을 쌓아 가는 쪽이에요. 준비가 다 끝나야 움직이려는 버릇만 조심하면 돼요.'
};
// 가장 많은 오행이 특히 많을 때: 손에 익은 방식과 오래 못 견디는 환경
var EL_WORK={
 목:['나무','새로 키우고 가르치는 일','왜 하는지 이해되지 않은 채 시키는 대로만 해야 하는 자리'],
 화:['불','마음과 감각을 밖으로 보여 주는 일','하고 싶은 말과 떠오른 생각을 꺼내지 못하는 자리'],
 토:['흙','전체를 보며 사람과 일을 맞춰 가는 일','기준과 앞날이 자꾸 바뀌어 짐작이 안 되는 자리'],
 금:['쇠','따지고 분석해서 기준을 세우는 일','이유 없이 같은 일을 두 번 하게 만드는 자리'],
 수:['물','눈에 안 보이는 것까지 깊이 생각하는 일','겉도는 말만 오가고 깊이 파고들 수 없는 자리']
};
function elWorkLine(sd){var k=sd&&sd.dominantEl,x=EL_WORK[k];if(!x||!(sd.fiveElements&&+sd.fiveElements[k]>=30))return '';
 return '<p class="em-line">'+esc('사주에 '+x[0]+' 기운이 특히 많아요. 그래서 '+x[1]+'은 크게 애쓰지 않아도 손에 익는 편이에요. 일을 고를 때는 "뭘 할까"보다 "뭘 오래 못 견디는지"를 먼저 걸러 보세요. 당신에게는 '+x[2]+'가 그런 곳일 수 있어요.')+'</p>';}
// 돈의 순서: 체력·실력 → 결과물 → 돈의 길 → 규칙. 신약이면 첫 칸, 아니면 눈에 띄게 옅은 칸만 짚는다
function moneyStepLine(sd){var g=sd&&sd.groups||{},band=sd&&sd.strength&&sd.strength.band,at='';
 if(band==='신약')at='당신은 첫 번째, 버틸 체력과 곁의 도움부터 채우는 게 먼저예요.';
 else{var low=[['식상','두 번째, 팔 수 있는 결과물을 만드는 칸'],['재성','세 번째, 돈이 드나드는 길을 트는 칸'],['관성','네 번째, 규칙을 세우는 칸']].filter(function(a){return g[a[0]]!=null&&+g[a[0]]<10;}).sort(function(a,b){return g[a[0]]-g[b[0]];})[0];
  if(low)at='당신이 건너뛰기 쉬운 곳은 '+low[1]+'이에요. 여기를 먼저 챙기세요.';}
 return '<p class="em-line">'+esc('타고나길 망하는 사주가 있는 게 아니에요. 준비할 때 크게 벌여서 탈이 나는 경우가 많아요. 돈을 키우는 순서는 버틸 체력과 실력, 팔 수 있는 결과물, 돈이 드나드는 길, 내가 없어도 돌아가는 규칙이에요.'+(at?' '+at:''))+'</p>';}
var TG_KEYS=['비견','겁재','식신','상관','편재','정재','편관','정관','편인','정인'];
// 2026-12-07 고객 화면의 세부 성향 이름은 쉬운 말로(plain-terms.js 와 같은 이름). 십성 이름은 근거 접기에만
var TG_PLAIN={비견:'자립심',겁재:'승부욕',식신:'꾸준함',상관:'표현력',편재:'통 큰 돈 감각',정재:'꼼꼼한 돈 감각',편관:'압박을 견디는 끈기',정관:'책임감',편인:'남다른 직감',정인:'배우는 능력'};
function ig(w){var c=String(w).charCodeAt(String(w).length-1)-0xAC00;return w+(c>=0&&c%28?'이':'가');}
// 오행별 실전 전략 블록(2026-11-20): 엔진 통합 용신 역할을 수익·일 전략으로 옮긴 것(element-strategy.js). 순위·점수와 무관한 해석.
// 재물 장 = 핵심 방향의 수익화 예·확장·주의, 커리어 장 = 강점을 쓰는 방식·확장·지금 대운의 일 전략. 서사 문단(plainNote)과 같은 문장을 쓰지 않는다.
// 용신·희신에서 이어지는 흐름(2026-12-31): 힘 → 일하는 짜임 → 살아나는 때 → 돈 되는 길. 명리 용어 없이
function elChain(ES,H,lens){var r=null;try{r=ES.chain&&ES.chain(H.M,H.ch);}catch(e){}if(!r)return '';
 return r.list.map(function(p,i){var t=(i?'두 번째로 나를 돕는 힘':'가장 나를 돕는 힘')+' · '+p.skill;
  var line=function(k,v){return v?'<p class="em-line"><b>'+esc(k)+'</b>'+esc(v)+'</p>':'';};
  return '<div class="dp-talent"><h4>'+esc(t)+'</h4>'+(lens==='career'?line('일하는 짜임',p.act+'.'):'')+line('돈이 되는 길',p.money+'.')+(lens==='wealth'?line('새는 자리',p.leak+'.'):'')+line('살아나는 때',p.when)+'</div>';}).join('');}
function esBlock(H,lens){var ES=root.MantraElementStrategy;if(!ES||!H||!H.M||!H.ch)return null;var n;try{n=ES.natal(H.M,H.ch);}catch(e){return null;}if(!n||!n.core)return null;
 var nm=R.Deep&&R.Deep.who?R.Deep.who(H):'내',c=n.core,x=n.expand[0],chips=function(a){return '<div class="dp-tags">'+a.map(function(t){return '<span class="dp-chip">'+esc(t)+'</span>';}).join('')+'</div>';};
 var out='<section class="dp-embed dp dp-es"><div class="cap">'+esc(lens==='career'?'일이 잘 풀리는 방식':'나에게 맞는 돈 버는 방향')+'</div>';
 if(lens==='career'){
  out+='<p class="lead">'+esc(c.combo)+'</p>';
  if(x)out+='<div class="dp-talent em-good"><h4>'+esc('넓혀 갈 방향 · '+x.elName+' '+x.type)+'</h4><p>'+esc(ES.ELS[x.el].jobUse+'으로 넓혀 가면, 핵심 강점이 닿는 일이 많아져요.')+'</p></div>';
  try{var du=H.M.daeunAt(H.ch,Date.now()),lk=du&&ES.luck(H.M,H.ch,du,'daeun','career');if(lk&&lk.actions[0])out+='<p class="em-line is-good"><b>지금 10년 운에서 할 일</b>'+esc(String(lk.actions[0]).replace(/^긴 흐름에서는\s*/,''))+'</p>';}catch(e){}
  out+=elChain(ES,H,'career');
  out+=elWorkLine(H.sd);
  var cz=n.caution[1]||null;if(cz)out+='<p class="em-line is-warn"><b>'+esc('조심할 일하는 방식 · '+cz.elName)+'</b>'+esc(cz.text)+'</p>';
 }else{
  out+='<p class="lead">'+esc(nm+'에게 힘이 되는 건 '+c.elName+' 기운, '+c.type+'이에요. 돈 버는 일로 바꾸면 이런 것들이에요.')+'</p>'+chips(c.modes);
  if(x)out+='<div class="dp-talent em-good"><h4>'+esc('넓혀 갈 방향 · '+x.elName+' '+x.type)+'</h4><p>'+esc(x.text)+'</p>'+chips(x.modes)+'</div>';
  var cw=n.caution[0];if(cw)out+='<p class="em-line is-warn"><b>'+esc('조심할 돈 버는 방식 · '+cw.elName)+'</b>'+esc(cw.text)+'</p>';
  out+=elChain(ES,H,'wealth');
  out+=moneyStepLine(H.sd);
 }
 return out+'<p class="dp-mi">'+esc('방향을 잡는 참고예요. 꼭 이 일을 해야 한다는 뜻은 아니에요.')+'</p></section>';}
// 2026-12-06 열 가지 세부 성향 값(일간 뺀 분모)이 다섯 묶음 값(예: 책임을 지는 힘 42%)과 다른 숫자로 보여 헷갈리지 않게, 세부라는 것과 그 묶음 값을 함께 밝힌다
var TG_GRP_OF={비견:'비겁',겁재:'비겁',식신:'식상',상관:'식상',편재:'재성',정재:'재성',편관:'관성',정관:'관성',편인:'인성',정인:'인성'};
// 화면 값은 deep-wealth 와 같게 묶음 값 안에서 나눈 값(세부 합이 묶음보다 커지지 않게). 순서는 원값 그대로
function tgShow(sd,k){var tg=sd.tenGods||{},g=TG_GRP_OF[k],gv=+((sd.groups||{})[g]),raw=0;Object.keys(TG_GRP_OF).forEach(function(t){if(TG_GRP_OF[t]===g)raw+=+tg[t]||0;});return isFinite(gv)&&raw>0?(+tg[k]||0)*gv/raw:(+tg[k]||0);}
function grpNote(top,sd){var g=sd&&sd.groups||{},seen={},a=[];top.forEach(function(r){var k=TG_GRP_OF[r.k];if(!k||seen[k]||!(+g[k]>0))return;seen[k]=1;a.push(WHY_TG[k]+' 묶음 전체로는 '+Math.round(+g[k])+'%');});return a.length?'세부 성향을 묶어서 보면 '+a.join(', ')+'예요(다른 장의 다섯 묶음 비율이 이 값이에요). ':'';}
function talentBlock(H){var sd=H&&H.sd,tg=sd&&sd.tenGods;if(!tg)return null;
 var rows=TG_KEYS.map(function(k,i){return {k:k,i:i,v:+tg[k]||0,s:tgShow(sd,k)};}).filter(function(r){return r.v>0;}).sort(function(a,b){return b.v-a.v||a.i-b.i;});if(!rows.length)return null;
 var top=rows.slice(0,2),mon=sd.pillars&&sd.pillars.month&&sd.pillars.month.branchTG,band=sd.strength&&sd.strength.band,nm=R.Deep&&R.Deep.who?R.Deep.who(H):'내';
 var out='<section class="dp-embed dp dp-talents"><div class="cap">'+esc('타고난 강점 · 어떤 분야에서 드러날까')+'</div><p class="lead">'+esc(nm+'에게 제일 두드러지는 건 ')+'<b>'+esc(top.map(function(r){return TG_PLAIN[r.k]||r.k;}).join(' · '))+'</b>'+esc('이에요. 많이 가진 성향은 애쓰지 않아도 손에 익어요. 남들이 힘들게 배우는 걸 당신은 그냥 하고 있다면, 거기가 강점이에요.')+'</p>';
 top.forEach(function(r,n){var t=TALENT[r.k];out+='<div class="dp-talent"><h4>'+(n+1)+'. '+esc(t[0])+' <small>'+esc('세부 성향 '+(TG_PLAIN[r.k]||r.k))+'</small></h4><p>'+esc(t[1]+'을 타고났어요.'+(n?'':' 이런 분야에서는 남들이 몇 년 걸릴 일을 훨씬 빨리 익혀요.'))+'</p><div class="dp-tags">'+t.slice(2).map(function(x){return '<span class="dp-chip">'+esc(x)+'</span>';}).join('')+'</div></div>';});
 if(mon&&MONTH_SELF[mon])out+='<p class="dp-pl">'+esc('태어난 달에 자리한 성향은 평소의 기본값처럼 자주 나와요. '+nm+'은 '+MONTH_SELF[mon])+'</p>';
 if(mon&&TALENT[mon])out+='<p class="dp-pl">＋ '+esc(top.some(function(r){return r.k===mon;})?'이 강점은 일터에서 특히 잘 보여요.':'일터에서는 '+TALENT[mon][1]+'도 함께 쓰게 돼요. '+TALENT[mon].slice(2,4).join(', ')+' 같은 쪽이에요.')+'</p>';
 if(band)out+='<p class="dp-mi">'+esc(band==='신강'?'이 강점은 혼자 밀고 나가도 잘 버텨요. 그 대신 "내 방식이 맞다"가 입버릇이 되면, 같이 일하던 사람이 하나둘 빠져나가요.':band==='신약'?'이 강점은 도와주는 회사나 스승, 동료가 있을 때 제대로 터져요. 혼자 증명하려고 버티면 재능보다 체력이 먼저 바닥나요.':'이 강점은 혼자서도, 조직 안에서도 쓸 수 있어요. 어디서든 되는 만큼 이것저것 걸치다 흐려지기 쉬우니, 지금 환경에서 제일 자주 쓰이는 쪽 하나만 골라 키우세요.')+'</p>';
 return out+'</section>';}
/* ───── 건강·사고수 달력 ─────
   원국의 약한 오행·넘치는 오행(sd.weakestEl·dominantEl)을 몸의 부위로, 세운·월운의 십성과 원국과의 충·형(엔진 luckRelations)을 사고·사기 신호로 읽는다.
   전통 오행-장부 대응과 십성 의미를 생활 언어로 옮긴 해석이다. 점수를 새로 계산하지 않고 엔진이 준 십성·관계만 센다. */
var HB_STEM={갑:'목',을:'목',병:'화',정:'화',무:'토',기:'토',경:'금',신:'금',임:'수',계:'수'},HB_BR={자:'수',축:'토',인:'목',묘:'목',진:'토',사:'화',오:'화',미:'토',신:'금',유:'금',술:'토',해:'수'};
var HB_KE={목:'토',화:'금',토:'수',금:'목',수:'화'};
var HB_ORG={목:'간·쓸개·눈·근육·힘줄',화:'심장·혈압·혈관',토:'위장·소화기·비장',금:'폐·기관지·대장·피부',수:'신장·방광·허리·생식기'};
var HB_CARE={목:'눈을 혹사하지 말고, 근육·관절에 무리가 가는 운동은 강도를 낮추세요.',화:'혈압을 재 두고, 과로와 과음은 이때만큼은 끊으세요.',토:'폭식·야식을 끊고, 미뤄 둔 위 내시경을 받아 두세요.',금:'담배를 끊고, 기침이 2주 넘게 가면 바로 검사받으세요.',수:'허리를 아끼고 물을 자주 마시세요. 건강검진에서 신장 수치를 꼭 확인하세요.'};
var HB_POS={year:'태어난 해',month:'태어난 달',day:'태어난 날',hour:'태어난 시간'};
// seen: 같은 목록 안에서 같은 신호가 다시 나오면 다른 부위·다른 문장으로 쓴다(해마다 같은 문장 반복 방지).
function hbSignals(p,sd,seen){
 seen=seen||{};var nth=function(k){seen[k]=(seen[k]||0)+1;return seen[k]-1;};
 var gz=String(p.ganzhi||''),se=HB_STEM[gz.charAt(0)],be=HB_BR[gz.charAt(1)],weak=sd.weakestEl,strong=sd.dominantEl,out={body:null,accident:null,fraud:null,score:0};
 var els=[se,be].filter(Boolean);
 var press=els.filter(function(e){return HB_KE[e]===weak;})[0];
 if(weak&&press){var bn=nth('bw'),parts=HB_ORG[weak].split('·'),fo=parts[bn%parts.length];out.body={el:weak,w:2,text:bn?[(bn===1?jhb(press)+' 기운이 다시 '+hbj(({목:'나무',화:'불',토:'흙',금:'쇠',수:'물'}[weak]||weak),'을','를')+' 눌러요. ':'')+'이번에는 '+fo+' 쪽이 먼저 피로를 느끼기 쉬워요. 무리했다 싶으면 그날 바로 쉬세요.',fo+' 쪽이 약해지는 때예요. 미뤄 둔 검진이 있다면 이때 받으세요.',hbj(fo,'이','가')+' 피로를 먼저 드러내요. 이 시기엔 일정을 한 칸 비워 두세요.',hbj(fo,'을','를')+' 아끼는 쪽으로 하루를 짜 보세요. 쉬는 시간을 먼저 정해 두는 게 좋아요.','이때는 '+fo+' 쪽 작은 불편도 그냥 넘기지 마세요. 병원에 한 번 들르는 게 가장 빨라요.',fo+' 쪽 부담이 쌓이는 때예요. 늦게 자는 날부터 줄여 보세요.'][(bn-1)%6]:jhb(press)+' 기운이 강해져 원래 약한 '+({목:'나무',화:'불',토:'흙',금:'쇠',수:'물'}[weak]||weak)+' 기운('+HB_ORG[weak]+') 쪽을 누르는 때예요. '+fo+' 쪽이 먼저 피로를 느끼기 쉬워요. '+HB_CARE[weak]};}
 else if(strong&&els.indexOf(strong)>=0){var sn=nth('bs');out.body={el:strong,w:1,text:sn?(sn===1?'넘치는 '+strong+' 기운이 또 쌓여요. ':'')+HB_ORG[strong].split('·')[sn%HB_ORG[strong].split('·').length]+' 쪽 검사를 이때 받아 두세요.':'원래 넘치는 '+strong+' 기운이 더 쌓이는 때라 '+hbj(HB_ORG[strong],'이','가')+' 과열되기 쉬워요. '+HB_CARE[strong]};}
 var rel=p.relations||[],hit=function(type){return rel.filter(function(r){return r&&r.type===type&&Array.isArray(r.members)&&r.members.indexOf('luck')>=0;}).map(function(r){return r.members.filter(function(k){return HB_POS[k];})[0];}).filter(Boolean);};
 var ch=hit('충'),hy=hit('형');
 var an=(ch.length||p.stemTG==='편관'||p.branchTG==='편관'||hy.length)?nth('acc'):0;
 if(an&&(ch.length||p.stemTG==='편관'||p.branchTG==='편관'))out.accident={w:ch.indexOf('day')>=0?3:2,text:ch.length?['또 한 번 사주를 흔드는 글자가 들어와요. 이동이 잦아지니 차량 점검과 보험을 미리 챙기고, 낯선 길 운전은 피하세요.','흔드는 글자가 다시 걸리는 때예요. 계단·욕실·빙판처럼 미끄러운 곳에서 넘어지기 쉬워요.','흔드는 글자가 또 들어와요. 급하게 서두르다 다치는 때라 약속 시간을 넉넉히 잡으세요.','사주를 흔드는 글자가 한 번 더 와요. 무거운 짐을 들거나 높은 곳에 오를 일은 미루세요.','흔드는 글자가 또 들어오는 때예요. 자전거·킥보드처럼 몸이 드러나는 탈것은 이때만큼은 조심하세요.','흔드는 기운이 다시 걸려요. 피곤한 날의 장거리 운전은 다음 날로 미루세요.'][(an-1)%6]:['다시 몸을 몰아붙이는 기운이 들어와요. 이때 다치는 건 대부분 피곤할 때예요. 수면 시간부터 지키세요.','몸을 다그치는 기운이 또 들어와 몸이 혹사당해요. 무거운 짐·높은 곳 작업은 남에게 맡기세요.','일과 책임의 압박이 다시 와요. 화가 난 상태로 운전하거나 운동하지 마세요.','몸을 다그치는 기운이 한 번 더 들어와요. 운동은 기록을 세우기보다 다치지 않는 강도로 하세요.','몸을 몰아붙이는 기운이 또 와요. 밤샘 뒤에는 운전대 대신 대중교통을 타세요.','일과 책임의 압박이 이어지는 때예요. 일이 몰려도 쉬는 날 하루는 꼭 지키세요.'][(an-1)%6]};
 else if(ch.indexOf('day')>=0)out.accident={w:3,text:'들어오는 운이 태어난 날의 글자를 정면으로 흔들어요. 몸을 다치기 쉬운 때라 교통사고·낙상을 조심하고, 고를 수 있다면 수술·시술 날짜는 이때를 피하세요.'};
 else if(ch.length)out.accident={w:2,text:'들어오는 운이 '+HB_POS[ch[0]]+'의 글자를 흔들어요. 이사·이동·출장이 늘고 그 길에서 사고가 나기 쉬워요. 운전은 평소보다 천천히, 장거리는 쉬어 가며 하세요.'};
 else if(p.stemTG==='편관'||p.branchTG==='편관')out.accident={w:2,text:'몸과 마음을 몰아붙이는 기운이 들어와요. 무리한 운동·위험한 작업·밤샘 운전에서 다치기 쉬워요. 피곤한 날은 운전대를 잡지 마세요.'};
 else if(hy.length)out.accident={w:1,text:'사주와 어긋나는 글자가 걸려 몸 상태와 계약 문제에 신경 쓸 일이 생기기 쉬운 때예요. 계약서와 몸 상태 둘 다 미리 점검하세요.'};
 var fn=(p.stemTG==='겁재'||p.branchTG==='겁재'||p.stemTG==='비견'||p.branchTG==='비견')?nth('fr'):0;
 if(fn&&(p.stemTG==='겁재'||p.branchTG==='겁재'))out.fraud={w:2,text:['돈이 새기 쉬운 기운이 또 들어와요. 이번엔 지인·가족을 통한 돈 부탁이 많아져요. 거절하는 게 관계를 지키는 길이에요.','돈이 새기 쉬운 기운이 다시 들어와 "확실한 정보"라는 말에 흔들리기 쉬워요. 남이 권하는 투자는 하루 자고 결정하세요.','돈이 새는 때가 또 와요. 중고거래·온라인 결제는 직접 확인한 곳에서만 하세요.','돈이 새기 쉬운 기운이 한 번 더 들어와요. 급하게 돈을 보내 달라는 연락은 전화로 직접 확인하세요.','돈을 나눠 가져가려는 기운이 또 와요. 공동 구매·계모임처럼 돈이 묶이는 일은 이때 시작하지 마세요.','돈이 새기 쉬운 때가 이어져요. 큰 지출은 일주일 미뤄 보고, 그래도 필요하면 하세요.'][(fn-1)%6]};
 else if(fn&&(p.stemTG==='비견'||p.branchTG==='비견'))out.fraud={w:1,text:['가까운 사람과 돈을 섞는 일이 다시 생겨요. 빌려준 돈은 돌려받지 못한다고 생각하고 결정하세요.','친한 사이의 동업·공동 투자 이야기가 나와요. 지분과 정산을 글로 남기지 않으면 하지 마세요.','내 돈을 남이 대신 관리하게 두지 마세요. 통장·카드는 내가 직접 챙기세요.','가까운 사람의 돈 이야기가 또 나와요. 보증은 이번에도 거절하세요.','친구·형제와 돈이 섞이기 쉬운 때예요. 함께 쓰는 돈은 따로 통장을 만들어 관리하세요.','같은 편 기운이 다시 들어와요. 빌려준다면 돌려받지 못해도 괜찮은 만큼만 빌려주세요.'][(fn-1)%6]};
 else if(p.stemTG==='겁재'||p.branchTG==='겁재')out.fraud={w:2,text:'돈이 새기 쉬운 기운이 들어와 돈 부탁이나 솔깃한 제안이 늘기 쉬워요. 돈 빌려 달라는 부탁, 동업 제안, 고수익 투자 권유는 이때 들어오는 것일수록 거절하세요.'};
 else if(p.stemTG==='비견'||p.branchTG==='비견')out.fraud={w:1,text:'가까운 사람과 돈이 엮이기 쉬워요. 보증·공동 명의·돈 빌려주기는 이때 하지 마세요.'};
 else if(p.stemTG==='편인')out.fraud={w:1,text:'문서와 계약에서 속기 쉬운 때예요. 도장 찍기 전에 조건을 한 번 더 읽고, 급하게 재촉하는 계약은 미루세요.'};
 out.score=(out.body?out.body.w:0)+(out.accident?out.accident.w:0)+(out.fraud?out.fraud.w:0);
 return out;}
function hbj(w,a,b){var t=String(w).replace(/\([^)]*\)$/,''),c=t.charCodeAt(t.length-1)-0xAC00;return w+(c>=0&&c%28?a:b);}
function jhb(el){var hj={목:'木',화:'火',토:'土',금:'金',수:'水'}[el];return el+'('+hj+')';}
function hbItem(label,s){var lines=[];if(s.body)lines.push(['몸',s.body.text]);if(s.accident)lines.push(['사고',s.accident.text]);if(s.fraud)lines.push(['사기',s.fraud.text]);
 return '<li class="hb-item"><div class="hb-top"><b>'+esc(label)+'</b>'+lines.map(function(l){return '<span class="hb-k hb-'+(l[0]==='몸'?'body':l[0]==='사고'?'acc':'fraud')+'">'+l[0]+'</span>';}).join('')+'</div>'+lines.map(function(l){return '<p class="hb-line"><span class="hb-lk">'+(l[0]==='몸'?'몸':l[0]==='사고'?'사고':'돈·사기')+'</span>'+esc(l[1])+'</p>';}).join('')+'</li>';}
// 2026-12-06 한눈 띠: 앞으로 10년을 한 줄로 놓고 해마다 몸·사고·사기 신호를 점으로(아래 카드로 고른 해는 테두리)
function hbStrip(sd,picked){var al=(sd.annualLuck||[]).slice(0,10);if(al.length<3)return '';var pk={};picked.forEach(function(x){pk[x.p.year]=1;});
 return '<div class="hb-strip" role="img" aria-label="앞으로 10년 해마다 몸·사고·사기 신호">'+al.map(function(p){var g=hbSignals(p,sd);return '<span class="hb-cell'+(pk[p.year]?' is-pick':'')+'"><b>'+p.year+'</b><i>'+(g.body?'<em class="hb-d hb-body"></em>':'')+(g.accident?'<em class="hb-d hb-acc"></em>':'')+(g.fraud?'<em class="hb-d hb-fraud"></em>':'')+'</i></span>';}).join('')+'</div><p class="hb-legend"><em class="hb-d hb-body"></em>몸 <em class="hb-d hb-acc"></em>사고 <em class="hb-d hb-fraud"></em>돈·사기 · 테두리 친 해를 아래에 풀었어요.</p>';}
// 2026-12-06 건강·스트레스·사고 장 타이밍 그래프: 엔진 evaluateDomainLuck 의 값만 읽어 앞으로 12개월(월운)·10년(세운)을 막대로 보인다.
//   load=몸이 지치기 쉬운 정도(health.components.load) · stress=마음이 팽팽해지기 쉬운 정도(health.components.volatility) · caution=서두르다 다치기 쉬운 정도(accident.cautionIndex)
var HT={load:['몸이 지치기 쉬운 정도','막대가 높을수록 일정을 덜고 쉬는 시간을 먼저 챙길 때예요.'],stress:['마음이 팽팽해지기 쉬운 정도','막대가 높을수록 긴장이 쌓이기 쉬운 때예요. 잠·호흡·산책 같은 풀어 주는 시간을 미리 넣어 두세요.'],body:['몸 컨디션이 흔들리기 쉬운 정도','막대가 높을수록 몸 전체의 균형이 흔들리기 쉬운 때예요. 잠·식사·운동 리듬을 먼저 지켜 주세요.'],caution:['서두르다 다치기 쉬운 정도','막대가 높을수록 운전·이동·작업 전에 한 번 더 확인할 때예요.']};
function htVal(M,ch,x,lv,metric){var d=null;try{d=M.evaluateDomainLuck(ch,x,lv,lv==='wolun'?{ms:x.startMs+1}:undefined);}catch(e){}if(!d)return null;var v=metric==='caution'?(d.accident&&d.accident.cautionIndex):metric==='body'?(d.health&&typeof d.health.score==='number'?100-d.health.score:null):(d.health&&d.health.components&&d.health.components[metric==='stress'?'volatility':'load']);return typeof v==='number'&&isFinite(v)?Math.round(Math.max(0,Math.min(100,v))):null;}
function healthTiming(H,metric,scope,opt){opt=opt||{};var M=H.M,ch=H.ch,sd=H.sd,K=HT[metric];if(!M||!ch||!sd||!K)return null;var Y=sd.nowYear,list,lv=scope==='year'?'seun':'wolun',ci=0;
 if(scope==='year')list=M.seunRange(ch,Y,Y+9);else{var all=M.wolun(ch,Y).concat(M.wolun(ch,Y+1)),now=H.now||Date.now();all.forEach(function(x,i){if(x.startMs<=now)ci=i;});list=all.slice(ci,ci+12);}
 var rows=list.map(function(x,i){var kd=scope==='year'?null:new Date(x.startMs+9*3600e3);return {i:i,v:htVal(M,ch,x,lv,metric),lab:scope==='year'?String(x.year):(kd.getUTCMonth()+1)+'월',full:scope==='year'?x.year+'년':kd.getUTCFullYear()+'년 '+(kd.getUTCMonth()+1)+'월',sj:scope==='year'&&opt.samjae?(function(){try{var q=M.getSamjae(ch.pillars.year.b,x.year);return q&&q.active?q.stage:'';}catch(e){return '';}})():''};}).filter(function(r){return r.v!=null;});
 if(rows.length<6)return null;var top=rows.slice().sort(function(a,b){return b.v-a.v||a.i-b.i;}).slice(0,3),tk={};top.forEach(function(r){tk[r.i]=1;});
 var band=function(v){return v>=70?'hi':v>=55?'mid':'lo';},bandW=function(v){return v>=70?'높음':v>=55?'조금 높음':v>=40?'보통':'낮음';};
 var cap=K[0]+' · '+(scope==='year'?'앞으로 10년':'앞으로 12개월');
 return '<section class="dp-embed dp ht"><div class="cap">'+esc(cap)+'</div><div class="ht-chart" role="img" aria-label="'+esc(cap+'. '+top.map(function(r){return r.full+' '+r.v+'점';}).join(', ')+'이 가장 높아요.')+'">'+rows.map(function(r){return '<span class="ht-col ht-'+band(r.v)+(tk[r.i]?' is-top':'')+(r.i===0?' is-now':'')+'"><em>'+r.v+'</em><i style="height:'+Math.max(4,r.v)+'%"></i><b>'+esc(r.lab)+'</b>'+(r.i===0?'<small>지금</small>':'')+(r.sj?'<small class="ht-sj">'+esc(r.sj)+'</small>':'')+'</span>';}).join('')+'</div>'+
  '<p class="dp-mi dp-key ht-key">'+esc(top[0].v<40?(scope==='year'?'앞으로 10년은':'앞으로 12개월은')+' 대체로 낮은 편이에요. 그중 상대적으로 높은 때: ':'가장 높은 때: ')+top.map(function(r){return '<b>'+esc(r.full)+'</b> '+r.v+'점('+bandW(r.v)+')';}).join(' · ')+'</p>'+(function(){var sj=rows.filter(function(r){return r.sj;});return sj.length?'<p class="dp-mi ht-key">'+esc('삼재 해: '+sj.map(function(r){return r.full+'('+r.sj+')';}).join(' · ')+'. 삼재는 띠로 보는 전통 조심 시기라 위 점수와 따로 매겨요. 점수가 높은 해와 삼재가 겹치면 그해를 가장 조심하세요.')+'</p>':'';})()+(function(n){return n?'<p class="dp-chartnote">'+esc(n)+'</p>':'';})(((opt.seenMetric?'':K[1])+(opt.seenAny?'':' 100점이 가장 높고, 진한 막대가 위 세 곳이에요.')+(scope==='year'?'':' 한 달은 1일이 아니라 절기(계절이 바뀌는 날)부터예요.')).trim())+'</section>';}
function healthMap(H){var sd=H&&H.sd;if(!sd||!sd.weakestEl)return null;
 var yrs=(sd.annualLuck||[]).map(function(p){return {p:p,s:hbSignals(p,sd)};}).filter(function(x){return x.s.score>=2;}).sort(function(a,b){return b.s.score-a.s.score||a.p.year-b.p.year;}).slice(0,4).sort(function(a,b){return a.p.year-b.p.year;});
 var mos=(sd.monthlyLuck||[]).map(function(p){return {p:p,s:hbSignals(p,sd)};}).filter(function(x){return x.s.score>=2;}).sort(function(a,b){return b.s.score-a.s.score||a.p.startDate.localeCompare(b.p.startDate);}).slice(0,3).sort(function(a,b){return a.p.startDate.localeCompare(b.p.startDate);});
 var sy={},sm={};yrs.forEach(function(x){x.s=hbSignals(x.p,sd,sy);});mos.forEach(function(x){x.s=hbSignals(x.p,sd,sy);});
 var weak=sd.weakestEl,strong=sd.dominantEl,nm=R.Deep&&R.Deep.who?R.Deep.who(H):'내';
 var out='<section class="dp-embed dp hb"><div class="cap">'+esc('건강·사고수 달력 · 언제, 무엇을 조심할까')+'</div>'+
  '<p class="lead">'+esc(nm+'의 사주에서 가장 약한 기운은 '+hbj(jhb(weak),'이라','라')+' '+hbj(HB_ORG[weak],'이','가')+' 타고난 약점이에요. ')+(strong&&strong!==weak?esc('반대로 '+jhb(strong)+' 기운은 넘쳐서 '+hbj(HB_ORG[strong],'이','가')+' 쉽게 과열돼요. '):'')+esc('운에서 이 두 곳을 건드리는 때, 사주를 흔드는 글자가 들어오는 때, 돈이 새기 쉬운 기운이 들어오는 때를 골랐어요.')+'</p>';
 out+='<h4 class="hb-h">앞으로 10년, 조심할 해</h4>'+hbStrip(sd,yrs)+(yrs.length?'<ul class="hb-list">'+yrs.map(function(x){return hbItem(x.p.year+'년',x.s);}).join('')+'</ul>':'<p>'+esc('앞으로 10년 안에 몸·사고·사기 신호가 겹치는 해는 없어요. 위의 타고난 약점만 꾸준히 챙기면 돼요.')+'</p>');
 out+='<h4 class="hb-h">앞으로 12개월, 조심할 달</h4>'+(mos.length?'<ul class="hb-list">'+mos.map(function(x){return hbItem(x.p.year+'년 '+x.p.month+'월'+(x.p.term?' ('+x.p.term+'부터)':''),x.s);}).join('')+'</ul>':'<p>'+esc('앞으로 12개월 안에는 신호가 겹치는 달이 없어요.')+'</p>');
 out+='<p class="dp-note">'+esc('오행과 장부를 잇는 전통 해석이에요. 몸에 이상이 느껴지면 시기와 상관없이 병원부터 가세요.')+'</p>';
 return out+'</section>';}
/* ───── 후킹 큰 줄의 "내 답" 미리보기 ─────
   계산된 답이 있는 장은 후킹 큰 줄의 둘째 문장을 이 사람의 실제 답으로 쓴다(그래프·블록과 같은 값). 없으면 null → 일간별 문장을 쓴다. */
// [kind, scope, 문구, 이름 뒤 조사('의' = 민준님의 …, '이' = 민준님이 …)]
var TEASE_TIMING={timeline_wealth_06:['wealth','year','큰돈을 잡기 가장 좋은 해','이'],timeline_wealth_10:['wealth','month','돈이 가장 잘 모이는 달','의'],timeline_wealth_14:['wealth','year','재물운이 가장 강한 해','의'],timeline_career_08:['career','year','옮기기 가장 좋은 해','이']/* 2026-12-18 이 장에 실제로 보이는 'TOP 3'(일 흐름 지수, kind career) 1위 해와 같게 — 예전 move(화면에 없는 이직 그래프) 1위는 TOP 3·본문 '무거운 해'와 엇갈렸음 */,timeline_career_14:['career','year','일운이 가장 강한 해','의'],timeline_self_24:['career','month','움직이기 가장 좋은 달','이'],timeline_love_14:['love','year','인연운이 가장 강한 해','의']};
var SEA_KW={opportunity:'새 기회가 열리는',expansion:'일을 넓혀 가는',harvest:'결과를 거두는',accumulation:'실력을 쌓아 두는',transition:'방향을 바꾸는',defense:'지키며 버티는'};
function tjo(w,a,b){var t=String(w),c=t.charCodeAt(t.length-1)-0xAC00;return t+(c>=0&&c<11172&&c%28?a:b);}
function teaser(c){var id=c&&(c.editorialContractId||c.id),H=c&&c.readingFeature,vd=c&&c.readingVisualData||{},sd=H&&H.sd;
 var raw=String((H&&H.name)||vd.name||'').trim().replace(/님$/,''),who=raw?raw.slice(0,20)+'님':'당신';
 try{
  if(id==='timeline_self_peak'){var ps=vd.peakPeriods||[],y=vd.peakSelected,p=ps.filter(function(x){return x.startYear===y;})[0];if(!p)return null;var a=Math.floor(p.startAge);return who+'의 전성기는 '+a+'~'+(a+10)+'세('+p.startYear+'~'+p.endYear+'년)예요.';}
  if(!sd)return null;
  if(id==='timeline_self_20'){var cd=sd.currentDaewoon,sh=sd.daewoonShift;if(!cd)return null;if(sh&&sh.phase==='ending'&&sh.to)return sh.to.season===cd.season?who+'은 지금 10년 운이 바뀌는 때예요. 다음 10년도 지금처럼 '+(SEA_KW[cd.season]||'비슷한')+' 시기예요.':who+'은 지금 '+(SEA_KW[cd.season]||'지나온')+' 10년이 끝나고, '+(SEA_KW[sh.to.season]||'새로운')+' 10년으로 넘어가는 때예요.';return who+'은 지금 '+(SEA_KW[cd.season]||'새로운')+' 10년을 지나고 있어요.';}
  if(id==='timeline_self_26'){var tg=sd.tenGods||{},k=TG_KEYS.slice().sort(function(a,b){return (+tg[b]||0)-(+tg[a]||0);})[0];if(!k||!TALENT[k]||!(+tg[k]))return null;return who+'은 '+TALENT[k][0].replace(/일$/,'일')+'에서 실력이 가장 잘 살아나요.';}
  if(id==='timeline_self_35'){var w=sd.weakestEl;if(!w||!HB_ORG[w])return null;var o=HB_ORG[w].split('·').slice(0,2).join('·');return who+'의 몸은 '+o+'부터 먼저 탈이 나요.';}
  var T=TEASE_TIMING[id];if(T&&H.M){var rows=rowsOf(H,T[0],T[1]);if(rows.length<3)return null;var top=rows.slice().sort(function(a,b){return b.v-a.v||a.i-b.i;})[0],when=T[1]==='month'?'다가오는 '+String(top.label).split(' · ')[0]:String(top.label).split(' ')[0];return who+(T[3]==='이'?'이 ':'의 ')+tjo(T[2],'은','는')+' '+when+'이에요.';}
 }catch(e){}
 return null;}
[['timeline_career_01',{custom:'apt',kind:'work'}],['timeline_wealth_02',{custom:'apt',kind:'money'}],['timeline_wealth_03',{custom:'apt',kind:'spend'}],['timeline_self_27',{custom:'apt',kind:'meet'}]].forEach(function(x){var sp=SPEC[x[0]];if(sp&&!sp.parts.some(function(p){return p.custom==='apt';}))sp.parts=sp.parts.concat([x[1]]);});   // 특기·적성 장 연결 블록은 장 끝에(career_15 는 SPEC 에 없고 재충전 장이 바로 앞이라 두지 않는다, 2026-11-25)
function embed(html){return String(html||'').replace(/^<section class="scene rv dp/,'<section class="dp-embed dp');}
function build(c){var f=c&&c.readingFeature,id=c&&(c.editorialContractId||c.id),spec=SPEC[id],D=R.Deep;if(!f||!f.sd||!spec||!D||!D.SECTIONS)return null;
 var key=id+':'+Object.keys(f.assets||{}).length+':'+(R.TopicDeep?R.TopicDeep.rev:0);   // TopicDeep(주제 심화 2차)이 늦게 준비되면 다시 만든다if(c.__rfCache&&c.__rfCache.key===key)return c.__rfCache.out;
 var scenes=[],htSeen={};if(D.figBegin)D.figBegin(id);
 spec.parts.forEach(function(part){try{
  if(part.custom==='places'){var p=placeRank(f);if(p)scenes.push(p);return;}
  if(part.custom==='rank'){var rk=rankBlock(id,f);if(rk)scenes.push(rk);return;}
  if(part.custom==='htime'){var ht=healthTiming(f,part.metric,part.scope,Object.assign({},part,{seenAny:!!htSeen.any,seenMetric:!!htSeen[part.metric]}));if(ht){htSeen.any=1;htSeen[part.metric]=1;scenes.push(ht);}return;}   // 2026-12-07 범례·설명 문장은 한 장에서 한 번만
  if(part.custom==='healthmap'){var hm=healthMap(f);if(hm)scenes.push(hm);return;}
  if(part.custom==='talent'){var tb=talentBlock(f);if(tb)scenes.push(tb);return;}
  if(part.custom==='es'){var eb=esBlock(f,part.lens);if(eb)scenes.push(eb);return;}
  if(part.custom==='gw'){var gw=root.MantraGaewoon&&root.MantraGaewoon.block?root.MantraGaewoon.block(f):null;if(gw)scenes.push(gw);return;}   // 만트라 개운 5계(2026-11-28, /gaewoon.js)
  if(part.custom==='tev'){var tb=R.TimingEvents&&R.TimingEvents.block?R.TimingEvents.block(f,part.topic):null;if(tb)scenes.push(tb);return;}   // 사건별 타이밍 표(2026-11-26, timing-events.js)
  if(part.custom==='apt'){var ab=R.AptChapters&&R.AptChapters.block?R.AptChapters.block(f,part.kind):null;if(ab)scenes.push(ab);return;}   // 특기·적성 장 연결 블록(2026-11-25, aptitude-chapters.js — 스위치 aptChapters 가 꺼지면 null)   // 오행별 실전 전략(2026-11-20, element-strategy.js — 만세력 '돈 버는 방식'과 같은 계산)
  if(part.custom==='late'){var lt=lateLuck(f);if(lt)scenes.push(lt);return;}
  if(part.custom==='timing'){var t=timingRank(f,part.kind,part.scope);if(t)scenes.push(t);return;}
  if(part.custom==='lnmap'){var lm=R.LuckMapPlain&&R.LuckMapPlain.block?R.LuckMapPlain.block(f,part.topic):null;if(lm)scenes.push(lm);return;}   // 왜 이 해일까? 타고난 사주↔그해 운 작용 지도(2026-12-12, luck-map-plain.js)
  if(part.custom&&R.LifeReading&&R.LifeReading.has&&R.LifeReading.has(part.custom)){var lr=R.LifeReading.render(part,f,id);if(lr)scenes.push(lr);return;}   // 상세풀이 솔직 판정(2026-12-16, life-reading.js — 언제 풀릴까·좋은 해·부모형제)
  if(part.custom&&R.FateBlocks&&R.FateBlocks.has(part.custom)){var fb=R.FateBlocks.render(part,f,id);if(fb)scenes.push(fb);return;}   // fate-blocks.js(구성 다양화)
  if(part.custom&&R.WeaponChapters&&R.WeaponChapters.has(part.custom)){var wp=R.WeaponChapters.render(part,f,id);if(wp)scenes.push(wp);return;}   // 주특기 블록(2026-11-26, weapon-chapters.js — 스위치 weaponChapters, 장별 연결 /api/weapon-links)
  if(part.custom&&R.SceneBlocks&&R.SceneBlocks.has(part.custom)){var sb=R.SceneBlocks.render(part,f,id);if(sb)scenes.push(sb);return;}   // 그림으로 보는 나(scene-blocks.js)
  if(part.custom&&R.TopicDeep&&R.TopicDeep.has(part.custom)){var td=R.TopicDeep.render(part,f,id);if(td)scenes.push(td);return;}   // topic-deep.js(스위치 topicDeep)
  var fn=D.SECTIONS[part.sec];if(!fn)return;var list=(fn(f).scenes||[]).map(function(s){return embed(s.html);});
  if(part.take)list=part.take.map(function(i){return list[i];}).filter(Boolean);
  if(part.match)list=list.filter(function(h){return part.match.test(h.replace(/<[^>]+>/g,' '));});
  if(part.skip)list=list.filter(function(h){return !part.skip.test(h.replace(/<[^>]+>/g,' '));});
  scenes=scenes.concat(list);}catch(e){}});
 // 그래프 범례·점수 기준·읽는 법 문단(dp-key·dp-chartnote·data-keep)은 장마다 그래프와 함께 있어야 해서 지우지 않는다(2026-11-27: 두 번째 장부터 범례가 사라지던 문제)
 var KEEP_P=/data-keep|class="[^"]*\b(?:dp-key|dp-chartnote)\b/;
 // 같은 블록·같은 안내 문장이 여러 장에 반복되지 않게: 똑같은 블록은 처음 보여 준 장에만, 문단 안 문장은 다른 장이 이미 보여 준 것을 뺀다(fact-once.js).
 var FO=R.FactOnce;if(FO&&FO.uniq){scenes=scenes.filter(function(h){var k=String(h).replace(/<[^>]+>/g,' ').replace(/\s+/g,'');return k.length<20||FO.own(f.sd,'blk:'+k,id);}).map(function(h){return String(h).replace(/(<(p|li)\b[^>]*>)((?:<span[^>]*>[^<]*<\/span>)?)([^<]+)(<\/\2>)/g,function(m,open,tag,lab,txt,close){if(KEEP_P.test(open))return m;var u=FO.uniq(f.sd,txt,id);return u.trim()?open+lab+(lab&&/^ /.test(txt)?' ':'')+u.trim()+close:'';}).replace(/<div><dt>([^<]*)<\/dt><dd>([^<]+)<\/dd><\/div>/g,function(m,dt,dd){var u=FO.uniq(f.sd,dd,id);return u.trim()?'<div><dt>'+dt+'</dt><dd>'+u+'</dd></div>':'';});});}
 if(D.figEnd)D.figEnd();
 var out=null;if(scenes.length){var lead=Math.min(spec.lead||0,scenes.length),rest=scenes.slice(lead);
  out={id:id,lead:lead?'<div class="reading-feature reading-feature-lead" data-reading-feature="'+esc(id)+'">'+scenes.slice(0,lead).join('')+'</div>':'',rest:rest.length?'<div class="reading-feature" data-reading-feature="'+esc(id)+'"><h3 class="reading-feature-title">'+esc(spec.title)+'</h3>'+rest.join('')+'</div>':''};}
 try{Object.defineProperty(c,'__rfCache',{value:{key:key,out:out},writable:true,configurable:true,enumerable:false});}catch(e){}
 return out;}
Object.keys(root.MantraFeatureData||{}).forEach(function(k){if(!SPEC[k])SPEC[k]={title:root.MantraFeatureData[k].title,parts:[{custom:'rank'}]};});
// 2026-11-09 구성 다양화: 순위·순서 블록만 있던 장 앞에 모양이 다른 블록을 하나씩(fate-blocks.js). 모듈이 없으면 조용히 빠진다.
[['timeline_wealth_11',{custom:'fx:scenario',topic:'wealth'}],['timeline_career_11',{custom:'fx:scenario',topic:'career'}],['timeline_love_12',{custom:'fx:scenario',topic:'love'}],['timeline_wealth_13',{custom:'fx:people',topic:'wealth'}],['timeline_career_13',{custom:'fx:people',topic:'career'}],['timeline_love_13',{custom:'fx:people',topic:'love'}],['timeline_wealth_15',{custom:'fx:rx',topic:'wealth'}],['timeline_career_15',{custom:'fx:rx',topic:'career'}],['timeline_love_15',{custom:'fx:rx',topic:'love'}],['timeline_self_37',{custom:'fx:rx',topic:'self'}],['timeline_self_22',{custom:'fx:letter'}],['timeline_self_18',{custom:'fx:scenario',topic:'self'}],['timeline_career_10',{custom:'fx:check',set:'habit'}],['timeline_love_06',{custom:'fx:check',set:'loveErr'}],['timeline_career_07',{custom:'fx:check',set:'org'}],['timeline_career_09',{custom:'fx:check',set:'biz'}],['timeline_wealth_09',{custom:'fx:check',set:'moneyPpl'}],['timeline_career_03',{custom:'fx:vs',set:'job'}],['timeline_career_04',{custom:'fx:vs',set:'lead'}],['timeline_wealth_04',{custom:'fx:vs',set:'salary'}],['timeline_wealth_08',{custom:'fx:vs',set:'invest'}],['timeline_love_01',{custom:'fx:profile',set:'relate'}],['timeline_love_04',{custom:'fx:profile',set:'love'}],['timeline_career_02',{custom:'fx:profile',set:'talent'}],['timeline_love_02',{custom:'fx:likes'}],['timeline_love_03',{custom:'fx:people',topic:'love'}],['timeline_career_05',{custom:'fx:fit'}],['timeline_career_12',{custom:'fx:road',topic:'career'}],['timeline_wealth_12',{custom:'fx:road',topic:'wealth'}],['timeline_love_07',{custom:'fx:profile',set:'spouse'}],['timeline_love_10',{custom:'fx:family'}],['timeline_self_30',{custom:'fx:meter',set:'wealth'}],['timeline_career_01',{custom:'fx:meter',set:'career'}],['timeline_self_25',{custom:'fx:profile',set:'self'}],['timeline_self_26',{custom:'fx:fit'}],['timeline_career_06',{custom:'fx:env'}],['timeline_wealth_03',{custom:'fx:check',set:'leak'}],['timeline_wealth_05',{custom:'fx:vs',set:'saveSpend'}],['timeline_wealth_07',{custom:'fx:check',set:'moneyChoice'}],['timeline_wealth_02',{custom:'fx:profile',set:'earn'}],['timeline_love_09',{custom:'fx:check',set:'marriage'}],['timeline_love_05',{custom:'fx:pair'}],['timeline_self_35',{custom:'fx:check',set:'safety'}],['timeline_wealth_06',{custom:'fx:actcal',topic:'wealth'}],['timeline_wealth_10',{custom:'fx:years',topic:'wealth'}],['timeline_wealth_14',{custom:'fx:cross',topic:'wealth'}],['timeline_career_08',{custom:'fx:years',topic:'career'}],['timeline_career_14',{custom:'fx:cross',topic:'career'}],['timeline_love_08',{custom:'fx:actcal',topic:'love'}],['timeline_love_14',{custom:'fx:cross',topic:'love'}],['timeline_wealth_01',{custom:'fx:meter',set:'bowl'}],['timeline_love_11',{custom:'fx:profile',set:'parent'}]].forEach(function(x){var sp=SPEC[x[0]];if(sp&&!sp.parts.some(function(p){return p.custom===x[1].custom;}))sp.parts=/^fx:(years|actcal|cross)$/.test(x[1].custom)?sp.parts.concat([x[1]]):[x[1]].concat(sp.parts);});   // 시기 장은 흐름 그래프를 앞에 두고 새 블록을 뒤에
[['timeline_love_04',{custom:'apt',kind:'date'}]].forEach(function(x){var sp=SPEC[x[0]];if(sp&&!sp.parts.some(function(p){return p.custom==='apt';}))sp.parts=sp.parts.concat([x[1]]);});   // 인연 '사랑할 때 나오는 모습' 끝 데이트 방식 블록(2026-11-26 특기·적성 세분화, aptitude-chapters.js) — 이 장의 SPEC 은 위 MantraFeatureData 에서 만들어지므로 그 뒤에 붙인다
[['timeline_career_14','career'],['timeline_love_14','love'],['timeline_wealth_14','wealth']].forEach(function(x){var sp=SPEC[x[0]];if(sp&&!sp.parts.some(function(p){return p.custom==='tev';}))sp.parts=sp.parts.concat([{custom:'tev',topic:x[1]}]);});   // 타이밍 장 끝 '언제 무엇을' 사건별 표(2026-11-26, timing-events.js)
[['timeline_career_08','career'],['timeline_wealth_06','wealth'],['timeline_love_08','love']].forEach(function(x){var sp=SPEC[x[0]];if(sp&&!sp.parts.some(function(p){return p.custom==='lnmap';}))sp.parts=sp.parts.concat([{custom:'lnmap',topic:x[1]}]);});   // 시기 순위 장 끝에 '왜 이 해일까?' 작용 지도(2026-12-12)
[['timeline_self_37',{custom:'gw'}]].forEach(function(x){var sp=SPEC[x[0]];if(sp&&!sp.parts.some(function(p){return p.custom==='gw';}))sp.parts=[x[1]].concat(sp.parts);});   // 종합 개운법 장 맨 앞에 '만트라 개운 5계'(2026-11-28, /gaewoon.js)
if(R.LifeReading&&R.LifeReading.wire)R.LifeReading.wire(SPEC);   // 상세풀이 솔직 판정 조각을 보이는 장 끝에 붙인다(2026-12-16)
R.ReadingFeature={build:build,teaser:teaser,rank:rank,talentBlock:talentBlock,healthMap:healthMap,placeRank:placeRank,timingRank:timingRank,SPEC:SPEC};
if(typeof module!=='undefined'&&module.exports)module.exports=R.ReadingFeature;
})(typeof window!=='undefined'?window:globalThis);
 // 2026-12-19 엔진 한 줄 요약('재정적으로도 유리한 시기'·'배우자궁 안정성')을 고객 화면에서는 생활 말로 — 엔진 문장은 만세력(상담자용)이 그대로 쓴다
 var EASY_SUM={"조직과 닿는 기회가 많고 구조도 받쳐 주는 시기입니다.":"면접이나 제안이 자주 들어오고, 붙을 가능성도 높은 때예요.","기회는 많지만 부담·불안정이 함께 큰 시기입니다. 조건을 꼼꼼히 확인하세요.":"기회는 많은데 힘든 자리도 섞여 있어요. 조건을 꼼꼼히 확인하세요.","조직과 닿는 신호가 약해 준비·자격을 쌓는 데 맞는 시기입니다.":"들어오는 제안이 적은 때예요. 자격증이나 이력서를 준비하기 좋아요.","취업 영역에 뚜렷한 쏠림이 없는 무난한 시기입니다.":"취업은 크게 좋지도 나쁘지도 않아요.","이동 신호가 강하고 옮겨도 유리한 구조라, 조건이 맞으면 움직이기 좋은 시기입니다.":"옮길 일이 생기기 쉽고, 옮겨서 좋아질 가능성도 높아요. 조건이 맞으면 움직이세요.","이동 신호는 강하지만 구조가 받쳐 주지 않아 충동적인 이직은 신중히 판단할 시기입니다.":"옮기고 싶은 마음은 커지는데, 옮겨서 좋아질 가능성은 낮아요. 홧김에 그만두지만 마세요.","이동 신호가 약해 지금 자리를 다지는 쪽이 유리한 시기입니다.":"옮길 일이 적은 때예요. 지금 자리에서 할 일을 하는 게 나아요.","이직 영역에 뚜렷한 쏠림이 없는 무난한 시기입니다.":"이직은 크게 좋지도 나쁘지도 않아요.","적성 분야가 활성화되고 구조도 받쳐 성과를 내기 좋은 시기입니다.":"잘하는 일을 맡게 되고 결과도 잘 나오는 때예요.","일의 활동은 많지만 부담·불안정이 큰 시기입니다. 일정과 책임 범위를 조절하세요.":"일은 많은데 그만큼 힘든 때예요. 맡을 일을 줄이고 일정을 넉넉히 잡으세요.","직업 활동의 신호가 잠잠해 기본기를 다지는 데 맞는 시기입니다.":"일이 조용한 때예요. 기본기를 다지기 좋아요.","직업 영역에 뚜렷한 쏠림이 없는 무난한 시기입니다.":"일은 크게 좋지도 나쁘지도 않아요.","사업 활동이 활발하고 구조도 받쳐 주어 굴리기 유리한 시기입니다.":"일감도 많고 남는 것도 있는 때예요.","사업 활동은 활발하지만 부담과 변동이 커 확장 전에 점검이 필요한 시기입니다.":"바쁘기는 한데 들쭉날쭉해요. 더 키우기 전에 남는 돈부터 따져 보세요.","사업 신호가 약해 확장보다 기반을 지키는 쪽이 맞는 시기입니다.":"일감이 적은 때예요. 새로 벌이지 말고 있는 손님을 지키세요.","사업 영역에 뚜렷한 쏠림이 없는 무난한 시기입니다.":"사업은 크게 좋지도 나쁘지도 않아요.","공부 신호가 활발하고 집중 환경도 받쳐 주어 배움을 쌓기 좋은 시기입니다.":"공부할 마음이 생기고 집중도 잘되는 때예요.","공부 신호는 있지만 집중이 흩어지거나 부담이 커질 수 있어 계획을 단순하게 두면 좋은 시기입니다.":"공부할 마음은 있는데 집중이 자꾸 깨지는 때예요. 계획을 짧고 쉽게 짜세요.","공부 신호가 잠잠해 복습·기초 다지기에 맞는 시기입니다.":"새로 배우기보다 배운 걸 복습하기 좋은 때예요.","학업 영역에 뚜렷한 쏠림이 없는 무난한 시기입니다.":"공부는 크게 좋지도 나쁘지도 않아요.","문서·거처 쪽 신호가 활발하고 안정성도 받쳐 주어 조건이 맞으면 진행하기 좋은 시기입니다.":"집이나 계약 얘기가 자주 나오고 순조롭게 끝나기 쉬운 때예요.","움직임 신호는 크지만 안정성이 낮아 계약·이동은 조건과 일정을 꼼꼼히 확인할 시기입니다.":"이사나 계약할 일은 생기는데 중간에 틀어지기 쉬워요. 조건과 날짜를 꼼꼼히 확인하세요.","문서·이동 신호가 약해 현재 상태를 유지하며 준비하기에 맞는 시기입니다.":"이사나 계약할 일이 적은 때예요. 그대로 지내면서 준비하면 돼요.","문서·이사 영역에 뚜렷한 쏠림이 없는 무난한 시기입니다.":"이사와 계약은 크게 좋지도 나쁘지도 않아요.","교류가 활발하고 마찰 신호도 적어 사람을 넓히기 좋은 시기입니다.":"만나는 사람이 늘고 다툴 일은 적은 때예요.","교류는 활발하지만 마찰·말실수 신호가 있어 말과 약속을 조심하면 좋은 시기입니다.":"만나는 사람은 느는데 말실수도 나오기 쉬워요. 말과 약속을 조심하세요.","교류 신호가 잠잠해 가까운 사람 위주로 지내기에 맞는 시기입니다.":"새로 만나는 사람이 적은 때예요. 가까운 사람들과 지내면 편해요.","대인 영역에 뚜렷한 쏠림이 없는 무난한 시기입니다.":"사람 관계는 크게 좋지도 나쁘지도 않아요.","가족 영역의 신호가 활발하고 가정 안정성도 받쳐 주는 시기입니다.":"가족과 함께할 일이 많고 집안도 편안한 때예요.","가정 환경이 움직이는 신호가 있어 대화와 일정에 여유를 두면 좋은 시기입니다.":"집안에 변화가 생기기 쉬운 때예요. 서두르지 말고 자주 이야기하세요.","가족 영역이 조용히 이어지는 시기입니다.":"집안이 조용하게 지나가는 때예요.","가족 영역에 뚜렷한 쏠림이 없는 무난한 시기입니다.":"가족 일은 크게 좋지도 나쁘지도 않아요.","결속 신호가 있고 배우자궁도 안정적으로 받쳐 주는 시기입니다.":"둘 사이가 단단해지고 결혼 이야기도 편하게 나오는 때예요.","관계가 움직이는 신호가 크지만 배우자궁 안정성은 흔들릴 수 있어 대화와 조율에 여유를 두면 좋은 시기입니다.":"관계에 변화가 큰데 다투기도 쉬운 때예요. 급하게 정하지 말고 충분히 이야기하세요.","관계가 조용히 이어지는 시기입니다. 큰 변화보다 유지·다지기에 맞습니다.":"관계가 조용히 이어지는 때예요. 큰 결정보다 지금처럼 지내는 게 좋아요.","결혼 영역에 뚜렷한 쏠림이 없는 무난한 시기입니다.":"결혼 쪽은 크게 좋지도 나쁘지도 않아요.","도움이 되는 사람·후원의 신호가 활발하고 인연도 안정적인 시기입니다.":"도와주는 사람이 나타나고 오래 이어지기도 쉬운 때예요.","도움 신호는 있지만 경쟁·긴장도 함께 있어 사람을 가려 만나면 좋은 시기입니다.":"도와주는 사람도, 견제하는 사람도 함께 나타나요. 사람을 가려서 만나세요.","도움 신호가 약해 스스로 준비하고 기반을 쌓는 데 맞는 시기입니다.":"남의 도움이 적은 때예요. 혼자 힘으로 준비해 두세요.","귀인 영역에 뚜렷한 쏠림이 없는 무난한 시기입니다.":"도와주는 사람 운은 크게 좋지도 나쁘지도 않아요.","뜻밖의 수입·기회 신호가 활발하고 지키는 힘도 받쳐 주어, 들어온 기회를 내 것으로 만들기 좋은 시기입니다.":"생각 못 한 돈이 들어오기 쉽고, 들어온 돈도 잘 남는 때예요.","뜻밖의 기회 신호는 크지만 나누거나 새기 쉬운 구조라, 들어와도 지키는 계획이 먼저인 시기입니다.":"생각 못 한 돈이 들어와도 금방 나가기 쉬워요. 들어오는 날 먼저 떼어 두세요.","뜻밖의 수입 신호가 약해 기대하기보다 꾸준한 수입을 다지는 쪽이 맞는 시기입니다.":"공돈을 기대하기 어려운 때예요. 매달 들어오는 돈에 신경 쓰세요.","횡재 영역에 뚜렷한 쏠림이 없는 무난한 시기입니다.":"생각 못 한 돈은 있어도 크지 않아요.","뜻밖의 수입을 기대하기보다 새는 곳을 막고 지키는 데 맞는 시기입니다.":"공돈을 기대하기보다 새는 돈을 막아야 하는 때예요.","자녀 영역의 신호가 활발하고 안정성도 받쳐 주는 시기입니다.":"아이와 함께할 일이 많고 사이도 좋은 때예요.","자녀 영역이 움직이는 신호가 있어 일정과 마음의 여유를 두면 좋은 시기입니다.":"아이 일로 바빠지기 쉬운 때예요. 일정을 넉넉히 잡으세요.","자녀 영역은 조용하고 안정적으로 이어지는 시기입니다.":"아이 일은 조용하게 지나가는 때예요.","자녀 영역에 뚜렷한 쏠림이 없는 무난한 시기입니다.":"아이 일은 크게 좋지도 나쁘지도 않아요.","관계 활동이 활발하지만 변동도 큰 시기입니다.":"만날 일은 많은데 마음이 자주 바뀌는 때예요.","관계 활동은 활발하지만 안정성은 낮은 시기입니다.":"만날 일은 많은데 오래 이어지기는 쉽지 않아요.","관계 활동이 활발하고 안정성도 받쳐 주는 시기입니다.":"만날 일이 많고 관계도 오래가기 쉬운 때예요.","관계 활동은 조용하고 안정적으로 다지는 시기입니다.":"새로 만나기보다 지금 곁에 있는 사람과 깊어지는 때예요.","관계 환경의 변동 신호가 큰 시기입니다.":"관계가 이랬다저랬다 하기 쉬운 때예요.","관계 영역에 뚜렷한 쏠림이 없는 무난한 시기입니다.":"관계는 크게 좋지도 나쁘지도 않아요.","재정 활동은 매우 활발하지만 변동과 부담도 큰 시기입니다.":"돈이 많이 오가는데, 들어오는 만큼 나가기도 쉬워요.","돈의 움직임은 활발하지만 재정적으로 유리한 구조는 아닙니다.":"돈은 많이 오가는데 손에 남는 건 적어요.","재정 활동이 활발하고 재정적으로도 유리한 시기입니다.":"돈이 많이 오가고 손에 남는 것도 많은 때예요.","돈의 움직임이 활발한 시기입니다. 유리한지는 적합도와 안정성을 함께 보세요.":"돈이 많이 오가는 때예요. 들어온 만큼 나가지 않게 챙기세요.","재정 활동은 잠잠하지만 안정적으로 지키기 좋은 시기입니다.":"크게 벌 일은 적지만 있는 돈을 지키기 좋은 때예요.","재정 환경의 변동 신호가 큰 시기입니다.":"수입과 지출이 들쭉날쭉하기 쉬운 때예요.","재정 영역에 뚜렷한 쏠림이 없는 무난한 시기입니다.":"돈은 크게 좋지도 나쁘지도 않아요.","균형·부담 면에서 관리가 필요한 시기입니다.":"몸에 무리가 가기 쉬운 때예요. 잠과 쉬는 시간부터 챙기세요.","오행 균형과 조후 균형이 대체로 안정적인 시기입니다.":"몸 상태가 대체로 편안한 때예요.","회복·보호 신호가 받쳐 주는 시기입니다.":"지쳐도 금방 회복하는 때예요.","균형·부담 면에서 무난한 시기입니다.":"몸 상태는 크게 좋지도 나쁘지도 않아요.","여러 주의 신호가 동시에 중첩된 시기입니다. 일정·체력·주변 환경을 여유 있게 점검하세요.":"조심할 일이 여러 개 겹치는 때예요. 일정을 줄이고 몸 상태부터 살피세요.","두 가지 이상의 주의 신호가 겹칩니다. 서두르거나 무리하는 일정은 줄이는 편이 좋습니다.":"조심할 일이 두 가지쯤 겹쳐요. 서두르거나 무리하지 마세요.","한 가지 신호만 두드러져 전체 주의도는 제한적입니다.":"조심할 일이 하나 있지만 크게 걱정할 정도는 아니에요.","주의 신호가 두드러지지 않는 시기입니다.":"특별히 조심할 일은 없는 때예요."};
 function easySum(s){s=String(s||'');Object.keys(EASY_SUM).forEach(function(k){if(s.indexOf(k)>=0)s=s.replace(k,EASY_SUM[k]);});return s;}
