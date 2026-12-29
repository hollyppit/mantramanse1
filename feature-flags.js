/* 운세 환경 해석·나의 운명 지도 기능 스위치.
   기본값은 모두 꺼짐(false)이다: 운영에서는 기존 화면 그대로이고, 코드와 API만 올라간다.
   켜는 방법
     · 미리보기·로컬 검증: 주소 뒤에 ?mantraFlags=interpret,timeline,region,wealth,regionRead,space,space (운영 도메인에서는 무시된다)
     · 운영 공개: 아래 기본값을 true로 바꿔 배포(문구 검수·스테이징 확인 후)
     · topicDeep: 무빙툰 재물·커리어·인연·개운 장의 주제 심화 블록(report/v2/topic-deep.js). 관리자 화면 스위치(/api/luck-flags topicDeep)로도 켠다
     · lifeNarrative: 운명의 타임라인 서사 엔진(report/v2/life-narrative.js) — 시범 장 본문을 복합 규칙 서사로 바꾼다. 관리자 화면 스위치(/api/luck-flags lifeNarrative)로도 켠다
     · elementFlow: 운세 흐름 대운·세운 상세의 오행 흐름 판정(순생·통관·극·설기·막힘)과 미니 오각형(engine.js elementFlow). 표시 전용, 점수 불변
     · luckCycle: 운세 흐름의 오행 사이클 — 대운 3개(30년)를 묶은 장기 분석 구간, 지지가 같은 계절(방합)인 세운 3년을 묶은 지지 계절 구간(luck-cycle.js). 표시 전용, 점수 불변. 관리자 화면 스위치(/api/luck-flags luckCycle)로도 켠다
     · gyeokAnalysis: 오행·강약 탭 '사주 격국 분석' 카드(gyeok-structure.js) — 정격·특수격·오행 구조·십성 작용. 표시 전용, 용신·점수 불변. 관리자 화면 스위치(/api/luck-flags gyeokAnalysis)로도 켠다
     · luckOverlay: 운세 흐름 대운·세운·월운 상세의 '오행 겹쳐 보기'(luck-overlay.js) — 원국 위에 대운→세운→월운을 쌓은 오행 비율·고리·막대. 표시 전용, 점수 불변. 관리자 스위치(/api/luck-flags luckOverlay)
     · macroEra: 운세 흐름 맨 위 '시대 흐름'(삼원구운 20년, 모두에게 공통) + 이 사주가 그 기운을 받아들이는 방식(macro-era.js·macro-era-bridge.js). 표시 전용, 점수·용신 불변. 관리자 스위치(/api/luck-flags macroEra)
     · tenGodRoles: 오행·강약 탭 '십성 작용 분석'(5종 비교·상호작용 구조)과 운세 흐름 상세 '원국과 운의 상호작용'(ten-god-roles.js). 표시 전용, 점수 불변. 관리자 스위치(/api/luck-flags tenGodRoles)
     · aptitude: 만세력 '특기·적성' 탭(aptitude.js·aptitude-data.js·aptitude-view.js) — 특기 5영역·적성 6분야·운동 상세·최종 추천. 표시 전용, 엔진 불변. 관리자 스위치(/api/luck-flags aptitude)
     · psych: 만세력 '심리 솔루션' 탭(psych.js·psych-data.js·psych-view.js) — 한눈에 보기·잠재적 트라우마(명리 상처 패턴)·시기별 스트레스와 감정(대운→세운→월운)·심리 솔루션. 표시 전용, 엔진 불변. 관리자 스위치(/api/luck-flags psych)
     · groupCompat: 만세력 궁합 탭 '여러 명' 보기(compat-group.js) — 3~6명 관계 지도·기운 방향·무리 오행 균형·이어 주는 사람·함께 좋은 달. 표시 전용, 두 사람 궁합 계산 불변. 관리자 스위치(/api/luck-flags groupCompat)
     · pairFlow: 만세력 궁합 탭 '두 사람의 운 흐름 겹쳐 보기'(compat-flow.js) — 두 사람 각자의 세운 흐름 점수를 같은 연도 축에 두 곡선으로. 여러 명 궁합에서도 3~6명 곡선. 표시 전용, 궁합 점수·엔진 불변. 관리자 스위치(/api/luck-flags pairFlow)
     · natalCompare: 만세력 궁합 탭 결과 맨 위 '명식 나란히 보기'(compat-natal.js) — 2인 네 기둥 좌우·글자끼리 합충 선·오행 글자 수·상대 일간 기준 십성, 여러 명 한 줄 표. 표시 전용, 엔진·궁합 점수 불변. 2026-11-28 사용자 승인으로 기본 켬(끄려면 false로 바꿔 배포)
     · weapon: 만세력 '나의 주특기'(weapon.js·weapon-data.js·weapon-view.js) — 원국 탭 카드·오행·강약 판정표·특기·적성 맨 위·운세 흐름 '주특기 발현 타이밍'. 표시 전용, 엔진·점수 불변. 2026-11-26 사용자 승인으로 기본 켬(끄려면 false로 바꿔 배포)
     · readingMulsang: 상세풀이 유료 장 4곳(종합 강점과 약점·재물 돈 버는 방식·커리어 돈 되는 재능·인연 끌리는/맞는 사람)에 쉬운 말 물상 카드(mulsang-text.js plain → scene-blocks.js) — 기본 꺼짐(2026-12-10)
     · houseScene: 만세력 원국 탭 '사주의 집'(saju-house.js 명세 → saju-house-scene.js SVG 애니메이션) — 기둥 비겁·창·물길 식상·물독 재성·담장 관성·지붕 인성, 금빛 용신. AI 그림 없음, 표시 전용(2026-12-03)
     · mulsangScene: 만세력 원국 탭 '사주 물상 풍경'(mulsang.js 명세 → mulsang-scene.js SVG 애니메이션) — 일간 주인공·월지 계절·오행 양·합충 움직임·용신 들어옴. AI 그림 없음, 표시 전용. 관리자 스위치(/api/luck-flags mulsangScene)
     · timelineCopy: 운명의 타임라인 카드 첫머리 문안(report/hub/hub-timeline.js). 관리자 화면 스위치(/api/luck-flags timelineCopy)로도 켠다
     · twinHour: 만세력 '쌍둥이 시주간명법' 탭(twin-hour.js·twin-hour-view.js). 표시 전용, 원국·대운 계산 불변. 2026-12-29 모두에게 켬(false 로 되돌리면 관리자 로그인 때만 보인다)
     · tlSimple: 운명의 타임라인 간단 보기(2026-11-26) — 무료 콘텐츠 맨 위·시기 카드 핵심만·자세히 접기·읽기 정리(색·테마는 그대로)(report/hub/hub-timeline.js·timeline-occult.css). 관리자 화면 스위치(/api/luck-flags tlSimple)로도 켠다
   끄는 방법: 값을 false로 되돌려 배포. 기존 만세력·결제·무빙툰·관리자에는 영향이 없다. 절차: docs/LUCK_ENV_ROLLBACK_2026-11-02.md */
