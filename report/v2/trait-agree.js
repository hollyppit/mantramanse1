/* 한 사람에게 한 판정만(2026-12-18 "전부 검사해서 고쳐").
   상세풀이 한 장에는 서사(결론·본문)·게시 문안·깊이 풀이(depth)·포인트(insight)·해 맞추기(hit)·더 보기(plus)가 함께 붙는데,
   깊이·포인트 조각은 기둥마다 다른 십성을 읽어 "결정이 늦어요" / "일단 정하는 편이에요", "버티는 힘이 커서" / "버티는 힘이 약해서"처럼
   같은 사람에게 반대 성향을 말하곤 했다(사주 6명 × 전 장 읽기 검사 — docs/READING_FLOW_REVIEW_2026-12-18.md).
   여기서는 성향 축마다 그 사람의 한쪽을 정하고, 반대쪽을 말하는 문장(접기 밖 p·li)만 뺀다. 계산·판정 값은 건드리지 않는다.
   쪽 정하기 순서: ① 이 장 결론·서사 본문(빼지 않는 칸)이 말한 쪽 → ② 엔진 값(강약·기운 양) → ③ 앞 장에서 이미 보여 준 쪽 → ④ 이 장 안 다수(무게: 결론·본문 > 표·순위 > 깊이·포인트).
   문단 첫 문장이 반대쪽이면 그 문단(한 성향 조각)째, 아니면 그 문장만 뺀다. 한 문장에 두 쪽이 다 있으면("~하지만 ~") 그대로 둔다. */
