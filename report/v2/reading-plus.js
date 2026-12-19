/* 유료 풀이 보강 카드: 나의 시그니처(조합 해석)·한 장 요약, 주제별 시그니처 렌즈, 이번 대운의 과제, 앞으로 12개월 테마 달력, 30일 실천 체크리스트,
   그리고 개인화 문단마다 "내 얘기 같나요?" 반응 버튼. 엔진이 계산한 값만 쓰고 AI·네트워크 호출이 없다. 시기는 사건이 아니라 생활 과제로만 말한다. */
(function(root){'use strict';var R=root.ReportV2=root.ReportV2||{};
var D=root.MantraSignatureData||{F:{},ORDER:[],P:{},MAP:{},BAND:{},YEAR:{}};
var esc=function(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];});};
var TOPIC_KO={self:'나',wealth:'재물',career:'일',love:'관계',health:'생활 리듬',remedy:'개운 습관'};
var SEASON_KO={opportunity:'새 일을 벌이는 때',expansion:'일을 넓히는 때',harvest:'결과를 거두는 때',accumulation:'쌓아 두는 때',transition:'방향을 바꾸는 때',defense:'지키고 쉬는 때'};
var SEASON_MONTH={opportunity:'새 일을 꺼내거나 제안하기 좋은 달이에요. 미뤄 둔 연락이 있다면 이달에 해 보세요.',expansion:'하던 일을 넓히고 알리기 좋은 달이에요. 조용히 잘하기만 하면 아무도 모르니, 하고 있는 일을 먼저 알려 보세요.',harvest:'해 온 일의 결과를 챙기는 달이에요. 받을 돈이나 인정이 있다면 기다리지 말고 먼저 말을 꺼내세요.',accumulation:'일을 벌이기보다 배우고 모으는 달이에요. 남들이 움직인다고 조급해하지 않아도 돼요.',transition:'방향을 점검하는 달이에요. 습관처럼 이어 온 일 가운데 하나는 이달에 정리해 보세요.',defense:'일을 넓히기보다 지키고 쉬는 달이에요. 지금 하는 일만 잘 챙겨도 충분해요.'};
var TG_MONTH={비견:'내 기준대로 밀고 나가면 잘 풀려요',겁재:'경쟁이 붙어도 물러서지 않는 게 나아요',식신:'좋아하는 걸 만들고 즐기면 잘 풀려요',상관:'하고 싶은 말을 꺼내면 길이 열려요',편재:'사람을 넓게 만나면 기회가 와요',정재:'꼼꼼히 챙기고 모으기 좋아요',편관:'압박이 와도 버티면 인정받아요',정관:'정해진 대로 성실히 하면 인정받아요',편인:'혼자 깊이 생각할 시간이 필요해요',정인:'배우고 준비하기 좋아요'};
var DAEWOON={opportunity:'이번 10년은 새로운 걸 시도하는 시기예요. 하던 일만 해서는 달라지는 게 적으니, 안 해 본 일에 손을 대 볼 만해요.',expansion:'이번 10년은 해 온 일을 넓히고 키우는 시기예요. 작게 머무르면 오히려 아쉬우니, 조금 크다 싶은 일도 맡아 보세요.',harvest:'이번 10년은 쌓아 온 것을 거두는 시기예요. 받을 건 받고 정리할 건 정리해야 손에 남아요.',accumulation:'이번 10년은 배우고 다지며 힘을 모으는 시기예요. 결과가 늦게 보여도 다음에 쓸 바탕을 만드는 중이니 조급해하지 않아도 돼요.',transition:'이번 10년은 방향을 바꾸고 새로 준비하는 시기예요. 익숙하다는 이유로 맞지 않는 일을 붙잡고 있으면 바꿀 때를 놓쳐요.',defense:'이번 10년은 넓히기보다 지키고 정비하는 시기예요. 무리해서 키운 것부터 흔들리기 쉬우니, 지금 가진 것을 먼저 살피세요.'};
// 대운 설명은 시기표 카드와 같은 판정(공통 엔진 groupPull: 천간+지장간)을 쓴다. 천간 하나로 '배움 10년', 시기표는 '독립 10년'처럼 엇갈리던 문제(2026-11-24)
var DW_GROUP={비겁:['내 힘을 세우는 10년','이번 10년은 남이 정해 준 대로 버티기보다 내 일을 직접 꾸리는 시기예요. 내 몫도 누가 챙겨 주지 않아서, 스스로 말해야 생겨요.','그래서 이번 10년에는 내 힘으로 설 바탕을 만들고, 어디까지가 내 몫인지도 정해 둬야 해요. 그걸 안 정하고 의리로만 가면 남 좋은 일만 하기 쉬워요.'],식상:['꺼내 보이는 10년','이번 10년은 머릿속에 있는 걸 밖으로 꺼내 결과물로 만드는 시기예요. 생각만 하고 지나가면 두고두고 아까워요.','이번 10년에 할 일은 재능과 표현을 꾸준한 결과물로 바꾸는 거예요. 열 개를 시작만 하면 손에 남는 게 없으니, 하나라도 끝까지 만들어 보세요.'],재성:['현실을 굴리는 10년','이번 10년은 돈과 일의 결과를 직접 굴리는 시기예요. 들어오는 돈이 커지는 만큼 새는 돈도 같이 커지기 쉬워요.','그래서 이번 10년에는 늘어난 일과 돈을 관리하는 방법부터 만들어야 해요. 버는 속도를 관리가 못 따라가면 바쁘기만 하고 남는 게 없어요.'],관성:['책임을 맡는 10년','이번 10년은 자리와 책임이 정해지고 평가를 받는 시기예요. 이름이 알려지는 만큼 어깨도 무거워져요.','그래서 이번 10년에는 책임을 지면서도 지쳐 쓰러지지 않는 속도를 찾아야 해요. ‘제가 할게요’를 한 번 참는 것도 실력이에요.'],인성:['배우고 다지는 10년','이번 10년은 배우고 다지며 밑천을 모으는 시기예요. 남들이 앞서가는 것 같아 조급해져도, 지금 쌓은 게 다음 10년에 쓸 힘이 돼요.','이번 10년에 할 일은 배움과 자격으로 기반을 단단히 하는 거예요. 공부만 하고 써먹지 않으면 미루는 것과 같아지니, 배운 건 바로 조금씩 써 보세요.']};
function dwGroup(dw){return dw&&dw.pull&&DW_GROUP[dw.pull.group]?dw.pull.group:null;}
var TG_TASK={비견:'이번 10년에는 내 힘으로 설 바탕을 만들어야 해요. 남의 결정에 기대는 버릇이 있다면 그것부터 줄여 보세요.',겁재:'이번 10년에는 경쟁 속에서 내 몫을 지킬 기준이 있어야 해요. 의리로 퍼 주다 보면 내 몫이 제일 먼저 사라지거든요.',식신:'이번 10년에 할 일은 재능을 꾸준한 결과물로 만드는 거예요. 즐겁게 하다 말면 남는 게 없으니, 하나씩 끝까지 만들어 내놓으세요.',상관:'이번 10년에 할 일은 표현과 개성을 일로 연결하는 거예요. 말로만 옳으면 인정받기 어려우니, 말한 걸 결과로 보여 주세요.',편재:'이번 10년에는 넓어진 기회를 관리할 방법이 있어야 해요. 다 잡으려다 다 놓치기 쉬우니, 무엇부터 할지 순서를 정해 두세요.',정재:'이번 10년에 할 일은 꾸준한 수입과 저축 습관을 다지는 거예요. 한 번에 크게 벌기보다 꾸준히 모으는 쪽이 잘 맞는 때예요.',편관:'이번 10년에는 압박을 버티면서도 지치지 않는 속도를 찾아야 해요. 버티는 걸 자랑으로 삼다 보면 몸이 먼저 힘들어져요.',정관:'이번 10년에 할 일은 책임과 평판을 쌓아 자리를 다지는 거예요. 약속을 지킨 일이 하나씩 쌓여서 당신 이름을 믿게 만들어요.',편인:'이번 10년에 할 일은 나만의 전문 분야를 깊게 파는 거예요. 이것저것 조금씩 알고 지나가기에는 아까우니, 하나를 골라 오래 해 보세요.',정인:'이번 10년에 할 일은 배움과 자격으로 기반을 다지는 거예요. 배우고 끝내지 말고, 이 10년 안에 한 번은 실제로 써먹어 보세요.'};
var EL_TIP={목:'배우고 키우는 활동',화:'사람과 어울리고 표현하는 활동',토:'규칙적인 생활 리듬',금:'정리와 마무리 습관',수:'생각을 정리하고 쉬는 시간'};
var CONDITION={순풍:' 일이 순하게 풀리는 때라, 미뤄 둔 일을 꺼내면 생각보다 잘돼요.',주의:' 조금 버거울 수 있는 때라, 서두르지 말고 무엇이든 보내기 전에 한 번 더 확인하세요.',부담:' 솔직히 버거운 때예요. 이때 일을 새로 벌이면 체력과 돈이 같이 새니, 쉬는 시간부터 잡아 두세요.'};
var TIMING_NOTE='시기 풀이는 "이때 이런 걸 챙기면 좋다"는 방향이에요. 일이 꼭 그렇게 일어난다는 뜻은 아니에요.';
var DISPLAY={연살:'도화살'};
// 2026-12-05 시기 안내문(TIMING_NOTE)은 리포트에서 처음 한 번만(장마다 반복 금지)
function noteOnce(sd,id){var FO=R.FactOnce;return !FO||!FO.own||FO.own(sd,'note:timing',id||'x');}
var BAND_KO={신약:'약한 편',극약:'아주 약한 편',태약:'아주 약한 편',신강:'센 편',태강:'아주 센 편',극왕:'아주 센 편',중화:'고른 편'},EL_KO={목:'나무',화:'불',토:'흙',금:'쇠',수:'물'};
function topicOf(id){var m=/^timeline_([a-z]+)_([0-9]+)$/.exec(id||'');return m?{topic:m[1],n:Number(m[2])}:null;}
// ───────── 시그니처: 사주 요소를 성향군으로 묶어 점수를 매긴다(드문 요소일수록 무겁게) ─────────
function signature(sd){
 if(!sd||!sd.dayMaster)return null;
 var CL=root.MantraChartLines,FREQ=CL&&CL.FREQ||{},parts={},bonus={},score={},src={};
 var rarity=function(n){var f=FREQ[n];return f?Math.min(3,Math.sqrt(1500/Math.max(f,30))):1;};
 var add=function(kind,name,w){var fam=D.MAP[kind]&&D.MAP[kind][name];if(!fam||!(w>0))return;if(kind==='tg'||kind==='group')bonus[fam]=(bonus[fam]||0)+w;else (parts[fam]=parts[fam]||[]).push(w);(src[fam]=src[fam]||[]);var shown=DISPLAY[name]||name;if(src[fam].indexOf(shown)<0)src[fam].push(shown);};
 (sd.specialStars||[]).forEach(function(s){if(s&&s.name)add('star',s.name,rarity(s.name));});
 Object.keys(sd.sinsal12||{}).forEach(function(k){var n=sd.sinsal12[k];if(typeof n==='string')add('s12',n,rarity(n));});
 [].concat(sd.combinations||[],sd.clashes||[]).forEach(function(r){if(r&&r.type)add('rel',r.type,rarity(r.type)*0.8);});
 Object.keys(sd.tenGods||{}).forEach(function(k){var v=Number(sd.tenGods[k]);if(v>=20)add('tg',k,v/20);});
 var g=sd.groups||{},top=Object.keys(g).sort(function(a,b){return g[b]-g[a];})[0];if(top)add('group',top,Number(g[top])/25);
 // 같은 성향군에 묶인 요소가 많아도 기여도 상위 2개만 더한다(십성·십성군은 따로 더한다).
 D.ORDER.forEach(function(f){var top2=(parts[f]||[]).slice().sort(function(a,b){return b-a;}).slice(0,2).reduce(function(x,y){return x+y;},0);score[f]=top2+(bonus[f]||0);});
 var fams=D.ORDER.filter(function(f){return score[f]>0;}).sort(function(a,b){return score[b]-score[a]||D.ORDER.indexOf(a)-D.ORDER.indexOf(b);}).slice(0,3);
 if(fams.length<2)return null;
 var pair=D.P[fams[0]+'+'+fams[1]]||D.P[fams[1]+'+'+fams[0]]||'';
 return {top:fams.map(function(f){return {key:f,label:D.F[f].label,core:D.F[f].core,sources:(src[f]||[]).slice(0,3),score:Math.round(score[f]*10)/10};}),pair:pair,band:sd.strength&&D.BAND[sd.strength.band]||''};
}
function feedback(part,label,force){if(force!==true)return '';return '<div class="part-feedback" data-part="'+esc(part)+'"><span>'+esc(label||'내 얘기 같나요?')+'</span><button type="button" data-part-feedback="agree">맞아요</button><button type="button" data-part-feedback="disagree">아니에요</button><em data-part-status></em></div>';}
// ───────── 개인화 문단 판별(반응 버튼용): 사주 요소 문장·일간/월지/용신 문장 ─────────
// 예전 문형(이 장에서도 …)과 2026-11-23 문형(chart-lines AGAIN: 앞에서 본 … / 이 주제에서도 / 이 이야기에도 / 이 주제로) 모두 알아본다
var AGAIN=/^([가-힣]+?)(?:은|는) 이 장에서도|^([가-힣]+)의 (?:결이|흔적은|영향이|결은|힘은|기운이) (?!이 (?:주제|이야기))|^이 장에서도 ([가-힣]+)의 |^앞에서 본 ([가-힣]+?)(?:의 힘)?(?:이|가) 여기서|^([가-힣]+?)(?:의 힘)?(?:은|는) 이 주제에서도|^([가-힣]+?)(?:의 기운)?(?:이|가) 이 이야기에도|^([가-힣]+?)(?:의 힘)?(?:을|를) 이 주제로/;
function partFor(text){
 var t=String(text||'').replace(/^[^ ]{1,41}님은 (?=사주)/,''),m;
 if((m=/^사주에 ([가-힣]+?)(?:이|가) 있어요[.]/.exec(t))||(m=/^사주 글자들 사이에 ([가-힣]+?)(?:이|가) 걸려 있어요[.]/.exec(t))||(m=/^사주에 ([가-힣]+)의 힘이 두드러져요[.]/.exec(t)))return 'el:'+m[1];
 if((m=AGAIN.exec(t)))return 'el:'+(m.slice(1).filter(Boolean)[0]);
 if(/^[갑을병정무기경신임계][목화토금수] 일간/.test(t))return 'dt:dm';
 if(/^[가-힣]+[(][자축인묘진사오미신유술해]월[)](?: 출생|에 태어나)/.test(t))return 'dt:mb';
 if(/^용신|^[목화토금수] 용신의 결|^균형을 잡아 주는 [목화토금수] 기운/.test(t))return 'dt:yong';
 return '';
}
// 시그니처 근거 목록: 별·신살·글자 관계·십성 이름을 생활 말로만 보여 준다(2026-11-24). 모르는 이름은 그대로.
var SRC_PLAIN={현침살:'날카로운 감각',홍염살:'사람을 끄는 매력',괴강살:'센 고집과 추진력',양인살:'밀어붙이는 힘',천을귀인:'어려울 때 돕는 사람',문창귀인:'글과 공부 재주',학당귀인:'배움의 복',금여록:'안정된 살림 복',태극귀인:'깊이 파고드는 성격',천문성:'빠른 눈치와 직감',복성귀인:'먹고사는 복',공망:'가끔 드는 허전함',급각살:'급하게 움직이는 편',백호대살:'갑작스러운 변동',월덕귀인:'부드럽게 풀리는 덕',천복귀인:'위기에서 풀리는 운',탕화살:'열과 불을 조심할 일',천덕귀인:'하늘이 돕는 덕',암록:'숨은 도움',건록:'스스로 버는 힘',낙정관살:'물가를 조심할 일',천주귀인:'먹을 복',천관귀인:'인정받는 복',고신살:'혼자 서는 기질',조객살:'걱정이 많은 기질',과숙살:'혼자 지내는 기질',상문살:'집안 일로 마음 쓸 일',천의성:'돌보고 고치는 재주',음양차착살:'인연이 엇갈리기 쉬움',십악대패일:'돈이 새기 쉬운 결',효신살:'기대고 싶은 마음',천라지망:'얽매이기 쉬운 자리',금신살:'날 선 결단',고란살:'혼자 견디는 기질',삼기귀인:'남다른 재주',
 장성살:'앞장서는 힘',화개살:'혼자 몰입하는 기질',지살:'움직임이 많은 기질',역마살:'이동이 잦은 기질',연살:'사람을 끄는 매력',도화살:'사람을 끄는 매력',망신살:'체면을 다칠 일',반안살:'안정된 자리 복',겁살:'갑작스러운 변화',재살:'일정이 자주 바뀌는 편',천살:'바깥일에 민감한 편',월살:'더디게 풀리는 편',육해살:'쉽게 지치는 편',
 충:'변화가 잦은 편',형:'부대끼며 크는 편',파:'막판에 틀어지기 쉬움',해:'서운함이 쌓이기 쉬움',원진:'밉다가도 끌리는 마음',귀문관:'예민한 감각',육합:'사람과 잘 손잡는 편',반합:'함께할 때 힘이 남',삼합:'여럿이 뭉칠 때 강함',방합:'한 가지에 몰두하는 편',천간합:'사람에게 잘 끌리는 편',천간충:'생각이 자주 바뀌는 편',
 비견:'내 뜻대로 하는 성격',겁재:'지기 싫어하는 마음',식신:'꾸준한 재주',상관:'솔직한 표현',편재:'통 큰 돈 감각',정재:'꼼꼼한 돈 감각',편관:'압박을 견디는 끈기',정관:'책임감',편인:'혼자 깊이 파는 성격',정인:'배우기 좋아하는 성격',비겁:'자립심',식상:'표현',재성:'돈과 결과',관성:'책임',인성:'배움과 도움'};
