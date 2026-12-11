// 링크로 받은 뮤직비디오(2026-12-10). GET /api/mv/<코드> → 보기 쪽(영상 + 저장 단추), /api/mv/<코드>.mp4 → 영상(Range 지원), ?dl=1 → 내려받기
// 코드는 추측할 수 없는 무작위 값(128비트). 7일 지나면 지우고 '기한 지남'. 검색 엔진에 남지 않게 noindex.
const H = { 'cache-control': 'no-store', 'x-robots-tag': 'noindex', 'referrer-policy': 'no-referrer' };
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const page = (status, inner) => new Response(`<!doctype html><html lang="ko"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>만트라 포춘 · 뮤직비디오</title>
<body style="margin:0;background:#111;color:#eee;font-family:-apple-system,'Apple SD Gothic Neo','Malgun Gothic',sans-serif;text-align:center"><div style="max-width:480px;margin:0 auto;padding:20px 16px">${inner}</div></body></html>`, { status, headers: { ...H, 'content-type': 'text/html; charset=utf-8' } });
const GONE = '<p style="padding-top:40px">파일이 없거나 보관 기한(7일)이 지나 삭제되었습니다.<br>뮤직비디오 화면에서 다시 보내 주세요.</p>';

export async function onRequestGet({ request, params, env }) {
  const raw = String(params.code || ''), file = /\.mp4$/.test(raw), code = raw.replace(/\.mp4$/, '');
  if (!/^[0-9a-f]{32}$/.test(code)) return page(404, GONE);
  if (!env.CLIPS_R2) return page(503, '<p>잠시 후 다시 열어 주세요.</p>');
  const key = `share-mv/${code}.mp4`;
  if (!file) {
    const h = await env.CLIPS_R2.head(key);
    // 만세력 PDF 도 '파일 전달 안내' 알림톡(버튼 링크가 /api/mv/#{코드} 로 고정)으로 보낸다(2026-12-11) → 그 코드의 PDF 쪽으로
    if (!h && (await env.CLIPS_R2.head(`share-pdf/${code}.pdf`) || await env.CLIPS_R2.head(`share-pdf/${code}-1.pdf`))) return new Response(null, { status: 302, headers: { ...H, location: '/api/pdf/' + code } });
    if (!h || !(+(h.customMetadata && h.customMetadata.exp) > Date.now())) return page(h ? 410 : 404, GONE);
    const t = esc((h.customMetadata && h.customMetadata.title) || '내 사주 뮤직비디오'), mb = (h.size / 1048576).toFixed(0);
    const until = new Date(+h.customMetadata.exp).toLocaleDateString('ko-KR', { timeZone: 'Asia/Seoul', month: 'long', day: 'numeric' });
    return page(200, `<p style="margin:0 0 12px;color:#e9b872;font-weight:700;font-size:13px">만트라 포춘 · 내 사주 뮤직비디오</p><h1 style="margin:0 0 14px;font-size:19px">${t}</h1>
<video src="/api/mv/${code}.mp4" controls playsinline preload="metadata" style="width:100%;max-height:70vh;border-radius:12px;background:#000"></video>
<p style="margin:16px 0 8px"><a href="/api/mv/${code}.mp4?dl=1" download style="display:inline-block;background:#fff;color:#111;text-decoration:none;padding:13px 20px;border-radius:12px;font-weight:700">⬇ MP4 저장하기 (${mb}MB)</a></p>
<p style="color:#aaa;font-size:13px;line-height:1.6">아이폰: 영상을 길게 누르거나 재생 화면의 공유(↑) → '비디오 저장'을 누르면 사진 앱에 들어가요.<br>${until}까지 받을 수 있어요.</p>`);
  }
  const range = request.headers.get('range'), m = range && /^bytes=(\d*)-(\d*)$/.exec(range);
  const h = await env.CLIPS_R2.head(key);
  if (!h || !(+(h.customMetadata && h.customMetadata.exp) > Date.now())) return new Response('gone', { status: 410, headers: H });
  const size = h.size, name = (h.customMetadata && h.customMetadata.filename) || 'music-video.mp4';
  const base = { ...H, 'content-type': 'video/mp4', 'accept-ranges': 'bytes' };
  if (new URL(request.url).searchParams.get('dl')) base['content-disposition'] = `attachment; filename="music-video.mp4"; filename*=UTF-8''${encodeURIComponent(name)}`;
  if (m && (m[1] || m[2])) {
    let s = m[1] ? +m[1] : Math.max(0, size - +m[2]), e = m[1] && m[2] ? Math.min(+m[2], size - 1) : size - 1;
    if (s >= size || s > e) return new Response(null, { status: 416, headers: { ...base, 'content-range': `bytes */${size}` } });
    const o = await env.CLIPS_R2.get(key, { range: { offset: s, length: e - s + 1 } });
    return new Response(o.body, { status: 206, headers: { ...base, 'content-length': String(e - s + 1), 'content-range': `bytes ${s}-${e}/${size}` } });
  }
  const o = await env.CLIPS_R2.get(key);
  return new Response(o.body, { headers: { ...base, 'content-length': String(size) } });
}
