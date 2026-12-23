/* 챕터 후킹 문장을 내 사주(일간·신강/신약)에 맞춘 은유로 바꿔 준다.
   chapter-hooks.js 의 장별 은유(누구에게나 같은 문장)는 작은 글씨 두 번째 줄로 내리고, 큰 제목은
   "내 일간이 어떤 사물인지 + 이 주제에서 그 사물이 하는 행동"으로 쓴다. 일간 10 × 주제 6 = 60문장, 신강·신약·중화 꼬리말 18문장.
   계산하지 않고 이미 계산된 값(readingVisualData.dayMaster.stem / strength.band / name)만 읽는다. 값이 없으면 null → 기존 후킹 그대로. */
(function(root){'use strict';
var STEM={갑:['큰 나무','갑목'],을:['덩굴과 들꽃','을목'],병:['한낮의 태양','병화'],정:['촛불','정화'],무:['큰 산','무토'],기:['텃밭의 흙','기토'],경:['단단한 원석','경금'],신:['세공한 보석','신금'],임:['넓은 바다','임수'],계:['새벽 빗물','계수']};
var P={
 self:{갑:'한번 뻗기 시작하면 곧게 자라는데, 바람이 세면 휘기보다 꺾이는 쪽이에요',을:'어디든 감고 올라가는 끈기가 있는데, 기댈 벽이 없으면 금세 힘이 빠져요',병:'들어서는 순간 분위기가 환해지는데, 정작 본인은 쉬는 법을 잘 몰라요',정:'가까이 있는 사람만 따뜻하게 데워 주는데, 바람 한 줄기에도 마음이 흔들려요',무:'쉽게 움직이지 않아 믿음직한데, 한번 굳은 생각은 산처럼 안 옮겨져요',기:'뭐든 받아서 키워 내는 품이 있는데, 정작 내 몫은 흙 속에 묻어 두곤 해요',경:'겉은 거칠어도 다듬어지면 날이 서는데, 곧은 말이 칼날처럼 닿을 때가 있어요',신:'작아도 빛나는 데가 있어서 흠집에 예민한데, 그만큼 눈이 정확해요',임:'담을 수 있는 게 많아 흐름을 읽는 눈이 있는데, 속은 잘 안 보여 줘요',계:'조용히 스며들어 남의 마음을 읽는데, 정작 내 마음은 마르도록 참곤 해요'},
 wealth:{갑:'돈도 큰 나무처럼 천천히 굵어지는 타입이라, 급하게 키우려 하면 뿌리가 얕아져요',을:'돈도 작은 줄기를 여러 갈래로 뻗어 모으는 타입이라, 한 줄기가 끊겨도 다른 줄기가 살아 있어요',병:'돈도 환하게 벌고 환하게 쓰는 타입이라, 해가 지나간 뒤 통장이 비어 있을 때가 있어요',정:'돈도 꼼꼼히 손에 쥐고 따뜻하게 쓰는 타입이라, 작은 불씨 같은 수입이 꾸준히 이어져요',무:'돈이 들어오면 쌓아 두는 산 같은 타입이라, 묵혀 두다 기회를 놓치기도 해요',기:'돈도 씨 뿌려 가꾸는 텃밭 같은 타입이라, 남의 밭까지 챙기다 내 수확이 줄 수 있어요',경:'돈도 결단이 필요한 타입이라, 베어 낼 건 베어 내야 남아요',신:'돈의 질을 따지는 타입이라, 싼 것보다 값어치 있는 걸 오래 지니는 쪽이 맞아요',임:'돈이 강처럼 크게 들어오고 크게 빠져나가는 타입이라, 물길을 만들어 두어야 남아요',계:'돈이 빗물처럼 모였다 흩어지는 타입이라, 작은 웅덩이를 여러 개 파 두어야 안 말라요'},
 career:{갑:'위로 쭉 크는 기둥 같은 일을 맡을 때 힘이 나는데, 위에서 누르는 사람이 있으면 답답해져요',을:'사람 사이를 휘감으며 일을 풀어내는 힘이 있는데, 혼자 버티는 자리에선 쉽게 지쳐요',병:'앞에 서서 분위기를 밝히는 일에 힘이 나는데, 그늘진 반복 업무에선 쉽게 식어요',정:'한 곳을 오래 비추는 섬세한 일에 힘이 나는데, 큰 무대에선 긴장해서 불이 흔들려요',무:'중심을 잡고 버텨 주는 자리에서 빛나는데, 변화가 잦은 곳에선 움직임이 늦어요',기:'사람과 일을 길러 내는 자리에서 빛나는데, 알아주는 사람 없는 일엔 힘이 안 붙어요',경:'맺고 끊음이 분명한 자리에서 빛나는데, 애매한 지시 앞에선 날이 무뎌져요',신:'정확함이 값이 되는 일에서 빛나는데, 대충 하라는 환경에선 마음이 상해요',임:'판이 큰 일에서 흐름을 타면 빛나는데, 정해진 틀 안에선 답답해해요',계:'조용히 스며들어 일을 키우는 자리에서 빛나는데, 앞에 나서는 일엔 에너지가 많이 들어요'},
 love:{갑:'믿는 사람 앞에서 곧게 서서 지켜 주는데, 마음을 굽히는 건 어려워해요',을:'좋아하면 끈질기게 감기는데, 놓아 줄 때를 몰라 힘들어하곤 해요',병:'좋아하면 숨기지 못하고 환하게 드러나는데, 식는 속도도 빨라 보일 수 있어요',정:'좋아하면 한 사람만 은근히 오래 데우는데, 말로 안 해서 서운함이 쌓여요',무:'마음을 천천히 열지만 한번 열면 산처럼 든든한데, 표현이 무뚝뚝하다는 말을 들어요',기:'상대를 품어 키우듯 챙기는데, 받는 데는 서툴러서 혼자 지칠 때가 있어요',경:'마음을 정하면 의리로 가는데, 서운한 건 칼같이 잘라 버릴 때가 있어요',신:'취향과 기준이 분명해서 쉽게 안 빠지는데, 한번 빠지면 작은 흠에도 예민해져요',임:'마음이 바다처럼 넓어 다 받아 주는데, 속을 안 보여 줘서 상대가 가늠을 못 해요',계:'말없이 스며들어 상대 기분을 먼저 읽는데, 내 마음은 마르도록 참곤 해요'},
 timing:{갑:'봄비를 만난 나무처럼 때가 맞으면 쑥 크는 사람이라, 기다리는 시간도 성장이에요',을:'바람 방향 따라 눕고 일어서는 풀 같아서, 흐름을 읽는 눈이 시기마다 큰 도움이 돼요',병:'해가 뜨고 지듯 오르내림이 뚜렷해서, 해 질 녘엔 쉬어 가는 게 맞아요',정:'어두울수록 더 또렷해지는 불이라, 힘든 시기에 오히려 쓸 힘이 모여요',무:'계절이 바뀌어도 크게 안 변하는 산이라, 운이 오는 속도는 느려도 길게 남아요',기:'계절마다 쓰임이 바뀌는 밭이라, 씨 뿌릴 때와 묵힐 때를 구분하는 게 중요해요',경:'서리 맞고 단단해지는 쇠처럼 시련 뒤에 날이 서요',신:'갈고 닦일수록 빛나는 보석이라, 다듬어지는 시기가 오히려 값을 올려 줘요',임:'때를 만나면 밀물처럼 크게 밀려드는 물이라, 썰물 땐 힘을 아껴 두는 게 맞아요',계:'안개처럼 조용히 때가 차오르는 물이라, 눈에 안 보이는 준비 기간이 길어요'},
 remedy:{갑:'오래 서 있어 허리·어깨가 굳는 나무라, 가지를 펴 주는 스트레칭이 약이에요',을:'쉽게 지치는 줄기라, 물과 수면을 먼저 챙기는 게 약이에요',병:'늘 달궈져 있는 불이라, 열을 식히는 휴식 시간을 일정에 박아 두는 게 약이에요',정:'바람에 꺼지기 쉬운 작은 불씨라, 따뜻하게 먹고 밤을 일찍 닫는 게 약이에요',무:'한 자리에 오래 머무는 산이라, 일부러 몸을 움직여 순환시키는 게 약이에요',기:'물기를 머금은 흙이라, 식사 시간과 소화를 규칙으로 정하는 게 약이에요',경:'날이 선 쇠라, 호흡과 어깨 힘 빼기로 날을 거두는 시간이 약이에요',신:'작은 자극에도 예민한 보석이라, 조용한 환경과 정돈된 방이 약이에요',임:'한번 흐르면 멈추기 어려운 물이라, 잠자는 시간을 정해 물길을 막아 두는 게 약이에요',계:'쉽게 마르는 이슬이라, 따뜻한 물과 충분한 잠으로 채워 두는 게 약이에요'}
};
var BAND={
 self:{신강:'힘이 넉넉한 사주라 밀고 나가는 게 장점이자 함정이에요.',신약:'기댈 곳이 필요한 사주라 혼자 다 짊어지지 않는 게 중요해요.',중화:'기운이 고르게 섞인 사주라 상황에 맞춰 쓰는 힘이 있어요.'},
 wealth:{신강:'힘이 센 사주라 돈 기회도 직접 잡으러 가는 쪽이 맞아요.',신약:'힘이 여린 사주라 큰돈보다 지킬 수 있는 크기부터 가는 게 안전해요.',중화:'힘이 중간인 사주라 무리만 안 하면 꾸준히 쌓여요.'},
 career:{신강:'힘이 센 사주라 책임 있는 자리를 맡아도 버텨요.',신약:'힘이 여린 사주라 좋은 사람·팀 곁에서 실력이 커져요.',중화:'힘이 중간인 사주라 역할이 바뀌어도 적응이 빨라요.'},
 love:{신강:'힘이 센 사주라 관계에서도 주도권을 쥐려는 마음이 커요.',신약:'힘이 여린 사주라 상대에게 맞추다 내 마음을 놓치기 쉬워요.',중화:'힘이 중간인 사주라 서로 속도를 맞추는 데 능해요.'},
 timing:{신강:'힘이 센 사주라 운이 와도 서두르다 놓치지 않게 속도만 조절하면 돼요.',신약:'힘이 여린 사주라 운이 와도 체력과 준비가 받쳐 줘야 잡혀요.',중화:'힘이 중간인 사주라 좋은 때를 놓치지 않고 올라타요.'},
 remedy:{신강:'힘이 센 사주라 쉬는 것도 일처럼 계획해야 쉬어져요.',신약:'힘이 여린 사주라 무리한 날은 바로 회복 시간을 넣어야 해요.',중화:'힘이 중간인 사주라 규칙적인 생활만 지켜도 크게 흔들리지 않아요.'}
};
var SELF_FAMILY={30:'wealth',31:'wealth',32:'wealth',33:'timing',26:'career',27:'love',28:'love',29:'love',34:'love',35:'remedy',37:'remedy',22:'remedy',20:'timing',21:'timing',24:'timing'};
var TIMING_N={wealth:[10,14],career:[8,12,14],love:[8,14]};
function family(id){
 var m=/^timeline_([a-z]+)_(\d+|peak)$/.exec(id||'');if(!m)return 'self';var k=m[1],n=m[2]==='peak'?-1:+m[2];
 if(m[2]==='peak')return 'timing';
 if(k==='self')return SELF_FAMILY[n]||'self';
 if(k==='remedy'||k==='timing')return k;
 if(TIMING_N[k]&&TIMING_N[k].indexOf(n)>=0)return 'timing';
 return P[k]?k:'self';
}
function hash(s){var h=0;for(var i=0;i<s.length;i++)h=(h*31+s.charCodeAt(i))>>>0;return h;}
var ORDER=['갑','을','병','정','무','기','경','신','임','계'],BANDS=['신강','신약','중화'];
// sd: readingVisualData. 일간이 없으면 null.
// 장별 문안(MantraPersonalHookData)이 있는 장은 그 장의 질문에 맞춘 문장을 쓴다. 없으면 예전 주제군 문장.
function make(id,sd){
 var stem=sd&&sd.dayMaster&&sd.dayMaster.stem,s=STEM[stem];if(!s)return null;
 var name=sd.name&&String(sd.name).trim()?String(sd.name).trim().slice(0,40)+'님':'당신',band=sd.strength&&sd.strength.band,
  data=root.MantraPersonalHookData&&root.MantraPersonalHookData[id],fam=family(id);
 // 2026-12-06 전생 장: 장 안 전생 이야기(deep-life.js pastHero — 일간 오행 무대 + 가장 큰 힘의 직업)와 같은 주인공을 말한다. 꼬리말(강약)은 다른 인물을 암시해 쓰지 않는다.
 var pastLine=id==='timeline_self_36'&&root.ReportV2&&root.ReportV2.Deep&&root.ReportV2.Deep.pastHook?root.ReportV2.Deep.pastHook(sd):null;
 if(pastLine)return {main:s[1]+' 일간인 '+name+', '+pastLine+'.',line:pastLine,tail:'',family:fam,chapter:true};
 if(data&&data.p&&data.p[ORDER.indexOf(stem)]){
  var line=data.p[ORDER.indexOf(stem)],bi=BANDS.indexOf(band),
   chapterFrames=[s[1]+' 일간인 '+name+', '+line+'.',name+'은 '+s[0]+' 같은 '+s[1]+' 일간이에요. '+line+'.',name+'은 '+s[1]+'('+s[0]+') 일간이에요. '+line+'.'];
  return {main:chapterFrames[hash(id)%3],line:line,tail:(bi>=0&&data.t&&data.t[bi])||'',family:fam,chapter:true};
 }
 var phrase=P[fam][stem],
  frames=[s[0]+' 같은 '+s[1]+', '+name+'은 '+phrase+'.',name+'은 '+s[0]+' 같은 '+s[1]+' 일간이에요. '+phrase+'.',s[1]+' 일간답게 '+name+'은 '+phrase+'.'];
 return {main:frames[hash(id)%3],line:phrase,tail:(BAND[fam][band]||''),family:fam};
}
root.MantraPersonalHook=make;
/* 화면에 크게 보이는 후킹 = 그 사람 사주로 쓴 문장만(2026-12-23 사용자 "휴대폰 설정 같아서 이런 문구 별로, 사주에 맞춘 후킹만 강조").
   장별 문안이 있으면 '일간 × 장' 문장 + 강약 꼬리말, 없으면 오행·강한 힘으로 만든 질문. 넘겨 보기·본문 머리·구매 창이 같이 쓴다. 일간을 모르면 null. */
var EL={목:'나무',화:'불',토:'흙',금:'쇠',수:'물'};
var GROUP={비겁:'내 주관',식상:'표현하고 만드는 힘',재성:'현실 감각',관성:'책임감',인성:'생각하고 배우는 힘'};
var ASK={
 timeline_self_flow:'{N}의 사주에는 {dom} 기운이 가장 많고 {weak} 기운이 가장 적어요. 흐름은 어디에서 막힐까요?',
 timeline_self_gyeok:'{N}의 사주는 {grp}이 맨 앞에 서 있어요. 그 힘은 뼈대가 될까요, 짐이 될까요?',
 timeline_self_talent:'{N}은 {grp}이 센 편이에요. 손이 먼저 가는 일도 거기에서 나올까요?',
 timeline_self_h2:'{weak} 기운이 적은 {N}, 지치기 시작하는 지점도 거기일까요?',
 timeline_self_h4:'{N}의 사주에 적은 {weak} 기운, 올해 몸은 언제 채워 달라고 할까요?',
 timeline_self_h5:'{dom} 기운이 센 {N}, 마음이 급해지는 장면은 어디일까요?',
 timeline_self_p1:'{weak} 기운이 적은 {N}의 소원에 힘을 보태는 자리는 어느 쪽일까요?',
 timeline_self_p2:'{dom} 기운이 센 {N}이 편하게 숨 쉬는 동네는 어떤 곳일까요?',
 timeline_wealth_flow:'{dom} 기운이 센 {N}의 돈은 어디에서 들어와 어디에서 막힐까요?',
 timeline_wealth_p1:'{weak} 기운이 적은 {N}의 재물 소원은 어디에서 빌어야 할까요?',
 timeline_career_flow:'{dom} 기운이 센 {N}의 일은 어떤 길로 흘러야 성과가 날까요?',
 timeline_career_talent:'{grp}이 센 {N}의 특기는 일터에서 어떤 무기가 될까요?',
 timeline_career_recharge:'{grp}을 많이 쓰는 {N}은 무엇으로 다시 날을 세울까요?',
 timeline_career_p1:'{weak} 기운이 적은 {N}의 취업·이직 소원은 어느 쪽이 도와줄까요?',
 timeline_love_flow:'{dom} 기운이 센 {N}의 인연은 어디에서 열리고 어디에서 끊길까요?',
 timeline_love_p1:'{weak} 기운이 적은 {N}에게 인연이 열리는 자리는 어느 쪽일까요?',
 timeline_love_compat:'{img} 같은 {N}과 그 사람은 서로 채워 주는 사이일까요, 부딪히는 사이일까요?',
 // 원본 장에서 갈라져 나온 장(화면 id). 원본 문장을 같이 쓰면 넘겨 보기에서 같은 말이 여러 칸 이어져 장마다 따로 묻는다(2026-12-24)
 'c-char-more':'{img} 같은 {N}, 겉으로 보이는 모습과 혼자 있을 때 모습은 얼마나 다를까요?',
 c00:'{dom} 기운이 센 {N}의 인생을 한 줄로 줄이면 어떤 말이 될까요?',
 c01:'{img} 같은 사람이라는 {N}, 태어난 날에는 어떤 성격이 더 새겨져 있을까요?',
 deep_stages:'{grp}이 센 {N}은 언제 오르고 언제 쉬어 갈까요? 어울리는 별명도 있어요.',
 deep_ilju:'{img} 같은 {N}에게 끌리는 사람과 잘 맞는 사람은 같은 사람일까요?',
 deep_daewoon:'{weak} 기운이 적은 {N}, 그 기운이 들어오는 10년은 언제일까요?',
 c17:'올해 운은 {dom} 기운이 센 {N}에게 밀어 주는 바람일까요, 맞서는 바람일까요?',
 deep_seun:'{grp}이 센 {N}, 그 힘을 제대로 쓰게 되는 해는 언제일까요?',
 c18:'{weak} 기운이 적은 {N}이 달력에 먼저 표시해 둘 달은 언제일까요?',
 deep_wolun:'{dom} 기운이 센 {N}에게 숨통이 트이는 달과 버거운 달은 언제일까요?',
 life_action:'{grp}이 센 {N}이 지금 내려놓을 것 하나는 뭘까요?',
 c19:'{weak} 기운이 적은 {N}이 돈 안 들이고 오늘부터 채울 수 있는 것은 뭘까요?',
 deep_remedy:'{dom} 기운이 센 {N}에게 왜 하필 그 개운법일까요?',
 deep_places:'{weak} 기운이 적은 {N}, 다녀오면 기운이 나는 곳은 어디일까요?',
 c20:'{img} 같은 {N}과 잘 지내는 법을 한 장으로 적으면 뭐라고 쓸까요?',
 life_money_timing:'{dom} 기운이 센 {N}의 지갑은 언제 크게 움직일까요?',
 deep_wealth:'{grp}이 센 {N}의 돈그릇은 무엇으로 채워질까요?',
 timeline_wealth_p2:'{dom} 기운이 센 {N}의 가게는 어떤 자리에서 손님이 모일까요?',
 c06:'{grp}이 센 {N}, 지금 하는 일은 그 힘을 쓰는 일일까요?',
 life_career_timing:'{weak} 기운이 적은 {N}의 일자리가 크게 움직이는 때는 언제일까요?',
 c07:'{img} 같은 {N}에게는 어떤 성공 방식이 맞을까요?',
 timeline_career_p2:'{dom} 기운이 센 {N}의 일이 술술 풀리는 직장터는 어느 쪽일까요?',
 c09:'{dom} 기운이 센 {N}은 좋아하는 사람 앞에서 어떻게 달라질까요?',
 life_love_timing:'{weak} 기운이 적은 {N}에게 인연이 크게 움직이는 때는 언제일까요?',
 life_marriage_who:'{grp}이 센 {N} 곁에 설렘이 지나간 뒤에도 남을 사람은 누구일까요?',
 life_marriage_timing:'{dom} 기운이 센 {N}에게 결혼 이야기가 커지는 때는 언제일까요?',
 deep_spouse:'{weak} 기운이 적은 {N}의 옆자리에는 어떤 분위기의 사람이 올까요?',
 deep_marriage:'{grp}이 센 {N}은 결혼하면 무엇 때문에 다투고 어떻게 화해할까요?',
 c11:'{grp}이 센 {N}을 유독 지치게 하는 사람은 어떤 사람일까요?',
 life_relation_timing:'{dom} 기운이 센 {N}의 곁에서 사람이 바뀌는 때는 언제일까요?',
 timeline_love_p2:'{weak} 기운이 적은 {N}이 가족과 편히 살 동네는 어디일까요?'
};
// 화면용 값(readingVisualData)에는 dominantEl 등이 빠진 장이 있다 → 오행·십성 비율에서 가장 큰(1)·작은(-1) 것을 고른다
function pick(o,dir){var best=null;Object.keys(o||{}).forEach(function(k){if(Number.isFinite(o[k])&&(best===null||(o[k]-o[best])*dir>0))best=k;});return best;}
// id: 원본 장(editorialContractId), cid: 화면에 나온 장 id. 갈라진 장이면 cid 질문이 먼저다.
function lead(id,sd,name,title,cid){
 var stem=sd&&sd.dayMaster&&sd.dayMaster.stem,s=STEM[stem];if(!s)return null;
 var nm=String(name||sd.name||'').trim().slice(0,40),N=nm?nm+'님':'당신';
 var h=make(id,Object.assign({},sd,{name:nm}));
 var own=cid&&cid!==id&&ASK[cid];
 if(!own&&h&&h.chapter)return {main:N+', '+h.line+'.',sub:h.tail};
 var dom=EL[sd.dominantEl||pick(sd.fiveElements,1)],weak=EL[sd.weakestEl||pick(sd.fiveElements,-1)],grp=GROUP[sd.dominantGroup||pick(sd.groups,1)],q=own||ASK[id];
 if(q&&!(q.indexOf('{dom}')>=0&&!dom)&&!(q.indexOf('{weak}')>=0&&!weak)&&!(q.indexOf('{grp}')>=0&&!grp))
  return {main:q.split('{N}').join(N).split('{dom}').join(dom).split('{weak}').join(weak).split('{grp}').join(grp).split('{img}').join(s[0]),sub:''};
 return {main:s[0]+' 같은 '+N+'에게 「'+String(title||'이 질문')+'」의 답은 어떻게 나올까요?',sub:''};
}
root.MantraSajuHook=lead;
if(typeof module!=='undefined'&&module.exports)module.exports={make:make,family:family,lead:lead};
})(typeof window!=='undefined'?window:globalThis);
