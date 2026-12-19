// 토스 미니앱 '오늘의 운 확인하기' 매일 아침 알림 시계(2026-12-17). 한국 시간 오전 8시(UTC 23:00)에 사이트 /api/toss/push {action:'run'} 을 부른다.
// 실제 발송·하루 한 번 막기는 사이트(functions/_toss-push.js)가 한다. 이 Worker 는 비밀 머리글만 실어 부른다.
// 비밀값: TOSS_PUSH_SECRET (사이트 Pages 환경변수와 같은 값, 16자 이상) — wrangler secret put 으로만 넣는다.
export async function callRun(env, fetchImpl = fetch) {
  const origin = String(env.SITE_ORIGIN || 'https://mantrafortune.com').replace(/\/$/, '');
  const r = await fetchImpl(origin + '/api/toss/push', { method: 'POST', headers: { 'content-type': 'application/json', 'x-push-secret': String(env.TOSS_PUSH_SECRET || '') }, body: JSON.stringify({ action: 'run' }) });
  const t = await r.text();
  console.log('toss-push run', r.status, t.slice(0, 300));
  return { status: r.status, body: t };
}
export default {
  async scheduled(event, env, ctx) { ctx.waitUntil(callRun(env)); },
  async fetch() { return new Response('ok'); },
};
