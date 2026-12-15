// 주소 → 좌표 (2026-12-16) — 만세력 '공간·명당 › 내 위치 풍수'에서 도로명·번지·장소 이름·해외 주소로 찾을 때만 쓴다.
//   GET  → { enabled, kakao, world }        키가 있는 쪽만 켜진다. 화면은 enabled 일 때 '정확히 찾기' 단추를 보인다
//   POST { q }  → { ok, items:[{ name, sub, lat, lon, kind, by }] }
// 국내: 카카오 로컬 API(주소 검색 → 없으면 키워드 검색), 비밀값 KAKAO_REST_KEY(카카오 앱 'REST API 키').
// 해외(한글이 없는 주소이거나 카카오에서 못 찾았을 때): 구글 Geocoding API, 비밀값 GOOGLE_GEOCODE_KEY. 무료 한도(매달 1만 건) 안에 들게 하루 300번까지만.
// 개인정보: 받는 것은 이용자가 적은 주소 글자 하나뿐(사주·이름·GPS 좌표는 받지 않음). 주소·결과를 저장하거나 기록하지 않는다.
//   횟수 제한은 접속 주소를 SHA-256 으로 바꾼 값(원래 주소는 남기지 않음)과 날짜로만 센다. 응답은 no-store.
import { json } from '../_lib.js';
import { rateAdd } from '../_rate.js';

const PER_IP = 60, PER_DAY_ALL = 20000, PER_DAY_GOOGLE = 300;   // 한 접속 주소 하루 60번, 전체 하루 2만 번(카카오 무료 한도 보호용), 구글은 하루 300번(매달 약 9,300번 < 무료 1만 번)
const clean = s => String(s || '').replace(/[\u0000-\u001f\u007f<>]/g, ' ').replace(/\s+/g, ' ').trim();
const day = () => new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10);
async function sha(s) { const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)); return [...new Uint8Array(b)].slice(0, 12).map(x => x.toString(16).padStart(2, '0')).join(''); }
const inKR = (la, lo) => la >= 32.5 && la <= 39 && lo >= 124 && lo <= 132.5;

async function kakao(env, kind, q, tr) {
  const u = 'https://dapi.kakao.com/v2/local/search/' + kind + '.json?size=6&query=' + encodeURIComponent(q);
  const r = await fetch(u, { headers: { authorization: 'KakaoAK ' + env.KAKAO_REST_KEY }, signal: AbortSignal.timeout(6000), redirect: 'manual' });
  if (r.status === 429) throw Object.assign(new Error('quota'), { code: 'quota' });
  if (!r.ok) throw Object.assign(new Error('kakao-' + r.status), { code: r.status === 401 || r.status === 403 ? 'key' : 'upstream' });
  const d = await r.json().catch(() => null), docs = Array.isArray(d && d.documents) ? d.documents : null;
  if (tr) tr.push('k' + kind[0] + ':' + r.status + ':' + (docs ? docs.length : 'x'));
  return docs || [];
}
export function toItems(kind, docs) {
  const out = [];
  (docs || []).forEach(d => {
    const lat = +d.y, lon = +d.x; if (!Number.isFinite(lat) || !Number.isFinite(lon) || !inKR(lat, lon)) return;
    if (kind === 'address') {
      const road = d.road_address && d.road_address.address_name, jibun = d.address && d.address.address_name, bld = d.road_address && d.road_address.building_name;
      out.push({ kind: 'address', name: clean(road || d.address_name || jibun).slice(0, 80), sub: clean([road && jibun && road !== jibun ? '지번 ' + jibun : '', bld || ''].filter(Boolean).join(' · ')).slice(0, 80), lat: Math.round(lat * 1e6) / 1e6, lon: Math.round(lon * 1e6) / 1e6 });
    } else {
      out.push({ kind: 'place', name: clean(d.place_name).slice(0, 60), sub: clean(d.road_address_name || d.address_name).slice(0, 80), lat: Math.round(lat * 1e6) / 1e6, lon: Math.round(lon * 1e6) / 1e6 });
    }
  });
  return out.filter(x => x.name).slice(0, 6);
}

