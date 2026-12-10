// 미래 시뮬레이션(천명감찰관) — 만세력 '미래 시뮬레이션' 탭의 공개 API.
//   GET  ?a=status&device=…  → { enabled, left, limit }   탭을 열 수 있는지, 오늘 남은 질문 수
//   POST { message, pack, history?, prev?, device, consent:true } → { ok, reply, quota }
// pack 은 브라우저가 엔진으로 계산한 근거 묶음(future-sim.js, 이름·생년월일 없음). 질문·답은 서버에 저장하지 않는다. 응답은 no-store.
import { json } from '../_lib.js';
import { kvOf } from '../_store.js';
import { providerOf } from '../_deep-quota.js';
import { loadCfg, remaining, simTurn } from '../_future-sim.js';

const ipOf = request => request.headers.get('cf-connecting-ip') || request.headers.get('x-forwarded-for') || '';

export async function onRequestGet({ request, env }) {
  const off = { enabled: false, left: 0, limit: 0 };
  if (!env.GLOSSARY_KV) return json(off);
  try {
    const kv = kvOf(env), cfg = await loadCfg(kv), dev = new URL(request.url).searchParams.get('device') || '';
    const q = await remaining(kv, cfg, { ip: ipOf(request), device: dev });
    return json({ enabled: !!cfg.enabled && !!providerOf(env), left: q.left, limit: q.limit });
  } catch (e) { return json(off); }
}

export async function onRequestPost({ request, env }) {
  if (!env.GLOSSARY_KV) return json({ ok: false, error: 'ai-off' }, 403);
  let b; try { const raw = await request.text(); if (raw.length > 60000) return json({ ok: false, error: 'too-large' }, 413); b = JSON.parse(raw); } catch { return json({ ok: false, error: 'bad-payload' }, 400); }
  try { const r = await simTurn(kvOf(env), env, b, { ip: ipOf(request), device: b && b.device }); return json(r, r && r.status ? r.status : 200); } catch (e) { return json({ ok: false, error: 'server-error' }, 500); }
}
