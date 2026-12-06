/* 직업 직무 갈래(2026-12-06) — 직업 하나를 2~4개 직무로 나눠, 같은 직업 추천이라도 사람마다 맞는 갈래를 고른다(job-weapon.js 3판).
   · ways: 그 직무에서 쓰이는 방식 비중(0~1, 가장 큰 것 1). env: 그 직무의 업무 환경(있는 것만). d: 이 직무가 하는 일 한 줄(해요체). */
(function (G) {
  'use strict';
  var D = G.MantraWealthCareerData; if (!D) throw new Error('wealth-career-data.js 를 먼저 불러오세요');
  D.ROLES = {
    // 기술·설비
    electric: [
      { id: 'site', n: '현장 시공', ways: { make: 1, duty: .4 }, env: { team: 'team', work: 'create' }, d: '새 건물·공장에 배선과 설비를 직접 깔아요.' },
      { id: 'maint', n: '유지보수 계약', ways: { duty: 1, make: .4 }, env: { org: 'org', stab: 'stable', work: 'repeat' }, d: '정해진 설비를 주기적으로 점검하고 기록을 남겨요.' },
      { id: 'contract', n: '개인 도급', ways: { self: 1, sell: .6, make: .4 }, env: { org: 'ind', stab: 'change' }, d: '내 이름으로 공사를 따서 직접 맡아 처리해요.' },
      { id: 'design', n: '설계·견적', ways: { teach: 1, duty: .5 }, env: { team: 'solo', work: 'create' }, d: '도면을 그리고 자재와 공사비를 계산해요.' }
    ],
    hvac: [
      { id: 'install', n: '설치 시공', ways: { make: 1, self: .3 }, env: { team: 'team', work: 'create' }, d: '냉난방기와 배관을 현장에 새로 설치해요.' },
      { id: 'repair', n: '고장 정비', ways: { self: 1, make: .6 }, env: { team: 'solo', stab: 'change' }, d: '호출을 받고 가서 고장 원인을 찾아 고쳐요.' },
      { id: 'maint', n: '유지관리 계약', ways: { duty: 1, sell: .4 }, env: { org: 'org', stab: 'stable', work: 'repeat' }, d: '건물 설비를 계약 기간 동안 정기 관리해요.' },
      { id: 'biz', n: '설비 업체 운영', ways: { sell: 1, self: .5 }, env: { org: 'ind', team: 'team' }, d: '기사를 두고 견적·수주·현장 배정을 맡아요.' }
    ],
    facility: [
      { id: 'onsite', n: '상주 관리', ways: { duty: 1, make: .3 }, env: { org: 'org', stab: 'stable', work: 'repeat' }, d: '한 건물에 상주하며 설비를 매일 점검해요.' },
      { id: 'repair', n: '보수 작업', ways: { make: 1, duty: .4 }, env: { team: 'team', work: 'create' }, d: '고장 난 곳을 직접 손보고 교체 작업을 해요.' },
      { id: 'fm', n: '자산·계약 관리', ways: { sell: 1, duty: .6 }, env: { org: 'org', team: 'team' }, d: '용역 업체와 예산, 관리 계약을 챙겨요.' }
    ],
    construct: [
      { id: 'site', n: '현장 공무', ways: { duty: 1, sell: .4 }, env: { org: 'org', team: 'team', stab: 'stable' }, d: '공정표와 서류, 하도급 정산을 챙겨요.' },
      { id: 'safety', n: '품질·안전 담당', ways: { duty: 1, teach: .5 }, env: { org: 'org', work: 'repeat' }, d: '현장이 기준대로 지어지는지 점검해요.' },
      { id: 'build', n: '공사 반장', ways: { self: 1, make: .7 }, env: { team: 'team', stab: 'change' }, d: '작업자를 이끌고 현장을 직접 움직여요.' },
      { id: 'own', n: '시공 사업', ways: { sell: 1, self: .6 }, env: { org: 'ind', stab: 'change' }, d: '공사를 수주해 팀을 꾸리고 이익을 남겨요.' }
    ],
    dev: [
      { id: 'product', n: '서비스 개발', ways: { make: 1, teach: .3 }, env: { team: 'team', work: 'create' }, d: '새 기능을 만들어 사용자에게 내보내요.' },
      { id: 'backend', n: '시스템·백엔드', ways: { teach: 1, duty: .5 }, env: { team: 'solo', stab: 'stable' }, d: '데이터와 서버 구조를 깊게 설계해요.' },
      { id: 'si', n: '외주·SI', ways: { duty: 1, sell: .4 }, env: { org: 'org', work: 'repeat' }, d: '고객 요구서대로 정해진 기한에 납품해요.' },
      { id: 'indie', n: '1인 개발', ways: { self: 1, make: .7, sell: .5 }, env: { org: 'ind', team: 'solo' }, d: '내 앱·서비스를 직접 만들어 팔아요.' }
    ],
    qa: [
      { id: 'inspect', n: '검사·측정', ways: { duty: 1 }, env: { org: 'org', work: 'repeat' }, d: '정해진 기준으로 제품을 측정하고 판정해요.' },
      { id: 'improve', n: '품질 개선', ways: { teach: 1, make: .4 }, env: { team: 'team', work: 'create' }, d: '불량 원인을 분석해 공정 개선안을 내요.' },
      { id: 'supplier', n: '협력사 관리', ways: { sell: 1, duty: .5 }, env: { team: 'team', stab: 'change' }, d: '납품 업체를 찾아가 품질을 맞춰 가요.' }
    ],
    safety: [
      { id: 'site', n: '현장 안전관리', ways: { duty: 1, self: .3 }, env: { org: 'org', stab: 'stable' }, d: '현장을 돌며 위험 요소를 찾고 막아요.' },
      { id: 'edu', n: '안전 교육', ways: { teach: 1, duty: .4 }, env: { team: 'team', work: 'repeat' }, d: '작업자에게 안전 수칙을 가르치고 훈련해요.' },
      { id: 'consult', n: '안전 컨설팅', ways: { sell: 1, teach: .5 }, env: { org: 'ind', stab: 'change' }, d: '여러 사업장을 맡아 진단·보고서를 써 줘요.' }
    ],
    craft: [
      { id: 'make', n: '주문 제작', ways: { make: 1, self: .4 }, env: { team: 'solo', work: 'create' }, d: '주문을 받아 하나씩 정밀하게 만들어요.' },
      { id: 'repair', n: '수리·복원', ways: { duty: 1, make: .6 }, env: { team: 'solo', work: 'repeat' }, d: '망가진 물건을 원래대로 되살려요.' },
      { id: 'shop', n: '공방 운영', ways: { sell: 1, make: .5 }, env: { org: 'ind', stab: 'change' }, d: '작업물을 팔고 주문·손님을 직접 관리해요.' },
      { id: 'teach', n: '기술 전수', ways: { teach: 1, make: .3 }, env: { team: 'team' }, d: '손기술을 수업이나 도제로 가르쳐요.' }
    ],
    data: [
      { id: 'report', n: '지표·리포트', ways: { duty: 1, teach: .4 }, env: { org: 'org', work: 'repeat' }, d: '매주 숫자를 뽑아 정리해 보고해요.' },
      { id: 'research', n: '심층 분석', ways: { teach: 1, make: .3 }, env: { team: 'solo', work: 'create' }, d: '왜 그런지 데이터를 파고들어 답을 찾아요.' },
      { id: 'biz', n: '사업 분석', ways: { sell: 1, teach: .5 }, env: { team: 'team', stab: 'change' }, d: '매출·고객 데이터로 사업 방향을 제안해요.' },
      { id: 'eng', n: '데이터 엔지니어', ways: { make: 1, duty: .4 }, env: { team: 'solo', stab: 'stable' }, d: '데이터가 흐르는 길과 저장소를 만들어요.' }
    ],
    // 전문 자격
    cpa: [
      { id: 'audit', n: '회계 감사', ways: { duty: 1, teach: .4 }, env: { org: 'org', team: 'team', work: 'repeat' }, d: '기업 장부가 기준에 맞는지 검증해요.' },
      { id: 'tax', n: '세무 자문', ways: { teach: 1, sell: .4 }, env: { team: 'solo', work: 'create' }, d: '세법을 따져 절세 방법을 설계해 줘요.' },
      { id: 'office', n: '개인 사무소', ways: { self: 1, sell: .7 }, env: { org: 'ind', stab: 'change' }, d: '내 이름 걸고 고객을 모아 사무소를 꾸려요.' },
      { id: 'deal', n: '거래 자문', ways: { sell: 1, teach: .5 }, env: { team: 'team', stab: 'change' }, d: '인수합병·투자 때 기업 가치를 따져요.' }
    ],
    labor: [
      { id: 'advise', n: '기업 노무 자문', ways: { teach: 1, duty: .5 }, env: { org: 'org', stab: 'stable' }, d: '회사 규정과 근로계약을 법에 맞게 다듬어요.' },
      { id: 'case', n: '사건 대리', ways: { self: 1, teach: .5 }, env: { team: 'solo', stab: 'change' }, d: '해고·임금 분쟁에서 한쪽을 대리해 싸워요.' },
      { id: 'payroll', n: '급여·4대보험', ways: { duty: 1 }, env: { work: 'repeat', stab: 'stable' }, d: '매달 급여와 보험 신고를 대신 처리해요.' },
      { id: 'office', n: '사무소 영업', ways: { sell: 1, self: .5 }, env: { org: 'ind' }, d: '거래처를 늘려 자문 계약을 따내요.' }
    ],
    patent: [
      { id: 'draft', n: '명세서 작성', ways: { make: 1, teach: .6 }, env: { team: 'solo', work: 'create' }, d: '발명을 이해해 특허 문서로 풀어 써요.' },
      { id: 'dispute', n: '분쟁·심판', ways: { self: 1, duty: .5 }, env: { stab: 'change' }, d: '특허 침해·무효 다툼에서 논리로 맞서요.' },
      { id: 'ip', n: '사내 IP 관리', ways: { duty: 1, teach: .3 }, env: { org: 'org', stab: 'stable' }, d: '회사 특허 목록과 출원 일정을 관리해요.' },
      { id: 'license', n: '기술 거래', ways: { sell: 1, teach: .4 }, env: { team: 'team' }, d: '특허를 팔거나 사용료 계약을 맺어 줘요.' }
    ],
    appraisal: [
      { id: 'value', n: '감정 평가', ways: { teach: 1, duty: .6 }, env: { team: 'solo', work: 'repeat' }, d: '땅과 건물의 값을 근거를 들어 매겨요.' },
      { id: 'claim', n: '손해 사정', ways: { duty: 1, sell: .3 }, env: { stab: 'change' }, d: '사고 현장을 보고 보상액을 따져 정해요.' },
      { id: 'office', n: '법인·사무소', ways: { sell: 1, self: .6 }, env: { org: 'ind', team: 'team' }, d: '은행·기관에서 평가 의뢰를 받아 와요.' }
    ],
    legal: [
      { id: 'contract', n: '계약 검토', ways: { teach: 1, duty: .5 }, env: { team: 'solo', work: 'repeat' }, d: '계약서의 위험한 조항을 찾아 고쳐요.' },
      { id: 'comply', n: '준법 감시', ways: { duty: 1 }, env: { org: 'org', stab: 'stable' }, d: '회사가 규정을 어기지 않게 미리 막아요.' },
      { id: 'dispute', n: '분쟁 대응', ways: { self: 1, duty: .5 }, env: { stab: 'change', team: 'team' }, d: '소송·클레임이 오면 앞에서 맞서 정리해요.' }
    ],
    // 조직
    civil: [
      { id: 'admin', n: '일반 행정', ways: { duty: 1 }, env: { org: 'org', stab: 'stable', work: 'repeat' }, d: '민원과 서류를 규정대로 처리해요.' },
      { id: 'policy', n: '정책 기획', ways: { teach: 1, make: .5 }, env: { team: 'team', work: 'create' }, d: '제도와 사업 계획을 새로 짜요.' },
      { id: 'budget', n: '예산·회계', ways: { sell: 1, duty: .6 }, env: { org: 'org', work: 'repeat' }, d: '기관 돈이 어디에 쓰일지 짜고 관리해요.' },
      { id: 'field', n: '현장 단속', ways: { self: 1, duty: .6 }, env: { stab: 'change' }, d: '현장에 나가 위반을 확인하고 조치해요.' }
    ],
    hr: [
      { id: 'recruit', n: '채용', ways: { sell: 1, teach: .3 }, env: { team: 'team', stab: 'change' }, d: '좋은 사람을 찾아 설득하고 데려와요.' },
      { id: 'labor', n: '인사·노무', ways: { duty: 1 }, env: { org: 'org', work: 'repeat' }, d: '평가·급여·규정을 공정하게 운영해요.' },
      { id: 'edu', n: '교육·조직문화', ways: { teach: 1, make: .4 }, env: { team: 'team', work: 'create' }, d: '직원 교육과 사내 행사를 기획해요.' },
      { id: 'general', n: '총무', ways: { self: 1, duty: .5 }, env: { stab: 'stable', team: 'solo' }, d: '사무실 살림과 자잘한 일을 혼자 챙겨요.' }
    ],
    pm: [
      { id: 'schedule', n: '일정·리스크', ways: { duty: 1, teach: .3 }, env: { org: 'org', work: 'repeat' }, d: '일정표를 지키고 문제를 미리 짚어요.' },
      { id: 'client', n: '고객 대응', ways: { sell: 1, duty: .4 }, env: { team: 'team', stab: 'change' }, d: '고객과 협상하며 범위와 예산을 맞춰요.' },
      { id: 'lead', n: '팀 리딩', ways: { self: 1, teach: .5 }, env: { team: 'team' }, d: '팀원을 이끌고 결정을 앞에서 내려요.' }
    ],
    corpfin: [
      { id: 'close', n: '결산·회계', ways: { duty: 1 }, env: { org: 'org', work: 'repeat', stab: 'stable' }, d: '매달 장부를 맞추고 결산을 마감해요.' },
      { id: 'fpa', n: '예산·분석', ways: { teach: 1, sell: .5 }, env: { team: 'solo', work: 'create' }, d: '숫자로 사업을 분석해 경영진에 보고해요.' },
      { id: 'treasury', n: '자금·IR', ways: { sell: 1, duty: .4 }, env: { team: 'team', stab: 'change' }, d: '은행·투자자를 상대로 돈을 끌어와요.' }
    ],
    ops: [
      { id: 'center', n: '센터 운영', ways: { duty: 1, self: .3 }, env: { org: 'org', team: 'team', work: 'repeat' }, d: '창고·센터가 매일 돌아가게 관리해요.' },
      { id: 'improve', n: '프로세스 개선', ways: { make: 1, teach: .5 }, env: { work: 'create' }, d: '느린 흐름을 찾아 일하는 방식을 바꿔요.' },
      { id: 'vendor', n: '협력사 관리', ways: { sell: 1, duty: .4 }, env: { stab: 'change' }, d: '운송사·협력사와 단가와 조건을 맞춰요.' }
    ],
    // 교육
    teacher: [
      { id: 'lecture', n: '강의형', ways: { teach: 1, make: .3 }, env: { team: 'solo', work: 'create' }, d: '수업을 직접 짜고 말로 풀어 전하는 쪽이에요.' },
      { id: 'admin', n: '행정·보직', ways: { duty: 1, teach: .3 }, env: { org: 'org', work: 'repeat' }, d: '교무·학사 업무와 학교 규정을 챙겨요.' },
      { id: 'care', n: '상담·생활지도', ways: { self: 1, teach: .6 }, env: { team: 'solo', stab: 'change' }, d: '학생 한 명 한 명을 가까이서 살피며 이끌어요.' },
      { id: 'content', n: '교재 개발', ways: { make: 1, teach: .6 }, env: { work: 'create' }, d: '수업 자료와 교재를 새로 만들어요.' }
    ],
    instructor: [
      { id: 'star', n: '대형 강의', ways: { self: 1, teach: .7 }, env: { org: 'ind', stab: 'change' }, d: '내 이름으로 수강생을 모아 무대에 서요.' },
      { id: 'small', n: '소수 관리반', ways: { teach: 1, duty: .4 }, env: { team: 'solo', work: 'repeat' }, d: '적은 학생의 성적을 꼼꼼히 챙겨 올려요.' },
      { id: 'online', n: '온라인 강의', ways: { make: 1, sell: .5 }, env: { org: 'ind', work: 'create' }, d: '강의를 영상으로 찍어 판매해요.' },
      { id: 'academy', n: '학원 운영', ways: { sell: 1, duty: .4 }, env: { team: 'team' }, d: '강사를 두고 상담·모집·관리를 맡아요.' }
    ],
    researcher: [
      { id: 'basic', n: '기초 연구', ways: { teach: 1 }, env: { team: 'solo', work: 'create' }, d: '한 주제를 오래 파고들어 논문을 써요.' },
      { id: 'applied', n: '응용·개발', ways: { make: 1, teach: .5 }, env: { team: 'team', work: 'create' }, d: '연구 결과를 시제품·기술로 만들어요.' },
      { id: 'grant', n: '과제 관리', ways: { sell: 1, duty: .5 }, env: { org: 'org' }, d: '연구비를 따고 과제 예산·보고를 챙겨요.' },
      { id: 'test', n: '시험·검증', ways: { duty: 1, teach: .4 }, env: { work: 'repeat', stab: 'stable' }, d: '정해진 방법으로 실험하고 결과를 기록해요.' }
    ],
    counselor: [
      { id: 'one', n: '개인 상담', ways: { teach: 1, self: .3 }, env: { team: 'solo' }, d: '한 사람의 이야기를 깊게 듣고 함께 풀어요.' },
      { id: 'group', n: '집단·강의', ways: { make: 1, teach: .6 }, env: { team: 'team', work: 'create' }, d: '프로그램을 짜서 여럿을 함께 이끌어요.' },
      { id: 'org', n: '기관 소속', ways: { duty: 1, teach: .5 }, env: { org: 'org', stab: 'stable' }, d: '학교·기관에서 정해진 사례를 맡아요.' },
      { id: 'coach', n: '개인 코칭 사업', ways: { sell: 1, self: .6 }, env: { org: 'ind', stab: 'change' }, d: '코칭 상품을 만들어 직접 고객을 모아요.' }
    ],
    consultant: [
      { id: 'strategy', n: '전략 컨설팅', ways: { teach: 1, sell: .4 }, env: { team: 'team', work: 'create' }, d: '문제를 분석해 해결 보고서를 내놔요.' },
      { id: 'pmo', n: '실행 지원', ways: { duty: 1, teach: .4 }, env: { org: 'org', work: 'repeat' }, d: '고객사에 붙어 계획이 실행되게 챙겨요.' },
      { id: 'indep', n: '독립 컨설턴트', ways: { self: 1, sell: .7 }, env: { org: 'ind', team: 'solo' }, d: '내 경험을 걸고 혼자 일을 따서 해요.' }
    ],
    'edu-content': [
      { id: 'textbook', n: '교재 집필', ways: { teach: 1, make: .5 }, env: { team: 'solo', work: 'create' }, d: '단원 순서를 짜고 설명과 문제를 써요.' },
      { id: 'video', n: '영상 강의 제작', ways: { make: 1, teach: .5 }, env: { team: 'team', work: 'create' }, d: '강의를 촬영·편집해 온라인 과정으로 만들어요.' },
      { id: 'review', n: '검수·출제', ways: { duty: 1, teach: .4 }, env: { org: 'org', work: 'repeat' }, d: '문항과 원고가 기준에 맞는지 꼼꼼히 봐요.' },
      { id: 'sell', n: '자료 판매', ways: { sell: 1, self: .5 }, env: { org: 'ind', stab: 'change' }, d: '내 학습 자료를 플랫폼에 올려 직접 팔아요.' }
    ],
    // 창작
    writer: [
      { id: 'copy', n: '광고 카피', ways: { sell: 1, make: .6 }, env: { team: 'team', stab: 'change' }, d: '팔리는 한 줄을 써서 광고를 만들어요.' },
      { id: 'author', n: '작품 집필', ways: { make: 1, self: .5 }, env: { org: 'ind', team: 'solo', work: 'create' }, d: '내 이야기를 길게 써서 책으로 내요.' },
      { id: 'content', n: '정보 글', ways: { teach: 1, make: .4 }, env: { team: 'solo', work: 'repeat' }, d: '알기 쉬운 설명 글을 꾸준히 써요.' },
      { id: 'inhouse', n: '사내 글쓰기', ways: { duty: 1, make: .4 }, env: { org: 'org', stab: 'stable' }, d: '회사 보도·소식지 글을 규칙에 맞게 써요.' }
    ],
    designer: [
      { id: 'brand', n: '브랜드 디자인', ways: { make: 1, sell: .4 }, env: { work: 'create' }, d: '로고와 브랜드 얼굴을 새로 만들어요.' },
      { id: 'inhouse', n: '사내 디자인', ways: { duty: 1, make: .6 }, env: { org: 'org', work: 'repeat' }, d: '정해진 가이드로 꾸준히 결과물을 내요.' },
      { id: 'free', n: '프리랜서', ways: { self: 1, make: .6, sell: .4 }, env: { org: 'ind', team: 'solo' }, d: '의뢰를 직접 받아 혼자 작업해요.' },
      { id: 'lead', n: '디자인 기획', ways: { teach: 1, make: .4 }, env: { team: 'team' }, d: '방향을 잡고 다른 디자이너를 이끌어요.' }
    ],
    creator: [
      { id: 'channel', n: '내 채널 운영', ways: { self: 1, make: .7 }, env: { org: 'ind', stab: 'change' }, d: '내 얼굴·이름으로 채널을 키워요.' },
      { id: 'edit', n: '편집·제작', ways: { make: 1 }, env: { team: 'solo', work: 'repeat' }, d: '찍은 영상을 다듬어 완성본을 만들어요.' },
      { id: 'brand', n: '브랜드 협업', ways: { sell: 1, make: .5 }, env: { team: 'team' }, d: '광고주와 계약해 홍보 영상을 만들어요.' },
      { id: 'edu', n: '정보·강의 채널', ways: { teach: 1, make: .5 }, env: { work: 'create' }, d: '아는 것을 쉽게 풀어 영상으로 알려 줘요.' }
    ],
    webtoon: [
      { id: 'serial', n: '연재 작가', ways: { make: 1, self: .5 }, env: { org: 'ind', team: 'solo', work: 'create' }, d: '내 작품을 마감에 맞춰 연재해요.' },
      { id: 'studio', n: '스튜디오 분업', ways: { duty: 1, make: .6 }, env: { org: 'org', team: 'team', work: 'repeat' }, d: '선화·채색 등 맡은 공정을 꾸준히 해요.' },
      { id: 'commission', n: '외주 일러스트', ways: { sell: 1, make: .6 }, env: { org: 'ind', stab: 'change' }, d: '표지·광고 그림을 의뢰받아 그려요.' }
    ],
    chef: [
      { id: 'line', n: '주방 라인', ways: { duty: 1, make: .5 }, env: { org: 'org', team: 'team', work: 'repeat' }, d: '정해진 메뉴를 빠르고 똑같이 만들어요.' },
      { id: 'menu', n: '메뉴 개발', ways: { make: 1, teach: .3 }, env: { work: 'create' }, d: '새 요리와 레시피를 연구해 만들어요.' },
      { id: 'own', n: '내 가게', ways: { self: 1, sell: .7 }, env: { org: 'ind', stab: 'change' }, d: '내 이름 건 가게를 차려 직접 꾸려요.' },
      { id: 'class', n: '요리 강의', ways: { teach: 1, make: .5 }, env: { team: 'team' }, d: '요리·제과를 수업으로 가르쳐요.' }
    ],
    // 사업
    store: [
      { id: 'sourcing', n: '상품 소싱', ways: { sell: 1, teach: .3 }, env: { stab: 'change' }, d: '팔릴 물건을 찾아 싸게 들여와요.' },
      { id: 'brand', n: '자체 브랜드', ways: { make: 1, sell: .6 }, env: { org: 'ind', work: 'create' }, d: '내 상품을 직접 기획해 만들어 팔아요.' },
      { id: 'ops', n: '주문·CS 운영', ways: { duty: 1, sell: .4 }, env: { work: 'repeat', stab: 'stable' }, d: '주문·배송·문의를 매일 빈틈없이 처리해요.' },
      { id: 'solo', n: '1인 셀러', ways: { self: 1, sell: .7 }, env: { org: 'ind', team: 'solo' }, d: '혼자 모든 걸 맡아 작게 오래 버텨요.' }
    ],
    retail: [
      { id: 'owner', n: '점주 운영', ways: { sell: 1, self: .5 }, env: { org: 'ind', stab: 'change' }, d: '손님을 상대하며 매출을 직접 올려요.' },
      { id: 'manage', n: '매장 관리', ways: { duty: 1, sell: .4 }, env: { team: 'team', work: 'repeat' }, d: '재고·직원·정산을 규칙대로 챙겨요.' },
      { id: 'wholesale', n: '도매 거래', ways: { self: 1, sell: .8 }, env: { stab: 'change' }, d: '거래처를 뚫고 물량을 굴려요.' }
    ],
    mdtrade: [
      { id: 'md', n: '상품 기획', ways: { make: 1, sell: .6 }, env: { work: 'create' }, d: '어떤 상품을 낼지 기획하고 구성해요.' },
      { id: 'buyer', n: '바잉·소싱', ways: { sell: 1, self: .4 }, env: { stab: 'change' }, d: '해외·국내 공급처와 단가를 협상해요.' },
      { id: 'trade', n: '무역 실무', ways: { duty: 1, teach: .3 }, env: { org: 'org', work: 'repeat' }, d: '수출입 서류와 결제 조건을 처리해요.' }
    ],
    realty: [
      { id: 'house', n: '주거 중개', ways: { sell: 1, teach: .3 }, env: { org: 'ind', team: 'solo' }, d: '집 보러 온 손님에게 맞는 집을 연결해요.' },
      { id: 'commercial', n: '상가·토지', ways: { teach: 1, sell: .7 }, env: { stab: 'change' }, d: '상권과 땅을 분석해 큰 거래를 성사시켜요.' },
      { id: 'office', n: '사무소 경영', ways: { self: 1, sell: .5 }, env: { org: 'ind', team: 'team' }, d: '내 사무소를 지역에 오래 자리 잡게 해요.' },
      { id: 'mgmt', n: '임대 관리', ways: { duty: 1, sell: .3 }, env: { work: 'repeat', stab: 'stable' }, d: '건물 임대료와 계약 갱신을 대신 관리해요.' }
    ],
    restaurant: [
      { id: 'kitchen', n: '주방 중심', ways: { make: 1, self: .4 }, env: { work: 'create' }, d: '맛으로 승부하며 주방을 직접 지켜요.' },
      { id: 'hall', n: '홀·운영 중심', ways: { sell: 1, duty: .4 }, env: { team: 'team' }, d: '손님 응대·직원·매출을 앞에서 챙겨요.' },
      { id: 'system', n: '매뉴얼·다점포', ways: { duty: 1, sell: .5 }, env: { org: 'org', work: 'repeat' }, d: '레시피·운영을 표준화해 매장을 늘려요.' },
      { id: 'solo', n: '1인 소형점', ways: { self: 1, make: .5 }, env: { org: 'ind', team: 'solo' }, d: '작은 가게를 혼자 오래 꾸려 가요.' }
    ],
    marketer: [
      { id: 'brand', n: '브랜드 마케팅', ways: { make: 1, sell: .5 }, env: { work: 'create' }, d: '브랜드 이야기와 캠페인을 만들어요.' },
      { id: 'sales', n: '판매 프로모션', ways: { sell: 1 }, env: { stab: 'change' }, d: '행사·할인을 짜서 매출을 바로 올려요.' },
      { id: 'research', n: '시장 조사', ways: { teach: 1, sell: .4 }, env: { team: 'solo' }, d: '고객과 경쟁사를 조사해 방향을 잡아요.' },
      { id: 'ops', n: '채널 운영', ways: { duty: 1, make: .4 }, env: { work: 'repeat', stab: 'stable' }, d: 'SNS·광고 채널을 매일 꾸준히 관리해요.' }
    ],
    // 관계·네트워크
    b2b: [
      { id: 'hunt', n: '신규 개척', ways: { self: 1, sell: .8 }, env: { team: 'solo', stab: 'change' }, d: '처음 보는 회사에 찾아가 거래를 뚫어요.' },
      { id: 'account', n: '기존 고객 관리', ways: { sell: 1, duty: .4 }, env: { stab: 'stable', work: 'repeat' }, d: '단골 거래처를 챙겨 거래를 키워요.' },
      { id: 'tech', n: '기술 영업', ways: { teach: 1, sell: .6 }, env: { team: 'team' }, d: '제품을 깊이 설명해 고객 문제를 풀어요.' },
      { id: 'bid', n: '입찰·제안', ways: { duty: 1, make: .5 }, env: { org: 'org', work: 'create' }, d: '공고 조건에 맞춰 제안서를 써 내요.' }
    ],
    event: [
      { id: 'plan', n: '행사 기획', ways: { make: 1, sell: .4 }, env: { work: 'create' }, d: '행사 콘셉트와 프로그램을 새로 짜요.' },
      { id: 'run', n: '현장 운영', ways: { duty: 1, self: .4 }, env: { team: 'team', stab: 'change' }, d: '당일 현장을 시간표대로 돌려요.' },
      { id: 'community', n: '커뮤니티 관리', ways: { teach: 1, sell: .4 }, env: { stab: 'stable' }, d: '모임 사람들을 오래 챙기고 이어 줘요.' },
      { id: 'sponsor', n: '협찬·제휴', ways: { sell: 1, self: .4 }, env: { stab: 'change' }, d: '기업을 설득해 협찬과 예산을 끌어와요.' }
    ],
    planner: [
      { id: 'sales', n: '개인 영업', ways: { sell: 1, self: .6 }, env: { org: 'ind', stab: 'change' }, d: '지인·소개로 고객을 만나 계약을 맺어요.' },
      { id: 'advise', n: '재무 설계', ways: { teach: 1, sell: .5 }, env: { team: 'solo' }, d: '가계 상황을 분석해 맞춤 설계를 해 줘요.' },
      { id: 'branch', n: '창구·지점', ways: { duty: 1, sell: .4 }, env: { org: 'org', stab: 'stable', work: 'repeat' }, d: '지점 창구에서 정해진 상품을 안내해요.' },
      { id: 'leader', n: '팀 관리', ways: { self: 1, teach: .5 }, env: { team: 'team' }, d: '설계사 팀을 꾸려 실적을 이끌어요.' }
    ],
    agency: [
      { id: 'deal', n: '제휴 발굴', ways: { sell: 1, self: .5 }, env: { stab: 'change' }, d: '서로 필요한 회사를 찾아 연결해요.' },
      { id: 'manage', n: '계정 관리', ways: { duty: 1, sell: .5 }, env: { work: 'repeat', stab: 'stable' }, d: '맡은 고객사 업무를 꾸준히 챙겨요.' },
      { id: 'own', n: '에이전시 운영', ways: { self: 1, sell: .6 }, env: { org: 'ind', team: 'team' }, d: '내 회사를 차려 대행 일을 받아 와요.' },
      { id: 'creative', n: '제작 대행', ways: { make: 1, sell: .3 }, env: { work: 'create' }, d: '고객 대신 콘텐츠·캠페인을 만들어요.' }
    ],
    welfare: [
      { id: 'case', n: '사례 관리', ways: { teach: 1, duty: .4 }, env: { team: 'solo' }, d: '도움이 필요한 가정을 맡아 꾸준히 살펴요.' },
      { id: 'program', n: '프로그램 기획', ways: { make: 1, teach: .4 }, env: { work: 'create' }, d: '복지관 프로그램을 새로 만들어 운영해요.' },
      { id: 'admin', n: '행정·회계', ways: { duty: 1 }, env: { org: 'org', work: 'repeat', stab: 'stable' }, d: '보조금 서류와 기관 행정을 처리해요.' },
      { id: 'outreach', n: '후원·연계', ways: { sell: 1, self: .4 }, env: { stab: 'change' }, d: '후원처와 지역 자원을 찾아 연결해요.' }
    ],
    // 돌봄·보건
    nurse: [
      { id: 'ward', n: '병동 간호', ways: { duty: 1, self: .4 }, env: { org: 'org', team: 'team', work: 'repeat' }, d: '교대로 환자를 돌보고 처치를 해요.' },
      { id: 'icu', n: '중환자·응급', ways: { self: 1, duty: .6 }, env: { stab: 'change' }, d: '급한 상황을 버티며 빠르게 판단해요.' },
      { id: 'edu', n: '보건 교육', ways: { teach: 1, duty: .4 }, env: { stab: 'stable' }, d: '학교·회사에서 건강을 가르치고 관리해요.' },
      { id: 'coord', n: '병원 행정·코디', ways: { sell: 1, duty: .4 }, env: { team: 'team' }, d: '환자 상담과 진료 일정을 조율해요.' }
    ],
    physio: [
      { id: 'clinic', n: '병원 치료', ways: { duty: 1, teach: .4 }, env: { org: 'org', work: 'repeat' }, d: '처방에 맞춰 환자 재활 치료를 해요.' },
      { id: 'sports', n: '스포츠 재활', ways: { self: 1, teach: .5 }, env: { stab: 'change' }, d: '선수·운동인의 몸을 회복시켜요.' },
      { id: 'program', n: '운동 처방', ways: { teach: 1, make: .4 }, env: { team: 'solo', work: 'create' }, d: '사람마다 맞는 회복 운동을 짜 줘요.' },
      { id: 'center', n: '센터 운영', ways: { sell: 1, self: .5 }, env: { org: 'ind' }, d: '재활·교정 센터를 열어 회원을 모아요.' }
    ],
    caregiver: [
      { id: 'home', n: '방문 돌봄', ways: { self: 1, duty: .4 }, env: { team: 'solo', stab: 'change' }, d: '집으로 찾아가 혼자 어르신을 돌봐요.' },
      { id: 'facility', n: '시설 근무', ways: { duty: 1 }, env: { org: 'org', team: 'team', work: 'repeat' }, d: '요양원에서 정해진 일과대로 돌봐요.' },
      { id: 'center', n: '센터 운영', ways: { sell: 1, duty: .5 }, env: { org: 'ind', team: 'team' }, d: '재가 센터를 차려 보호사와 이용자를 이어요.' },
      { id: 'activity', n: '활동 프로그램', ways: { teach: 1, make: .5 }, env: { work: 'create' }, d: '어르신 놀이·인지 활동을 진행해요.' }
    ],
    pharma: [
      { id: 'dispense', n: '조제', ways: { duty: 1 }, env: { work: 'repeat', stab: 'stable' }, d: '처방대로 약을 정확히 짓고 확인해요.' },
      { id: 'counsel', n: '복약 상담', ways: { teach: 1, sell: .3 }, env: { team: 'solo' }, d: '먹는 법과 주의점을 알기 쉽게 설명해요.' },
      { id: 'owner', n: '약국 경영', ways: { sell: 1, self: .5 }, env: { org: 'ind', stab: 'change' }, d: '입지·재고·건강식품 판매를 직접 챙겨요.' },
      { id: 'company', n: '제약사 근무', ways: { make: 1, duty: .5 }, env: { org: 'org', team: 'team' }, d: '약 개발·허가·품질 업무를 맡아요.' }
    ],
    nutrition: [
      { id: 'meal', n: '급식 운영', ways: { duty: 1, make: .4 }, env: { org: 'org', work: 'repeat' }, d: '식단을 짜고 급식실 위생을 관리해요.' },
      { id: 'clinical', n: '임상 영양', ways: { teach: 1, duty: .4 }, env: { team: 'solo' }, d: '환자에게 맞는 식사 계획을 상담해요.' },
      { id: 'product', n: '식품 개발', ways: { make: 1, sell: .4 }, env: { work: 'create' }, d: '건강식·도시락 메뉴를 새로 만들어요.' },
      { id: 'coach', n: '식단 코칭', ways: { sell: 1, self: .5 }, env: { org: 'ind', stab: 'change' }, d: '온라인으로 식단 관리 상품을 팔아요.' }
    ],
    petcare: [
      { id: 'groom', n: '애견 미용', ways: { make: 1, self: .3 }, env: { team: 'solo', work: 'create' }, d: '털을 다듬어 예쁘게 꾸며 줘요.' },
      { id: 'train', n: '훈련·행동 교정', ways: { teach: 1, self: .4 }, env: { stab: 'change' }, d: '문제 행동을 보고 보호자와 함께 고쳐요.' },
      { id: 'shop', n: '숍·호텔 운영', ways: { sell: 1, duty: .4 }, env: { org: 'ind', team: 'team' }, d: '매장과 예약, 손님 관리를 맡아요.' },
      { id: 'care', n: '돌봄·위탁', ways: { duty: 1, self: .4 }, env: { work: 'repeat', stab: 'stable' }, d: '맡긴 반려동물을 정해진 대로 돌봐요.' }
    ],
    fitness: [
      { id: 'pt', n: '개인 PT', ways: { teach: 1, sell: .5 }, env: { team: 'solo' }, d: '회원 한 명씩 맞춤 운동을 가르쳐요.' },
      { id: 'group', n: '그룹 수업', ways: { make: 1, teach: .5 }, env: { team: 'team', work: 'create' }, d: '음악과 동작을 짜서 여럿을 이끌어요.' },
      { id: 'owner', n: '센터 운영', ways: { sell: 1, self: .5 }, env: { org: 'ind', stab: 'change' }, d: '헬스장을 차려 회원 모집과 매출을 챙겨요.' },
      { id: 'athlete', n: '선수·대회', ways: { self: 1, make: .3 }, env: { stab: 'change' }, d: '내 몸으로 대회에 나가 이름을 알려요.' }
    ],
    // 서비스
    beauty: [
      { id: 'designer', n: '시술 디자이너', ways: { make: 1, sell: .4 }, env: { work: 'create' }, d: '손님에게 어울리는 머리·화장을 만들어요.' },
      { id: 'owner', n: '숍 원장', ways: { sell: 1, self: .6 }, env: { org: 'ind', team: 'team' }, d: '가게를 차려 직원과 단골을 꾸려요.' },
      { id: 'onestop', n: '1인 숍', ways: { self: 1, make: .6 }, env: { org: 'ind', team: 'solo' }, d: '예약제로 혼자 손님을 맡아요.' },
      { id: 'edu', n: '교육 강사', ways: { teach: 1, make: .4 }, env: { work: 'repeat' }, d: '아카데미에서 기술을 가르쳐요.' }
    ],
    interior: [
      { id: 'design', n: '설계·디자인', ways: { make: 1, teach: .4 }, env: { work: 'create' }, d: '공간 도면과 자재, 분위기를 정해요.' },
      { id: 'build', n: '현장 시공', ways: { self: 1, make: .6 }, env: { team: 'team', stab: 'change' }, d: '공정 팀을 불러 현장을 직접 끌고 가요.' },
      { id: 'estimate', n: '견적·영업', ways: { sell: 1, duty: .3 }, env: { stab: 'change' }, d: '상담하고 견적을 내 계약을 따요.' },
      { id: 'supervise', n: '감리·관리', ways: { duty: 1, make: .3 }, env: { org: 'org', work: 'repeat' }, d: '일정과 마감 품질이 맞는지 확인해요.' }
    ],
    travel: [
      { id: 'plan', n: '상품 기획', ways: { make: 1, sell: .5 }, env: { work: 'create' }, d: '코스와 일정을 짜서 여행 상품을 만들어요.' },
      { id: 'guide', n: '현지 가이드', ways: { teach: 1, self: .5 }, env: { stab: 'change' }, d: '여행객을 이끌며 장소를 설명해 줘요.' },
      { id: 'ops', n: '예약·수배', ways: { duty: 1 }, env: { org: 'org', work: 'repeat' }, d: '항공·숙소 예약과 변경을 빈틈없이 처리해요.' },
      { id: 'sales', n: '단체 영업', ways: { sell: 1, self: .4 }, env: { team: 'team' }, d: '회사·모임 단체 여행을 따 와요.' }
    ],
    hotel: [
      { id: 'front', n: '프런트·객실', ways: { duty: 1, sell: .3 }, env: { org: 'org', work: 'repeat', team: 'team' }, d: '체크인과 객실을 규정대로 관리해요.' },
      { id: 'sales', n: '세일즈·예약', ways: { sell: 1 }, env: { stab: 'change' }, d: '객실과 연회를 팔아 매출을 올려요.' },
      { id: 'concierge', n: '고객 응대', ways: { teach: 1, self: .4 }, env: { team: 'solo' }, d: '손님 요청을 듣고 섬세하게 해결해요.' },
      { id: 'stay', n: '숙소 운영', ways: { self: 1, sell: .6 }, env: { org: 'ind' }, d: '작은 숙소를 직접 차려 꾸려 가요.' }
    ],
    cafe: [
      { id: 'barista', n: '바리스타', ways: { make: 1 }, env: { work: 'create' }, d: '음료 맛과 메뉴를 직접 만들어요.' },
      { id: 'owner', n: '매장 사장', ways: { sell: 1, self: .5 }, env: { org: 'ind', stab: 'change' }, d: '입지·홍보·매출을 직접 챙겨요.' },
      { id: 'roast', n: '로스팅·납품', ways: { duty: 1, make: .5 }, env: { work: 'repeat', stab: 'stable' }, d: '원두를 볶아 일정한 맛으로 납품해요.' },
      { id: 'solo', n: '1인 카페', ways: { self: 1, make: .5 }, env: { team: 'solo' }, d: '작은 가게를 혼자 오래 지켜요.' }
    ],
    homeservice: [
      { id: 'repair', n: '생활 수리', ways: { make: 1, self: .4 }, env: { team: 'solo', stab: 'change' }, d: '집을 찾아가 고장 난 곳을 손봐요.' },
      { id: 'organize', n: '정리 수납', ways: { teach: 1, make: .4 }, env: { work: 'create' }, d: '살림을 보고 쓰기 편하게 정리해 줘요.' },
      { id: 'regular', n: '정기 관리', ways: { duty: 1 }, env: { work: 'repeat', stab: 'stable' }, d: '단골 집을 정해진 날 꾸준히 관리해요.' },
      { id: 'platform', n: '업체 운영', ways: { sell: 1, self: .5 }, env: { org: 'ind', team: 'team' }, d: '기사를 모아 주문을 받고 배정해요.' }
    ],
    wedding: [
      { id: 'plan', n: '맞춤 플래닝', ways: { teach: 1, sell: .5 }, env: { team: 'solo' }, d: '커플 이야기를 듣고 준비를 함께 짜요.' },
      { id: 'style', n: '연출·스타일링', ways: { make: 1 }, env: { work: 'create' }, d: '꽃·소품으로 식장 분위기를 꾸며요.' },
      { id: 'day', n: '당일 진행', ways: { duty: 1, self: .4 }, env: { team: 'team', stab: 'change' }, d: '당일 순서를 분 단위로 맞춰 진행해요.' },
      { id: 'sales', n: '업체 영업', ways: { sell: 1, self: .4 }, env: { org: 'ind' }, d: '박람회·상담으로 계약을 따내요.' }
    ],
    // 공공
    police: [
      { id: 'patrol', n: '지구대·순찰', ways: { self: 1, duty: .6 }, env: { team: 'team', stab: 'change' }, d: '현장에 먼저 달려가 상황을 수습해요.' },
      { id: 'invest', n: '수사', ways: { teach: 1, duty: .6 }, env: { team: 'solo', work: 'create' }, d: '증거를 모아 사건의 진실을 밝혀요.' },
      { id: 'admin', n: '경무·행정', ways: { duty: 1 }, env: { org: 'org', work: 'repeat', stab: 'stable' }, d: '조직 인사·예산 서류를 처리해요.' },
      { id: 'guard', n: '경호·보안', ways: { duty: 1, self: .6 }, env: { team: 'team' }, d: '사람과 시설을 정해진 절차로 지켜요.' }
    ],
    firefighter: [
      { id: 'rescue', n: '화재·구조', ways: { self: 1, duty: .5 }, env: { team: 'team', stab: 'change' }, d: '불과 사고 현장에 직접 뛰어들어요.' },
      { id: 'ems', n: '구급', ways: { duty: 1, teach: .4 }, env: { stab: 'change' }, d: '응급 환자를 처치하며 병원까지 옮겨요.' },
      { id: 'prevent', n: '예방·점검', ways: { teach: 1, duty: .5 }, env: { org: 'org', work: 'repeat' }, d: '건물 소방 시설을 점검하고 교육해요.' }
    ],
    military: [
      { id: 'command', n: '지휘·전투', ways: { self: 1, duty: .6 }, env: { team: 'team' }, d: '부대원을 이끌고 훈련을 앞에서 맡아요.' },
      { id: 'staff', n: '참모·행정', ways: { duty: 1, teach: .3 }, env: { org: 'org', work: 'repeat' }, d: '작전 계획과 보고서를 규정대로 써요.' },
      { id: 'tech', n: '정비·기술', ways: { make: 1, duty: .5 }, env: { work: 'repeat' }, d: '장비와 무기를 정비해 늘 쓰게 해요.' },
      { id: 'edu', n: '교관', ways: { teach: 1, self: .4 }, env: { stab: 'stable' }, d: '신병·간부 후보생을 가르쳐요.' }
    ],
    urban: [
      { id: 'plan', n: '계획 수립', ways: { teach: 1, make: .5 }, env: { team: 'team', work: 'create' }, d: '동네가 앞으로 어떻게 바뀔지 그려요.' },
      { id: 'permit', n: '인허가', ways: { duty: 1 }, env: { org: 'org', work: 'repeat' }, d: '개발 신청이 기준에 맞는지 심사해요.' },
      { id: 'env', n: '환경 조사', ways: { make: 1, duty: .4 }, env: { stab: 'change' }, d: '현장에서 측정해 환경 영향을 정리해요.' },
      { id: 'consult', n: '용역 수주', ways: { sell: 1, teach: .5 }, env: { org: 'ind' }, d: '기관 용역을 따서 보고서를 내요.' }
    ],
    audit: [
      { id: 'court', n: '법원 실무', ways: { duty: 1 }, env: { org: 'org', work: 'repeat', stab: 'stable' }, d: '재판 서류와 절차를 정확히 처리해요.' },
      { id: 'invest', n: '조사·감찰', ways: { self: 1, duty: .6 }, env: { stab: 'change' }, d: '비리를 찾아 끝까지 파고들어요.' },
      { id: 'audit', n: '회계 감사', ways: { teach: 1, duty: .6 }, env: { team: 'solo' }, d: '돈 쓴 기록을 따져 문제를 밝혀요.' }
    ],
    // 금융
    banker: [
      { id: 'counter', n: '창구·수신', ways: { duty: 1, sell: .3 }, env: { org: 'org', work: 'repeat' }, d: '예금·송금 업무를 정확하게 처리해요.' },
      { id: 'loan', n: '여신 심사', ways: { teach: 1, duty: .6 }, env: { team: 'solo' }, d: '돈을 빌려줘도 될지 서류로 따져요.' },
      { id: 'rm', n: '기업·고액 영업', ways: { sell: 1, self: .4 }, env: { stab: 'change' }, d: '큰 고객을 맡아 거래를 키워요.' }
    ],
    analyst: [
      { id: 'sector', n: '산업 분석', ways: { teach: 1 }, env: { team: 'solo', work: 'create' }, d: '한 산업을 깊이 파고들어 보고서를 써요.' },
      { id: 'sales', n: '기관 세일즈', ways: { sell: 1, teach: .5 }, env: { stab: 'change' }, d: '내 분석을 기관 투자자에게 설득해요.' },
      { id: 'media', n: '대외 발표', ways: { self: 1, teach: .6 }, env: { team: 'team' }, d: '방송·세미나에서 내 의견을 밝혀요.' },
      { id: 'quant', n: '데이터 리서치', ways: { make: 1, teach: .5 }, env: { work: 'repeat' }, d: '숫자로 모형을 만들어 시장을 봐요.' }
    ],
    fundmgr: [
      { id: 'pick', n: '종목 운용', ways: { self: 1, sell: .6 }, env: { stab: 'change' }, d: '내 판단으로 사고팔아 성과를 내요.' },
      { id: 'risk', n: '리스크 관리', ways: { duty: 1, teach: .4 }, env: { org: 'org', stab: 'stable' }, d: '손실 한도와 규정을 지키게 감시해요.' },
      { id: 'alloc', n: '자산 배분', ways: { teach: 1, sell: .4 }, env: { team: 'team', work: 'create' }, d: '장기 흐름을 보고 자산 비중을 짜요.' },
      { id: 'sales', n: '고객 관리', ways: { sell: 1, duty: .3 }, env: { work: 'repeat' }, d: '투자자에게 운용 결과를 설명하고 모아요.' }
    ],
    actuary: [
      { id: 'pricing', n: '상품 계리', ways: { make: 1, teach: .5 }, env: { work: 'create' }, d: '보험료를 계산해 새 상품을 설계해요.' },
      { id: 'reserve', n: '결산·준비금', ways: { duty: 1 }, env: { org: 'org', work: 'repeat' }, d: '규정대로 준비금을 산출해 보고해요.' },
      { id: 'risk', n: '리스크 모델', ways: { teach: 1, duty: .4 }, env: { team: 'solo' }, d: '회사가 질 위험을 숫자로 재요.' }
    ],
    bookkeeping: [
      { id: 'book', n: '장부 기장', ways: { duty: 1 }, env: { team: 'solo', work: 'repeat' }, d: '거래처 장부를 매달 정확히 맞춰요.' },
      { id: 'office', n: '대행 사무소', ways: { sell: 1, self: .5 }, env: { org: 'ind' }, d: '소상공인 고객을 모아 대행을 늘려요.' },
      { id: 'inhouse', n: '사내 경리', ways: { self: 1, duty: .6 }, env: { org: 'org', stab: 'stable' }, d: '작은 회사 돈 관리를 혼자 도맡아요.' },
      { id: 'advise', n: '사장님 상담', ways: { teach: 1, sell: .3 }, env: { team: 'solo' }, d: '숫자를 풀어 사장님께 알기 쉽게 알려 줘요.' }
    ],
    propdev: [
      { id: 'develop', n: '개발 사업', ways: { self: 1, sell: .7 }, env: { stab: 'change' }, d: '땅을 사서 건물을 올리는 일을 이끌어요.' },
      { id: 'pm', n: '자산 관리', ways: { duty: 1, sell: .4 }, env: { work: 'repeat', stab: 'stable' }, d: '건물 임대·운영을 맡아 가치를 지켜요.' },
      { id: 'invest', n: '투자 분석', ways: { teach: 1, sell: .5 }, env: { team: 'solo' }, d: '수익성을 계산해 살지 말지 판단해요.' },
      { id: 'leasing', n: '임대 마케팅', ways: { sell: 1 }, env: { team: 'team' }, d: '빈 공간에 맞는 임차인을 찾아 채워요.' }
    ],
    // 디지털
    security: [
      { id: 'monitor', n: '보안 관제', ways: { duty: 1 }, env: { org: 'org', work: 'repeat' }, d: '교대로 화면을 보며 공격을 감시해요.' },
      { id: 'pentest', n: '모의 해킹', ways: { self: 1, make: .6 }, env: { team: 'solo', work: 'create' }, d: '공격자처럼 뚫어 보며 약점을 찾아요.' },
      { id: 'consult', n: '보안 컨설팅', ways: { teach: 1, sell: .5 }, env: { stab: 'change' }, d: '고객사 보안 상태를 진단해 알려 줘요.' },
      { id: 'build', n: '보안 개발', ways: { make: 1, duty: .4 }, env: { team: 'team' }, d: '보안 장치와 시스템을 직접 만들어요.' }
    ],
    uxui: [
      { id: 'research', n: '사용자 조사', ways: { teach: 1, sell: .3 }, env: { team: 'solo' }, d: '사용자를 인터뷰해 불편을 찾아요.' },
      { id: 'design', n: '화면 설계', ways: { make: 1 }, env: { work: 'create' }, d: '화면 흐름과 버튼 배치를 그려요.' },
      { id: 'system', n: '디자인 시스템', ways: { duty: 1, make: .5 }, env: { org: 'org', work: 'repeat' }, d: '화면 규칙과 부품을 정리해 지켜요.' }
    ],
    aiml: [
      { id: 'research', n: '모델 연구', ways: { teach: 1, make: .4 }, env: { team: 'solo', work: 'create' }, d: '논문을 보고 새 모델을 실험해요.' },
      { id: 'build', n: '서비스 적용', ways: { make: 1, sell: .3 }, env: { team: 'team' }, d: 'AI를 실제 기능으로 붙여 내보내요.' },
      { id: 'mlops', n: '운영·배포', ways: { duty: 1, make: .4 }, env: { stab: 'stable', work: 'repeat' }, d: '모델이 안정적으로 돌게 관리해요.' },
      { id: 'startup', n: 'AI 창업', ways: { self: 1, sell: .6 }, env: { org: 'ind', stab: 'change' }, d: '내 AI 서비스를 차려 직접 키워요.' }
    ],
    cloud: [
      { id: 'ops', n: '운영·장애 대응', ways: { duty: 1, self: .4 }, env: { stab: 'stable', work: 'repeat' }, d: '서버가 멈추지 않게 지키고 고쳐요.' },
      { id: 'arch', n: '인프라 설계', ways: { teach: 1, make: .5 }, env: { team: 'solo', work: 'create' }, d: '서비스에 맞는 서버 구조를 짜요.' },
      { id: 'auto', n: '자동화', ways: { make: 1, duty: .3 }, env: { work: 'create' }, d: '반복 작업을 코드로 자동화해요.' },
      { id: 'presales', n: '기술 영업', ways: { sell: 1, teach: .5 }, env: { team: 'team' }, d: '고객에게 클라우드 도입을 설명해요.' }
    ],
    gamedev: [
      { id: 'design', n: '시스템 기획', ways: { teach: 1, make: .5 }, env: { team: 'solo' }, d: '게임 규칙과 수치를 설계해요.' },
      { id: 'client', n: '개발·아트', ways: { make: 1 }, env: { team: 'team', work: 'create' }, d: '캐릭터와 화면을 직접 구현해요.' },
      { id: 'live', n: '라이브 운영', ways: { sell: 1, duty: .5 }, env: { work: 'repeat', stab: 'change' }, d: '이벤트와 매출을 보며 게임을 굴려요.' },
      { id: 'indie', n: '인디 개발', ways: { self: 1, make: .7 }, env: { org: 'ind' }, d: '작은 팀으로 내 게임을 끝까지 만들어요.' }
    ],
    po: [
      { id: 'spec', n: '기능 기획', ways: { make: 1, teach: .4 }, env: { work: 'create' }, d: '새 기능의 화면과 정책을 문서로 짜요.' },
      { id: 'biz', n: '사업·수익 기획', ways: { sell: 1, teach: .4 }, env: { stab: 'change' }, d: '돈 버는 구조와 지표를 설계해요.' },
      { id: 'ops', n: '서비스 운영', ways: { duty: 1 }, env: { work: 'repeat', stab: 'stable' }, d: '운영 정책과 문의를 꾸준히 관리해요.' },
      { id: 'lead', n: '제품 총괄', ways: { self: 1, sell: .5 }, env: { team: 'team' }, d: '방향을 정하고 결과까지 책임져요.' }
    ],
    growth: [
      { id: 'ads', n: '광고 운영', ways: { sell: 1, duty: .4 }, env: { work: 'repeat' }, d: '광고비를 굴려 효율을 매일 맞춰요.' },
      { id: 'analysis', n: '데이터 분석', ways: { teach: 1 }, env: { team: 'solo' }, d: '수치를 보고 어디서 새는지 찾아요.' },
      { id: 'creative', n: '광고 소재', ways: { make: 1, sell: .5 }, env: { work: 'create' }, d: '눌리는 광고 이미지·문구를 만들어요.' },
      { id: 'free', n: '대행 프리랜서', ways: { self: 1, sell: .6 }, env: { org: 'ind', stab: 'change' }, d: '여러 업체 광고를 혼자 맡아 돌려요.' }
    ],
    // 예술
    musician: [
      { id: 'compose', n: '작곡·편곡', ways: { make: 1 }, env: { team: 'solo', work: 'create' }, d: '곡을 쓰고 소리를 다듬어 완성해요.' },
      { id: 'perform', n: '무대 연주', ways: { self: 1, make: .5 }, env: { stab: 'change' }, d: '무대에 서서 내 연주로 승부해요.' },
      { id: 'lesson', n: '레슨', ways: { teach: 1, sell: .3 }, env: { work: 'repeat' }, d: '악기·노래를 학생에게 가르쳐요.' },
      { id: 'session', n: '세션·녹음', ways: { duty: 1, make: .5 }, env: { team: 'team' }, d: '요청받은 대로 정확히 연주해 녹음해요.' }
    ],
    actor: [
      { id: 'stage', n: '연기', ways: { self: 1, make: .6 }, env: { stab: 'change' }, d: '오디션을 버텨 내 얼굴로 배역을 따요.' },
      { id: 'host', n: '진행·MC', ways: { sell: 1, self: .4 }, env: { team: 'team' }, d: '행사·방송을 말로 이끌어 분위기를 살려요.' },
      { id: 'voice', n: '성우·내레이션', ways: { make: 1, duty: .4 }, env: { team: 'solo', work: 'repeat' }, d: '대본에 맞춰 목소리로 연기해요.' },
      { id: 'teach', n: '연기 지도', ways: { teach: 1, self: .3 }, env: { work: 'repeat' }, d: '연기·발성을 학생에게 가르쳐요.' }
    ],
    photo: [
      { id: 'commercial', n: '상업 촬영', ways: { sell: 1, make: .6 }, env: { team: 'team' }, d: '제품·광고를 의뢰받아 찍어요.' },
      { id: 'art', n: '작품 사진', ways: { make: 1, self: .5 }, env: { team: 'solo', work: 'create' }, d: '내 시선으로 작품을 찍어 전시해요.' },
      { id: 'studio', n: '스튜디오 운영', ways: { self: 1, sell: .6 }, env: { org: 'ind' }, d: '프로필·가족 사진관을 직접 꾸려요.' },
      { id: 'crew', n: '촬영 팀원', ways: { duty: 1, make: .5 }, env: { org: 'org', work: 'repeat' }, d: '감독 지시대로 장비와 화면을 맞춰요.' }
    ],
    fineart: [
      { id: 'artist', n: '전업 작가', ways: { self: 1, make: .7 }, env: { org: 'ind', team: 'solo', stab: 'change' }, d: '내 작업을 꾸준히 이어 전시로 알려요.' },
      { id: 'craft', n: '공예품 판매', ways: { sell: 1, make: .6 }, env: { work: 'repeat' }, d: '쓸 수 있는 작품을 만들어 팔아요.' },
      { id: 'class', n: '미술 수업', ways: { teach: 1, make: .4 }, env: { team: 'team' }, d: '그림·공예를 원데이·정기 수업으로 가르쳐요.' },
      { id: 'commission', n: '공공·의뢰 작업', ways: { duty: 1, make: .6 }, env: { work: 'create' }, d: '조건에 맞춰 벽화·조형물을 만들어요.' }
    ],
    curator: [
      { id: 'exhibit', n: '전시 기획', ways: { make: 1, teach: .5 }, env: { work: 'create' }, d: '주제를 정해 작품을 골라 전시를 꾸며요.' },
      { id: 'research', n: '소장품 연구', ways: { teach: 1, duty: .4 }, env: { team: 'solo', stab: 'stable' }, d: '작품을 조사하고 기록·해설을 써요.' },
      { id: 'admin', n: '기관 행정', ways: { duty: 1 }, env: { org: 'org', work: 'repeat' }, d: '지원 사업 서류와 예산을 처리해요.' },
      { id: 'fund', n: '후원·사업 유치', ways: { sell: 1, self: .4 }, env: { stab: 'change' }, d: '후원처와 협력처를 찾아 예산을 모아요.' }
    ],
    translator: [
      { id: 'interp', n: '현장 통역', ways: { self: 1, teach: .5 }, env: { stab: 'change' }, d: '회의·행사에서 즉석으로 말을 옮겨요.' },
      { id: 'trans', n: '문서 번역', ways: { make: 1, duty: .4 }, env: { team: 'solo', work: 'repeat' }, d: '혼자 앉아 글을 정확히 옮겨 써요.' },
      { id: 'literary', n: '출판 번역', ways: { teach: 1, make: .6 }, env: { work: 'create' }, d: '책 한 권을 우리말 글로 다시 살려요.' },
      { id: 'agency', n: '번역 회사 운영', ways: { sell: 1, duty: .4 }, env: { org: 'ind', team: 'team' }, d: '의뢰를 받아 번역가에게 나눠 맡겨요.' }
    ],
    // 무역·유통
    scm: [
      { id: 'plan', n: '수요 계획', ways: { teach: 1, duty: .4 }, env: { team: 'solo' }, d: '얼마나 팔릴지 예측해 재고를 정해요.' },
      { id: 'warehouse', n: '창고 운영', ways: { duty: 1, self: .3 }, env: { org: 'org', work: 'repeat' }, d: '입고·출고가 매일 맞게 돌아가게 해요.' },
      { id: 'carrier', n: '운송 협상', ways: { sell: 1 }, env: { stab: 'change' }, d: '운송사와 단가·일정을 맞춰 계약해요.' },
      { id: 'system', n: '물류 시스템', ways: { make: 1, teach: .4 }, env: { work: 'create' }, d: '동선과 시스템을 새로 짜 효율을 올려요.' }
    ],
    delivery: [
      { id: 'owner', n: '지입·개인 차주', ways: { self: 1, duty: .4 }, env: { org: 'ind', team: 'solo' }, d: '내 차로 정해진 노선을 꾸준히 달려요.' },
      { id: 'route', n: '정기 노선', ways: { duty: 1 }, env: { work: 'repeat', stab: 'stable' }, d: '같은 거래처를 같은 시간에 오가요.' },
      { id: 'biz', n: '운송 사업', ways: { sell: 1, self: .5 }, env: { team: 'team', stab: 'change' }, d: '화주를 잡고 기사를 모아 물량을 굴려요.' }
    ],
    customs: [
      { id: 'clear', n: '통관 실무', ways: { duty: 1 }, env: { work: 'repeat', stab: 'stable' }, d: '수입·수출 신고를 규정대로 처리해요.' },
      { id: 'advise', n: '관세 자문', ways: { teach: 1, duty: .5 }, env: { team: 'solo' }, d: '품목 분류·FTA로 세금을 줄여 줘요.' },
      { id: 'office', n: '사무소 운영', ways: { sell: 1, self: .5 }, env: { org: 'ind' }, d: '무역 회사를 거래처로 모아 늘려요.' }
    ],
    pilot: [
      { id: 'airline', n: '정기 노선', ways: { duty: 1, self: .4 }, env: { org: 'org', work: 'repeat', team: 'team' }, d: '정해진 절차대로 노선을 운항해요.' },
      { id: 'special', n: '특수 운항', ways: { self: 1, duty: .5 }, env: { stab: 'change' }, d: '헬기·화물 등 변수가 많은 운항을 맡아요.' },
      { id: 'instruct', n: '교관·훈련', ways: { teach: 1, duty: .5 }, env: { stab: 'stable' }, d: '훈련생에게 조종과 절차를 가르쳐요.' }
    ],
    farm: [
      { id: 'grow', n: '재배 전문', ways: { make: 1, duty: .4 }, env: { team: 'solo', work: 'repeat' }, d: '작물을 직접 길러 품질을 올려요.' },
      { id: 'smart', n: '스마트팜 운영', ways: { teach: 1, make: .5 }, env: { work: 'create' }, d: '센서와 데이터로 재배 환경을 맞춰요.' },
      { id: 'direct', n: '직거래·가공', ways: { sell: 1, make: .4 }, env: { stab: 'change' }, d: '농산물을 가공·포장해 직접 팔아요.' },
      { id: 'family', n: '가업 승계', ways: { self: 1, duty: .4 }, env: { org: 'ind', stab: 'stable' }, d: '물려받은 땅을 지키며 오래 버텨요.' }
    ],
    // 추가
    doctor: [
      { id: 'clinic', n: '진료 중심', ways: { duty: 1, teach: .5 }, env: { work: 'repeat' }, d: '환자를 보며 진단과 처방을 꾸준히 해요.' },
      { id: 'surgery', n: '수술·시술', ways: { make: 1, self: .4 }, env: { team: 'team' }, d: '손으로 직접 고치는 처치를 맡아요.' },
      { id: 'owner', n: '개원', ways: { sell: 1, self: .7 }, env: { org: 'ind', stab: 'change' }, d: '병원을 차려 환자와 직원을 꾸려요.' },
      { id: 'research', n: '교수·연구', ways: { teach: 1, duty: .3 }, env: { org: 'org', work: 'create' }, d: '연구하고 후배 의사를 가르쳐요.' }
    ],
    lawyer: [
      { id: 'litig', n: '송무·소송', ways: { self: 1, teach: .5 }, env: { stab: 'change' }, d: '법정에서 의뢰인 편에 서서 다퉈요.' },
      { id: 'advise', n: '기업 자문', ways: { teach: 1, duty: .5 }, env: { org: 'org', team: 'team' }, d: '계약·거래 위험을 미리 검토해 줘요.' },
      { id: 'inhouse', n: '사내 변호사', ways: { duty: 1, teach: .4 }, env: { org: 'org', stab: 'stable' }, d: '회사 안에서 법적 문제를 관리해요.' },
      { id: 'office', n: '개업', ways: { sell: 1, self: .6 }, env: { org: 'ind' }, d: '사무소를 열어 사건을 직접 수임해요.' }
    ],
    librarian: [
      { id: 'catalog', n: '자료 정리', ways: { duty: 1 }, env: { team: 'solo', work: 'repeat' }, d: '책과 기록을 분류해 찾기 쉽게 정리해요.' },
      { id: 'program', n: '독서 프로그램', ways: { teach: 1, make: .5 }, env: { team: 'team', work: 'create' }, d: '이용자 대상 강좌·행사를 열어요.' },
      { id: 'archive', n: '기록물 관리', ways: { make: 1, duty: .5 }, env: { org: 'org', stab: 'stable' }, d: '기관 기록을 디지털로 만들어 보존해요.' }
    ],
    editor: [
      { id: 'plan', n: '기획 편집', ways: { make: 1, sell: .5 }, env: { work: 'create' }, d: '어떤 책을 낼지 정하고 저자를 섭외해요.' },
      { id: 'copy', n: '교정·교열', ways: { duty: 1, teach: .4 }, env: { team: 'solo', work: 'repeat' }, d: '원고의 오류를 찾아 바로잡아요.' },
      { id: 'author', n: '저자 관리', ways: { teach: 1, make: .4 }, env: { team: 'team' }, d: '저자와 원고 방향을 함께 다듬어요.' },
      { id: 'indie', n: '1인 출판', ways: { self: 1, sell: .6 }, env: { org: 'ind', stab: 'change' }, d: '내 출판사를 차려 책을 내고 팔아요.' }
    ],
    franchise: [
      { id: 'owner', n: '가맹점주', ways: { duty: 1, sell: .5 }, env: { work: 'repeat', stab: 'stable' }, d: '본사 매뉴얼대로 매장을 꾸려요.' },
      { id: 'multi', n: '다점포 운영', ways: { sell: 1, self: .5 }, env: { team: 'team', stab: 'change' }, d: '매장을 여러 개 늘려 수익을 키워요.' },
      { id: 'sv', n: '본사 슈퍼바이저', ways: { teach: 1, duty: .5 }, env: { org: 'org' }, d: '가맹점을 돌며 운영을 지도해요.' },
      { id: 'brand', n: '브랜드 창업', ways: { self: 1, make: .6 }, env: { org: 'ind', work: 'create' }, d: '내 브랜드를 만들어 가맹을 모아요.' }
    ],
    purchasing: [
      { id: 'nego', n: '구매 협상', ways: { sell: 1, self: .3 }, env: { stab: 'change' }, d: '공급처와 단가를 깎고 조건을 맞춰요.' },
      { id: 'procure', n: '조달·계약', ways: { duty: 1 }, env: { org: 'org', work: 'repeat' }, d: '규정과 절차대로 계약·발주를 처리해요.' },
      { id: 'sourcing', n: '공급처 발굴', ways: { teach: 1, sell: .5 }, env: { team: 'solo' }, d: '시장을 조사해 더 나은 공급처를 찾아요.' }
    ],
    pr: [
      { id: 'media', n: '언론 대응', ways: { sell: 1, self: .4 }, env: { stab: 'change' }, d: '기자를 만나 회사 소식을 알리고 막아요.' },
      { id: 'content', n: '보도·콘텐츠', ways: { make: 1, teach: .4 }, env: { work: 'create' }, d: '보도자료와 홍보 글을 써요.' },
      { id: 'crisis', n: '위기 관리', ways: { duty: 1, self: .5 }, env: { org: 'org', team: 'team' }, d: '사고가 나면 정해진 절차로 수습해요.' },
      { id: 'spokes', n: '대변인', ways: { self: 1, teach: .4 }, env: { team: 'solo' }, d: '회사 얼굴로 나서서 입장을 밝혀요.' }
    ],
    auto: [
      { id: 'repair', n: '정비', ways: { make: 1, duty: .4 }, env: { work: 'repeat' }, d: '고장 원인을 찾아 차를 고쳐요.' },
      { id: 'tune', n: '튜닝·커스텀', ways: { self: 1, make: .7 }, env: { team: 'solo', work: 'create' }, d: '손님 취향대로 차를 바꿔 꾸며요.' },
      { id: 'inspect', n: '검사·진단', ways: { duty: 1, teach: .4 }, env: { org: 'org', stab: 'stable' }, d: '정해진 항목대로 차 상태를 검사해요.' },
      { id: 'shop', n: '정비소 운영', ways: { sell: 1, self: .5 }, env: { org: 'ind', team: 'team' }, d: '정비소를 차려 손님과 기사를 꾸려요.' }
    ]
  };
})(typeof window !== 'undefined' ? window : globalThis);