(function (w) {
  var f = Object.assign({ twinHour: true, tlSimple: false, luckAlerts: false, luckEnv: false, macroEra: false, tenGodRoles: false, luckOverlay: false, interpret: false, timeline: false, region: false, wealth: false, regionRead: false, wishSpots: false, space: false, timelineCopy: false, topicDeep: false, lifeNarrative: false, healthBody: true, accidentHint: true, elementFlow: false, luckCycle: false, gyeokAnalysis: false, dayCompat: false, aptitude: false, aptChapters: false, groupCompat: false, pairFlow: false, natalCompare: true, psych: false, weapon: true, mulsangScene: false, houseScene: false, readingMulsang: false }, w.MANTRA_FLAGS || {});   // dayCompat(2026-11-16): 60갑자 일주 적합도 2판(compat-day.js). 관리자 화면 스위치(/api/luck-flags dayCompat)로도 켠다   // wealth: 직업·활동 적성 고도화(나의 돈 버는 방식·업무 환경·직업·약점). 관리자 화면 스위치로도 켠다(/api/wealth-career)
  try {
    var loc = w.location, host = loc && loc.hostname || '';
    // 운영 도메인(mantramanse.pages.dev 및 그 외 사용자 도메인)에서는 주소로 켤 수 없다. localhost와 *.mantramanse.pages.dev 미리보기만 허용.
    if (/^(localhost|127\.0\.0\.1)$/.test(host) || /^[a-z0-9][a-z0-9-]*\.mantramanse\.pages\.dev$/i.test(host)) {
      var m = /[?&]mantraFlags=([A-Za-z,]*)/.exec(loc.search || '');
      if (m) m[1].split(',').forEach(function (k) { if (Object.prototype.hasOwnProperty.call(f, k)) f[k] = true; });
    }
  } catch (e) { }
  w.MANTRA_FLAGS = f;
})(typeof window !== 'undefined' ? window : globalThis);
