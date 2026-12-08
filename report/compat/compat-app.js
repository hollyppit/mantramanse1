// 궁합 단독 화면(2026-12-08) — /report/compat/
//   · 사람: 운명의 타임라인에 지금 입력된 사주(이 기기 mantra-manse-v1). 없으면 입력 화면으로 안내한다.
//   · 계산·횟수·잠금은 인연운 궁합 장과 같은 모듈(report/v2/love-compat.js · /api/love-compat)을 단독으로 붙여 쓴다(LoveCompat.mount).
//   · 구매: 결제 공용 창(report/v2/paywall.js)으로 궁합 상품(cpm)을 판다. 결제 뒤 다시 상태를 받아 바로 연다.
(function (root) {
  'use strict';
  var M = root.Manse, R = root.ReportV2 || (root.ReportV2 = {}), d = root.document;
  var main = d.getElementById('cpMain'), who = d.getElementById('cpWho');
  function lsGet(k) { try { return JSON.parse(root.localStorage.getItem(k) || 'null'); } catch (e) { return null; } }
  // report/hub/hub.js profile.toInput 과 같은 변환(같은 사주 열쇠가 나와야 구매가 이어진다)
  function toInput(s) {
    return { year: +s.year, month: +s.month, day: +s.day, hour: s.hourUnknown || s.hour == null || s.hour === '' ? null : +s.hour, minute: +s.minute || 0, calendar: s.calendar || 'solar', leap: !!s.leap, gender: s.gender, lon: +s.lon || 126.98, tz: typeof s.tz === 'string' && s.tz ? s.tz : undefined, timeMode: s.timeMode || 'lmt', jasi: s.jasi || 'jeong', sinsalBase: s.sinsalBase || 'year', model: s.model || 'season', school: s.schoolPicked && s.school ? s.school : 'auto', combinationMode: s.combinationMode || 'auto', climatePalaceMode: s.climatePalaceMode || 'auto', oldSolar: s.oldSolar === 'greg' ? 'greg' : undefined };
  }
  function empty(msg) { main.removeAttribute('data-lc-root'); main.innerHTML = '<div class="cp-empty"><p>' + msg + '</p><p><a class="btn lc-primary" href="/report/hub/#/begin">내 사주 입력하기</a></p></div>'; }
  try { var v2 = JSON.parse(root.sessionStorage.getItem('mt_v2_input') || 'null'); if (v2 && v2.__cp) root.sessionStorage.removeItem('mt_v2_input'); } catch (e) { }   // 구매 창이 남긴 무빙툰용 값은 지운다

  var s = lsGet('mantra-manse-v1');
  // 마이페이지(구매한 사주 '궁합 보기')에서 넘겨받은 출생 입력: 이 탭에서 한 번만 쓰고 지운다(이 기기의 타임라인 사주는 바꾸지 않는다)
  //   새로고침·결제창에서 돌아온 경우에도 같은 사주로 열리게 이 탭에 남겨 둔다(mt_cp_keep). 그냥 들어오면 지운다
  var fromMy = /[?&]from=my/.test(root.location.search), payBack = /[?&]pay=/.test(root.location.search);
  if (fromMy) { try { var h = JSON.parse(root.sessionStorage.getItem('mt_cp_input') || 'null'); root.sessionStorage.removeItem('mt_cp_input'); if (h && h.birth && h.birth.year) { var hb = Object.assign({}, h.birth, { name: h.name || '' }); if (hb.hour == null || hb.hour === '') hb.hourUnknown = true; root.sessionStorage.setItem('mt_cp_keep', JSON.stringify(hb)); } } catch (e) { } }
  try { var kp = fromMy || payBack ? JSON.parse(root.sessionStorage.getItem('mt_cp_keep') || 'null') : null; if (kp && kp.year) s = kp; else root.sessionStorage.removeItem('mt_cp_keep'); } catch (e) { }
  if (!M || !R.LoveCompat) return empty('화면을 불러오지 못했어요. 새로고침해 주세요.');
  if (!s || !s.year || !s.month || !s.day || (s.gender !== 'M' && s.gender !== 'F')) return empty('궁합은 내 사주를 기준으로 봐요. 먼저 내 사주를 입력해 주세요.');
  var inp = toInput(s), ch;
  try { ch = M.compute(inp); } catch (e) { return empty('저장된 출생 정보로 사주를 계산하지 못했어요. 다시 입력해 주세요.'); }
  var P = ch.pillars, hz = function (p) { return p ? { hanja: M.gzName(p) } : null; };
  var sd = { pillars: { year: hz(P.year), month: hz(P.month), day: hz(P.day), hour: ch.hourKnown ? hz(P.hour) : null }, gender: s.gender };
  var name = String(s.name || '').trim().slice(0, 12);
  who.textContent = (name ? name + ' · ' : '') + M.gzNameK(P.day) + '일주 기준';

  var lastMember;   // 로그인 상태가 바뀔 때만 권한·횟수를 다시 받는다(미리보기 결과는 그대로)
  if (R.Paywall) R.Paywall.init(sd, {
    chapters: function () { return []; },
    resume: function () { return { inp: inp, __cp: true }; },
    onPurchased: function () { R.LoveCompat.refresh(); },
    onChange: function (info) { var m = info && info.member ? info.member.id : ''; if (lastMember !== undefined && m === lastMember) return; var first = lastMember === undefined; lastMember = m; if (!first || m) R.LoveCompat.refresh(); },
  }).catch(function () { });
  R.LoveCompat.mount({ ch: ch, name: name });
  try { root.dispatchEvent(new CustomEvent('mt:track', { detail: { name: 'compat_page_view' } })); } catch (e) { }
})(typeof window !== 'undefined' ? window : globalThis);
