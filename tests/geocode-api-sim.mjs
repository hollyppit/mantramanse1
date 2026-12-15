// 주소 → 좌표 API(functions/api/geocode.js, 2026-12-16) 검증 — 카카오 응답을 흉내 내서 확인
//   node tests/geocode-api-sim.mjs
import { onRequestGet, onRequestPost, toItems, googleItems } from '../functions/api/geocode.js';
const fails = [], ok = (c, m) => { if (!c) fails.push(m); };
const calls = [];
let mode = 'addr';
globalThis.fetch = async (u, o) => {
  calls.push({ u: String(u), auth: o && o.headers && o.headers.authorization });
  if (/supabase|rpc/.test(String(u))) throw new Error('no db');
  if (mode === 'quota') return new Response('{}', { status: 429 });
  if (mode === 'badkey') return new Response('{}', { status: 401 });
  if (String(u).includes('maps.googleapis.com')) { if (mode === 'gquota') return Response.json({ status: 'OVER_QUERY_LIMIT' }); if (mode === 'gdeny') return Response.json({ status: 'REQUEST_DENIED' }); if (mode === 'gnone') return Response.json({ status: 'ZERO_RESULTS', results: [] }); return Response.json({ status: 'OK', results: [{ formatted_address: '350 5th Ave, New York, NY 10118, USA', geometry: { location: { lat: 40.7484, lng: -73.9857 } }, address_components: [{ long_name: 'United States', types: ['country', 'political'] }] }] }); }
  if (String(u).includes('/address.json')) return Response.json({ documents: mode === 'addr' ? [{ address_name: '서울 종로구 세종로 1-68', x: '126.9769', y: '37.5759', road_address: { address_name: '서울 종로구 세종대로 175', building_name: '세종문화회관' }, address: { address_name: '서울 종로구 세종로 1-68' } }, { address_name: '바다', x: '140', y: '10' }] : [] });
  if (String(u).includes('/keyword.json')) return Response.json({ documents: [{ place_name: '강남역 2호선', road_address_name: '서울 강남구 강남대로 396', address_name: '서울 강남구 역삼동 858', x: '127.0276', y: '37.4979' }] });
  return new Response('?', { status: 404 });
};
const req = (body, ip = '1.2.3.4') => new Request('https://x/api/geocode', { method: 'POST', headers: { 'cf-connecting-ip': ip, 'content-type': 'application/json' }, body: typeof body === 'string' ? body : JSON.stringify(body) });
const env = { KAKAO_REST_KEY: 'test-key' };

ok((await (await onRequestGet({ env: {} })).json()).enabled === false, '키 없으면 꺼짐');
ok((await (await onRequestGet({ env })).json()).enabled === true, '키 있으면 켜짐');
ok((await onRequestPost({ request: req({ q: '세종대로 175' }), env: {} })).status === 503, '키 없으면 503');
ok((await onRequestPost({ request: req('{bad'), env })).status === 400, '잘못된 본문');
ok((await onRequestPost({ request: req({ q: 'a' }), env })).status === 400, '너무 짧음');
ok((await onRequestPost({ request: req('x'.repeat(3000)), env })).status === 413, '너무 큼');
{ calls.length = 0; mode = 'addr'; const r = await onRequestPost({ request: req({ q: '서울 종로구 세종대로 175', name: '홍길동', birth: '1990-01-01', lat: 37.1 }), env }), d = await r.json();
  ok(r.status === 200 && d.ok && d.items.length === 1, '주소 결과(나라 밖 좌표는 뺌) ' + JSON.stringify(d));
  ok(d.items[0].name === '서울 종로구 세종대로 175' && /세종문화회관/.test(d.items[0].sub) && Math.abs(d.items[0].lat - 37.5759) < 1e-6, '도로명·건물·좌표');
  ok(r.headers.get('cache-control') === 'no-store', 'no-store');
  const k = calls.filter(c => /dapi\.kakao\.com/.test(c.u));
  ok(k.length === 1 && k[0].auth === 'KakaoAK test-key', '카카오 한 번·키 헤더');
  ok(k.every(c => !/홍길동|1990|37\.1/.test(decodeURIComponent(c.u))), '주소 말고 다른 값(이름·생일·좌표)을 카카오로 보냄'); }
{ calls.length = 0; mode = 'none'; const d = await (await onRequestPost({ request: req({ q: '강남역' }), env })).json();
  ok(d.ok && d.items[0].kind === 'place' && d.items[0].name === '강남역 2호선', '주소로 없으면 장소 이름 검색');
  ok(calls.filter(c => /dapi/.test(c.u)).length === 2, '주소 → 키워드 두 번'); }
{ mode = 'quota'; const r = await onRequestPost({ request: req({ q: '세종대로' }), env }); ok(r.status === 429 && (await r.json()).error === 'limit', '카카오 한도 → 429'); }
{ mode = 'badkey'; const r = await onRequestPost({ request: req({ q: '세종대로' }), env }); ok(r.status === 200 && (await r.json()).error === 'off', '키 오류 → off'); }
ok(toItems('address', [{ x: 'x', y: 'y' }]).length === 0, '좌표 없는 결과 뺌');
ok(toItems('keyword', [{ place_name: '<script>', x: '127', y: '37' }])[0].name.indexOf('<') < 0, '꺾쇠 지움');

