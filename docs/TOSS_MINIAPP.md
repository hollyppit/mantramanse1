# 토스 미니앱(앱인토스) ↔ 웹 버전 구분 문서

> **작업 전에 반드시 이 문서를 먼저 읽는다.** 만트라 포춘은 **웹 버전**(mantrafortune.com)과 **토스 미니앱**(앱인토스) 두 갈래가 있다. 둘은 주소·배포·결제·로그인이 모두 다르므로 섞으면 안 된다.
> 작성 2026-12-08. 공식 문서 근거는 맨 아래 "근거" 절.

---

## 1. 한눈에 비교

| 항목 | 웹 버전 (지금 운영 중) | 토스 미니앱 (준비 중) |
|---|---|---|
| 이름 | 만트라 포춘 (웹) | 만트라 포춘 (앱인토스, appName `mantra-fortune`) |
| 사용자가 여는 곳 | 브라우저 `https://mantrafortune.com` | 토스 앱 안 (`intoss://mantra-fortune`) |
| 서버 쪽 주소 | Cloudflare Pages 프로젝트 `mantramanse` | 토스가 호스팅: `https://{appName}.apps.tossmini.com` (번들 업로드) |
| 배포 방법 | 이 저장소 `main` 에 push → Cloudflare Git 빌드 | `npm run build`(=`ait build`)로 `.ait` 번들 → 앱인토스 콘솔 업로드(또는 `npx ait deploy`) → QR 테스트 → 검토 요청(3~7영업일) → 승인 후 "출시하기" |
| 코드 위치 | 이 저장소 `hollyppit/mantramanse1` (폴더 `자체 만세력 어플`) | **별도 폴더·별도 저장소** (아래 3절, 아직 없음) |
| 브랜치 | `main` (배포), 작업 브랜치·worktree 다수 | 미니앱 저장소 안에서 따로 관리 |
| 로그인 | Supabase (카카오·구글·네이버) | **토스 로그인만** (`appLogin()` → 서버에서 토큰 교환, mTLS 인증서 필요). 다른 로그인 금지 |
| 결제 | 포트원: KPN(카드·간편결제), 이니시스(카드·계좌이체), 쿠폰 | **토스 인앱 결제(IAP) 또는 토스페이만**. 포트원·KPN·이니시스 결제창 사용 불가 |
| 결제 수수료 | PG 계약 수수료 | IAP: 앱마켓 15% + 토스 5% (가격 400원~140만 원, 비게임 상품 30개까지) |
| 화면 규칙 | 자유 (다크 테마·자체 로고·캡처 막기 등) | 앱인토스 내비게이션 바 필수, 자체 로고 불가, 라이트 모드만, 확대·축소 끔, 해요체, 외부 링크·외부 결제·앱 설치 유도 금지 |
| 서버 렌더링 | Cloudflare Functions | 번들은 CSR·SSG만. API 는 HTTPS 로 우리 서버 호출 가능(CORS 에 `https://{appName}.apps.tossmini.com` 허용 필요) |
| 콘솔 | Cloudflare 대시보드, 포트원 콘솔 | 앱인토스 콘솔 `apps-in-toss.toss.im` 워크스페이스 **31579** |

## 2. 작업 규칙 (모든 대화·세션 공통)

1. **어느 쪽인지 먼저 확인한다.** 요청에 "토스", "미니앱", "앱인토스", "intoss", "토스 로그인", "IAP" 가 나오면 미니앱 작업이다. 그 밖에 결제·로그인·배포 얘기가 애매하면 "웹 버전인가요, 토스 미니앱인가요?" 를 먼저 묻는다.
2. **서로의 파일을 건드리지 않는다.**
   - 미니앱 작업 중에는 이 저장소의 `functions/`, `report/`, 루트 `*.js` 를 고치지 않는다. 웹 코드를 미니앱에 쓰려면 **복사하거나 공용 계산 파일을 읽기만** 한다.
   - 웹 작업 중에는 미니앱 폴더를 건드리지 않는다.
   - 예외: 미니앱이 우리 API 를 부르려면 웹 쪽 `functions/` 에 CORS·토스 로그인 검증·IAP 주문 확인 같은 코드가 필요하다. 이건 **웹 배포에 영향을 주므로** 따로 승인받고, 별도 커밋으로 낸다.
3. **미니앱 코드는 이 저장소 안에 넣지 않는다.** 이 저장소는 루트가 그대로 mantrafortune.com 에 공개된다(빌드 단계 없음). 미니앱 소스를 여기에 두면 웹에 노출되고 `main` push 때 같이 배포된다.
4. **결제·로그인 코드는 섞지 않는다.** 미니앱 화면에 포트원 결제창, Supabase 로그인, 카카오 알림톡 링크, mantrafortune.com 으로 보내는 링크를 넣지 않는다(외부 이동 금지 규칙 위반, 심사 반려).
5. **배포는 따로따로, 둘 다 사용자 승인 후.** 웹 = `main` push, 미니앱 = 콘솔 업로드·검토 요청·출시하기. 콘솔에서 앱 만들기·약관 동의·사업자·정산·결제 설정은 사용자가 직접 한다.
6. 비밀값(mTLS 인증서·키, 복호화 키, 콘솔 API 키, Cloudflare 토큰)은 출력하거나 저장소에 넣지 않는다.

## 3. 코드 구조