async function google(env, q, tr) {
  const u = 'https://maps.googleapis.com/maps/api/geocode/json?language=ko&address=' + encodeURIComponent(q) + '&key=' + encodeURIComponent(env.GOOGLE_GEOCODE_KEY);
  const r = await fetch(u, { signal: AbortSignal.timeout(6000), redirect: 'manual' });
  if (!r.ok) throw Object.assign(new Error('google-' + r.status), { code: 'upstream' });
  const d = await r.json(), st = d && d.status; if (tr) tr.push('g:' + String(st).slice(0, 20));
  if (st === 'ZERO_RESULTS') return [];
  if (st === 'OVER_QUERY_LIMIT' || st === 'OVER_DAILY_LIMIT') throw Object.assign(new Error('quota'), { code: 'quota' });
  if (st === 'REQUEST_DENIED') throw Object.assign(new Error('denied'), { code: 'key' });
  if (st !== 'OK') throw Object.assign(new Error('google-' + st), { code: 'upstream' });
  return Array.isArray(d.results) ? d.results : [];
}
export function googleItems(res) {
  const out = [];
  (res || []).forEach(x => {
    const g = x && x.geometry && x.geometry.location, lat = g ? +g.lat : NaN, lon = g ? +g.lng : NaN; if (!Number.isFinite(lat) || !Number.isFinite(lon) || Math.abs(lat) > 90 || Math.abs(lon) > 180) return;
    const country = ((x.address_components || []).find(c => (c.types || []).includes('country')) || {}).long_name || '';
    out.push({ kind: 'world', by: 'google', name: clean(x.formatted_address).slice(0, 100), sub: clean(country).slice(0, 40), lat: Math.round(lat * 1e6) / 1e6, lon: Math.round(lon * 1e6) / 1e6 });
  });
  return out.filter(x => x.name).slice(0, 6);
}
const on = env => ({ kakao: !!(env && env.KAKAO_REST_KEY), world: !!(env && env.GOOGLE_GEOCODE_KEY) });
export async function onRequestGet({ env }) { const o = on(env); return json({ enabled: o.kakao || o.world, kakao: o.kakao, world: o.world }); }

export async function onRequestPost({ request, env }) {
  const o = on(env); if (!o.kakao && !o.world) return json({ ok: false, error: 'off' }, 503);
  let b; try { const raw = await request.text(); if (raw.length > 2000) return json({ ok: false, error: 'too-large' }, 413); b = JSON.parse(raw); } catch { return json({ ok: false, error: 'bad-payload' }, 400); }
  const q = clean(b && b.q).slice(0, 80);
  if (q.length < 2) return json({ ok: false, error: 'short' }, 400);
  // 횟수 제한(DB 가 없거나 실패하면 null → 막지 않고 진행)
  const ip = request.headers.get('cf-connecting-ip') || '', d = day();
  const n1 = await rateAdd(env, 'geo:ip:' + (await sha('geo|' + ip)) + ':' + d, 1, 26 * 3600), n2 = await rateAdd(env, 'geo:all:' + d, 1, 26 * 3600);
  if ((n1 != null && n1 > PER_IP) || (n2 != null && n2 > PER_DAY_ALL)) return json({ ok: false, error: 'limit' }, 429);
  try {
    let items = [], kerr = null; const tr = [];   // tr: 결과가 없을 때 원인 꼬리표(서비스·상태·건수만)
    // 한글이 있으면 국내 주소로 보고 카카오 먼저. 한글이 없거나(해외 주소) 카카오에서 못 찾으면 구글.
    if (o.kakao && /[가-힣]/.test(q)) {
      try { items = toItems('address', await kakao(env, 'address', q, tr)).map(x => Object.assign(x, { by: 'kakao' })); if (!items.length) items = toItems('keyword', await kakao(env, 'keyword', q, tr)).map(x => Object.assign(x, { by: 'kakao' })); } catch (e) { kerr = e; }
    }
    if (!items.length && o.world) {
      const n3 = await rateAdd(env, 'geo:google:' + d, 1, 26 * 3600);
      if (n3 != null && n3 > PER_DAY_GOOGLE) { if (kerr) throw kerr; return json({ ok: false, error: 'limit' }, 429); }
      items = googleItems(await google(env, q, tr));
      if (!items.length && kerr) throw kerr;   // 둘 다 없고 카카오가 오류였으면 그 오류를 알린다
    } else if (kerr) throw kerr;
    return json(items.length ? { ok: true, items } : { ok: true, items, why: tr.join(' ') });
  } catch (e) {
    // 502·503 은 Cloudflare 가 자체 오류 화면으로 바꿔 버려서, 바깥 서비스 오류는 200 + ok:false 로 돌려준다(why 는 원인 꼬리표만, 키·주소 없음)
    return json({ ok: false, error: e && e.code === 'quota' ? 'limit' : e && e.code === 'key' ? 'off' : 'upstream', why: String(e && e.message || '').replace(/[^\w-]/g, '').slice(0, 40) }, e && e.code === 'quota' ? 429 : 200);
  }
}
