// 카드 이미지 생성 관리자 API 의 공통 몸통 — 타로(api/tarot-art.js)와 주역 괘(api/iching-art.js)가 같이 쓴다. 파일명이 _로 시작해 라우트로 노출되지 않는다.
// 확정된 이미지는 R2 에 두고 cfg.load/save 가 다루는 문서의 images[카드id], 공통 프레임은 frame 에 넣는다.
import { deleteDerivedFile, putDerivedFile } from './_original-assets.js';
import { json, isAdmin, configError } from './_lib.js';
import { generate } from './_panelart.js';
import { REF_USE, REF_OK, cleanRefs } from './_tarotart.js';

const TYPE_OF = { webp: 'image/webp', png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg' }, OPTS = { size: '1024x1536', aspect: '2:3' };
const rnd = n => Array.from(crypto.getRandomValues(new Uint8Array(n)), x => x.toString(16).padStart(2, '0')).join('');
export const DEFAULT_FRAME = '/report/hub/tarot/frame-default.svg', DEFAULT_FRAME_WIN = [0.1, 0.0595, 0.8, 0.7381];

// cfg: { cards, byId, options, cleanDir, prompt(card,dir), framePrompt(dir,extra), dirKey, promptKey, prevPrefix, filePrefix, load(env) → {images,frame,…}, save(env, doc), cardView(card) }
export function cardArtHandlers(cfg) {
  const prevKey = new RegExp('^' + cfg.prevPrefix + '-[\\w.-]{1,100}$'), ownFile = new RegExp('^/api/clipfile\\?k=(' + cfg.filePrefix + '-[\\w.-]+)$');
  const loadDir = async env => cfg.cleanDir(await env.GLOSSARY_KV.get(cfg.dirKey, 'json'));
  const frameOf = async env => (await cfg.load(env)).frame || null;
  const imagesOf = async env => (await cfg.load(env)).images || {};
  const setFrame = async (env, fr) => { const doc = await cfg.load(env); if (fr) doc.frame = fr; else delete doc.frame; await cfg.save(env, doc); };
  const setImage = async (env, id, url) => { const doc = await cfg.load(env); doc.images = { ...(doc.images || {}), [id]: url }; await cfg.save(env, doc); };
  async function r2Ref(env, url) { // /api/clipfile?k=… → { bytes, mime } (없으면 null)
    const m = REF_OK.exec(url || ''); if (!m) return null; const o = await env.CLIPS_R2.get(m[1]); if (!o) return null;
    const ext = (m[1].split('.').pop() || '').toLowerCase(); return { bytes: await o.arrayBuffer(), mime: (o.httpMetadata && o.httpMetadata.contentType) || TYPE_OF[ext] || 'image/png' };
  }

  async function onRequestGet({ request, env }) {
    if (!isAdmin(request, env)) return json({ error: '관리자 인증이 필요합니다' }, 401);
    const ce = configError(env); if (ce) return json({ error: ce }, 501);
    const dir = await loadDir(env), saved = (await env.GLOSSARY_KV.get(cfg.promptKey, 'json')) || {}, imgs = await imagesOf(env);
    return json({ originalProtection: { enabled: true, baseline: '2026-10-29', protectedKeys: 683, policy: '원본 파일은 삭제하지 않고 새 파일을 별도로 연결합니다' }, cards: cfg.cards.map(c => ({ ...cfg.cardView(c), url: imgs[c.id] || '', prompt: saved[c.id] || cfg.prompt(c, dir), custom: !!saved[c.id], defaultPrompt: cfg.prompt(c, dir) })), direction: dir, frame: await frameOf(env), defaultFrame: { url: DEFAULT_FRAME, win: DEFAULT_FRAME_WIN },
      options: Object.fromEntries(Object.entries(cfg.options).map(([k, v]) => [k, { label: v.label, items: Object.fromEntries(Object.entries(v.items).map(([i, x]) => [i, x[0]])) }])), refUse: Object.fromEntries(Object.entries(REF_USE).map(([k, v]) => [k, v[0]])),
      providers: { openai: !!env.OPENAI_API_KEY, gemini: !!env.GEMINI_API_KEY }, r2: !!env.CLIPS_R2, models: { openai: env.PANEL_IMAGE_MODEL || 'gpt-image-2', gemini: env.GEMINI_IMAGE_MODEL || 'gemini-2.5-flash-image' } });
  }

  async function onRequestPut({ request, env }) {
    if (!isAdmin(request, env)) return json({ error: '관리자 인증이 필요합니다' }, 401);
    const ce = configError(env); if (ce) return json({ error: ce }, 501);
    let b; try { b = await request.json(); } catch { return json({ error: '잘못된 요청 형식입니다' }, 400); }
    const d = cfg.cleanDir(b.direction); await env.GLOSSARY_KV.put(cfg.dirKey, JSON.stringify(d)); return json({ ok: true, direction: d });
  }

  async function onRequestPost({ request, env }) {
    if (!isAdmin(request, env)) return json({ error: '관리자 인증이 필요합니다' }, 401);
    const ce = configError(env); if (ce) return json({ error: ce }, 501);
    if (!env.CLIPS_R2) return json({ error: 'R2 바인딩(CLIPS_R2)이 없어 이미지를 저장할 수 없습니다' }, 501);
    let b; try { b = await request.json(); } catch { return json({ error: '잘못된 요청 형식입니다' }, 400); }
    if (b.discard) { if (!prevKey.test(b.discard)) return json({ error: '키가 올바르지 않습니다' }, 400); try { await deleteDerivedFile(env, b.discard); } catch { /* 이미 없음 */ } return json({ ok: true }); }
    if ('setFrame' in b) {
      const f = b.setFrame; if (f === null) { await setFrame(env, null); return json({ ok: true, frame: null }); }
      const okWin = f && Array.isArray(f.win) && f.win.length === 4 && f.win.every(n => typeof n === 'number' && n >= 0 && n <= 1) && f.win[2] > 0.3 && f.win[3] > 0.3;
      if (!okWin || typeof f.url !== 'string' || !(f.url === DEFAULT_FRAME || REF_OK.test(f.url))) return json({ error: '프레임 정보가 올바르지 않습니다' }, 400);
      const fr = { url: f.url, win: f.win.map(n => Math.round(n * 10000) / 10000) }; await setFrame(env, fr);
      const d0 = await loadDir(env); await env.GLOSSARY_KV.put(cfg.dirKey, JSON.stringify({ ...d0, frame: 'overlay' })); return json({ ok: true, frame: fr });
    }
    if (b.genFrame) { // 프레임 후보: 전체 레퍼런스(화풍 참고)만 함께 보낸다
      const dirF = await loadDir(env), refsF = []; for (const u of (b.useGlobalRefs === false ? [] : dirF.refs)) { const r = await r2Ref(env, u); if (r) refsF.push(r); }
      const onlyF = b.provider === 'openai' || b.provider === 'gemini' ? b.provider : '';
      let g; try { g = await generate(env, (refsF.length ? REF_USE[dirF.refUse][1] + '\n' : '') + cfg.framePrompt(dirF, b.extra), onlyF, refsF.length ? refsF : null, OPTS); } catch (e) { return json({ error: e.message }, 502); }
      const pk = cfg.prevPrefix + '-' + rnd(8) + '.' + g.ext; await putDerivedFile(env, pk, g.bytes, { httpMetadata: { contentType: g.mime } });
      return json({ ok: true, preview: pk, url: '/api/clipfile?k=' + pk, provider: g.provider, model: g.model });
    }
    const card = cfg.byId[b.card]; if (!card) return json({ error: '카드 id 가 올바르지 않습니다' }, 400);
    const id = card.id, only = b.provider === 'openai' || b.provider === 'gemini' ? b.provider : '', dir = await loadDir(env), prompts = (await env.GLOSSARY_KV.get(cfg.promptKey, 'json')) || {}, oldUrl = (await imagesOf(env))[id] || '';
    const delOld = async () => { const m = ownFile.exec(oldUrl); if (m) { try { await deleteDerivedFile(env, m[1]); } catch { /* 무시 */ } } }; // 우리가 만든 파일만 지운다(직접 올린 파일은 건드리지 않는다)
    if (b.accept) { // 미리 만든 결과를 이 카드의 이미지로 확정
      if (!prevKey.test(b.accept)) return json({ error: '키가 올바르지 않습니다' }, 400);
      const o = await env.CLIPS_R2.get(b.accept); if (!o) return json({ error: '미리보기 파일이 만료되었습니다. 다시 만들어 주세요' }, 410);
      const ext = b.accept.split('.').pop() || 'webp', key = cfg.filePrefix + '-' + id + '-' + rnd(4) + '.' + ext, buf = await o.arrayBuffer();
      await putDerivedFile(env, key, buf, { httpMetadata: { contentType: TYPE_OF[ext] || 'image/webp' } }); try { await deleteDerivedFile(env, b.accept); } catch { /* 무시 */ }
      await setImage(env, id, '/api/clipfile?k=' + key); await delOld();
      if (typeof b.prompt === 'string' && b.prompt.trim() && b.prompt.trim() !== cfg.prompt(card, dir)) { prompts[id] = b.prompt.trim().slice(0, 2500); await env.GLOSSARY_KV.put(cfg.promptKey, JSON.stringify(prompts)); }
      return json({ ok: true, id, url: '/api/clipfile?k=' + key });
    }
    if (b.useDefault && prompts[id]) { delete prompts[id]; await env.GLOSSARY_KV.put(cfg.promptKey, JSON.stringify(prompts)); }
    // 참고 이미지: (전체 설정의 레퍼런스) + (이번 요청에서 올린 레퍼런스) + (현재 이미지를 바탕으로 수정할 때는 맨 앞에 현재 이미지)
    const refUrls = [...(b.useGlobalRefs === false ? [] : dir.refs), ...cleanRefs(b.refs)], refs = [];
    for (const u of [...new Set(refUrls)].slice(0, 4)) { const r = await r2Ref(env, u); if (r) refs.push(r); }
    let base = typeof b.prompt === 'string' && b.prompt.trim() ? b.prompt.trim().slice(0, 2500) : (prompts[id] || cfg.prompt(card, dir)), prompt;
    if (b.fromCurrent) {
      const cur = await r2Ref(env, oldUrl); if (!cur) return json({ error: '바탕으로 쓸 현재 이미지가 없습니다' }, 400); refs.unshift(cur);
      prompt = '첫 번째 첨부 이미지(현재 카드)를 바탕으로, 같은 구도와 그림체를 유지하면서 아래 요청만 반영해 다시 그린다.' + (refs.length > 1 ? ' 나머지 첨부 이미지는 참고용 레퍼런스다.' : '') + '\n수정 요청: ' + (String(b.extra || '').trim().slice(0, 500) || '전체적으로 조금 더 선명하게');
    } else {
      prompt = (refs.length ? REF_USE[dir.refUse][1] + '\n' : '') + base + (typeof b.extra === 'string' && b.extra.trim() ? '\n추가 요청: ' + b.extra.trim().slice(0, 500) : '');
    }
    let g; try { g = await generate(env, prompt, only, refs.length ? refs : null, OPTS); } catch (e) { return json({ error: e.message }, 502); }
    if (b.preview) {
      const pk = cfg.prevPrefix + '-' + rnd(8) + '.' + g.ext; await putDerivedFile(env, pk, g.bytes, { httpMetadata: { contentType: g.mime } });
      return json({ ok: true, preview: pk, url: '/api/clipfile?k=' + pk, provider: g.provider, model: g.model, refs: refs.length });
    }
    const key = cfg.filePrefix + '-' + id + '-' + rnd(4) + '.' + g.ext; await putDerivedFile(env, key, g.bytes, { httpMetadata: { contentType: g.mime } });
    await setImage(env, id, '/api/clipfile?k=' + key); await delOld();
    return json({ ok: true, id, url: '/api/clipfile?k=' + key, provider: g.provider, model: g.model, refs: refs.length });
  }
  return { onRequestGet, onRequestPut, onRequestPost };
}