function srcPlain(t){return SRC_PLAIN[t]||t;}
function srcList(list){var xs=list.map(srcPlain).filter(function(x,i,a){return a.indexOf(x)===i;});return xs.filter(function(x){return !xs.some(function(y){return y!==x&&y.indexOf(x)>=0;});}).join(' · ');}   /* '바른 책임 · 책임'처럼 겹치는 짧은 이름은 뺀다 */
// ───────── 카드들 ─────────
function signatureCard(sd){
 var s=signature(sd);if(!s)return '';var name=sd.name?esc(sd.name)+'님':'이 사주';
 return '<div class="plus-card plus-signature"><h3>나의 시그니처</h3><p class="plus-lead">'+name+'을 가장 잘 설명하는 세 가지 성향이에요. 아래 장들의 풀이는 이 세 가지가 장면마다 어떻게 나타나는지를 보여 줘요.</p><ol>'+
  s.top.map(function(f){return '<li><strong>'+esc(f.label)+'</strong><span>'+esc(f.core)+'</span>'+(f.sources.length?'<small>근거: '+esc(srcList(f.sources))+'</small>':'')+'</li>';}).join('')+'</ol>'+
  (s.pair?'<p class="plus-pair">'+esc(s.pair)+'</p>':'')+(s.band?'<p>'+esc(s.band)+'</p>':'')+feedback('sig:'+s.top[0].key)+'</div>';
}
function summaryCard(sd,id){
 var s=signature(sd),rows=[];if(s)rows.push(['성향',s.top.map(function(f){return f.label;}).join(' · ')]);
 var band=sd.strength&&sd.strength.band;if(band)rows.push(['힘의 균형',(BAND_KO[band]||band)+'. '+(D.BAND[band]||'')]);
 var yong=sd.usefulElements&&sd.usefulElements.yong;if(yong&&EL_TIP[yong])rows.push(['균형을 잡아 주는 기운',(EL_KO[yong]||yong)+' 기운. '+EL_TIP[yong]+'이 생활의 중심을 잡아 줘요.']);
 var se=sd.sewoon;if(se&&se.season&&D.YEAR[se.season])rows.push([(se.year||sd.nowYear||'올해')+'년 흐름',(se.label?se.label+'. ':'')+D.YEAR[se.season]+(CONDITION[se.condition]||'')]);
 var dw=sd.currentDaewoon,dg=dwGroup(dw);if(dw&&(dg||dw.season&&DAEWOON[dw.season]))rows.push(['지금 10년 운',(dw.startYear?dw.startYear+'~'+dw.endYear+'년. ':'')+(dg?DW_GROUP[dg][1]:DAEWOON[dw.season])]);
 if(!rows.length)return '';
 var hourUnknown=sd.pillars&&!sd.pillars.hour||sd.reviewConditions&&sd.reviewConditions.hourUnknown;
 return '<div class="plus-card plus-summary"><h3>한 장 요약</h3><dl>'+rows.map(function(r){return '<dt>'+esc(r[0])+'</dt><dd>'+esc(r[1])+'</dd>';}).join('')+'</dl>'+(noteOnce(sd,id)||hourUnknown?'<p class="plus-note">'+esc(noteOnce(sd,id)?TIMING_NOTE:'')+(hourUnknown?' 출생 시간이 없어 시주(일의 마무리·말년·자녀와 관련된 자리)를 근거로 한 풀이는 정확도가 낮을 수 있어요.':'')+'</p>':'')+'</div>';
}
function lensCard(sd,topic){
 var s=signature(sd);if(!s)return '';var a=D.F[s.top[0].key].topic[topic],b=D.F[s.top[1].key].topic[topic];if(!a)return '';
 return '<div class="plus-card plus-lens"><h3>내 시그니처로 보는 '+esc(TOPIC_KO[topic]||'')+'</h3><p>'+esc(a)+'</p>'+(b&&b!==a?'<p>'+esc(b)+'</p>':'')+feedback('lens:'+topic)+'</div>';
}
function daewoonCard(sd,id){
 var dw=sd.currentDaewoon,dg=dwGroup(dw);if(!dw||!dg&&(!dw.season||!DAEWOON[dw.season]))return '';
 var list=sd.daewoon||[],idx=-1;for(var i=0;i<list.length;i++)if(list[i]&&list[i].startYear===dw.startYear)idx=i;var nx=idx>=0?list[idx+1]:null,ng=dwGroup(nx);
 var task=dg?(dw.pull.tg&&TG_TASK[dw.pull.tg]||DW_GROUP[dg][2]):dw.stemTG&&TG_TASK[dw.stemTG];
 var lines=[dg?DW_GROUP[dg][1]:DAEWOON[dw.season]];if(task)lines.push(task);
 if(nx&&nx.startYear&&(ng||nx.season&&SEASON_KO[nx.season]))lines.push('다음 10년 운은 '+nx.startYear+'년부터 '+(ng?(ng===dg?'지금과 비슷하게 이어져요. 한 번 더 '+DW_GROUP[ng][0]+'이에요.':DW_GROUP[ng][0]+'으로 넘어가요.'):SEASON_KO[nx.season]+'로 바뀌어요.')+(sd.nowYear&&nx.startYear>sd.nowYear?' 앞으로 '+(nx.startYear-sd.nowYear)+'년이 남았으니, 지금 할 일은 그 안에 마쳐 두는 게 좋아요.':''));
 return '<div class="plus-card plus-daewoon"><h3>이번 대운 10년의 과제</h3><p class="plus-lead">'+esc('지금 10년 운 · '+(dw.startYear||'')+'~'+(dw.endYear||'')+' · '+(dg?DW_GROUP[dg][0]:SEASON_KO[dw.season]||''))+'</p>'+lines.map(function(t){return '<p>'+esc(t)+'</p>';}).join('')+(noteOnce(sd,id)?'<p class="plus-note">'+esc(TIMING_NOTE)+'</p>':'')+feedback('lens:daewoon')+'</div>';
}
// 2026-12-05 같은 문장이 달마다 이어지면 묶는다: 문장이 같은 연속한 달은 한 칸('3~5월'), 조건 문장만 같으면 둘째 달부터 짧게
var COND_AGAIN={주의:[' 이달도 속도를 한 단계 낮춰 가세요.',' 아직 버거운 때라, 보내기 전 확인은 이달에도 빼먹지 마세요.'],부담:[' 이달도 쉬는 시간이 먼저예요.',' 지금 벌이면 수습할 일만 늘어나니, 새 일은 아직 미뤄 두세요.'],순풍:[' 이달도 일이 순하게 풀리니, 미루던 일이 있다면 지금 꺼내세요.',' 이달까지 순하게 이어지니, 쉬기만 하기에는 아까운 달이에요.']};
function calendarCard(sd,id){
 var months=(sd.monthlyLuck||[]).filter(function(m){return m&&m.month&&m.season;}).slice(0,12);if(!months.length)return '';
 var groups=[],prevCond='',ca=0;months.forEach(function(m){var base=(SEASON_MONTH[m.season]||'')+(TG_MONTH[m.stemTG]?' '+TG_MONTH[m.stemTG]+'.':''),cond=CONDITION[m.condition]||'',g=groups[groups.length-1];
  if(g&&g.base===base&&g.condKey===m.condition&&!m.isNow&&!g.now){g.last=m;return;}
  var ct=cond&&m.condition===prevCond&&COND_AGAIN[m.condition]?COND_AGAIN[m.condition][(ca++)%2]:cond;prevCond=m.condition||'';
  groups.push({first:m,last:m,base:base,condKey:m.condition,text:base+ct,now:!!m.isNow,label:m.label||SEASON_KO[m.season]||''});});
 var when=function(g){return g.first===g.last?g.first.year+'.'+g.first.month+'월':g.first.year+'.'+g.first.month+'~'+(g.last.year!==g.first.year?g.last.year+'.':'')+g.last.month+'월';};
 return '<div class="plus-card plus-calendar"><h3>앞으로 12개월 테마 달력</h3><p class="plus-lead">달마다 무엇을 하면 좋은지 적었어요. 할 일이 같은 달은 한 칸으로 묶었어요.</p><ol>'+
  groups.map(function(g){return '<li'+(g.now?' class="is-now"':'')+'><b>'+esc(when(g))+(g.now?' (이번 달)':'')+'</b><em>'+esc(g.label)+'</em><span>'+esc(g.text)+'</span></li>';}).join('')+
  '</ol>'+(noteOnce(sd,id)?'<p class="plus-note">'+esc(TIMING_NOTE)+'</p>':'')+feedback('lens:calendar')+'</div>';
}
function planItems(sd){
 var s=signature(sd);if(!s)return [];var weeks=[];
 s.top.forEach(function(f,i){weeks.push({title:(i+1)+'주차 · '+f.label+' 다루기',items:D.F[f.key].practice.slice(0,3)});});
 var yong=sd.usefulElements&&sd.usefulElements.yong,last=['30일 동안 가장 잘 맞았던 습관 하나를 다음 달에도 이어 가기'];if(yong&&EL_TIP[yong])last.unshift(EL_TIP[yong]+'을 하루 10분 넣기');
 weeks.push({title:'4주차 · 균형 잡기',items:last});return weeks;
}
function planKey(sd){var s=signature(sd);return 'mt-plan-'+((sd.dayPillar&&sd.dayPillar.ko)||(sd.pillars&&sd.pillars.day&&sd.pillars.day.ko)||'x')+'-'+(s?s.top.map(function(f){return f.key;}).join('.'):'');}
function readPlan(key){try{return JSON.parse(root.localStorage&&root.localStorage.getItem(key)||'{}')||{};}catch(e){return {};}}
function checklistCard(sd){
 var weeks=planItems(sd);if(!weeks.length)return '';var key=planKey(sd),done=readPlan(key),n=0;
 return '<div class="plus-card plus-plan" data-plan-key="'+esc(key)+'"><h3>나만의 30일 실천 체크리스트</h3><p class="plus-lead">내 시그니처에서 뽑은 습관이에요. 체크는 이 기기에만 저장돼요.</p>'+
  weeks.map(function(w){return '<fieldset><legend>'+esc(w.title)+'</legend>'+w.items.map(function(t){var id='p'+(n++);return '<label><input type="checkbox" data-plan-item="'+id+'"'+(done[id]?' checked':'')+'> '+esc(t)+'</label>';}).join('')+'</fieldset>';}).join('')+feedback('lens:plan','이 계획, 나에게 맞나요?')+'</div>';
}
function html(c){
 var id=c&&(c.editorialContractId||c.id),sd=c&&c.readingVisualData,t=topicOf(id);if(!t||!sd||!sd.dayMaster)return '';
 if(id==='timeline_self_01')return signatureCard(sd)+summaryCard(sd,id);
 if(id==='timeline_self_20')return daewoonCard(sd,id);
 if(id==='timeline_self_21')return calendarCard(sd,id);
 if(id==='timeline_remedy_07')return checklistCard(sd);
 if(t.n===1&&t.topic!=='self'&&t.topic!=='creative')return lensCard(sd,t.topic);
 return '';
}
// ───────── 클릭 처리: 반응 버튼(측정), 체크리스트(이 기기 저장) ─────────
var installed=false;
function install(){
 if(installed||!root.document)return;installed=true;
 root.document.addEventListener('click',function(e){var b=e.target&&e.target.closest&&e.target.closest('[data-part-feedback]');if(!b)return;var box=b.closest('[data-part]'),sec=b.closest('[data-sc]'),chapter=sec&&sec.getAttribute('data-sc')?sec.getAttribute('data-sc').split('_text_')[0]:'';
  if(!box||!chapter)return;try{if(R.Analytics)R.Analytics.trackEvent('part_feedback',{chapter:chapter,part:box.getAttribute('data-part'),answer:b.getAttribute('data-part-feedback')});}catch(x){}
  var st=box.querySelector('[data-part-status]');if(st)st.textContent='알려 주셔서 고마워요.';box.querySelectorAll('button').forEach(function(x){x.disabled=true;});});
 root.document.addEventListener('change',function(e){var i=e.target;if(!i||!i.getAttribute||!i.getAttribute('data-plan-item'))return;var card=i.closest('[data-plan-key]');if(!card)return;var key=card.getAttribute('data-plan-key'),done=readPlan(key);done[i.getAttribute('data-plan-item')]=!!i.checked;try{root.localStorage&&root.localStorage.setItem(key,JSON.stringify(done));}catch(x){}});
}
install();
R.ReadingPlus={html:html,signature:signature,partFor:partFor,feedback:feedback,planItems:planItems,version:'reading-plus-20261026-1'};
})(typeof window!=='undefined'?window:globalThis);