// 해외(구글)
const envW = { GOOGLE_GEOCODE_KEY: 'g-key' }, envB = { KAKAO_REST_KEY: 'test-key', GOOGLE_GEOCODE_KEY: 'g-key' };
{ const d = await (await onRequestGet({ env: envW })).json(); ok(d.enabled && d.world && !d.kakao, '구글만 있을 때 상태'); }
{ calls.length = 0; mode = 'addr'; const d = await (await onRequestPost({ request: req({ q: '350 5th Ave New York' }), env: envB })).json();
  ok(d.ok && d.items[0].by === 'google' && d.items[0].kind === 'world' && d.items[0].sub === 'United States' && Math.abs(d.items[0].lon + 73.9857) < 1e-6, '한글 없는 주소는 구글 ' + JSON.stringify(d));
  ok(!calls.some(c => /dapi\.kakao/.test(c.u)) && calls.filter(c => /googleapis/.test(c.u)).length === 1, '해외 주소는 카카오를 부르지 않음'); }
{ calls.length = 0; mode = 'addr'; const d = await (await onRequestPost({ request: req({ q: '서울 종로구 세종대로 175' }), env: envB })).json();
  ok(d.items[0].by === 'kakao' && !calls.some(c => /googleapis/.test(c.u)), '국내 주소는 카카오만(구글 안 부름)'); }
{ calls.length = 0; mode = 'none'; const kk = globalThis.fetch; globalThis.fetch = async (u, o) => { if (String(u).includes('keyword.json')) return Response.json({ documents: [] }); return kk(u, o); };
  const d = await (await onRequestPost({ request: req({ q: '뉴욕 엠파이어스테이트빌딩' }), env: envB })).json(); globalThis.fetch = kk;
  ok(d.ok && d.items[0] && d.items[0].by === 'google', '한글 해외 주소: 카카오에서 못 찾으면 구글'); }
{ mode = 'gquota'; const r = await onRequestPost({ request: req({ q: 'Paris France' }), env: envW }); ok(r.status === 429, '구글 한도 → 429'); }
{ mode = 'gdeny'; const r = await onRequestPost({ request: req({ q: 'Paris France' }), env: envW }); ok(r.status === 200 && (await r.json()).error === 'off', '구글 키 거부 → off'); }
{ mode = 'gnone'; const d = await (await onRequestPost({ request: req({ q: 'zzqq' }), env: envW })).json(); ok(d.ok && d.items.length === 0, '구글 결과 없음'); }
ok(googleItems([{ formatted_address: 'x', geometry: { location: { lat: 200, lng: 0 } } }]).length === 0, '이상한 좌표 뺌');
{ calls.length = 0; mode = 'ok'; await onRequestPost({ request: req({ q: 'Tokyo', name: '홍길동' }), env: envW }); ok(calls.filter(c => /googleapis/.test(c.u)).every(c => !/%ED%99%8D|홍길동/.test(c.u)), '구글로 이름을 보냄'); }

if (fails.length) { console.log('실패 ' + fails.length + '건'); fails.forEach(f => console.log(' - ' + f)); process.exit(1); }
console.log('geocode-api-sim 통과 — 키 꺼짐/켜짐·주소·장소 이름·해외(구글)·한도·키 오류·보내는 값 확인');
