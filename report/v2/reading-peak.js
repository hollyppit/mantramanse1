/* Existing Mantra assessments only. No AI calls, new astrology calculation, or success scores. */
(function(root){
'use strict';
var R=root.ReportV2=root.ReportV2||{};
var labels={opportunity:'새 일을 꺼내기 좋은 때',expansion:'해오던 일을 넓히기 좋은 때',harvest:'해온 일의 대가를 챙길 때',accumulation:'배워둔 실력을 단단히 만들 때',transition:'방법과 방향을 바꿔볼 때',defense:'생활과 약속을 지킬 때'};
var scenes={
 opportunity:{example:'예를 들어 혼자 만들어 두고 아무한테도 안 보여 준 작업물, 이때 꺼내는 거예요. 관심만 두던 회사에 지원서를 넣는 것도 이때예요. "아직 부족한데"는 핑계예요. 지금 보여 줄 결과 하나면 충분해요.',risk:'제안이 몰리면 다 받고 싶어지죠. 그러다 시작한 일은 다섯 개, 끝낸 일은 하나도 없는 게 이 시기의 함정이에요. 끝낼 일 하나부터 고르세요.',practice:'보여 줄 작업물 하나, 연락할 사람 한 명. 이번 달 안에 둘 다 실제로 꺼내세요.'},
 expansion:{example:'예를 들어 이미 잘 팔리는 상품을 한 종류 더 내거나, 익숙한 일에서 담당 고객을 늘리는 식이에요. 처음 해 보는 일을 벌일 때가 아니라, 해 본 일을 키울 때예요.',risk:'일을 더 받으면 매출보다 일정과 비용이 먼저 불어나요. "이 정도는 혼자 하지" 하다가 밀린 주문까지 다 떠안게 돼요. 맡을 양부터 정하세요.',practice:'더 맡고 싶은 일 하나에 실제로 드는 시간과 돈을 계산해 보세요. 숫자가 버티는 만큼만 제안하는 거예요.'},
 harvest:{example:'예를 들어 쌓아 둔 작업물을 모아 연봉 협상 자리에 들고 가거나, 오래 해 온 거래의 가격을 다시 정하는 식이에요. "잘했어" 한마디 듣고 끝내면 이 시기를 그냥 날리는 거예요.',risk:'평가 잘 받으려고 새 일을 계속 떠안으면, 정작 끝낸 일의 값은 아무도 안 챙겨 줘요. 받을 돈과 정산 날짜부터 확인하세요.',practice:'최근 끝낸 일 세 가지를 한 장에 정리하고, 보상 얘기를 꺼낼 날을 정하세요. 말 안 하면 아무도 안 올려 줘요.'},
 accumulation:{example:'예를 들어 현장에서 자꾸 막히던 일을 제대로 배우고, 배운 방법을 다음 업무에 바로 써 보는 식이에요. 한 번에 크게 버는 때가 아니라 "그건 그 사람한테 물어봐" 소리를 듣는 실력을 쌓는 때예요.',risk:'공부만 늘고 써먹지 않으면 준비만 하다 시기가 끝나요. 자격증 이름 하나 더 모으는 건 실력이 아니에요. 배운 걸로 끝낼 일을 정하세요.',practice:'배우고 싶은 것 하나를 골라 이번 주 업무나 취미에 한 번 써 보세요. 어디가 쉬워지고 어디서 다시 막혔는지가 다음 공부 목록이에요.'}
};
function fit(p){var n=p.assessment&&p.assessment.fitScore;return typeof n==='number'&&Number.isFinite(n)?n:({순풍:2,보통:1,주의:-1,부담:-2}[p.condition]||0);}
function eligible(p){return !!scenes[p.season]&&p.startAge<80&&['순풍','보통'].includes(p.condition)&&!(p.assessment&&p.assessment.defense);}
function reason(p,sd){
 var rs=p.assessment&&p.assessment.reasons||[],positive=rs.filter(function(t){return /→ 보완$/.test(t);}),parts=[];
 if(positive.some(function(t){return /억부/.test(t);})){
  parts.push(sd.strength&&sd.strength.band==='신약'?'원래 사주는 일과 책임의 무게가 큰 편이라, 혼자 이 악물고 버틴 날이 많았을 가능성이 커요. 이 시기에는 나를 받쳐 주는 힘이 들어와 비로소 숨통이 트여요.':sd.strength&&sd.strength.band==='신강'?'원래 사주에는 내 뜻대로 밀고 나가는 힘이 이미 넘쳐요. 이 시기에는 그 힘이 헛돌지 않고 일과 결과로 이어지는 길이 열려요.':'원래 사주가 한쪽으로만 쏠리지 않도록, 이 시기가 균형을 잡아 줘요.');
 }
 var climate=positive.find(function(t){return /조후/.test(t);});
 if(climate)parts.push(/더운 원국/.test(climate)?'사주를 자동차에 빗대면 뜨겁게 달아오른 엔진에 냉각수가 들어오는 때예요. 원래 사주에 몰린 열기를 이 시기가 가라앉혀 줘요.':/찬 원국/.test(climate)?'사주를 자동차에 빗대면 차갑게 식은 엔진이 예열되는 때예요. 원래 사주가 차가운 쪽이라, 이 시기가 시동이 걸리게 데워 줘요.':'원래 사주의 차고 더운 쪽을 이 시기가 고르게 맞춰 주는 때예요.');
 if(!parts.length)parts.push('원래 사주와 맞대 보면, 이 시기는 무리하는 쪽보다 내 힘이 제대로 먹히는 쪽으로 계산됐어요.');
 return parts.slice(0,2).join(' ')+' 그래서 '+labels[p.season]+'로 읽어요.';
}
// 그래프(reading-text.js rankedTiming, '인생' 흐름)와 같은 점수·같은 '지금' 기준으로 고른다. 그래프 순위와 풀이가 어긋나지 않게.
// 2026-11-28 만세력(reading-text.js 없음)에서도 같은 점수: reading-text.js timingScore(p,'life')와 같은 식(적합값 + 계절 가산 − 충). tests/weapon-chapters-sim.cjs 가 둘이 같은지 본다
function lifeScore(p){var f=p.assessment&&typeof p.assessment.fitScore==='number'?p.assessment.fitScore:({순풍:25,보통:5,주의:-15,부담:-25}[p.condition]||0),n=50+Math.max(-30,Math.min(40,f))*0.9+({opportunity:5,expansion:6,harvest:6,accumulation:2}[p.season]||0);if((p.relations||[]).some(function(r){return r&&/충/.test(r.type||'');}))n-=6;return Math.round(Math.max(5,Math.min(99,n)));}
// 세운·월운: reading-text.js luckScore(x,'life')와 같은 식(흐름 상태 + 계절 가산 − 충)
function luckLife(x){var c=({순풍:8,보통:0,주의:-8,부담:-12}[x.condition]||0),n=50+c*1.6+({opportunity:6,expansion:7,harvest:7,accumulation:3}[x.season]||0);if((x.relations||[]).some(function(r){return r&&/충/.test(r.type||'');}))n-=8;return Math.round(Math.max(5,Math.min(99,n)));}
// 엔진 운 기둥(대운·세운·월운 x)에서 바로: saju-data.js 와 같은 재료(적합값·흐름 상태·계절·충)로 같은 점수. unit 'daeun' 이면 대운 식
function seasonEv(ev){var f=ev&&ev.flow;if(!f)return null;if(f.overlays&&f.overlays.defense&&f.overlays.defense.active)return 'defense';if(f.overlays&&f.overlays.volatility&&f.overlays.volatility.active)return 'transition';return f.primaryFlow||null;}
function lifeOf(M,ch,x,unit){if(!x||!x.ev||!x.ev.flow)return null;var rel=[];try{rel=(M.luckRelations(ch,x).rels||[]);}catch(e){rel=[];}var o={assessment:{fitScore:x.ev.flow.condition.fitScore},condition:x.ev.flow.condition.name,season:seasonEv(x.ev),relations:rel};return unit==='daeun'?lifeScore(o):luckLife(o);}
function scoreOf(p){var T=R.ReadingText;return T&&T.timingScore?T.timingScore(p,'life'):lifeScore(p);}
function tierName(n){var T=R.ReadingText;return T&&T.tierOf?T.tierOf(n).n:(n>=65?'좋음':n>=45?'무난':'조심');}
function curIndex(rows,sd){var T=R.ReadingText,cd=sd.currentDaewoon;if(cd){var k=rows.indexOf(cd);if(k<0)k=rows.findIndex(function(p){return p.startDate&&p.startDate===cd.startDate;});if(k>=0)return k;}return T&&T.currentIndex?T.currentIndex(rows,sd.nowYear||new Date().getFullYear()):-1;}
function ageOf(p){var a=Math.floor(p.startAge);return a+'~'+(a+10)+'세';}
var ORD=['첫째','둘째','셋째'];
var EDGE={opportunity:'새로 해볼 일을 실제로 꺼내는 데',expansion:'이미 해본 일을 더 넓게 쓰는 데',harvest:'끝낸 일을 평가와 보상으로 연결하는 데',accumulation:'다음에도 써먹을 실력을 남기는 데',transition:'방법과 방향을 바꿔 새 판을 짜는 데',defense:'흔들리지 않게 기반을 지키는 데'};
var EDGE_DO={opportunity:'먼저 던진 작은 제안이 다음 만남으로 이어지게, 답을 받으면 후속 약속까지 잡으세요. 제안만 하고 끝내는 게 제일 아까워요.',expansion:'잘되는 방법은 다른 일에도 그대로 옮겨 쓰세요. 순서와 걸린 시간을 남겨 두면 두 번째부터는 품이 반으로 줄어요.',harvest:'결과는 기록으로 남아야 값이 돼요. 칭찬받은 내용과 실제 보상을 따로 확인하세요.',accumulation:'한 번 익힌 방법을 다음 작업에 바로 또 써 보세요. 손에 붙어야 실력이에요.',transition:'바꾸고 싶은 것 딱 하나만 정하고, 바꾼 뒤 뭐가 나아졌는지 확인하세요.',defense:'고정비와 이미 맡은 일부터 정리하세요. 새 기회가 와도 받을 여유가 없으면 그림의 떡이에요.'};
// 2026-12-31(사용자): 특기는 보조 — 전성기 순위는 다시 흐름 점수로만 고른다(아래 기량 경로는 꺼 둠).
// 2026-11-28 기량 반영: ctx{M,ch,now}가 있고 주특기 블록 스위치가 켜져 주특기가 확정이면, 바람(인생 흐름 점수)·기량(1순위 주특기 대운 발현도)로 고른다.
//  갈래 순서 전성기(기량 오름+바람 좋음) > 발휘기(기량 오름+바람 무난) > 순항기(기량 쉼+바람 좋음) > 정비기, 같은 갈래는 바람 점수 → 기량 세기 → 이른 구간. 점수는 더하지 않는다.
var QN=['전성기','발휘기','순항기','돌파기','정비기'];
function qOf(x){if(!x.b)return 9;var k=x.n>=65?'good':x.n>=45?'ok':'care';return x.b.sharp?(k==='good'?0:k==='ok'?1:3):(k==='good'?2:4);}
function ira(w){var c=String(w).charCodeAt(String(w).length-1)-0xAC00;return w+(c>=0&&c%28?'이라':'라');}
function build(sd,name,ctx){
 sd=sd||{};
 var periods=(sd.daewoon||[]).filter(function(p){return Number.isFinite(p.startYear)&&Number.isFinite(p.endYear)&&Number.isFinite(p.startAge)&&typeof p.season==='string';}),now=sd.nowYear||new Date().getFullYear(),nm=String(name||'').trim().replace(/님$/,'')||'사용자';
 var rows=periods.filter(function(p){return p.startAge<90;}),ci=curIndex(rows,sd);
 var BL=null;if(false)try{BL=ctx&&ctx.blades?ctx.blades:ctx&&R.WeaponChapters&&R.WeaponChapters.daeunBlades?R.WeaponChapters.daeunBlades(ctx.M,ctx.ch,ctx.now||Date.now()):null;}catch(e){BL=null;}   // ctx.blades: 만세력이 같은 방식(1순위 주특기 대운 발현도)으로 만든 표
 var scored=rows.map(function(p,i){return {p:p,i:i,n:scoreOf(p),cur:i===ci,past:ci>=0?i<ci:p.endYear<now,b:BL&&BL[p.startYear]||null};});
 var blade=!!BL&&scored.some(function(x){return x.b;});
 var shift=sd.daewoonShift,ending=shift&&shift.phase==='ending';
 // 교운기라 지금 대운이 1년 안에 끝나면 '앞으로의 시기'에서 뺀다(그래프 순위도 같은 기준).
 var ok=function(x){return !(['주의','부담'].indexOf(x.p.condition)>=0)&&!(x.p.assessment&&x.p.assessment.defense);};
 var ahead=scored.filter(function(x){return !x.past&&x.p.startAge<80&&!(x.cur&&ending)&&ok(x);});
 // 2026-12-06 '너무 먼 전성기' 피드백: 지금 10년 운과 앞으로 25년 안에 시작하는 10년 운을 먼저 본다. 그 안에 좋은 시기가 없을 때만 더 멀리
 var nearA=ahead.filter(function(x){return x.cur||x.p.startYear<=now+25;});if(nearA.some(function(x){return blade?qOf(x)<=2:x.n>=45;}))ahead=nearA;
 var past=!ahead.length&&scored.length>0,pool=(past?scored.filter(ok):ahead).slice().sort(blade?function(a,b){return qOf(a)-qOf(b)||b.n-a.n||((b.b&&b.b.power)||0)-((a.b&&a.b.power)||0)||a.i-b.i;}:function(a,b){return b.n-a.n||a.i-b.i;});
 var picks=blade?pool.filter(function(x){return qOf(x)<=2;}).slice(0,3):pool.filter(function(x){return x.n>=65;}).slice(0,3);if(picks.length<2)picks=pool.filter(function(x){return x.n>=45;}).slice(0,Math.max(2,picks.length));
 var top=picks[0]||null,chron=picks.slice().sort(function(a,b){return a.i-b.i;}),curX=scored.filter(function(x){return x.cur;})[0]||null,G=root.MantraLuckReading&&root.MantraLuckReading.gods||{};
 var eun=function(w){var c=w.charCodeAt(w.length-1)-0xAC00;return w+(c>=0&&c%28?'은':'는');};
 var core0=function(p){return reason(p,sd).replace(/ 그래서 [^.]*로 읽어요\.$/,'');};
 var when=function(x){return x.cur?'지금부터 '+x.p.endYear+'년까지':x.p.startYear+'~'+x.p.endYear+'년';};
 var title=!top?nm+'님, 솔직히 지금 계산된 대운 가운데 크게 밀어 주는 때는 안 보여요. 판을 넓히기보다 다지는 쪽이 이기는 흐름이에요.':past?nm+'님이 지나온 흐름에서 제일 잘나갔던 때는 '+when(top)+'('+ageOf(top.p)+')였어요. 그때 통했던 방식, 아직 버리지 마세요.':picks.length>1?nm+'님 인생에 크게 한판 벌일 때는 '+picks.length+'번 와요. 그중 제일 센 판은 '+when(top)+'('+ageOf(top.p)+')예요.':nm+'님이 앞으로 제대로 힘을 쓸 때는 '+when(top)+'('+ageOf(top.p)+')예요. '+labels[top.p.season]+'라, 이때 안 움직이면 아까운 거예요.';
 var paras=chron.map(function(x,k){var g=G[x.p.stemTG],rc=core0(x.p),same=chron.slice(0,k).some(function(y){return core0(y.p)===rc;});return (chron.length>1?ORD[k]+', ':'')+when(x)+'('+ageOf(x.p)+', '+x.p.ganzhi+' 대운)은 '+(blade?'바람(인생 흐름 그래프) ':'그래프 ')+x.n+'점으로 \''+tierName(x.n)+'\' 구간이에요'+(x===top&&chron.length>1?(blade?'(바람과 기량이 가장 잘 맞아요)':'(가장 높아요)'):'')+'. '+(blade&&x.b?'주특기 기량은 \''+x.b.levelK+'\''+ira(x.b.levelK).slice(x.b.levelK.length)+' '+QN[qOf(x)]+'에 해당해요. ':'')+(g?'\''+x.p.stemTG+'\'의 흐름이 들어와 '+g[0].replace(/시기예요\.$/,'시기라, ')+labels[x.p.season]+'예요. ':labels[x.p.season]+'예요. ')+(same?['','원래 사주를 받쳐 주는 방식은 앞 시기와 같아요.','이 시기도 같은 이유로 원래 사주에 힘을 보태요.'][k]||'':rc);});
 var ymd=function(d){return Number(d.slice(0,4))+'년 '+Number(d.slice(5,7))+'월';};
 if(top&&!past&&curX&&ending&&shift.to)paras.push('지금 지나는 '+curX.p.ganzhi+' 대운(그래프 '+curX.n+'점)은 '+ymd(shift.date)+'에 끝나서 앞으로의 순위에서는 뺐어요. 지금은 대운이 '+shift.from.ganzhi+'에서 '+shift.to.ganzhi+'로 바뀌는 교운기예요. 바뀌는 앞뒤 1년쯤은 두 흐름이 섞여서 새 흐름이 바로 체감되진 않아요. 지금은 벌이기보다 마무리하는 일이 다음 10년의 밑천이에요.');
 else if(top&&!past&&curX&&picks.indexOf(curX)<0)paras.push('지금 지나는 '+curX.p.ganzhi+' 대운은 그래프 '+curX.n+'점으로 \''+tierName(curX.n)+'\' 구간이에요. 솔직히 지금이 전성기는 아니에요. 대신 지금 쌓는 실력과 사람이 위 시기에 그대로 쓰여요.'+(shift&&shift.to?' 대운이 '+ymd(shift.date)+' 무렵 '+shift.from.ganzhi+'에서 '+shift.to.ganzhi+'로 막 바뀐 교운기라, 새 흐름이 자리 잡는 데 1년쯤 걸릴 수 있어요.':''));
 var kind=top&&scenes[top.p.season];
 var reality=top?paras.join('\n\n')+'\n\n'+(past?'이 구간은 이미 지나갔어요. 그때 먹혔던 방법 가운데 하나는 지금도 먹혀요. 그걸 골라 다시 꺼내 쓰세요.':kind?kind.example:''):periods.length?'대운표에서 지금 지나는 시기부터 보세요. 일정과 지출이 흔들리는데 새 일을 또 늘리는 게 제일 위험해요. 맡은 일부터 정리하세요.':'대운 계산값이 없어 구체적인 연도를 고르지 않았어요. 출생 정보를 확인한 뒤 대운표에서 시기를 살펴보세요.';
 var first=chron.filter(function(x){return !x.cur;})[0];
 var strength=top?'가장 센 시기의 무기는 '+EDGE[top.p.season]+' 있어요. '+EDGE_DO[top.p.season]+(first&&first!==top&&!past?' 그보다 먼저 오는 '+first.p.startYear+'~'+first.p.endYear+'년은 '+labels[first.p.season]+'라, 그때 만든 결과가 다음 판의 밑천이에요.':''):'지금 자꾸 막히는 일 하나만 제대로 익혀 두세요. 같은 부탁이 또 올 때, 처음부터 헤매는 사람과 차이가 벌어져요.';
 var core={title:title,reality:reality.replace(/\n\n$/,''),strength:strength,risk:kind?kind.risk:'"좋은 때 오면 할게"는 미루기의 다른 이름이에요. 휴식과 생활 정리는 지금 하세요.',reinforce:top?'전성기는 날짜가 와서 되는 게 아니에요. 그때 끝낼 일을 미리 정해 둔 사람한테만 전성기예요. '+(past?'예전에 통했던 방법을 지금 생활에 맞게 작게 다시 써 보세요.':'아래 행동 하나를 이번 주 일정에 실제로 넣으세요.'):'생활비와 잡힌 일정부터 확인하세요. 새로 맡을 수 있는 양은 그다음에 정하는 거예요.',practice:kind?kind.practice:'이번 주 제일 버거운 일 하나를 골라, 줄일 부분과 남한테 부탁할 부분을 나누세요. 혼자 다 지는 게 능력은 아니에요.',why:(blade?'두 값을 따로 봅니다. 바람은 대운 계산값(적합값)을 0~100으로 옮긴, 위 그래프와 같은 인생 흐름 점수예요. 기량은 같은 대운에 1순위 주특기가 얼마나 살아나는지(주특기 발현도)예요. 지금 또는 앞으로 올 80세 미만 시작 대운 중 상태가 주의·부담이거나 방어 신호가 있는 구간을 빼고, 전성기(기량 오름 + 바람 좋음 65점 이상) → 발휘기(기량 오름 + 바람 무난 45점 이상) → 순항기(기량 쉼 + 바람 좋음) 순서로 최대 3개 고릅니다. 같은 갈래 안에서는 바람 점수, 기량 세기, 이른 구간 순이에요. 2개가 안 되면 바람 \'무난\'(45점) 이상에서 채웁니다. 두 값은 더하지 않습니다.':'대운 계산값(적합값)을 0~100으로 옮긴, 위 그래프와 같은 인생 흐름 점수를 씁니다. 지금 또는 앞으로 올 80세 미만 시작 대운 중 상태가 주의·부담이거나 방어 신호가 있는 구간을 빼고, \'좋음\'(65점) 이상을 높은 순으로 최대 3개 고르고, 2개가 안 되면 \'무난\'(45점) 이상에서 채웁니다. 동점은 이른 구간을 우선합니다.')+' 앞으로 올 구간이 없으면 지난 구간을 보여줍니다. 지금 대운은 오늘 날짜가 대운 시작일~다음 대운 시작일 사이인 것으로 봅니다.'+(picks.length?'\n선정: '+picks.map(function(x){return x.p.ganzhi+' '+x.p.startYear+'~'+x.p.endYear+' '+x.n+'점'+(blade&&x.b?' · 기량 '+x.b.levelK+' · '+QN[qOf(x)]:'');}).join(' · ')+'\n'+(top.p.assessment&&top.p.assessment.reasons||[]).join('\n'):'')+'\n실제 성취가 보장되는 날짜는 아니며 출생시각과 계산 기준에 따라 구간이 달라집니다.'};
 return {id:'timeline_self_peak',base:'timeline_self_peak',title:'내 인생의 전성기는 언제?',kind:'life',editorialTopicId:'self',aiEnabled:false,readingSupplementary:true,readingDeferred:false,readingProvider:'local-engine-luck',readingCore:core,readingParagraphs:Object.keys(core).map(function(k){return {role:k,text:core[k]};}),readingVisualData:{name:nm,peakPeriods:periods,peakLabels:labels,peakSelected:top&&top.p.startYear,peakPicks:chron.map(function(x){return x.p.startYear;}),peakOrder:blade?picks.map(function(x){return x.p.startYear;}):null,peakDetail:picks.map(function(x){return {y:x.p.startYear,n:x.n,tier:tierName(x.n),levelK:x.b?x.b.levelK:'',kind:blade&&x.b?QN[qOf(x)]:'',q:blade?qOf(x):9};}),peakRule:blade?'blade':'wind',nowYear:now},scenes:R.ReadingFlow?R.ReadingFlow.scenes(core,'timeline_self_peak'):[]};
}
function add(rep,sd,name,ctx){if(!rep||!sd||rep.chapters.some(function(c){return c.id==='timeline_self_peak';}))return rep;var i=rep.chapters.findIndex(function(c){return c.editorialContractId==='timeline_self_20';});if(i<0)i=rep.chapters.findIndex(function(c){return c.editorialContractId==='timeline_self_21';});if(i<0)i=rep.chapters.findIndex(function(c){return c.editorialTopicId==='self';});if(i<0)return rep;var c=build(sd,name,ctx);c.act=rep.chapters[i].act;rep.chapters.splice(i+1,0,c);rep.chapters.forEach(function(c,j){c.no=j+1;});return rep;}
R.PeakReading={build:build,add:add,eligible:eligible,reason:reason,lifeScore:lifeScore,luckLife:luckLife,lifeOf:lifeOf};
})(typeof window!=='undefined'?window:globalThis);
