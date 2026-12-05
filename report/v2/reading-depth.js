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
function plainLead(orig,list,id,salt,d){var P=root.MantraPlainTerms;if(!P||root.MANTRA_NO_PLAIN||!d)return orig;P.keep(orig);return typeof list==='string'?list.replace('{d}',d):list[(hashId(id)+salt)%list.length].replace('{d}',d);}
function pickStrongest(sd){var g=sd.groups||{},best=null;GROUPS.forEach(function(k){if(Number.isFinite(g[k])&&(best===null||g[k]>g[best]))best=k;});return GROUPS.indexOf(sd.dominantGroup)>=0?sd.dominantGroup:best;}
function pickWeakest(sd){var g=sd.groups||{},best=null;GROUPS.forEach(function(k){if(Number.isFinite(g[k])&&(best===null||g[k]<g[best]))best=k;});return GROUPS.indexOf(sd.weakestGroup)>=0?sd.weakestGroup:best;}
// 한 장에 붙일 문단: [{key,text}]. 데이터가 없는 값은 건너뛰고, 사주 값이 없으면 빈 배열.
function paragraphs(c,sd){var id=c&&(c.editorialContractId||c.id),d=R.ReadingDepthData&&R.ReadingDepthData[id];if(!d||!sd)return [];var out=[];
 var top=pickStrongest(sd),weak=pickWeakest(sd),band=sd.strength&&sd.strength.band,yong=sd.usefulElements&&sd.usefulElements.yong,dw=sd.currentDaewoon,tg=dw&&(dw.pull&&dw.pull.group||TG_GROUP[dw.stemTG]),nowY=sd.nowYear;
 var ti=GROUPS.indexOf(top),wi=GROUPS.indexOf(weak),bi=BANDS.indexOf(band),yi=ELS.indexOf(yong),FO=R.FactOnce,first=function(k){return !FO||FO.own(sd,k,id);};
 if(ti>=0&&d.g&&d.g[ti])out.push({key:'strong',text:(first('strong:'+top)?plainLead(lead(LEAD_STRONG,id,0,'{g}',top+'('+GLOSS[top]+')'),STRONG_P,id,0,root.MantraPlainTerms&&root.MantraPlainTerms.TGD[top])+' ':'')+d.g[ti]});
 // 2026-11-23: 머리말 없이 강점 문단 바로 뒤에 오면 이음말을 붙여 보완으로 읽히게.
 // 2026-12-05: 이음말은 뒷문단이 실제로 약한 점(약해·부족·적어…)을 말할 때만, '한편'·'다만'을 돌려 쓰고, 지시문('~하려면')·사실문에는 붙이지 않는다(자동 '대신' 57곳)
 if(wi>=0&&d.w&&d.w[wi]&&weak!==top){var wl=first('weak:'+weak)?plainLead(lead(LEAD_WEAK,id,1,'{g}',weak+'('+GLOSS[weak]+')'),WEAK_P,id,1,root.MantraPlainTerms&&root.MantraPlainTerms.TGD[weak])+' ':'',wt=String(d.w[wi]).replace(/^대신 /,'');var lack=/^[^.]{0,40}(?:약해|약한|약하|부족|모자라|적어|적은 편|서툴|흐려|느슨)/.test(wt)&&!/^[^.]{0,20}(?:려면|하세요)/.test(wt);if(!wl&&out.length&&lack&&!/^(?:다만|한편|하지만|그런데|반면|또)/.test(wt))wt=(hashId(id)%2?'한편 ':'다만 ')+wt;out.push({key:'weak',text:wl+wt});}
 if(bi>=0&&d.b&&d.b[bi])out.push({key:'band',text:first('band:'+band)?BAND_LEADS[band][hashId(id)%BAND_LEADS[band].length]+' '+trimBand(d.b[bi]):d.b[bi]});
 if(yi>=0&&d.y&&d.y[yi])out.push({key:'yong',text:first('yong:'+yong)?plainLead(lead(LEAD_YONG,id,2,'{e}',yong+'('+EL_GLOSS[yong]+')'),YONG_P,id,2,root.MantraPlainTerms&&root.MantraPlainTerms.ELP[yong])+' '+trimYong(d.y[yi]):d.y[yi]});
 if(d.t&&tg&&dw&&(!nowY||(dw.startYear<=nowY&&nowY<=dw.endYear))){var ki=GROUPS.indexOf(tg);if(ki>=0&&d.t[ki])out.push({key:'luck',text:(first('luck:'+tg+':'+dw.ganzhi)&&!(root.MantraPlainTerms&&!root.MANTRA_NO_PLAIN&&/^지금 10년/.test(d.t[ki]))?plainLead(lead(LEAD_LUCK,id,3,'{g}',tg+'('+GLOSS[tg]+')'),'지금 10년은 {d} 시기예요.',id,3,root.MantraPlainTerms&&root.MantraPlainTerms.TG10[tg])+' ':'')+d.t[ki]});}
 // 다른 장에서 이미 보여 준 문장은 뺀다(같은 데이터 문장이 여러 장에 실린 경우).
 if(FO&&FO.uniq)out=out.map(function(p){return {key:p.key,text:FO.uniq(sd,p.text,id)};}).filter(function(p){return p.text;});
 // 2026-12-05 같은 처방(달력·자동이체·거절 문구·하루 보류…)이 장마다 말만 바꿔 되풀이되지 않게: 같은 처방 낱말이 든 문장은 리포트에서 두 장까지만
 if(FO&&FO.own)out=out.map(function(p){var t=String(p.text).split(/(?<=[.!?])\s+/).filter(function(s){var kw=DUP_KW.filter(function(k){return k[1].test(s);})[0];if(!kw)return true;return FO.own(sd,'dkw:'+kw[0]+':1',id)||FO.own(sd,'dkw:'+kw[0]+':2',id);}).join(' ').replace(/^(?:대신|다만|한편|그래서|그러면) (?=[^.]{0,6}(?:하세요|해요))/,'').trim();return {key:p.key,text:t};}).filter(function(p){return p.text;});
 return out;}
var DUP_KW=[['cal',/달력|기념일/],['auto',/자동이체|자동 이체/],['ledger',/가계부/],['refuse',/거절 문구|거절하는 말/],['hold',/하룻밤|하루를 두|하루 묵|24시간/],['alarm',/알람/],['check',/체크리스트/]];
function html(c,esc){var sd=c&&c.readingVisualData,ps=paragraphs(c,sd),AF=R.AgeFit,ab=AF?AF.band(sd):'';if(ab)ps=ps.map(function(p){return {key:p.key,text:AF.text(p.text,ab)};}).filter(function(p){return p.text;});if(!ps.length)return '';
 return '<div class="reading-depth"><h3>내 사주로 더 깊게 보면</h3>'+ps.map(function(p){return '<p class="lead" data-reading-role="depth" data-depth-key="'+p.key+'">'+esc(p.text)+'</p>';}).join('')+'</div>';}
R.ReadingDepthData=R.ReadingDepthData||{};
R.ReadingDepth={paragraphs:paragraphs,html:html,GROUPS:GROUPS,BANDS:BANDS,ELS:ELS};
})(typeof window!=='undefined'?window:globalThis);
