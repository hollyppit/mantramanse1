// 주역 64괘 카드 그림 생성 (관리자 전용). 요청 모양은 /api/tarot-art 와 같다(몸통: functions/_cardart.js).
// GET  — 64장(현재 이미지·프롬프트) + 비주얼 디렉션 · PUT { direction } · POST { card:'H1'~'H64', … } 한 장 생성·확정 · { genFrame } · { setFrame }
// 확정한 그림은 R2 + 저장소 'free:iching-art' 의 images[카드id] 에 들어가고, 주역 탭은 공개 GET /api/iching?a=art 로 읽는다.
import { kvOf } from '../_store.js';
import { CARDS, CARD_BY_ID, ICHING_OPTIONS, cleanIchingDir, ichingPrompt, ichingFramePrompt } from '../_ichingart.js';
import { cardArtHandlers } from '../_cardart.js';

export const ART_KEY = 'free:iching-art';
export const { onRequestGet, onRequestPut, onRequestPost } = cardArtHandlers({
  cards: CARDS, byId: CARD_BY_ID, options: ICHING_OPTIONS, cleanDir: cleanIchingDir, prompt: ichingPrompt, framePrompt: ichingFramePrompt,
  dirKey: 'iching:art:direction', promptKey: 'iching:art:prompts', prevPrefix: 'ichingprev', filePrefix: 'ichingai',
  cardView: c => ({ id: c.id, suit: 'H', rank: c.num, nameKo: c.nameKo, nameEn: c.nameEn }),
  load: async env => ({ ...((await kvOf(env, { cache: false }).get(ART_KEY, 'json')) || {}) }),
  save: async (env, doc) => { await kvOf(env).put(ART_KEY, JSON.stringify(doc)); },
});
