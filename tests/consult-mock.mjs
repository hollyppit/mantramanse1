// 전문가 상담 검사용 가짜 Supabase·포트원·음성 인식. global.fetch 를 바꾼다(실제 바깥 요청 없음)
export function setup({ who = '00000000-0000-0000-0000-0000000000a1' } = {}) {
  const db = { commerce_orders: [], commerce_entitlements: [], consult_bookings: [], consult_messages: [], consult_extensions: [], consult_calls: [], commerce_coupons: [], commerce_coupon_uses: [] };
  const state = { who, paid: true, stt: null, mails: [], db };
  const raw = new Map();
  const KV = { async get(k, t) { const v = raw.get(k); return v == null ? null : t === 'json' ? JSON.parse(v) : v; }, async put(k, v) { raw.set(k, String(v)); }, async delete(k) { raw.delete(k); }, async list() { return { keys: [] }; } };
  raw.set('commerce:products', JSON.stringify({ products: [{ id: 'cs30', price: 50000 }, { id: 'cs30x', price: 30000 }] }));
  const env = { GLOSSARY_KV: KV, SUPABASE_URL: 'https://sb.test', SUPABASE_SERVICE_KEY: 'service', SUPABASE_ANON_KEY: 'anon', ADMIN_PASSWORD: 'admin-test-pw', PORTONE_STORE_ID: 'store', PORTONE_CHANNEL_KEY: 'ch', PORTONE_API_SECRET: 'sec', ELEVENLABS_API_KEY: 'el' };
  const res = (d, s = 200) => new Response(d == null ? null : JSON.stringify(d), { status: s });
  let seq = 0, uid = 0;
  const match = (row, key, cond) => {
    const i = cond.indexOf('.'), op = cond.slice(0, i), v = cond.slice(i + 1), cur = row[key];
    if (op === 'eq') return String(cur) === v;
    if (op === 'neq') return String(cur) !== v;
    if (op === 'is') return v === 'null' ? cur == null : v === 'false' ? cur === false : cur === true;
    if (op === 'gt') return typeof cur === 'number' ? cur > +v : String(cur) > v;
    if (op === 'lt') return String(cur) < v;
    if (op === 'in') return v.slice(1, -1).split(',').includes(String(cur));
    if (op === 'not') return !(v === 'is.null' && cur == null);
    return true;
  };
  global.fetch = async (u, init = {}) => {
    const url = new URL(String(u)), m = (init.method || 'GET').toUpperCase();
    if (url.host === 'api.portone.io') { const id = decodeURIComponent(url.pathname.split('/')[2]); const o = db.commerce_orders.find(x => x.order_id === id); if (url.pathname.endsWith('/cancel')) return res({ cancellation: { status: 'SUCCEEDED' } }); return res({ status: state.paid ? 'PAID' : 'READY', amount: { total: o ? o.amount : 0 }, currency: 'KRW', storeId: 'store', paidAt: new Date().toISOString(), channel: { type: 'TEST' } }); }
    if (url.host === 'api.elevenlabs.io') { const f = init.body.get('file'), t = state.byTrack && state.byTrack[await f.text()]; return res({ words: t || state.stt || [] }); }
    if (url.pathname.startsWith('/auth/v1/user')) return state.who ? res({ id: state.who, email: 'guest@x.test' }) : res({}, 401);
    if (url.pathname.startsWith('/auth/v1/')) return res({ email: 'guest@x.test' });
    const t = url.pathname.replace('/rest/v1/', '');
    if (t === 'kv') return res([]);
    if (!db[t]) return res([]);
    const filters = [...url.searchParams].filter(([k]) => !['select', 'order', 'limit', 'on_conflict'].includes(k));
    const pick = () => db[t].filter(r => filters.every(([k, c]) => match(r, k, c)));
    const body = init.body ? JSON.parse(init.body) : null;
    if (m === 'POST') {
      const rows = (Array.isArray(body) ? body : [body]).map(r => ({ created_at: new Date().toISOString(), ...r }));
      for (const r of rows) {
        if (t === 'consult_bookings') { if (db[t].some(x => !x.released && x.slot_at === r.slot_at)) return res({ code: '23505' }, 409); Object.assign(r, { id: `10000000-0000-0000-0000-${String(++uid).padStart(12, '0')}`, released: false, done_at: null, started_at: null, end_at: null, end_notified_at: null, notified_admin_at: null, notified_user_at: null }); }
        if (t === 'consult_messages') r.id = ++seq;
        if (t === 'consult_extensions') r.applied_at = null;
        if (t === 'consult_calls') Object.assign(r, { id: `20000000-0000-0000-0000-${String(++uid).padStart(12, '0')}`, answer: null, ended_at: null });
        if (t === 'commerce_orders') r.status = r.status || 'pending';
        if (t === 'commerce_entitlements') r.revoked_at = null;
        db[t].push(r);
      }
      return res(rows, 201);
    }
    if (m === 'PATCH') { const hit = pick(); hit.forEach(r => Object.assign(r, body)); return res(hit, 200); }
    if (m === 'DELETE') { const hit = pick(); db[t] = db[t].filter(r => !hit.includes(r)); return res(null, 204); }
    let out = pick();
    const order = url.searchParams.get('order');
    if (order) { const [k, dir] = order.split('.'); out = out.slice().sort((a, z) => (typeof a[k] === 'number' ? a[k] - z[k] : String(a[k]).localeCompare(String(z[k]))) * (dir === 'desc' ? -1 : 1)); }
    return res(out);
  };
  return { env, state };
}