- **미니앱 위치(2026-12-08 생성)**: `E:\만트라 스튜디오 사업\앱 개발 소스\만트라 포춘 토스 미니앱\` — 별도 로컬 git 저장소(브랜치 `main`, 원격 없음). 안내는 그 폴더의 `README.md`.
  - git 이 "dubious ownership" 으로 막으면 명령마다 `git -c "safe.directory=<폴더>" …` 로 쓴다(전역 설정은 바꾸지 않았음).
  - 1차 커밋 7a6320e: SDK `@apps-in-toss/web-framework` 3.12.2, Vite 6, 무료 만세력 화면(입력 → 원국·오행·대운), `npm run build` 로 `mantra-fortune.ait` 생성 확인.
  - 엔진은 `npm run sync-engine` 으로 웹 저장소 `origin/main` 의 `engine.js` 를 복사(웹 작업 사본은 다른 세션이 고치는 중일 수 있어서).
- 참고 선례: 예전 미니앱 '운명의 거울'(`앱 개발 소스\운명의 거울_사주 전생, 미래 배우자\`, appName `mystic-mirror`, SDK 2.x). 토스 로그인·IAP 를 Cloudflare Functions(`saju-vision-web/functions/api/toss-login.js`, `verify-iap.js`)로 처리했고, **토스가 Cloudflare 송신을 막아 국내 mTLS 프록시(`toss-local-proxy`)를 거쳤다.** 토스 로그인·IAP 서버 확인을 붙일 때 이 구조를 먼저 검토한다. 그 IAP 검증은 orderId 를 그대로 믿는 약한 방식이었으므로 이번엔 서버 주문 조회로 확인한다.
- 방식: **WebView 방식**(`@apps-in-toss/web-framework`, SDK 3.x, 설정 파일 `apps-in-toss.config.ts`, `npx ait init`). 우리 웹이 HTML/JS 라 React Native 보다 재사용이 쉽다.
- 재사용 범위:
  - 그대로 가져다 쓸 것(복사 + 출처 기록): 사주 계산 엔진(`engine.js`, `shared-core.js` 등 순수 계산 파일), 풀이 문안 생성 로직 중 화면과 무관한 부분.
  - 다시 만들 것: 화면(앱인토스 디자인 규칙·라이트 모드·내비게이션 바), 로그인, 결제·구매 확인, 마이페이지.
  - 우리 서버 호출: 풀이 본문(DB 게시본)·유료 장 잠금 확인은 Cloudflare Functions API 를 HTTPS 로 부른다. 미니앱 전용 경로(예: `/api/toss/*`)를 새로 만들고 CORS 는 미니앱 주소만 허용.
- 기존 사이트 URL 을 웹뷰로 띄우는 것은 **불가**(외부 사이트 렌더링 금지, iframe 은 지도·유튜브만).
- 용량: `.ait` 압축 해제 100MB 이하. 각성 영상·큰 이미지는 넣지 말고 필요하면 서버에서 받는다.

## 4. 앱인토스 콘솔 정보

- 콘솔: `https://apps-in-toss.toss.im` → 워크스페이스 **31579** (워크스페이스 이름 "만트라 스튜…").
- 기존 앱 **'운명의 거울'** 은 이번 작업과 **별개 앱**이다. 건드리지 않는다(이 문서의 미니앱이 아님).
- **이번 미니앱(새로 만듦, 2026-12-08 사용자 결정)**
  - 앱 이름: **만트라 포춘**
  - appName: **`mantra-fortune`** (`intoss://mantra-fortune`, 운영 Origin `https://mantra-fortune.apps.tossmini.com`) — 콘솔 등록 후 영구 고정
  - 앱 유형: **비게임**
  - 콘솔에서 '앱 만들기' 는 사용자가 직접 누른다. 등록 결과(실제 appName 표기)를 받으면 이 줄 옆에 "등록 완료" 를 적는다.
- 새 앱을 만들 때 입력: 어떤 앱인지 설명, 앱 이름(콘솔 기준 10자 이내, 나중에 수정 가능), **appName(`intoss://` 고유 ID — 바꿀 수도 지울 수도 없음)**, 앱 유형(**비게임** — 한 번 고르면 못 바꿈).
- 비게임 카테고리는 대·중·소 3단계 선택. 앱 아이콘 600×600 PNG, 배경색 있음, 투명·둥근 모서리·사람 모양 그림(AI 포함) 불가.

### 4-1. 출시 전 콘솔에 등록할 정보 (콘솔 가이드 5절 "앱 번들 및 정보 등록", 2026-12-08 확인)
앱 출시 메뉴 → [등록하기]. 모두 채우고 QR 테스트 1회 이상 끝나야 검토 요청 가능.
- 앱 번들 `.ait` (압축 해제 100MB 이하, 영상·큰 이미지는 번들 밖으로)
- 부제: 짧게, 느낌표·비속어 불가
- 상세 설명: "접속 → 행동 → 결과" 흐름으로 구체적으로(토스 홈 광고 선정에 영향)
- 사용 연령: 현재 만 19세 이상만
- 고객문의 이메일
- 카테고리: 비게임 대·중·소분류(실제와 다르면 검토 중 변경될 수 있음)
- 앱 로고: 600×600 PNG, 배경색 필수, 둥근 모서리·투명 불가, 토스 리소스 불가, 사람 얼굴(AI 포함) 불가, 다크 모드에서도 자연스럽게
- 스크린샷(선택): 세로 636×1048 PNG 3장 이상 또는 가로 1504×741 1장 이상
- **주요 기능**(비게임): 한국어 이름 10자 이내·영어 15자 이내(첫 글자만 대문자), 특수문자는 `:` `.` 만, 'OO하기'·명사형, 각 기능이 열 `intoss://pages` 주소(안 열리면 반려). 후보: 만세력 보기 / 오늘의 운세 / 상세풀이 보기 / 신년운세 보기 / 궁합 보기
- 사업자등록증 정보
- 영문 앱 이름(있다면): 15자 이내 명사형, 예 `Mantra Fortune`
- 검토 3~7영업일 → 승인 후 버전 내역의 [출시하기]

## 5. 출시에 필요한 것 (공식 문서 기준)

### 5-1. 앱 유형: 비게임

### 5-2. 로그인 — 토스 로그인
- `appLogin()` → 인가 코드(10분, 1회용) → 우리 서버가 `apps-in-toss-api.toss.im` 의 generate-token 호출 → `login-me` 로 사용자 정보(이름·이메일(없을 수 있음)·성별·생일·전화·CI, AES-256-GCM 암호화).
- **mTLS 클라이언트 인증서**가 필요(콘솔 개발 > mTLS 인증서). Cloudflare Functions 에서 클라이언트 인증서로 바깥 호출이 되는지 **확인 필요**(Cloudflare 의 mTLS 인증서 바인딩 기능 검토, 안 되면 작은 별도 서버).
- 연결 끊기 콜백(UNLINK 등) 처리 + 데이터 삭제 필수.
- 사업자 등록 + 대표관리자 약관 동의 필요.
- 웹 회원(Supabase)과 토스 회원은 **별개 계정**으로 시작한다(합치기는 나중 결정).

### 5-3. 결제 — IAP 우선 검토
- 유료 상세풀이 같은 **디지털 콘텐츠는 인앱 결제(IAP)가 맞아 보인다**(공식 문서에 "디지털 콘텐츠는 IAP" 라는 명시 문구는 못 찾음 → 채널톡 문의로 확인).
- IAP 요건: 기기를 바꿔도 구매 유지, 결제 취소·결제 내역 기능, 서버 주문 확인(mTLS). 비게임 상품 30개까지.
- 웹의 "12개월 열림" 규칙을 IAP 에서 어떻게 할지(비소모성 vs 기간 상품) 결정 필요.
- 토스페이는 "실물 상품·서비스" 용, 별도 서류 심사, 키 발급 7~14영업일.
- 웹 쿠폰·궁합 이용권은 미니앱에 그대로 못 쓴다(별도 설계).

### 5-4. 심사·금지 콘텐츠
- 공식 정책에 운세·사주·타로 항목은 **없음**(명시 허용도 금지도 아님). 출시 불가 명시: 금융 상품, 투자 추천, 사행성, 가상자산, 정치, 비대면 진료. → **출시 전 채널톡으로 운세 카테고리 허용 여부 문의 권장**. 커뮤니티 글에 사주·일진 미니앱이 정책 검수를 통과한 사례가 있음(비공식).
- 조건부: **AI 채팅·상담**은 추가 요건 → 웹의 "깊이 읽기 AI" 는 처음엔 빼는 것을 권장.
- 표현 주의(우리 판단): 건강·질병 단정, 투자·재물 매매 권유(코인·주식 시점) 문장은 미니앱 문안에서 빼거나 순화.
- 화면 규칙: 첫 화면에서 바로 로그인·알림 동의 창 금지, 뒤로가기 시 첫 화면이면 앱 종료, 나갈 수 없는 흐름 금지, 대화창 버튼 '닫기', 해요체.
- 웹의 캡처 막기(leak-guard)·다크 오컬트 테마·시네마 프롤로그는 규칙과 충돌할 수 있음 → 미니앱은 라이트 테마로 새로 꾸민다.

### 5-5. 기타
- 사업자 등록: 앱 출시만은 없어도 되지만 토스 로그인·IAP·토스페이에는 필수. 부가세 면세 사업자 불가, 업종이 서비스와 맞아야 함.
- 광고(배너·전면·보상형): 자연 유입 500명 이후. 푸시: 기능성만(제목 7자·본문 25자).

## 6. 진행 단계 체크리스트

- [x] 0. 사용자 결정: 새 앱 '만트라 포춘' / `mantra-fortune` / 전부 / IAP·12개월 / 토스 회원 분리 (7절, 2026-12-08)
- [ ] 1. 채널톡 문의: 운세·사주 콘텐츠 허용, 디지털 콘텐츠 IAP 확인, 12개월 열림을 소모성·비소모성 중 무엇으로
- [ ] 2. 콘솔(사용자): 앱 만들기(이름 만트라 포춘, appName mantra-fortune, 비게임), 정산 정보 확인, 대표관리자 약관 동의
- [x] 3. 미니앱 저장소·폴더 만들기, appName 설정 (2026-12-08, 7a6320e)
- [x] 4. 무료 화면 1차(입력 → 원국·오행·대운), 라이트 테마·내비게이션 바 설정 (브라우저 확인, 토스 앱 QR 미확인)
- [ ] 4-2. 웹 콘텐츠 옮기기: 타임라인·상세풀이·신년운세·궁합(서버 API 호출 + 미니앱 화면)
- [x] 5-코드. 토스 로그인·IAP 지급 서버(`functions/_toss.js`, `/api/toss/login·grant·access·unlink`, 시험 `tests/toss-miniapp-sim.cjs`) + 미니앱 `src/shop.js` (2026-12-08, 미배포)
- [ ] 5-설정(사용자). 콘솔: 토스 로그인 사용 신청·mTLS 인증서 발급·연결 끊기 콜백 `https://mantrafortune.com/api/toss/unlink` + Basic Auth 값 등록. Cloudflare 환경변수: `TOSS_SESSION_SECRET`, `TOSS_UNLINK_BASIC`, mTLS(프록시 `TOSS_PROXY_URL`·`TOSS_PROXY_SECRET` 또는 바인딩 `TOSS_MTLS`)
- [ ] 6. 콘솔 IAP 상품 등록(사용자): sku `mf_w1`·`mf_w2`·`mf_w7`·`mf_w3`·`mf_bundle` (다르면 환경변수 `TOSS_SKU_MAP`), 가격은 웹과 같게. 궁합 이용권·신년운세 상품은 콘텐츠 옮길 때 추가
- [ ] 6-2. 배포(웹 `main` push, 사용자 승인) 후 QR 로 로그인·구매·복원 실제 확인

### 5-6. 토스 로그인·결제 구조 (2026-12-08 구현)
- 로그인: 구매 버튼을 누를 때만 `TossAuth.login()` → `/api/toss/login` 이 토큰 교환·`login-me` 로 **userKey 만** 확인 → 우리 세션(HMAC 서명, 30일)을 준다. 이름·생일 등은 복호화·저장하지 않음(복호화 키 불필요).
- 구매: `IAP.createOneTimePurchaseOrder` → `processProductGrant` 에서 `/api/toss/grant` → 서버가 토스 **주문 상태 조회(mTLS)** 로 결제·sku·구매자 일치를 확인한 뒤 KV `toss:user:<userKey>` 에 사주별 12개월 권한 기록. 같은 주문 번호는 한 번만(`toss:order:<id>`).
- 복원: 결과 화면에서 `IAP.getPendingOrders` → 다시 지급 → `completeProductGrant`.
- 환불: `/api/toss/access` 가 하루 넘게 확인 안 한 주문을 다시 조회해 `REFUNDED` 면 닫는다.
- 연결 끊기 콜백: 그 사용자 권한 기록 삭제(쓴 주문 번호만 사용자 없이 남김).
- 웹 회원(Supabase)·포트원과 완전히 분리. 사이트 잠금은 `/api/toss/(login|grant|access|unlink)` 만 예외(`functions/_site-gate.js`).
- 유료 장 잠금 연결(2026-12-09): `/api/toss/reading` 이 세션을 확인한 뒤 내부 요청 객체에 `tossUserKey` 를 붙여 웹과 같은 본문 엔진(`serveReviewed`)을 부르고, `chapterGate`(`functions/_commerce.js`)가 그 값으로 `tossOwns` 를 본다. 머리글로는 흉내 낼 수 없다. 로그인 안 했으면 '-' → 무료 장만.
- 목차: `/api/toss/catalog` = 웹 공개 목차(`publicCatalog`) + 세계별 `{paid, freeChapter}`.

### 5-7. 상세풀이 화면 (2026-12-09, 미니앱 5299686)
- 미니앱 `src/reader.js`: 목차 → `ReportV2.Editorial.prepare` 로 장 목록(현재 64장) → 장마다 `FullReading.collect` 로 요청 문단 8개를 만들어 `/api/toss/reading` → 역할별로 본문(title·reality·strength·risk·reinforce·practice), why·evidence 는 '풀이 근거' 접기.
- 계산 파일은 웹 `origin/main` 에서 복사(`npm run sync-engine`): engine, ten-god-roles, gyeok-structure, saju-data, reading-flow, reading-catalog, full-reading.
- 잠금: 목록에 자물쇠, 잠긴 장은 본문 대신 그 세계 상품 구매 버튼. 최종 판정은 서버 402.
- **화면 생성 장**(2026-12-09): 전성기(항상)·오행 흐름/격국·건강·특기 장 15개를 웹 viewer 처럼 미니앱이 엔진으로 만들어 끼운다(PeakReading·FlowChapters·HealthChapters·AptChapters.add). 켬/끔은 웹과 같은 스위치(flowChapters·healthChapters·aptChapters)를 `/api/toss/catalog` 의 `flags` 로 받는다. 서버가 잠그지 않는 장이라 미니앱이 잠긴 세계면 본문을 그리지 않고 구매 안내만 보인다(웹 "사기 전 본문 없음"과 같은 규칙). 본문은 서버 요청 없이 기기 계산(readingCore)을 그대로 그린다. 계산 파일은 웹 운영본 30개를 `tools/sync-engine.mjs` 순서대로 복사.
- **아직 없는 것**: 문장 다듬기 층 일부·이름 부르기, 타임라인 화면. (궁합은 §5-9 별도 화면)

### 5-8. 신년운세(토정비결) 화면 (2026-12-09)
- 미니앱 `src/newyear.js`: 결과 화면 "2027 신년운세(토정비결) 보기" → `/api/toss/newyear` { session?, birth, year } → 장 9개(여는 장·총운·재물·직업·인연·건강·12개월·결정적 시기·행동 지침)를 한 장씩. 그리기 규칙(초록/빨강 카드·지수 막대·달 칩·명리 근거 접기·쉬운 말 report/plain-terms.js)은 웹 newyear-app.js 를 옮김. 패널 그림·배경·프롤로그 영상·뮤직비디오·이어 읽기는 뺌.
- 서버: `functions/api/toss/newyear.js` 가 웹 `/api/newyear/reading` 을 그대로 부르고(조합·공개 범위·맛보기 같음), 요청에 tossUserKey 를 붙인다. `_newyear.js newyearGate` 는 tossUserKey 가 있으면 웹 회원 대신 `_toss.js tossOwnsKey`(사주 식별값 = sajuKeyOfBirth)로 tj2027 권한을 본다. 로그인 전 'login', 안 산 사람 'purchase' 맛보기. 웹 회원·관리자 머리글은 넘기지 않음. 출생 입력은 저장하지 않음.
- 구매: 잠긴 장 카드의 "구매하고 전체 보기" → IAP `mf_tj2027`(콘솔 등록 필요) → `/api/toss/grant` → 다시 불러오기. 공개 범위가 무료(free)인 해면 잠금 없이 전부 보임.
- 시험: tests/toss-miniapp-sim.cjs (맛보기·구매 후 전체·다른 사주 잠김·머리글 차단), 웹 tests/newyear-api-sim.cjs 그대로 통과.
- 브랜치: 토스 서버 작업은 2026-12-09부터 main 기반 브랜치 `toss-miniapp`(작업 폴더 `앱 개발 소스/wt-toss`)에 모은다. 처음 커밋한 mail-pdf-timeline-fixes 는 main 과 오래 갈라진 브랜치라 같은 커밋 7개를 옮겨(cherry-pick) 왔다. 배포는 toss-miniapp 을 main 에 합친 뒤.

### 5-9. 궁합 화면 (2026-12-09)
- 미니앱 `src/compat.js`: 결과 화면 "궁합 보기" → 웹 궁합 단독 화면과 같은 모듈 `report/v2/love-compat.js`(복사본)를 그대로 붙인다(두 사람·여러 명, 연인·직장·친구·가족, 명식 나란히 보기·일주 적합도 등 웹과 같음). 웹 모듈이 쓰는 결제 자리(`ReportV2.Paywall`)만 토스용으로 끼운다: headers() → `x-toss-session`, show() → 궁합 상품 `mf_cpm`(인연운 장이면 `mf_w3`), buy() → 10회 이용권 `mf_cp10`.
- 복사 도구(`tools/sync-engine.mjs` COMPAT)가 복사본에서 세 곳만 바꾼다: 서버 주소 → `/api/toss/compat`, 웹 환불 문구·외부 링크 → 토스 인앱 결제 안내. 웹 모듈이 주소로 불러오는 `/compat-natal.js`·`/report/v2/love-group-view.js` 는 미니앱 `public/` 같은 경로에 둔다.
- 서버 `functions/api/toss/compat.js` → 웹 `/api/love-compat` 그대로(계산·횟수·미리보기 1회 같음). `love-compat.js` 는 tossUserKey 가 있으면 횟수 장부 사용자를 `toss:<userKey>` 로, 궁합 상품·이용권 주문을 토스 권한 기록(`_toss.js tossOrderIds`)에서 읽고, 웹 주문 표 기록(markPassUsed·markViewed)은 건너뛴다(토스 결제 환불은 토스가 맡음). 인연운 심화(w3) 보유는 chapterGate 의 토스 훅으로 기본 3회.
- 이용권 지급: `_toss.js grant` 가 kind 'pass' 상품은 사주 없이 PASS_KEY 로 적는다. SKU 기본표에 `mf_cpm`·`mf_cp10` 추가, CORS 허용 머리글에 x-toss-session.
- 이용권 가격 표시는 1,900원 고정(웹과 같게). 궁합 상품 가격·포함 횟수는 서버 상품표(관리자 설정) 그대로. 콘솔 IAP 가격도 같게 등록해야 한다.
- 시험: tests/toss-miniapp-sim.cjs(잠김·미리보기 1회·상품 25회·이용권 +10회·로그인 안 하면 잠김), 웹 궁합 시험(love-compat·love-group·compat-pass·compat-product·부분 환불) 그대로 통과. 구매 키(미니앱 원국 → 서버 재계산) 일치 확인(시간 모름·음력 포함).

### 5-10. 타임라인 화면 (2026-12-09)
- 미니앱 `src/timeline.js`: 결과 화면 맨 위 "나의 타임라인 보기". 웹 화면 파일(report/hub/hub-timeline.js)은 허브 회원·설정·라우터에 묶여 있어 가져오지 않고, 운영 화면(간단 보기 tlSimple 켬 + 좋고나쁨 숨김)과 같은 내용을 미니앱용으로 다시 그렸다.
- 구역: 한눈에 보는 나(일주 한 줄·지금 10년·올해·이번 달) · 오늘(일진 문구·해 볼 것·피할 것) · 지금 나의 운(해 넘기기, 그해 카드, 12달 칩 → 달 카드) · 인생의 큰 물줄기(10년 칸 → 그 10년 카드와 안의 해, 해를 누르면 위에서 그해를 연다) · 자동차로 쉽게 보기 · 주제별 단추(상세풀이·신년운세·궁합, 돌아오면 타임라인으로). 등급·점수는 보여 주지 않는다(웹 무료 화면과 같음).
- 계산·문안은 웹 파일 복사본 그대로: `report/v2/timeline.js`·`luck6.js`·`story-director.js`(대운·세운·월운), `ten-god-luck.js`(시기 문안 — 없으면 Timeline 결과가 웹과 달라짐), `report/v2/intro-text.js`(일주 한 줄), `report/hub/free-core.js`(오늘의 일진, 관리자 덮어쓰기 문구 없이 기본 문구). 서버 요청 없음 — 서버·웹 저장소 변경 없음.
- 웹에서 뺀 것: 타로·각성 영상·명부(결과 화면에 원국 있음)·내 정보·그래프 지표 고르기. (캘린더는 5-11에서 따로 옮김)

### 5-11. 월운·일진 캘린더 화면 (2026-12-09)
- 미니앱 `src/calendar.js`: 결과 화면 "월운 · 일진 캘린더 보기", 타임라인의 "더 자세히 보기"에서도 연다(돌아오면 타임라인으로). 웹 #/today 화면(report/hub/hub-saju.js calendar, 무료 NOG — 점수·좋음/조심·좋은 날/조심할 날 없이 간지·오행·십신만)과 같은 내용을 미니앱용으로 다시 그렸다.
- 구역: 해 넘기며 달마다 들어오는 운 12칸(절기 기준, 누르면 달력이 그 달로) · 선택한 날의 월운 한 줄 · 일진 달력(오행 색·간지·십신·손 없는 날·오늘 점) · 택일(이사·결혼·계약·여행·시험, 30/60/90일, 전체/평일/주말 → 추천·피함 표시와 목록) · 고른 날 들어오는 운(핵심·분야별 자세히·행동 처방·왜 이런 결과인지) · 안내 문구.
- 계산·문안은 웹과 같은 엔진(wolun·ilun·pickDays·TAEK_PURPOSE)·`luck-element-theme.js`(오행 색)·`ten-god-luck.js`(월운 한 줄)·`free-core.js`(그날 풀이) 복사본. 서버 요청 없음 — 서버·웹 저장소 변경 없음.
- 웹과 다른 점: 관리자가 덮어쓴 오늘의 운세 문구(/api/free-content) 대신 기본 문구, 운 분석 층 한눈에 보기(luck-layers-view, 서버 스위치 luckEnv·luckOverlay)는 넣지 않음, 용어 각주·신호 색 칠하기 없음.

### 5-12. 타로 화면 (2026-12-09)
- 미니앱 `src/tarot.js`: 입력 화면 "생일 없이 타로 카드 보기"·결과 화면 "타로 카드 보기". 웹 #/tarot(report/hub/hub-tarot.js)과 같은 흐름을 미니앱용으로 다시 그렸다 — 주제 5개(오늘·연애·재물·일·YES/NO)·배열 3개(원 카드·과거현재미래·상황장애조언결과, YES/NO 는 한 장) → 질문 떠올리기 → 78장 뒷면 중 고르기(여러 장은 자리마다) → 뒤집기 → 풀이(한 장: 핵심·그림으로 읽기·흐름·좋은 방향·조심·해 볼 것·한마디 / 여러 장: 전체 기운·이야기·함께 말하는 것·자리별 풀이·종합). 진행 상태는 sessionStorage 라 다시 열어도 같은 결과.
- 카드·풀이는 웹 파일 복사본 그대로: `shared-core.js`(MantraCore.Tarot 78장·정역·배열), `report/hub/free-core.js`(composeTarot), `report/hub/tarot-symbols.js`(그림 상징), `report/hub/tarot-read.js`(여러 장).
- 서버(이 브랜치): `functions/api/toss/free-content.js` POST → 웹 /api/free-content 값 그대로(관리자 카드 그림·프레임·문장·오늘의 운세 문장), 그림 주소만 `/api/toss/tarot-img?k=` 로 바꿈. `functions/api/toss/tarot-img.js` GET → 무료 콘텐츠에 등록된 카드 그림·프레임 키만 웹 /api/clipfile 로 내주고 나머지는 404(<img> 는 Origin 이 없어 출처 검사 없음, 웹 clipfile 도 원래 공개). 사이트 잠금 예외에 두 경로 추가. 시험 tests/toss-miniapp-sim.cjs(덮어쓰기 없음 null·출처 403·주소 바꿈·문장 그대로·등록 키만 200·다른 파일 404·잠금 예외).
- 그림이 없거나 못 불러오면 웹처럼 글자 카드(번호·이름)가 보인다. 기본 프레임 `/report/hub/tarot/frame-default.svg` 는 미니앱 public/ 복사본.
- 웹에서 뺀 것: 결과 끝 '사주로 이어지는 길'(미니앱은 결과 화면이 사주), 행동 기록(H.track).

### 5-13. 홈 = 타임라인, 만세력 제외 (2026-12-09 사용자 결정)
- 미니앱은 만트라 포춘만 옮긴다. 상담자용 만세력 화면은 넣지 않는다.
- 생일을 넣으면 바로 타임라인이 홈(웹 만트라 포춘과 같음). 1차의 원국·오행·대운 결과 화면(src/copy.js 문구 포함)은 없앴다.
- 홈 아래 '더 자세히 보기': 상세풀이·월운 일진 캘린더·신년운세·궁합·타로, 각 화면의 뒤로는 홈으로. 그 아래 구매 목록(열린 세계·가격은 사주별로 한 번만 받아 두고 다시 그릴 때 재사용). 홈의 뒤로는 입력 화면, 입력 화면의 뒤로는 앱 닫기. 타로는 입력 화면에서도 생일 없이 연다.
- (5-14 로 바뀜) 위 홈·5-10 타임라인·5-11 캘린더의 미니앱 다시 그리기는 웹 화면 그대로 띄우기로 대체.

### 5-14. 홈 = 웹 '운명의 타임라인' 그대로 (2026-12-09 사용자 "웹버전 기준 운명의 타임라인 홈화면… 원국·대운-세운-월운 흐름도 보여야")
- 미니앱이 웹 허브(report/hub) 파일을 웹과 같은 경로로 `public/` 에 복사(tools/sync-engine.mjs, 웹 origin/main)하고 홈에서 iframe 으로 `public/report/hub/toss.html#/timeline` 을 띄운다. 운영 웹과 같은 화면(간단 보기·안개 테마·명부/원국·대운→세운→월운 칸·자동차 카드·주제별 상세풀이 가격)이 관리자 스위치(/api/luck-flags)·온보딩 설정을 그대로 따른다.
- toss.html = 웹 index.html 에서 GA·오류 수집·웹 마이페이지(hub-me.js)·랜딩 링크를 빼고 연결 층(미니앱 public/mf/hub-bridge.js)을 끼운 자동 변환본.
- 연결 층: 웹 `/api/…` 요청 → 서버 `POST /api/toss/hub`(luck-flags·onboarding·worlds·newyear/entry·luck-phrases·awakening 은 웹 GET 응답 그대로, 관리자 값 없이) / `access` 는 웹 /api/commerce/access 와 같은 모양의 가격·구매 여부를 토스 구매 권한으로 / 무료 콘텐츠는 /api/toss/free-content. 분석·오류 수집 요청은 보내지 않음. 상세풀이(#/go)·신년운세·궁합 링크와 출생 정보 바꾸기(#/begin)는 미니앱 화면으로. 일진 캘린더(#/today)·타로(#/tarot)는 웹 화면 그대로 iframe 안. 일주 각성 영상 자동 재생은 건너뜀(명부의 '다시 보기'로는 볼 수 있음).
- 서버(이 브랜치): `functions/api/toss/hub.js` 새로, `tarot-img.js` 가 주제 배경 그림·일주 각성 포스터·영상 키도 내줌(켜진 것만, 웹에서도 공개), 사이트 잠금 예외에 `hub` 추가. 시험 tests/toss-miniapp-sim.cjs(출처 403·목록 밖 400·꺼진 세계 숨김·그림 주소 바꿈·꺼진 세계 그림 404·로그인 전 구매 정보·웹 회원 키 안 보냄·잠금 예외).
- 미니앱에서 지운 것: src/timeline.js·src/calendar.js(다시 그린 화면), 홈 아래 구매 목록(구매는 주제 카드 → 상세풀이 잠금 화면에서). 타로 src/tarot.js 는 입력 화면 '생일 없이 타로'용으로 남김.
- 확인 필요: 앱인토스가 번들을 도메인 맨 위(/)에서 내주는지 — 허브 파일이 /report/… 절대 경로를 쓴다(로컬 개발 서버에서는 확인). 글꼴은 웹처럼 Google Fonts·jsdelivr 에서 받는다.

### 5-15. 상세풀이 = 웹 무빙툰 뷰어 그대로 (2026-12-09 사용자 "상세풀이 화면도 웹이랑 똑같이")
- 미니앱이 웹 report/v2 전체(+뷰어가 부르는 맨 위 파일)를 public/ 같은 경로로 복사하고, 타임라인 주제 카드 → 같은 iframe 안에서 `public/report/v2/toss.html` 로 간다(웹 H.toV2 와 같이 sessionStorage mt_v2_input). 웹과 같은 목차·장 탭·패널·잠금·구매 창. viewer.js 는 웹 랜딩 타임라인 주소 2곳만 미니앱 허브로 바꾼 자동 변환본.
- 서버 `functions/api/toss/hub.js` 를 넓힘: 뷰어가 부르는 웹 공개 GET(reading-editorial·narrative-rules·reading-metrics 설정·report-content·media·story·assets·prologue·seal-scenes·weapon-links·wish-spots·health-education·deep-ai/iching 상태)과 공개 POST(ik 심화·past-story·life-ai·reading-answer·deep-ai 타로·iching 상세, 웹과 같은 IP 한도)를 표로만 통과. 관리자 물음표는 버림. access 응답은 member 를 늘 채우고 configured.pay=true(웹 구매 창이 웹 로그인 버튼 대신 구매 버튼을 그리게). tarot-img 는 공개 응답(미디어·자산·프롤로그·봉인 장면 등)에 실린 그림 키를 1분 보관해 허용. 본문은 기존 /api/toss/reading, 궁합은 /api/toss/compat.
- 구매: 구매 창의 구매 버튼·궁합 구매(Paywall.buy) → 부모가 상품 id → IAP sku(shop.js SKU_OF, 서버 DEFAULT_SKU_MAP 반대)로 토스 로그인·인앱 결제·지급 확인 → iframe 이 잠금 정보를 다시 받아 연다. 구매 창의 웹 결제·환불 안내는 토스 인앱 결제 안내로, 내 구매 내역·약관 링크·로그아웃은 숨김.
- 미니앱에서 지운 것: src/reader.js(다시 그린 상세풀이). src/lib/v2 의 상세풀이 계산 복사본은 신년운세·궁합이 쓰는 것만 import 된다.
- 시험: tests/toss-miniapp-sim.cjs(관리자 보기 물음표 버림·관리자 POST 거절·측정 설정만·구매 창 키). 로컬 브라우저: 주제 카드 → 웹 뷰어·잠금 구매 창(토스 안내 문구)·구매 버튼 → 부모 왕복·무료 세계 본문(/api/toss/reading 200)·‹ 운명의 타임라인 → 허브. 실제 결제·지급은 토스 앱 QR 테스트에서 확인해야 한다.
### 5-16. 신년운세 = 웹 신년운세 화면 그대로 (2026-12-09 사용자 "신년운세 화면도 웹이랑 똑같이")
- 미니앱이 웹 report/newyear 전체를 public/ 같은 경로로 복사하고 toss.html 을 만든다. 타임라인 신년운세 띠 → 같은 iframe 에서 웹처럼 sessionStorage mt_ny_input 으로 사주를 넘겨 연다. '← 타임라인'·뒤로가기 → 타임라인.
- 풀이 요청(/api/newyear/reading)은 연결 층이 /api/toss/newyear(토스 구매 권한)로 보낸다. 토스 로그인은 구매 버튼에서 하므로 응답의 '로그인 필요'를 '구매 필요'로 바꿔 웹 구매 버튼이 나오게 한다. 구매 → mf_tj2027.
- 서버 hub.js: 신년운세 화면 꾸미기 GET newyear/look(year 만) 추가, 꾸미기 그림 키를 tarot-img 허용 목록에. 웹 환불·계정 저장 안내는 토스 안내로 바꾸거나 숨긴다.
- 미니앱에서 지운 것: src/newyear.js(다시 그린 신년운세)와 그 스타일.
### 5-17. 궁합 = 웹 궁합 화면 그대로 (2026-12-09 사용자 "궁합 화면도 웹이랑 똑같이")
- 미니앱이 웹 report/compat 를 public/ 같은 경로로 복사하고 toss.html 을 만든다. 타임라인 궁합 카드 → 같은 iframe 에서 연다(사람 = 홈이 넣어 둔 mantra-manse-v1). 서버 변경 없음: 계산·횟수는 기존 /api/toss/compat, 가격·이용권은 hub access.
- 연결 층: 궁합 응답의 '로그인 필요' → '구매 필요', 가격 카드 환불 안내 → 토스 안내, 약관 바닥글 숨김. 구매 → mf_cpm·mf_cp10.
- 미니앱에서 지운 것: src/compat.js(웹 모듈을 붙였던 별도 화면)와 그 스타일.
### 5-18. 타로 = 웹 타로 그대로 (2026-12-09 사용자 "타로 화면도 웹이랑 똑같이")
- 홈에서는 이미 웹 허브 #/tarot(로그인 문 hub-me.js 는 복사하지 않아 바로 열림). 입력 화면의 "생일 없이 타로 카드 보기"도 허브 iframe 을 #/tarot 로 연다. 서버 변경 없음(카드 그림은 기존 /api/toss/free-content·tarot-img).
- 미니앱에서 지운 것: src/tarot.js(다시 그린 타로)와 그 스타일. 이제 미니앱 자체 화면은 입력 화면뿐.
### 5-19. 입력 화면 = 웹 그대로, 앱 전체가 웹 허브 (2026-12-09 사용자 "입력 화면도 웹이랑 똑같이")
- 미니앱이 자체로 그리던 입력 화면을 없애고, 시작부터 허브 iframe(#/)을 띄운다: 사주가 없으면 웹 첫 안내(#/welcome)·안내자 선택·입력(#/begin), 입력 뒤 일주 각성 → 타임라인(웹과 같음). 출생 정보 바꾸기도 웹 #/begin?edit=1.
- 구매할 사주는 부모가 허브 저장값(mantra-manse-v1)에서 계산(웹 hub.js profile.toInput 과 같은 변환). 뒤로가기: 허브 홈·첫 안내·타임라인이면 앱 닫기, 그 밖은 iframe 안에서 뒤로. 서버 변경 없음.
- [ ] 7. QR 로 토스 앱 테스트(1회 이상 필수)
- [ ] 8. 앱 아이콘 600×600·소개 문구·카테고리 → 검토 요청(사용자)
- [ ] 9. 승인 후 "출시하기"(사용자)

## 7. 사용자 결정 (2026-12-08 확정)

| # | 항목 | 결정 |
|---|---|---|
| 1 | 기존 '운명의 거울' 앱 | 쓰지 않음. **새 앱을 만든다** |
| 2 | 앱 이름 | **만트라 포춘** |
| 3 | appName | **`mantra-fortune`** (영구) |
| 4 | 넣을 콘텐츠 | **웹의 전부**: 만세력·타임라인·유료 상세풀이(종합·재물·커리어·인연·전체 열기)·신년운세(토정비결)·궁합 등 |
| 5 | 결제 | **인앱 결제(IAP)**. 구매 콘텐츠 **12개월 열림** 규칙 그대로 |
| 6 | 사업자 | **부가세 과세 사업자**. 예전 '운명의 거울' 심사 때 사업자 관련 검토 모두 통과 |
| 7 | 회원 | **토스 회원은 웹 회원과 따로** 관리(연결 안 함) |

### 결정에 따른 설계 메모
- **IAP 상품 수**: 웹 상품은 종합풀이·재물·커리어·인연·전체 열기·연도별 신년운세·궁합 단독·궁합 이용권 등 약 8~10개 → 비게임 한도 30개 안. 신년운세가 해마다 늘어나는 점만 주의.
- **12개월 열림**: IAP 는 소모성·비소모성·구독 구분뿐이라 "12개월" 을 그대로 표현하는 상품 유형은 없다. → **소모성(또는 비소모성) 상품으로 팔고, 열림 기간 12개월은 우리 서버 권한 기록(만료일)으로 관리**하는 방식을 기본안으로 한다. 기간 만료 후 재구매가 가능하려면 소모성이 맞을 수 있음 → 채널톡 확인 항목.
- **사주별 구매**: 웹은 구매 권한을 사주 식별값(sajuKey)에 묶는다. 미니앱도 "토스 회원 + 사주" 로 서버에 기록해야 기기를 바꿔도 유지된다(IAP 필수 요건).
- **회원 분리**: 미니앱 권한 테이블은 웹(Supabase 회원)과 섞이지 않게 토스 사용자 키로 따로 둔다. 토스 연결 끊기 콜백이 오면 해당 기록 삭제.
- **가격 (2026-12-08 결정)**: **웹과 같은 가격**. 웹 실제 가격은 코드 기본값(0원)이 아니라 운영 KV `commerce:products`(관리자 화면에서 수정)에 있다 → IAP 상품 등록 때 그 값을 그대로 옮긴다. 웹 가격을 바꾸면 콘솔 IAP 가격도 사용자가 같이 바꿔야 한다(자동 연동 없음). IAP 최소 400원 — 이보다 싼 상품은 없는지 등록 때 확인.
- **궁합 이용권·쿠폰 (2026-12-08 결정)**: 궁합 이용권(10회, 웹과 같은 가격)은 **IAP 소모성 상품으로 판다**(남은 횟수는 서버 기록). **쿠폰은 미니앱에서 뺀다** — 쿠폰 입력 칸·쿠폰 API 를 미니앱 화면에 넣지 않는다. 웹의 이용권 남은 횟수 부분 환불은 IAP 환불 규칙을 따로 확인.
- **사업자 통과 이력**: 사업자는 예전 심사에서 통과했지만, **운세 콘텐츠 정책 허용**은 이번 앱 기준으로 다시 본다. '운명의 거울' 심사 결과(통과·반려 사유)가 있으면 여기에 적는다.

### 아직 남은 질문
- '운명의 거울' 이 실제로 출시·심사 통과했는지, 반려된 적이 있다면 사유.

## 근거 (앱인토스 개발자 문서, 2026-12-08 확인)

- 개발: `developers-apps-in-toss.toss.im/ai-vibe-coding/tutorials/webview.md`, `/documentation/integration/sdk-3.x.md`, `/documentation/integration/getting-started.md`
- 배포·검토: `/guide/operation/deploy.md`, `/guide/operation/toss.md`, `/guide/faq.md`
- 체크리스트(비게임): `/checklist/app-nongame.md`
- 서비스 오픈 정책: `/guide/undefined.md`
- UX: `/design/consumer-ux-guide.md`
- 토스 로그인: `/guide/authentication/intro.md`, `/documentation/common/authentication/toss-login.md`, `/documentation/integration/server-api.md`
- 결제: `/guide/monetization/in-app-payment.md`, `/documentation/common/monetization/iap/in-app-purchase.md`, `/guide/monetization/toss-pay.md`
- 사업자: `/guide/operation/register-business.md`
- 광고·마케팅: `/guide/monetization/in-app-ad.md`, `/guide/marketing/promotion.md`, `/guide/marketing/smart-message.md`
- 전체 목록: `developers-apps-in-toss.toss.im/llms.txt`
