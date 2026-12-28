// 주역 64괘 카드 그림 — 괘 정의·장면 설명·비주얼 디렉션·프롬프트. 파일명이 _로 시작해 라우트로 노출되지 않는다.
// 카드 id 는 'H1'~'H64'(문왕괘서 번호). 괘 막대·이름 글자는 화면에서 따로 얹으므로 그림에는 그리지 않는다.
// 장면은 괘의 위·아래 모양(하늘·연못·불·우레·바람·물·산·땅)과 뜻에서 새로 지은 것이다. 기존 상품 카드의 그림·구도를 옮기지 않는다.
import { DIRECTION_OPTIONS } from './_panelart.js';
import '../report/iching/hexagrams.js';
import '../report/iching/easy.js';
import { cleanRefs, REF_USE } from './_tarotart.js';

const SCENES = [
  '먹구름 위로 솟구쳐 오르는 용 한 마리의 힘찬 등줄기, 하늘 가득한 여백', '드넓은 벌판에 엎드려 새끼를 품은 암말, 낮고 평평한 지평선', '갈라진 흙을 비집고 올라온 어린 싹 위로 빗줄기와 번개', '산기슭 샘에서 막 솟은 물줄기 앞에 쪼그려 앉아 들여다보는 아이',
  '강가에 배를 매어 두고 비구름을 올려다보는 사람', '서로 등을 돌리고 반대로 흘러가는 구름과 거센 물살', '북을 든 한 사람 뒤로 줄지어 움직이는 작은 깃발 행렬', '여러 갈래 물길이 하나의 넓은 땅으로 모여드는 모습',
  '바람에 몰려드는 짙은 구름 아래 작은 곡식 더미를 쌓는 손', '잠든 호랑이 곁을 발끝으로 조심조심 지나가는 사람', '맞닿은 하늘과 땅 사이로 막힘없이 흐르는 큰 강과 피어나는 풀', '굳게 닫힌 거대한 돌문 앞에 홀로 선 작은 뒷모습',
  '들판 한가운데 횃불 하나를 둘러싸고 모여드는 여러 사람', '한낮의 해 아래 곡식과 열매가 넘치게 담긴 큰 수레', '높은 산이 낮은 들판 속으로 몸을 낮추듯 고요히 잠긴 풍경', '봄 우레에 놀라 깨어 춤추는 새 떼와 흔들리는 북',
  '연못 물결을 따라 편안히 흘러가는 작은 배', '낡은 항아리의 금 간 틈을 정성껏 메우는 손', '언덕 위에서 다가오는 봄기운을 두 팔 벌려 맞는 사람', '높은 누각에서 바람 부는 마을을 조용히 내려다보는 뒷모습',
  '번개처럼 내리치는 붓 획이 굵은 매듭을 두 동강 내는 장면', '산자락을 붉게 물들이는 노을과 곱게 단장한 작은 정자', '밑동이 깎여 기울어진 벼랑 끝에 남은 잘 익은 열매 하나', '눈 덮인 땅에서 돋아나는 첫 새순과 떠오르는 작은 해',
  '비 갠 하늘 아래 맨발로 담담히 걸어가는 사람', '산속 깊은 창고에 차곡차곡 쌓인 두루마리와 그 앞의 말 한 마리', '산 아래에서 따뜻한 죽 한 그릇을 두 손으로 받쳐 든 모습', '무게를 못 이겨 휘어진 큰 들보를 어깨로 받친 사람',
  '겹겹이 소용돌이치는 협곡 물살 속에서도 꺼지지 않는 작은 등불', '불꽃 모양으로 날개를 편 새와 겹쳐 떠오른 두 개의 밝은 빛', '산봉우리 위 연못에 비친 두 마리 학이 서로를 향해 고개를 숙임', '거센 비바람 속에서 나란히 뿌리를 얽고 선 두 그루 나무',
  '구름 낀 산길로 조용히 물러나 멀어지는 도포 자락', '우레 치는 하늘 아래 울타리를 향해 뿔을 낮춘 힘센 숫양', '땅끝에서 솟아오른 해를 향해 달려 나가는 말', '검은 땅속에 묻혀서도 안에서 붉게 빛나는 작은 불씨',
  '밤바람 속 따뜻하게 불 켜진 작은 집 창가에 둘러앉은 그림자', '위로 타오르는 불길과 아래로 가라앉는 연못 사이에서 서로 다른 쪽을 보는 두 사람', '얼어붙은 험한 고갯길 앞에서 지팡이를 짚고 멈춰 선 나그네', '천둥과 소나기에 묶였던 밧줄이 스르르 풀리는 순간',
  '산 아래 연못가에서 자기 항아리의 물을 덜어 건네는 손', '바람을 타고 흩날려 메마른 밭에 내려앉는 수많은 씨앗', '둑을 넘어 터져 나오기 직전의 차오른 물과 높이 든 팔', '활짝 열린 문틈으로 스며든 바람 한 줄기와 돌아보는 사람',
  '넓은 호숫가에 사방에서 모여드는 등불 행렬', '땅을 뚫고 곧게 자라 오르는 어린 나무와 옆의 돌계단', '바짝 마른 연못 바닥에 홀로 앉아 먼 하늘을 보는 사람', '오래된 돌우물에서 맑은 물을 길어 올리는 두레박',
  '허물을 벗고 새 무늬를 드러내는 호랑이의 옆모습', '세 발 솥에서 피어오르는 김과 그 아래 타는 장작불', '연달아 내리치는 번개에도 찻잔을 떨어뜨리지 않고 앉은 사람', '겹겹이 고요한 산을 등지고 가만히 눈을 감은 바위 같은 형상',
  '물가에서 차례차례 날아오르는 기러기 떼', '출렁이는 연못 위를 서둘러 건너려는 혼례 가마', '한낮의 눈부신 해 아래 번개가 비추는 가득 찬 곳간', '산 위의 작은 모닥불 곁에서 봇짐을 베고 쉬는 나그네',
  '대숲 사이를 부드럽게 휘감아 지나가는 바람의 긴 획', '맞닿은 두 연못가에서 마주 보고 웃으며 이야기하는 두 사람', '강 위 얼음이 봄바람에 갈라져 흩어지고 배가 나아감', '대나무 마디마디가 또렷한 줄기와 그 곁에 알맞게 찬 물동이',
  '연못 위 둥지에서 어미 새와 새끼가 부리를 맞댐', '산허리 가까이 낮게 내려 나는 작은 새 한 마리', '강을 다 건너 뭍에 닿은 배와 젖은 옷자락을 여미는 사람', '강 건너 기슭을 한 걸음 남기고 꼬리를 든 어린 여우',
];
const H = globalThis.IchingHexagrams, E = globalThis.IchingEasy, IMG = Object.fromEntries(H.TRIGRAMS.map(t => [t.id, t.image]));
export const CARDS = H.HEXAGRAMS.map((h, i) => ({ id: 'H' + h.num, num: h.num, nameKo: E.fullName(h), nameEn: h.hanja, upper: IMG[h.upper], lower: IMG[h.lower], scene: SCENES[i] }));
export const CARD_BY_ID = Object.fromEntries(CARDS.map(c => [c.id, c]));

