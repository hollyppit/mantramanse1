import { kvOf } from '../_store.js';
import { CARDS, CARD_BY_ID, TAROT_OPTIONS, cleanTarotDir, tarotPrompt, framePrompt } from '../_tarotart.js';
import { cardArtHandlers } from '../_cardart.js';

const FREE = 'free:content';
export const { onRequestGet, onRequestPut, onRequestPost } = cardArtHandlers({
  cards: CARDS, byId: CARD_BY_ID, options: TAROT_OPTIONS, cleanDir: cleanTarotDir, prompt: tarotPrompt, framePrompt,
  dirKey: 'tarot:direction', promptKey: 'tarot:prompts', prevPrefix: 'tarotprev', filePrefix: 'tarotai',
  cardView: c => ({ id: c.id, suit: c.suit, rank: c.rank, nameKo: c.nameKo, nameEn: c.nameEn }),
  load: async env => { const t = ((await kvOf(env, { cache: false }).get(FREE, 'json')) || {}).tarot || {}; return { ...t }; },
  save: async (env, tarot) => { const kv = kvOf(env), cur = (await kv.get(FREE, 'json')) || {}; await kv.put(FREE, JSON.stringify({ ...cur, tarot: { ...(tarot.cards ? tarot : { cards: {}, ...tarot }) }, version: 'f' + Date.now().toString(36) })); },
});
