/* '내 사주로 더 깊게' 층. 장마다 사주 값(가장 센 기운·가장 약한 기운·일간의 힘·나를 채워 주는 기운·지금 대운)에 맞는 문단을 붙인다.
   문안은 reading-depth-data-*.js 가 R.ReadingDepthData[장 id]에 등록한다. 값은 엔진이 계산한 것만 읽고 새로 해석하지 않는다. */
(function(root){'use strict';var R=root.ReportV2=root.ReportV2||{};
var GROUPS=['비겁','식상','재성','관성','인성'],BANDS=['신강','중화','신약'],ELS=['목','화','토','금','수'];
var GLOSS={비겁:'내 편·경쟁·자기 힘',식상:'표현·재주',재성:'돈·현실',관성:'책임·자리',인성:'배움·보호'};
var EL_GLOSS={목:'성장·시작',화:'표현·열기',토:'안정·중심',금:'결단·정리',수:'지혜·흐름'};
var TG_GROUP={비견:'비겁',겁재:'비겁',식신:'식상',상관:'식상',편재:'재성',정재:'재성',편관:'관성',정관:'관성',편인:'인성',정인:'인성'};
var BAND_LEADS={신강:['내 힘이 센 편이라는 계산이 나왔어요.','일간을 받치는 힘이 넉넉한 편이에요.','내 중심이 단단한 쪽으로 계산됐어요.','스스로 밀고 나갈 힘이 충분한 편이에요.','기운이 안에서 꽉 차 있는 쪽이에요.','내 힘이 남는 쪽에 가까워요.'],중화:['내 힘이 한쪽으로 치우치지 않은 편이에요.','힘의 균형이 비교적 잘 잡혀 있어요.','강하지도 약하지도 않은 중간 지점에 있어요.','기운이 고르게 퍼져 있는 편이에요.','상황에 따라 힘이 오르내리는 균형형이에요.','어느 한쪽으로 크게 기울지 않았어요.'],신약:['내 힘이 상대적으로 여린 편이에요.','일간을 받치는 힘이 조금 모자란 편이에요.','내 힘이 쉽게 소진되는 쪽으로 계산됐어요.','도움이 있을 때 더 잘 서는 편이에요.','기운이 바깥으로 많이 흘러 나가는 쪽이에요.','내 중심을 지켜 줄 받침이 필요한 편이에요.']};
// 문안이 앞 문장과 같은 사실을 다시 말하면 그 앞머리를 덜어 낸다.
function trimBand(t){return t.replace(/^힘이 (?:센|고른|여린) 편이라(?:는 )?,? ?/,'');}
function trimYong(t){return t.replace(/^(?:충전 방법: |나를 채워 주는 )?(?:연료가 )?[목화토금수] (?:기운(?:이|을)? ?(?:나를 )?(?:채워 주니|도와주니|채우면|채워 주세요\.)|쪽이라|쪽이 )[,\s]*/,'').replace(/^(?:나를 채워 주는 )?연료가 [목화토금수] 쪽이라,? ?/,'');}
// 한 리포트에서 20장 넘게 같은 문장으로 시작하지 않도록, 장 id로 앞머리 표현을 돌려 쓴다.
var LEAD_STRONG=['내 사주에서 가장 두드러진 기운은 {g}이에요.','원국에서 가장 큰 몫을 차지하는 기운은 {g}이에요.','타고난 글자 중 가장 힘이 센 쪽은 {g}이에요.','내 사주를 움직이는 중심 기운은 {g}이에요.','내 사주의 얼굴이 되는 기운은 {g}이에요.','글자들이 가장 크게 모여 있는 쪽은 {g}이에요.','내 안에서 제일 먼저 반응하는 기운은 {g}이에요.','원국에서 목소리가 가장 큰 기운은 {g}이에요.'];
var LEAD_WEAK=['상대적으로 가장 약한 기운은 {g}이에요.','가장 적게 담긴 기운은 {g}이에요.','원국에서 가장 조용한 기운은 {g}이에요.','힘이 가장 덜 실린 쪽은 {g}이에요.','내 사주에서 비어 보이기 쉬운 기운은 {g}이에요.','계절과 뿌리까지 따졌을 때 힘이 가장 작은 쪽은 {g}이에요.','가장 챙겨 줘야 하는 기운은 {g}이에요.','원국에서 존재감이 가장 옅은 기운은 {g}이에요.'];
var LEAD_YONG=['나를 채워 주는 기운은 {e} 쪽이에요.','내게 힘을 보태 주는 기운은 {e} 쪽이에요.','부족한 곳을 메워 주는 기운은 {e} 쪽이에요.','내 사주의 균형을 잡아 주는 기운은 {e} 쪽이에요.','내게 숨통을 틔워 주는 기운은 {e} 쪽이에요.','내 사주가 필요로 하는 기운은 {e} 쪽이에요.','균형을 맞출 때 기대면 좋은 기운은 {e} 쪽이에요.','내 흐름을 받쳐 주는 기운은 {e} 쪽이에요.'];
var LEAD_LUCK=['지금 지나는 대운은 {g}이 강조되는 구간이에요.','지금의 10년 대운은 {g} 쪽으로 기울어 있어요.','현재 대운에서는 {g}의 기운이 두드러져요.','지금 걷는 대운은 {g}이 중심이 되는 시기예요.','지금 10년의 바람은 {g} 쪽에서 불어와요.','요즘 대운의 주제는 {g}이에요.','지금 들어와 있는 대운은 {g}의 색이 짙어요.','현재 10년 흐름은 {g}을 키워 주는 쪽이에요.'];
function hashId(id){var n=0;for(var i=0;i<String(id).length;i++)n=(n*31+String(id).charCodeAt(i))>>>0;return n;}
function lead(list,id,salt,k,v){return list[(hashId(id)+salt)%list.length].replace(k,v);}
// 2026-12-05 사용자: 용어를 쉽게 풀어 달라 — 머리말은 '관성(책임·자리)' 대신 그 힘이 무엇인지 풀어 쓰고, 원래 문장은 장 끝 '명리 근거 보기'로(plain-terms.js sink)
var STRONG_P=['내 사주에서 가장 크게 드러나는 힘은 {d}이에요.','타고난 사주에서 가장 먼저 쓰게 되는 힘은 {d}이에요.','내 안에서 제일 먼저 움직이는 힘은 {d}이에요.'],WEAK_P=['반대로 가장 약한 쪽은 {d}이에요.','가장 덜 채워진 쪽은 {d}이에요.','일부러 챙겨야 하는 쪽은 {d}이에요.'],YONG_P=['나를 채워 주는 기운은 {d}이에요.','부족한 곳을 메워 주는 기운은 {d}이에요.','내 흐름을 받쳐 주는 기운은 {d}이에요.'];
function plainLead(orig,list,id,salt,d){var P=root.MantraPlainTerms;if(!P||root.MANTRA_NO_PLAIN||!d)return orig;P.keep(orig);return '';}   // 2026-12-19 '가장 약한 쪽은 …힘이에요' 머리말은 본문에서 빼고(문단이 바로 생활 얘기로 시작하게) 원래 문장만 근거에 남긴다
function pickStrongest(sd){var g=sd.groups||{},best=null;GROUPS.forEach(function(k){if(Number.isFinite(g[k])&&(best===null||g[k]>g[best]))best=k;});return GROUPS.indexOf(sd.dominantGroup)>=0?sd.dominantGroup:best;}
function pickWeakest(sd){var g=sd.groups||{},best=null;GROUPS.forEach(function(k){if(Number.isFinite(g[k])&&(best===null||g[k]<g[best]))best=k;});return GROUPS.indexOf(sd.weakestGroup)>=0?sd.weakestGroup:best;}
// 한 장에 붙일 문단: [{key,text}]. 데이터가 없는 값은 건너뛰고, 사주 값이 없으면 빈 배열.
function paragraphs(c,sd){var id=c&&(c.editorialContractId||c.id),d=R.ReadingDepthData&&R.ReadingDepthData[id];if(!d||!sd)return [];var out=[];
 var plainOn=root.MantraPlainTerms&&!root.MANTRA_NO_PLAIN,top=pickStrongest(sd),weak=pickWeakest(sd),band=sd.strength&&sd.strength.band,yong=sd.usefulElements&&sd.usefulElements.yong,dw=sd.currentDaewoon,tg=dw&&(dw.pull&&dw.pull.group||TG_GROUP[dw.stemTG]),nowY=sd.nowYear;
 var ti=GROUPS.indexOf(top),wi=GROUPS.indexOf(weak),bi=BANDS.indexOf(band),yi=ELS.indexOf(yong),FO=R.FactOnce,first=function(k){return !FO||FO.own(sd,k,id);};
 if(ti>=0&&d.g&&d.g[ti])out.push({key:'strong',text:(first('strong:'+top)?plainLead(lead(LEAD_STRONG,id,0,'{g}',top+'('+GLOSS[top]+')'),STRONG_P,id,0,root.MantraPlainTerms&&root.MantraPlainTerms.TGD[top])+' ':'')+d.g[ti]});
 // 2026-11-23: 머리말 없이 강점 문단 바로 뒤에 오면 이음말을 붙여 보완으로 읽히게.
 // 2026-12-05: 이음말은 뒷문단이 실제로 약한 점(약해·부족·적어…)을 말할 때만, '한편'·'다만'을 돌려 쓰고, 지시문('~하려면')·사실문에는 붙이지 않는다(자동 '대신' 57곳)
 if(wi>=0&&d.w&&d.w[wi]&&weak!==top){var wl=first('weak:'+weak)?plainLead(lead(LEAD_WEAK,id,1,'{g}',weak+'('+GLOSS[weak]+')'),WEAK_P,id,1,root.MantraPlainTerms&&root.MantraPlainTerms.TGD[weak])+' ':'',wt=String(d.w[wi]).replace(/^대신 /,'');var lack=/^[^.]{0,40}(?:약해|약한|약하|부족|모자라|적어|적은 편|서툴|흐려|느슨)/.test(wt)&&!/^[^.]{0,20}(?:려면|하세요)/.test(wt);/* 2026-12-20 '다만/한편'을 자동으로 붙이던 것 뺌: 문안이 스스로 이어지게 쓰여 있어, 반대말이 아닌데 '다만'으로 시작하곤 했다 */out.push({key:'weak',text:wl+wt});}
 if(bi>=0&&d.b&&d.b[bi])out.push({key:'band',text:d.b[bi]});
 if(yi>=0&&d.y&&d.y[yi])out.push({key:'yong',text:first('yong:'+yong)?plainLead(lead(LEAD_YONG,id,2,'{e}',yong+'('+EL_GLOSS[yong]+')'),YONG_P,id,2,root.MantraPlainTerms&&root.MantraPlainTerms.ELP[yong])+' '+d.y[yi]:d.y[yi]});
 if(d.t&&tg&&dw&&(!nowY||(dw.startYear<=nowY&&nowY<=dw.endYear))){var ki=GROUPS.indexOf(tg);if(ki>=0&&d.t[ki])out.push({key:'luck',text:(first('luck:'+tg+':'+dw.ganzhi)&&!(root.MantraPlainTerms&&!root.MANTRA_NO_PLAIN&&/^지금 10년/.test(d.t[ki]))?plainLead(lead(LEAD_LUCK,id,3,'{g}',tg+'('+GLOSS[tg]+')'),'지금 10년은 {d} 시기예요.',id,3,root.MantraPlainTerms&&root.MantraPlainTerms.TG10[tg])+' ':'')+d.t[ki]});}
 out=out.map(function(p){return {key:p.key,text:String(p.text).trim()};});
 // 다른 장에서 이미 보여 준 문장은 뺀다(같은 데이터 문장이 여러 장에 실린 경우).
 if(FO&&FO.uniq)out=out.map(function(p){return {key:p.key,text:FO.uniq(sd,p.text,id)};}).filter(function(p){return p.text;});
 // 2026-12-05 같은 처방(달력·자동이체·거절 문구·하루 보류…)이 장마다 말만 바꿔 되풀이되지 않게: 같은 처방 낱말이 든 문장은 리포트에서 두 장까지만
 if(FO&&FO.own)out=out.map(function(p){var t=String(p.text).split(/(?<=[.!?])\s+/).filter(function(s){var kw=DUP_KW.filter(function(k){return k[1].test(s);})[0];if(!kw)return true;return FO.own(sd,'dkw:'+kw[0]+':1',id)||FO.own(sd,'dkw:'+kw[0]+':2',id);}).join(' ').replace(/^(?:대신|다만|한편|그래서|그러면) (?=[^.]{0,6}(?:하세요|해요))/,'').trim();return {key:p.key,text:t};}).filter(function(p){return p.text;});
 // 2026-12-06 저울(命簿 fx:vs)이 있는 장은 저울 기울기 하나로 단정 문장을 고른다 — 저울 47:53(반반)인데 '리더형이에요'·'전문가형이 더 편해요'가 함께 나오던 것.
 //   저울이 한쪽이면 반대쪽 단정 문장을, 반반이면 양쪽 단정 문장을 모두 뺀다(뒤따르는 조언 문장은 남긴다).
 var LN=LEAN[id],FB=R.FateBlocks;if(LN&&FB&&FB.vsLean){var side=null;try{side=FB.vsLean(sd,LN.set,c&&c.readingFeature&&c.readingFeature.ch).side;}catch(e){}if(side!=null){var drop=function(s){return (side!=='a'&&LN.a.test(s))||(side!=='b'&&LN.b.test(s))||(side!==''&&LN.m&&LN.m.test(s));};/* 2026-12-07 ⑤ 저울이 기울었는데 '균형형' 단정 문장이 남지 않게 */out=out.map(function(p){return {key:p.key,text:String(p.text).split(/(?<=[.!?])\s+/).filter(function(s){return !drop(s);}).join(' ').replace(/^(?:다만|한편|대신) (?=[^.]{0,6}(?:하세요|해요))/,'').trim()};}).filter(function(p){return p.text;});}}
 // 2026-12-06 업종 이름은 「업종 대장」·업종 순위와 같은 용신·기신 기준으로: 부담 기운(기신) 업종을 '맞아요'라 하거나 필요한 기운(용신) 업종을 '맞지 않아요'라 하는 문장은 뺀다
 if(IND_CH[id]&&FB&&FB.base){var bb=null;try{bb=FB.base({sd:sd});}catch(e){}if(bb&&bb.yong){var clash=function(s){var pos=IND_POS.test(s)&&!IND_NEG.test(s),neg=IND_NEG.test(s);return (pos&&bb.gi&&IND_EL[bb.gi].test(s))||(neg&&IND_EL[bb.yong].test(s));};out=out.map(function(p){return {key:p.key,text:String(p.text).split(/(?<=[.!?])\s+/).filter(function(s){return !clash(s);}).join(' ').trim()};}).filter(function(p){return p.text;});}}
 // 2026-12-06 돈 버는 방식은 DeepWealth.modes 점수(같은 장 '돈 버는 방식' 순위) 하나로: 50점 아래 방식을 '맞아요'라고 쓰는 문장은 뺀다(투자 8점인데 '투자처럼 … 길이 맞아요')
 if(MODE_CH[id]){var ms=modeScores(sd);if(ms){out=out.map(function(p){return {key:p.key,text:String(p.text).split(/(?<=[.!?])\s+/).filter(function(s){if(!MODE_POS.test(s)||IND_NEG.test(s))return true;return !Object.keys(MODE_KW).some(function(k){return ms[k]!=null&&ms[k]<50&&MODE_KW[k].test(s);});}).join(' ').trim()};}).filter(function(p){return p.text;});}}
 return out;}
var MODE_CH={timeline_wealth_02:1,timeline_wealth_04:1,timeline_self_30:1};
var MODE_KW={invest:/투자/,biz:/1인 사업|자영업|사업형|사업처럼/,skill:/프리랜서|컨설팅/,sales:/판매|영업|중개/,job:/월급/,asset:/부동산|실물 자산/};
var MODE_POS=/맞아요|맞고|어울려|열려요|수입이 돼요/;
function modeScores(sd){var DW=R.DeepWealth;if(!DW||!DW.modes||!DW.profile)return null;try{var o={};DW.modes(DW.profile(sd),sd).forEach(function(m){o[m.key]=m.v;});return o;}catch(e){return null;}}
// 업종 낱말 → 오행(fate-blocks-2 FIT「업종 대장」과 같은 묶음). 여러 오행에 걸치는 말(의료·유통·서비스·금융·관리)은 넣지 않는다
var IND_EL={목:/교육|강의|출판|콘텐츠|디자인|패션|복지/,화:/방송|미디어|마케팅|홍보|요식|외식|뷰티|공연|이벤트/,토:/부동산|건설|공공|보험|농식품/,금:/법률|법무|감사|제조|기계|엔지니어링|군·경|보안|(?:^|[ ,·])법(?=[ ,·]|률|무)/,수:/무역|물류|연구|분석|여행|상담|심리/};
var IND_CH={timeline_career_01:1,timeline_career_02:1,timeline_career_05:1,timeline_career_06:1,timeline_self_26:1};
var IND_POS=/맞아요|맞고|어울려|힘이 나|빛나|살아나|기회가 보여|실력이 잘 나와/,IND_NEG=/맞지 않|힘이 드|힘든|지치|부담/;
// 저울 장 id → 저울 세트, a쪽 단정(A), b쪽 단정(B) 문장 — 단정이 아닌 조언·가능성 문장은 넣지 않는다
var LEAN={
 timeline_career_04:{set:'lead',a:/리더형이에요|리더 기질이 강해|리더 역할이 맞아요|리더 역할에서 보람|리더 자리를 감당하는 힘이 있어요/,b:/전문가형이 더 편해요|전문가 역할이 맞아요|전문가형 리더예요|곁에서 돕는 역할이 편해요/,m:/오갈 수 있는 균형형이에요/},
 timeline_career_03:{set:'job',a:/직장인으로 신뢰를 쌓는 힘이 커요|안정된 직장에서 오래 쌓는 힘이 강해요|조직 안의 전문가형이 잘 어울려요/,b:/독립적인 일에 마음이 끌려요|사업가로도 잘 버티는 힘이 있어요/,m:/오갈 수 있는 균형형이에요/},
 timeline_wealth_04:{set:'salary',a:/월급형이 안정적이에요/,b:/사업에 맞아요\.|독립성이 강한 편이에요/},
 timeline_wealth_05:{set:'saveSpend',a:/모으는 쪽에 강점이 있어요|계산하며 쌓아 가는 힘이 커요|마음먹으면 확실히 모아요/,b:/쓰는 쪽에 마음이 기울기 쉬워요|눈앞의 필요에 쓰기 쉬워요/},
 timeline_wealth_08:{set:'invest',a:/큰 변동을 견디기 힘들어요/,b:/변동을 견디는 체력이 있어요/}};
var DUP_KW=[['cal',/달력|기념일/],['auto',/자동이체|자동 이체/],['ledger',/가계부/],['refuse',/거절 문구|거절하는 말/],['hold',/하룻밤|하루를 두|하루 묵|24시간/],['alarm',/알람/],['check',/체크리스트/]];
// 본문에 보일 문단: 약한 점(weak) + 살아나는 방법(yong) 둘. 하나가 비면 다음 차례(지금 10년 → 강약 → 강점)로 채운다
var SHOW=['weak','yong','luck','band','strong'],SHOW_N=2;
// 2026-12-19 본문 앞쪽에 반전·조건 문단(twist·combo)이 이미 있으면 따로 노는 조각이 늘어 하나만 보이고 나머지는 '조금 더 읽어 보기'로
function split(c,sd){var ps=paragraphs(c,sd),keep=SHOW.filter(function(k){return ps.some(function(p){return p.key===k;});}).slice(0,c&&c.flowModules?1:SHOW_N);return {show:ps.filter(function(p){return keep.indexOf(p.key)>=0;}),more:ps.filter(function(p){return keep.indexOf(p.key)<0;})};}
function more(c,esc){var sd=c&&c.readingVisualData,ps=split(c,sd).more,AF=R.AgeFit,ab=AF?AF.band(sd):'';if(ab)ps=ps.map(function(p){return {key:p.key,text:(AF.para||AF.text)(p.text,ab,c&&(c.editorialContractId||c.id))};}).filter(function(p){return p.text;});return ps.map(function(p){return '<p class="lead" data-reading-role="depth" data-depth-key="'+p.key+'">'+esc(p.text)+'</p>';}).join('');}
function html(c,esc){var sd=c&&c.readingVisualData,ps=(c&&c.placeChapter?paragraphs(c,sd):split(c,sd).show),AF=R.AgeFit,ab=AF?AF.band(sd):'';if(ab)ps=ps.map(function(p){return {key:p.key,text:(AF.para||AF.text)(p.text,ab,c&&(c.editorialContractId||c.id))};}).filter(function(p){return p.text;});if(!ps.length)return '';
 return '<div class="reading-depth"><h3>내 사주로 더 깊게 보면</h3>'+ps.map(function(p){return '<p class="lead" data-reading-role="depth" data-depth-key="'+p.key+'">'+esc(p.text)+'</p>';}).join('')+'</div>';}
R.ReadingDepthData=R.ReadingDepthData||{};
R.ReadingDepth={paragraphs:paragraphs,html:html,more:more,GROUPS:GROUPS,BANDS:BANDS,ELS:ELS};
})(typeof window!=='undefined'?window:globalThis);