const O = DIRECTION_OPTIONS;
export const ICHING_OPTIONS = {
  art: { label: '화풍 (그림체)', default: 'inkSeal', items: {
    inkSeal: ['먹 붓그림 · 주사 낙관', '흰 한지 위에 거침없는 먹 붓 획과 번짐, 넓은 여백. 색은 먹색에 주홍(주사) 한두 점만 쓴다. 구석에 글자 없는 작은 붉은 낙관 모양 하나. 사물은 사실 묘사보다 몇 번의 획으로 상징적으로 그린다.'],
    inkGold: ['먹 붓그림 · 금박', '흰 한지 위에 먹 붓 획과 번짐, 여백. 금박 질감의 포인트를 아주 조금 더한다.'],
    ...Object.fromEntries(Object.entries(O.art.items).filter(([k]) => k !== 'realistic')) } },
  feel: { label: '감성 · 연출', default: 'space', items: { space: ['여백의 미', '여백을 넓게 두고 절제된 구성으로, 고요한 가운데 한 점의 긴장감.'], ...O.feel.items } },
  world: { label: '세계관·배경', default: 'asis', items: { asis: ['장면 그대로', ''], ...Object.fromEntries(Object.entries(O.world.items).filter(([k]) => k !== 'asis')) } },
  mood: { label: '분위기', default: 'auto', items: { ...O.mood.items, auto: ['지정 안 함', ''] } },
  frame: { label: '카드 틀', default: 'full', items: {
    full: ['일러스트만 (테두리 없음)', '테두리 없이 그림이 화면 전체를 채운다(종이 여백 포함).'],
    bordered: ['테두리 있는 완성 카드', '카드 한 장 전체가 보이는 세로 카드 디자인. 가는 장식 테두리가 그림을 둘러싼다.'],
    overlay: ['공통 프레임 사용 (그림만 생성)', '테두리·프레임·장식 틀 없이 그림만 화면 가득 그린다. 카드 틀은 나중에 따로 덮어씌운다. 핵심 소재는 화면 중앙 80% 안쪽에 둔다.'] } },
};
export const DEFAULT_ICHING_DIR = { art: 'inkSeal', feel: 'space', world: 'asis', mood: 'auto', frame: 'full', extra: '', refs: [], refUse: 'style' };
export function cleanIchingDir(v) {
  v = v && typeof v === 'object' ? v : {}; const o = { ...DEFAULT_ICHING_DIR };
  for (const k of Object.keys(ICHING_OPTIONS)) if (typeof v[k] === 'string' && ICHING_OPTIONS[k].items[v[k]]) o[k] = v[k];
  o.extra = typeof v.extra === 'string' ? v.extra.trim().slice(0, 300) : ''; o.refs = cleanRefs(v.refs); o.refUse = REF_USE[v.refUse] ? v.refUse : 'style'; return o;
}
const part = (k, d) => ICHING_OPTIONS[k].items[d[k]][1];
const NO_TEXT = '글자·숫자·한자·로고·워터마크는 절대 넣지 않는다. 주역 괘 막대(가로줄 묶음)나 태극·팔괘 도형도 그리지 않는다(화면에서 따로 얹는다).';
export function ichingPrompt(card, dir, withRefs) {
  const c = typeof card === 'string' ? CARD_BY_ID[card] : card; if (!c) return ''; const d = cleanIchingDir(dir);
  return [withRefs && REF_USE[d.refUse][1], `주역 ${c.num}번째 괘 '${c.nameKo}'의 뜻을 담은 세로 카드 그림 한 장. 위에는 ${c.upper}, 아래에는 ${c.lower}의 기운.`, '장면: ' + c.scene + '.', part('art', d), part('feel', d), part('world', d), part('mood', d), part('frame', d), d.extra && '추가 방향: ' + d.extra + '.', NO_TEXT, '세로 2:3 구도. 핵심 소재는 위쪽 3분의 2에 두고, 아래 3분의 1은 옅은 여백으로 비워 둔다.'].filter(Boolean).join('\n');
}
export function ichingFramePrompt(dir, extra) {
  const d = cleanIchingDir(dir);
  return ['주역 괘 카드의 공통 프레임(빈 틀) 디자인 한 장.', '세로 카드 전체가 화면 끝까지 꽉 차게 그린다. 카드 바깥에 여백이나 그림자, 배경은 두지 않는다.',
    '카드 위쪽 가운데에 큰 직사각형 그림 창(가로 약 80%, 세로 약 74%)을 두고, 그 안은 장식·그라데이션·그림자 없이 완전히 평평한 순수 마젠타색(#FF00FF) 한 가지 색으로만 채운다. 마젠타색은 그림 창 외에는 어디에도 쓰지 않는다.',
    '그림 창 아래에는 괘 이름이 들어갈 비어 있는 명판 띠를 둔다. 글자·숫자·로고·인물·풍경 그림은 절대 넣지 않는다. 테두리, 모서리 장식, 문양, 선 같은 프레임 장식만 그린다.',
    part('art', d), part('feel', d), part('world', d), part('mood', d), d.extra && '추가 방향: ' + d.extra + '.', extra && '프레임 요청: ' + String(extra).trim().slice(0, 300) + '.'].filter(Boolean).join('\n');
}
