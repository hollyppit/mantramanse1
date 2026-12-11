// 뮤직비디오 서버 제작(2026-12-11 사용자 요청: "휴대폰을 닫아도, 구매자가 많아도 완벽하게").
// 사이트(/api/mv-share?op=start, server 모드)가 작업을 여기 POST /enqueue 로 넘기면 → 작업 줄(Queue)에 넣고 →
// 줄에서 하나씩 꺼내 컨테이너(머리 없는 크롬, server.cjs)에 맡긴다. 컨테이너는 작업마다 새로(코드별 인스턴스),
// 동시에 도는 수는 큐 max_concurrency 와 컨테이너 max_instances 로 묶는다. 자리가 없으면 잠시 뒤 다시.
// 영상은 컨테이너의 크롬이 사이트의 /report/v2/mv-render.html(화면과 같은 코드)로 그리고, 소리는 ffmpeg 로 붙여 올린다(server.cjs).
import { Container, getContainer } from '@cloudflare/containers';

export class MvRender extends Container {
  defaultPort = 8080;
  sleepAfter = '90s';
}

const CODE_RE = /^[0-9a-f]{32}$/, KEY_RE = /^[0-9a-f]{32}$/;
function same(a, b) { a = new TextEncoder().encode(String(a || '')); b = new TextEncoder().encode(String(b || '')); let d = a.length ^ b.length; for (let i = 0; i < b.length; i++) d |= (a[i] ?? 0) ^ b[i]; return d === 0 && b.length > 0; }
const origin = env => env.MV_ORIGIN || 'https://mantrafortune.com';

// type: 'mv'(뮤직비디오, /api/mv-share) | 'pdf'(만세력 PDF, /api/pdf-job — 2026-12-11)
const TYPES = { mv: '/api/mv-share', pdf: '/api/pdf-job' };
async function tellSite(env, type, op, body) {
  try { await fetch(origin(env) + TYPES[type] + '?op=' + op, { method: 'POST', headers: { 'content-type': 'application/json', 'x-mv-secret': env.MV_RENDER_SECRET }, body: JSON.stringify(body) }); } catch { }
}

export default {
  async fetch(req, env) {
    const u = new URL(req.url);
    if (u.pathname !== '/enqueue' || req.method !== 'POST') return new Response('not found', { status: 404 });
    if (!same(req.headers.get('x-mv-secret'), env.MV_RENDER_SECRET)) return new Response('forbidden', { status: 403 });
    let b; try { b = await req.json(); } catch { return new Response('bad', { status: 400 }); }
    if (!CODE_RE.test(b && b.code) || !KEY_RE.test(b && b.k)) return new Response('bad', { status: 400 });
    const type = b.type === 'pdf' ? 'pdf' : 'mv';
    await env.MV_QUEUE.send({ type, code: b.code, k: b.k, at: Date.now() });
    return Response.json({ ok: true });
  },
  async queue(batch, env) {
    for (const m of batch.messages) {
      const { code, k } = m.body || {}, type = (m.body && m.body.type) === 'pdf' ? 'pdf' : 'mv';
      if (!CODE_RE.test(code) || !KEY_RE.test(k)) { m.ack(); continue; }
      let r = null, err = '';
      try {
        const c = getContainer(env.MV_RENDER, code);
        const res = await c.fetch(new Request('http://mv/render', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ type, code, k, rk: type === 'pdf' ? env.MV_RENDER_SECRET : undefined }) }));   // rk: 컨테이너가 만세력 화면(사이트 잠금)을 열 열쇠 — 우리 사이트 요청에만 쓴다
        r = await res.json().catch(() => null);
        if (!r) err = 'http-' + res.status;
      } catch (e) { err = String(e && e.message || e).slice(0, 200); }
      if (r && (r.ok || r.gone)) { m.ack(); continue; }   // gone: 취소됐거나 이미 끝난 작업
      err = err || (r && r.err) || 'unknown';
      // 컨테이너 자리가 없거나 아직 켜지는 중이면 실패로 세지 않고 조금 뒤 다시(최대 max_retries)
      const busy = /busy|capacity|max.?instances|not.?ready|starting|no container/i.test(err);
      if (m.attempts >= (busy ? 12 : 3)) { await tellSite(env, type, 'fail', { code, k, err }); m.ack(); continue; }
      await tellSite(env, type, 'progress', { code, k, retry: m.attempts, err });
      m.retry({ delaySeconds: busy ? 30 : 15 });
    }
  },
};