(function(root){'use strict';var R=root.ReportV2=root.ReportV2||{};
// [축, 쪽 A 문형, 쪽 B 문형] — 문형은 실제 문안에서 모은 구절만(일상어 오탐을 줄이려고 넓은 낱말 하나로 잡지 않는다)
var AXES=[
 ['decide',/일단 정하는 편|그 자리에서 정하|급하게 정하고|결정이 빠르|가슴이 먼저 뛰고 계산은 나중|마음에 들면 그 자리에서|눈앞의 이익에 계산이 빨라|준비 없이 먼저 부딪히는 일이 잦|기회가 보이면 바로 질러|덜컥 들어갔다가|그날 바로 투자처를|감으로 덜컥 정하고|계약서를 다 읽기도 전에/,
           /결정이 늦어요|결정을 끝까지 미뤄|큰 결정은 몇 달씩|비교만 반년째|오래 생각만 하다|알아보다 놓친|실행 앞에서 멈추는|다 이해하기 전에는 안 움직|계산이 끝나야 움직|계획 없이 움직이는 게 불안|움직임이 늦은 쪽|한발 물러서 있죠|급하게 사지 않고 좋은 때를 고르|서두르지 않고 조건을 비교|감당할 범위를 따져 보고 움직이니/],
 ['steady',/꾸준히 다듬는 장인형|같은 일을 오래 해도 질리지 않|한번 맺은 조직과 사람에게 오래 소속|한 계단씩 올라가는 길이 잘 맞|안정적인 직무에서 오래 빛나|몇 년이고 지켜요|규칙을 몇 년씩 지키는|정해 둔 시간에 자고 일어나는 꾸준함|쉬는 시간까지 계획표대로|한번 맺은 인연이나 환경에 오래 묶여/,
           /다섯 개를 벌리고|일을 끝내기 전에 다음 일을 벌여|방향을 자주 바꿔|방향이 자주 흔들리|이것저것 기웃|석 달만 반복하면|옮기면서 커지는 커리어|한 회사에 오래 있기보다|사흘 만에 접을|끝낸 건 손에 꼽|매일 다른 사람이에요|한곳에 매여 있으면 시들|이리저리 흘러 다니며 한곳에 쌓이지|변화와 이동이 잦아서 한곳에 오래 머물기가 어려워/],
 ['front',/앞에 서는 게 맞는 사람|앞에 서면 확실히 빛나|사람 앞에서 빛나는|먼저 물꼬를 트는|리더 역할과 주도권을 맡을 때 힘이 나|이야기 한가운데 서요|모임에선 분위기 메이커|먼저 다가가 어울리는 쪽/,
          /앞에 서는 자리를 슬쩍 피하|앞에서 끌기보다 한발 물러|앞에서 떠들기보다|앞에서 말해야 하는 일은 솔직히 고역|즉흥적으로 나서서 사람을 이끄는 건 약|존재감이 안 나는 사람|말없이 곁에 머물며 천천히 다가가|처음 다가가는 건 망설이|평소엔 먼저 안 다가가/],
 ['clash',/정면으로 부딪혀요|정면 충돌한 적|정면으로 부딪히는 모양|말이 앞서 윗사람과 부딪|그 자리에서 그대로 말이 돼|생각나는 대로 말하다가|약점을 정확히 찌르는 말|말싸움에서는 거의 안 져/,
          /할 말을 삼키|안으로 쌓이는 쪽|조용히 지쳐요|혼자 곱씹는|의견을 삼켜|말 안 하고 쌓아|속으로만 삭이|몇 달씩 담아 둬|크게 싸우진 않는데|큰 싸움은 드문 편/],
 ['sell',/사람과 기회를 다루는 일에서 날아다녀|사람을 상대하고 표현하는 업종이 어울려|알리는 일에서 수입이 (?:열려|커져)|사람 앞에 나서고 알리는 일은|아낌없이 드러내|말도 아낌없이 쏟아/,
         /알리고 파는 일이 제일 약한|직접 알리는 데 약해|직접 홍보하고 파는 일이 부담|파는 건 어색|드러내고 알리는 힘이 약해|알리지 못해서|말로 자기를 파는 환경에서는 손해|말로 설명하는 게 약해|내놓는 힘이 약해|속마음을 꺼내는 데 오래 걸려|한마디는 끝까지 아껴/],
 ['stamina',/버티는 힘이 커서|체력도 받쳐 줘서|지구력이 있어요|회복력이 있어서 버티|몸이 버텨 주니까|버티는 힘은 센데/,
            /버티는 힘이 약해서,? (?:바닥|회복)|회복할 힘이 넉넉하지 않|체력이 따라주지 않|체력이 사업 속도를 못 따라|몸의 힘이 넉넉하지 않|직접 운영할 힘이 넉넉하지 않/],
 ['pressure',/부담이 커질수록 오히려 실력이|한계까지 몰렸을 때 오히려 실력|압박이 올수록 더 단단해지|경쟁과 압박 속에서 오히려 날이 서|물러서는 건 당신 사전에 없/,
             /부담이 쌓이면 확 꺼지|압박이 큰 관계에선 금세 바닥|머리가 하얘져서|순위가 공개되면 먼저 지치|강한 압박보다 부드러운 곳에서|정면 승부로 버틸 힘이 모자라/],
 ['finish',/끝까지 다 해내는 쪽이 당신이에요|시작하면 끝을 봐야 직성|완성까지 밀어붙이니/,
           /마무리 없이 흩어지|3강쯤에서 멈춘|3장쯤에서 멈춰|반쯤 만든 파일만|시작한 건 많은데 도착한 곳은 적다|다섯 개 벌여 놓고/],
 ['start',/시동 거는 속도는 누구보다 빨라|첫 삽을 뜨는 사람|먼저 자리를 잡는 실행력|생각과 말과 결과물 사이에 브레이크가 거의 없/,
          /조금만 더 준비하고'를 반복|시동 버튼을 안 누르는|준비가 끝나야 움직이는 사람|임시 저장함만 터지|생각이 너무 앞서 행동이 늦어지기 쉬운/],
 ['solo',/혼자 있어야 생각이 깊어지고 힘이 다시 차오르|혼자 있는 시간이 꼭 있어야 다시 힘이|멍하니 있는 시간이 배터리|집에서 조용히 쉬고 나서야|혼자 있는 시간이 편한 기운/,
         /사람들과 웃고 떠드는 시간이 (?:배터리|활력)|사람들과 웃는 시간이 활력|혼자 있는 날이 길어지면 기운이 눈에 띄게 꺼지|혼자서는 금방 지치는데|사람들과 어울리며 푸는 힘이 큰/],
 ['info',/정보를 모으고 기다릴 줄 아는 게 당신 힘|손익 계산이 빠른 건 투자에서 진짜 무기|시장 흐름을 읽는 감각이 좋고|돈 흐름을 읽는 눈은 진짜 좋아|숫자로 관리할수록 그릇 크기가 눈에 보이고, 이건 타고난 무기/,
         /타이밍을 읽는 감이 약해|정보를 따져 보는 힘이 약해서|알아보는 게 약해서|큰돈을 쓰기 전에 알아보는 힘이 약해/],
 ['loss',/큰 손해를 볼 일이 드물|손해 볼 일이 적어요|큰 사고는 잘 안 치는데|큰 실수는 안 하는 사람|큰 손해가 드문 건/,
         /틀릴 땐 한 종목에 몰아서 크게 잃|손실도 크게 감수|일할수록 손해 보는 느낌/],
 ['heat',/여름이 오히려 당신의 무대|더운 철에도 평소 활동을 그대로|한여름 빡빡한 일정에도 중심을/,
         /더워지면 입맛도|여름엔 일정부터 덜어|계절까지 더워서/],
 ['adapt',/빠르게 적응하고 다음 일로|큰 변화도 비교적 빨리 받아들이|새로 배우고 시작하는 게 가벼운|새 시작에 마음이 쉽게 열려|어디든 적응하는 유연함/,
          /편한 방식을 고집하면|원래 하던 대로 할래|익숙한 자리에서 안 움직이|자리가 바뀌면 며칠씩 집중이 흩어|변화가 귀찮아 하던 대로만/],
 ['alone',/혼자 할 수 있는 것만 정하|아무도 없는 시간에 혼자 집중하는 데서|남의 도움 없이 꾸준히 이어 가는 힘|독립적인 일에 잘 맞아|기대는 순간 오히려 마음이 불편|혼자 몰입할 수 있는 전문 영역/,
          /혼자 지키는 규칙은 쉽게 무너|혼자 버티는 방식은 잘 안 맞|혼자 남으면 사흘을 못|혼자면 흐지부지|혼자 하면 느슨|혼자 하는 일보다 함께하는 일에서|혼자 다 하려는 순간 힘이 반/],
 ['save',/당신은 모으는 사람이에요|느려도 꾸준히 쌓이는 쪽|알아서 유지되는 사람|충동구매로 후회할 일이 남보다 적|큰 구멍은 없지만|뚜껑이 단단해서 모은 돈이 잘 지켜|모으는 건 타고났어요|한번 모으면 잘 놓지 않는 저축형|계획적으로 모으고 지키는 데는 누구보다 강/,
         /한 푼도 안 모이는|저절로 모이길 기다리면 안 모여|신경 안 쓰면 안 모이는|순수하게 남는 몫은 작아|지칠수록 쓰는 돌림판|충동 결제가 잦은|술술 빠져나가는|쓰는 힘이 이겨요/],
 ['invest',/확실하지 않은 곳엔 돈을 안 넣어|공격적인 전략은 당신 체질이 아니|돈에서 극단으로 가지 않아|따라 하진 않아요|생활이 흔들릴 만한 큰 변동 선택은 아예 피하|안정과 성장을 섞는 방식이 제일 편한|정해진 금액을 오래 쌓는 방식이 제일 잘 맞|작은 돈을 꾸준히, 잃지 않는 구조가/,
           /손실도 크게 감수하려|큰 판에 끌리는 기운이 강해|빚을 내서라도 한 번에 크게|한 번에 크게가 더 매력|크게 굴리는 돈에 끌려|당신은 공격형 투자자예요|적립식은 답답해서/],
 ['swing',/한 방은 없지만|크게 출렁이지 않아요|큰 기복 없이 이어져|크게 터지는 건 없어|크게 출렁이지 않는 편/,
          /한 번에 값이 매겨지|수입이 한꺼번에 불어나|해마다 출렁여|기복이 큰 이유|크게 벌기도 하고 크게 잃기도|수입 기복도 크니|롤러코스터처럼/],
 ['moneypeople',/사람과 부딪힐 일이 비교적 적은 구조|관계와 돈 사이 균형은 잘 잡는 편|사람 때문에 돈 잃을 일은 스스로 걸러/,
                /돈 문제가 감정 싸움으로 번져|부탁을 거절 못 하고 돈이 새|가까운 사람과 돈 계산이 자주 오가/],
 ['relspeed',/마음이 빨리 이어져|순식간에 깊어져|빠르게 빠져들어|인연이 빨리 (?:붙어|맺어져)|확신이 제일 빨리 오는|확 타오르고 빨리 식어/,
             /천천히 가까워지고|천천히 붙어요|천천히 정이 깊어져|첫눈에 반하는 일은 드물|관계를 시작하기 전에 한참을 지켜봐|쉽게 시작하지 않는 대신/],
 ['relkeep',/한번 맺은 인연에 깊이 묶이|쉽게 끝내지도 않죠|관계를 오래 끌고 가는 힘|얕게 못 사귀어/,
            /관계가 자주 바뀌는 쪽|사교적이고 다양한 사람을 만나/],
 ['yield',/사랑하면 상대한테 다 맞춰 주는|상대 기분을 먼저 챙기는 사람|부탁을 거절 못 하는 사람|좋아하면 다 맞춰 주다가|자기 의견이 없는 사람처럼|줏대 없어 보인다/,
          /내 시간과 내 방식은 못 내주|끌려간다 싶으면 그날로 선을 긋|휘둘리지 않는 사람|당신이 정하면 다들 따라와|당신이 정하죠|주도권이 강하고 확신이 커|내 방식 고집이에요|내 방식이 맞다는 확신이 강해|상대를 내 방식대로 바꾸려/],
 ['care',/상대 기분을 먼저 알아채|섬세하게 살피느라|양쪽 말을 다 들어 주다|상대 마음을 잘 읽고/,
         /상대 입장을 헤아릴 틈이|속마음을 들여다볼 시간이 모자라|속마음을 헤아릴 틈이 부족|사정을 들여다볼 여유가 없|상대를 이해하는 데 오래 걸려|한참 뒤에 남한테 전해 들어/],
 ['signal',/신호를 예민하게 알아채서 무리하기 전에/,
           /몸의 신호를 놓치기 쉬워|신호를 참고 넘겨|밥과 잠부터 버리는 사람|끝까지 밀어붙이는 사람이에요/]
];
// 이 장이 답하려는 '단 하나의 답'을 깊이·포인트 조각이 따로 단정하는 문형 — 장에 결론 칸이 있으면 조각 쪽 단정만 뺀다
var ANSWER=/되풀이하는 실수,|당신의 개운법은|가르는 건 [^.]{0,30}딱 하나|최악은 [^.]{0,24}에서 와요|강점은 [^.]{0,24}(?:이에요|예요)\.|약점으로 읽히는 건|에게 끌리는 사람이에요|한테 끌려요\.|맞는 짝은 [^.]{0,30}(?:이에요|예요)|사람들이 당신을 좋아하는 (?:진짜 )?이유는|싸움의 절반은|강점과 약점이 고르게 섞인|가장 조심할 선택은|돈을 제일 많이 날리는 건|돈이 새는 곳은|돈이 안 남는 이유는|큰돈은 [^.]{0,20}때 들어와요|크게 버는 때는|최고와 최악의 폭이 크지 않은|당신 시나리오는 크게 출렁이지 않아요|누구 옆에 있느냐에 따라 결과가 크게|맞는 사람은 [^.]{0,30}(?:이에요|예요)\./;
// 칸 무게·보호: 결론(body_0·conclude)·서사 본문·후킹은 빼지 않는다
var W={hook:4,body:4,feature:3,chart:3,periods:2,psych:2,depth:1,insight:1,hit:1,plus:1};
var LOOSE={depth:1,insight:1,hit:1,plus:1};
var mem={};
function key(sd){var F=R.FactOnce,s=F&&F.sig?F.sig(sd):'';var p=sd&&sd.pillars&&sd.pillars.day;return s+'|'+(p?JSON.stringify(p).slice(0,40):'');}
function reset(){mem={};}
// 엔진 값으로 정해지는 쪽(없으면 null). groups 는 비겁·식상·재성·관성·인성 비율(%), strength.band 는 강약
function engineSide(sd,axis){if(!sd)return null;var b=sd.strength&&sd.strength.band||sd.band||'',g=sd.groups||{};
 if(axis==='stamina'){if(/strong|신강|태강/.test(b))return 0;if(/weak|신약|태약/.test(b))return 1;}
 if(axis==='sell'&&Number.isFinite(g['식상'])){if(g['식상']>=30)return 0;if(g['식상']<=8)return 1;}
 return null;}
// 엔진 값과 어긋나면 어느 칸이든(결론 칸 빼고) 빼는 문장 — [문형, (sd)=>빼야 하면 true]
function maxG(sd){var g=sd&&sd.groups||{},m=0;Object.keys(g).forEach(function(k){if(Number.isFinite(g[k])&&g[k]>m)m=g[k];});return m;}
function band(sd){return String(sd&&(sd.strength&&sd.strength.band||sd.band)||'');}
function grp(sd,k){var g=sd&&sd.groups||{};return Number.isFinite(g[k])?g[k]:null;}
var CONDS=[
 [/한쪽으로 치우치지 않아 어디서든 적응|강점과 약점이 고르게 섞인/,function(sd){return maxG(sd)>=35;}],
 [/힘(?:까지|도) 충분해서|힘까지 세니까|엔진이 센 차예요/,function(sd){return /weak|신약|태약/.test(band(sd));}],
 [/타고난 힘은 약한 편|엔진은 여리지만|버티는 바탕은 아주 얕아/,function(sd){return /strong|신강|태강/.test(band(sd));}],
 [/표현하는 힘이 큰 사주라|가장 센 표현하는 힘|마음을 표현하는 힘이 가장 커서/,function(sd){var x=grp(sd,'식상');return x!==null&&x<=12;}],
 [/표현하는 힘은 (?:적은|부족한) 편/,function(sd){var x=grp(sd,'식상');return x!==null&&x>=28;}],
 [/배우고 기대는 힘(?:이 가장 약|은 부족한 편)|가장 작은 부품은 배우고 기대는 힘/,function(sd){var x=grp(sd,'인성');return x!==null&&x>=22;}]
];
function kindAt(h,i){var j=h.lastIndexOf('data-sc="',i);if(j<0)return '';var m=/_text_([a-z]+)/.exec(h.slice(j,j+120));return m?m[1]:'';}
function isConclusion(h,i){var j=h.lastIndexOf('<section',i);return j>=0&&/text-reading-conclude|_text_body_0"/.test(h.slice(j,j+300));}
function plain(x){return String(x).replace(/<[^>]+>/g,'').replace(/&nbsp;/g,' ').replace(/\s+/g,' ').trim();}
function sideOf(t,ax){var a=ax[1].test(t),b=ax[2].test(t);return a&&!b?0:b&&!a?1:-1;}
// 장 html 을 걸러 돌려준다
function filter(sd,h,chapterId){if(!h||!sd)return h;var k=key(sd),M=mem[k]||(mem[k]={});var s=String(h);
 // 1) 이 장의 모든 주장 모으기(접기 안 포함 — 근거 상자도 그 사람 판정의 일부라 쪽 정하기엔 쓴다)
 var votes={},prot={},txt=s.replace(/<[^>]+>/g,function(m){return m.replace(/[^\n]/g,' ');});
 AXES.forEach(function(ax){var re=new RegExp(ax[1].source+'|'+ax[2].source,'g'),m;votes[ax[0]]=[0,0];prot[ax[0]]=[0,0];
  while((m=re.exec(txt))){var sd0=ax[1].test(m[0])?0:1,kd=kindAt(s,m.index),w=isConclusion(s,m.index)?6:(W[kd]||2);votes[ax[0]][sd0]+=w;if(!LOOSE[kd])prot[ax[0]][sd0]+=w;}});
 var side={};AXES.forEach(function(ax){var a=ax[0],v=votes[a],p=prot[a];if(!v[0]&&!v[1])return;var x=null;
  if(p[0]!==p[1])x=p[0]>p[1]?0:1;
  if(x===null){var e=engineSide(sd,a);if(e!==null)x=e;}
  if(x===null&&M[a]!==undefined)x=M[a];
  if(x===null&&v[0]!==v[1])x=v[0]>v[1]?0:1;
  if(x===null)return;side[a]=x;if(M[a]===undefined)M[a]=x;});
 var hasConclusion=/text-reading-conclude|_text_body_0"/.test(s);
 // 2) 빼기: 깊이·포인트·해 맞추기·더 보기 칸의 p·li 안 문장만
 s=s.replace(/<(p|li)(\s[^>]*)?>([\s\S]*?)<\/\1>/g,function(all,tag,attr,inner,off){var kd=/narr-twist/.test(attr||'')?'depth':kindAt(s,off),conc=isConclusion(s,off);   // '양면성과 반전'(심화 층이 덧붙인 문단)은 깊이 풀이처럼 다룬다
 if(conc)return all;if(/<(?:p|li|div|ul|ol|section)\b/.test(inner))return all;
  var parts=inner.split(/(?<=[.!?])\s+(?![^<]*>)/),drop=false,out=[];
  parts.forEach(function(x,i){var t=plain(x),bad=false;
   if(LOOSE[kd])AXES.forEach(function(ax){if(bad||side[ax[0]]===undefined)return;var o=sideOf(t,ax);if(o>=0&&o!==side[ax[0]])bad=true;});
   if(!bad&&LOOSE[kd]&&hasConclusion&&ANSWER.test(t))bad=true;
   CONDS.forEach(function(c){if(!bad&&c[0].test(t)&&c[1](sd))bad=true;});
   if(bad){if(i===0)drop=true;return;}out.push(x);});
  if(drop||!out.length||!plain(out.join(' ')))return '';
  return out.length===parts.length?all:'<'+tag+(attr||'')+'>'+out.join(' ')+'</'+tag+'>';});
 // 3) 문장을 빼서 제목만 남은 칸·빈 목록은 통째로 걷는다(제목만 덩그러니 남지 않게)
 if(s!==String(h)){s=s.replace(/<(ul|ol)\b[^>]*>\s*<\/\1>/g,'');
  s=s.replace(/<section\b([^>]*data-sc="[^"]*_text_(?:depth|insight|hit|plus|body_[1-9]\d*)[^"]*"[^>]*)>([\s\S]*?)<\/section>/g,function(all,a,inner){if(/<section\b/.test(inner))return all;var rest=inner.replace(/<h[2-4]\b[\s\S]*?<\/h[2-4]>/g,'');return plain(rest).replace(/\s+/g,'').length<5&&!/<(svg|canvas|img|figure|table)\b/.test(rest)?'':all;});}
 return s;}
R.TraitAgree={filter:filter,reset:reset,AXES:AXES,ANSWER:ANSWER,engineSide:engineSide};
// 사람이 바뀔 때 FactOnce.reset 을 부르는 곳(검사 도구·화면)에서 같이 비운다
if(R.FactOnce&&R.FactOnce.reset&&!R.FactOnce.__ta){var r0=R.FactOnce.reset;R.FactOnce.reset=function(){reset();return r0.apply(this,arguments);};R.FactOnce.__ta=1;}
})(typeof window!=='undefined'?window:globalThis);
