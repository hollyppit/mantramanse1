// 주소 → 좌표 (2026-12-16) — 만세력 '공간·명당 › 내 위치 풍수'에서 도로명·번지·장소 이름으로 찾을 때만 쓴다.
//   GET  → { enabled }                      카카오 키가 있으면 화면에 '카카오로 정확히 찾기' 단추를 보인다
//   POST { q }  → { ok, items:[{ name, sub, lat, lon, kind }] }
// 카카오 로컬 API(주소 검색 → 없으면 키워드 검색)를 서버에서 부른다. 키는 Cloudflare 비밀값 KAKAO_REST_KEY(카카오 앱 'REST API 키')에만 둔다.
// 개인정보: 받는 것은 이용자가 적은 주소 글자 하나뿐(사주·이름·GPS 좌표는 받지 않음). 주소·결과를 저장하거나 기록하지 않는다.
//   횟수 제한은 접속 주소를 SHA-256 으로 바꾼 값(원래 주소는 남기지 않음)과 날짜로만 센다. 응답은 no-store.
import { json } from '../_lib.js';
import { rateAdd } from '../_rate.js';

const PER_IP = 60, PER_DAY_ALL = 20000;   // 한 접속 주소 하루 60번, 전체 하루 2만 번(카카오 무료 한도 보호용)
const clean = s => String(s || '').replace(/[\u0000-\u001f\u007f<>]/g, ' ').replace(/\s+/g, ' ').trim();
const day = () => new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10);
async function sha(s) { const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)); return [...new Uint8Array(b)].slice(0, 12).map(x => x.toString(16).padStart(2, '0')).join(''); }
const inKR = (la, lo) => la >= 32.5 && la <= 39 && lo >= 124 && lo <= 132.5;

async function kakao(env, kind, q) {
  const u = 'https://dapi.kakao.com/v2/local/search/' + kind + '.json?size=6&query=' + encodeURIComponent(q);
  const r = await fetch(u, { headers: { authorization: 'KakaoAK ' + env.KAKAO_REST_KEY }, signal: AbortSignal.timeout(6000), redirect: 'error' });
  if (r.status === 429) throw Object.assign(new Error('quota'), { code: 'quota' });
  if (!r.ok) throw Object.assign(new Error('kakao-' + r.status), { code: r.status === 401 || r.status === 403 ? 'key' : 'upstream' });
  const d = await r.json(); return Array.isArray(d && d.documents) ? d.documents : [];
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

export async function onRequestGet({ env }) { return json({ enabled: !!(env && env.KAKAO_REST_KEY) }); }

export async function onRequestPost({ request, env }) {
  if (!env || !env.KAKAO_REST_KEY) return json({ ok: false, error: 'off' }, 503);
  let b; try { const raw = await request.text(); if (raw.length > 2000) return json({ ok: false, error: 'too-large' }, 413); b = JSON.parse(raw); } catch { return json({ ok: false, error: 'bad-payload' }, 400); }
  const q = clean(b && b.q).slice(0, 80);
  if (q.length < 2) return json({ ok: false, error: 'short' }, 400);
  // 횟수 제한(DB 가 없거나 실패하면 null → 막지 않고 진행)
  const ip = request.headers.get('cf-connecting-ip') || '', d = day();
  const n1 = await rateAdd(env, 'geo:ip:' + (await sha('geo|' + ip)) + ':' + d, 1, 26 * 3600), n2 = await rateAdd(env, 'geo:all:' + d, 1, 26 * 3600);
  if ((n1 != null && n1 > PER_IP) || (n2 != null && n2 > PER_DAY_ALL)) return json({ ok: false, error: 'limit' }, 429);
  try {
    let items = toItems('address', await kakao(env, 'address', q));
    if (!items.length) items = toItems('keyword', await kakao(env, 'keyword', q));
    return json({ ok: true, items });
  } catch (e) {
    return json({ ok: false, error: e && e.code === 'quota' ? 'limit' : e && e.code === 'key' ? 'off' : 'upstream' }, e && e.code === 'quota' ? 429 : 502);
  }
}
