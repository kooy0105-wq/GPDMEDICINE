// 금수봉황룡 · GPDMEDICINE V1.00 — CEFR A1~C2 1:1 과외형 생활회화 시나리오 매트릭스 (36블록 언어·사투리 연동)

import type { CefrLevel } from '../engine/mdsSpecs';

export interface ConvTurnSeed {
  id: string;
  tutorRoleKo: string;
  tutorPromptEn: string;
  tutorPromptKo: string;
  hint1KeywordsKo: string;
  hint2FrameEn: string;
  modelReplyEn: string;
  modelReplyKo: string;
  politeOrDialectEn: string;
  coachingKo: string;
}

export interface ConvScenarioSpec {
  id: string;
  level: CefrLevel;
  titleKo: string;
  situationKo: string;
  icon: string;
  turns: ConvTurnSeed[];
  keyTakeaways: Array<{ en: string; ko: string; tagKo: string }>;
}

export const CEFR_CONV_SCENARIOS: ConvScenarioSpec[] = [
  // ── A1 입문 ───────────────────────────────────────────────────────────────
  {
    id: 'conv_a1_cafe',
    level: 'A1',
    titleKo: '카페 주문 · 가격 묻기',
    situationKo: '동네 베이커리 카페에서 따뜻한 빵과 커피를 주문하고 가격을 묻는 생존 회화',
    icon: '☕',
    turns: [
      {
        id: 't1',
        tutorRoleKo: '바리스타',
        tutorPromptEn: 'Good morning! Welcome to our bakery. What would you like to order today?',
        tutorPromptKo: '좋은 아침입니다! 빵집에 오신 것을 환영합니다. 오늘 무엇을 주문하시겠어요?',
        hint1KeywordsKo: '따뜻한 커피 한 잔 / 신선한 빵 / 주세요',
        hint2FrameEn: 'I would like ___ and ___, please.',
        modelReplyEn: 'I would like one warm coffee and fresh bread, please.',
        modelReplyKo: '따뜻한 커피 한 잔과 신선한 빵을 주세요.',
        politeOrDialectEn: 'Could I please have a cup of hot coffee and some warm bread from the oven?',
        coachingKo: '주문할 때는 직설적인 "I want"보다 정중한 "would like / please" 어투를 붙이면 현지에서 훨씬 부드럽게 들립니다.',
      },
      {
        id: 't2',
        tutorRoleKo: '바리스타',
        tutorPromptEn: 'Certainly! Would you like to drink it here or take it to go?',
        tutorPromptKo: '알겠습니다! 여기서 드시겠어요, 아니면 포장해 가시겠어요?',
        hint1KeywordsKo: '여기서 / 마실게요 / 감사합니다',
        hint2FrameEn: 'I will have it ___, thank you.',
        modelReplyEn: 'I will have it here, thank you.',
        modelReplyKo: '여기서 마실게요, 감사합니다.',
        politeOrDialectEn: 'For here, please. Thank you so much!',
        coachingKo: '짧게 "For here / To go"로 답해도 자연스럽고, 뒤에 감사 인사를 붙이면 완성도가 올라갑니다.',
      },
      {
        id: 't3',
        tutorRoleKo: '바리스타',
        tutorPromptEn: 'Here is your warm coffee and fresh bread. Do you need anything else?',
        tutorPromptKo: '주문하신 따뜻한 커피와 신선한 빵입니다. 더 필요한 것이 있으신가요?',
        hint1KeywordsKo: '아니요 / 괜찮아요 / 얼마인가요?',
        hint2FrameEn: 'No, thank you. How much ___?',
        modelReplyEn: 'No, thank you. How much is it in total?',
        modelReplyKo: '아니요, 감사합니다. 모두 얼마인가요?',
        politeOrDialectEn: 'That is everything, thanks! How much do I owe you?',
        coachingKo: '가격을 물을 때 "How much is it?"에 "in total(모두)"을 더하면 합계 금액을 명확히 확인할 수 있습니다.',
      },
    ],
    keyTakeaways: [
      { en: 'I would like one warm coffee and fresh bread, please.', ko: '따뜻한 커피 한 잔과 신선한 빵 주세요.', tagKo: 'A1 주문' },
      { en: 'For here, please.', ko: '여기서 먹고 갈게요.', tagKo: 'A1 매장/포장' },
      { en: 'How much is it in total?', ko: '모두 얼마인가요?', tagKo: 'A1 가격' },
    ],
  },
  {
    id: 'conv_a1_directions',
    level: 'A1',
    titleKo: '자기소개 · 길 묻기',
    situationKo: '처음 방문한 도시에서 짧게 인사하고 지하철역 위치를 묻는 상황',
    icon: '🗺️',
    turns: [
      {
        id: 't1',
        tutorRoleKo: '현지 주민',
        tutorPromptEn: 'Hello! Are you visiting this city for the first time?',
        tutorPromptKo: '안녕하세요! 이 도시는 처음 방문하시는 건가요?',
        hint1KeywordsKo: '네 / 처음 / 저는 여행자입니다',
        hint2FrameEn: 'Yes, hello! My name is ___ and this is my first visit.',
        modelReplyEn: 'Yes, hello! This is my first visit to this city.',
        modelReplyKo: '네, 안녕하세요! 이 도시는 처음 방문했습니다.',
        politeOrDialectEn: 'Hello there! Yes, it is my very first time here, and I love it.',
        coachingKo: '첫 인사 후 간단히 방문 목적을 덧붙이면 대화가 자연스럽게 열립니다.',
      },
      {
        id: 't2',
        tutorRoleKo: '현지 주민',
        tutorPromptEn: 'Welcome! Are you looking for a specific place right now?',
        tutorPromptKo: '환영합니다! 지금 찾고 계신 곳이 있으신가요?',
        hint1KeywordsKo: '실례합니다 / 가장 가까운 지하철역 / 어디',
        hint2FrameEn: 'Excuse me, where is the nearest ___?',
        modelReplyEn: 'Excuse me, where is the nearest subway station?',
        modelReplyKo: '실례합니다, 가장 가까운 지하철역이 어디에 있나요?',
        politeOrDialectEn: 'Could you kindly tell me how to get to the nearest metro station?',
        coachingKo: '길을 물을 때는 문장 맨 앞에 "Excuse me"를 붙여 주의를 환기하는 것이 기본 예절입니다.',
      },
      {
        id: 't3',
        tutorRoleKo: '현지 주민',
        tutorPromptEn: 'Walk straight for two blocks and turn left at the bakery.',
        tutorPromptKo: '두 블록 직진하신 뒤 빵집에서 왼쪽으로 도세요.',
        hint1KeywordsKo: '정말 감사합니다 / 걸어서 몇 분',
        hint2FrameEn: 'Thank you very much! How many minutes ___?',
        modelReplyEn: 'Thank you very much! How many minutes does it take on foot?',
        modelReplyKo: '정말 감사합니다! 걸어서 몇 분 정도 걸리나요?',
        politeOrDialectEn: 'Thanks a lot! Is it about five minutes on foot from here?',
        coachingKo: '안내를 받은 뒤 도보 소요 시간을 되물으면 길 안내를 정확히 이해했는지 확인할 수 있습니다.',
      },
    ],
    keyTakeaways: [
      { en: 'This is my first visit to this city.', ko: '이 도시는 처음 방문했습니다.', tagKo: 'A1 인사' },
      { en: 'Excuse me, where is the nearest subway station?', ko: '실례합니다, 가장 가까운 지하철역이 어디인가요?', tagKo: 'A1 길 묻기' },
      { en: 'How many minutes does it take on foot?', ko: '걸어서 몇 분 걸리나요?', tagKo: 'A1 이동시간' },
    ],
  },

  // ── A2 초급 ───────────────────────────────────────────────────────────────
  {
    id: 'conv_a2_pharmacy',
    level: 'A2',
    titleKo: '병원·약국 증상 설명',
    situationKo: '약국에서 가벼운 감기 증상을 설명하고 복용법을 물어보는 실전 회화',
    icon: '💊',
    turns: [
      {
        id: 't1',
        tutorRoleKo: '약사',
        tutorPromptEn: 'Hello, how can I help you today? What symptoms do you have?',
        tutorPromptKo: '안녕하세요, 어떻게 도와드릴까요? 어떤 증상이 있으신가요?',
        hint1KeywordsKo: '어제부터 / 목이 아프고 / 가벼운 열',
        hint2FrameEn: 'Since yesterday I have had a ___ and a mild ___.',
        modelReplyEn: 'Since yesterday I have had a sore throat and a mild fever.',
        modelReplyKo: '어제부터 목이 아프고 미열이 있습니다.',
        politeOrDialectEn: 'My throat has been aching since yesterday evening, and I feel a slight fever.',
        coachingKo: '증상 시작 시점("어제부터")과 증상 2가지를 함께 말하면 약사가 정확한 약을 추천할 수 있습니다.',
      },
      {
        id: 't2',
        tutorRoleKo: '약사',
        tutorPromptEn: 'I recommend this warm tea and these tablets. Do you have any drug allergies?',
        tutorPromptKo: '이 따뜻한 차와 알약을 권해 드립니다. 약물 알레르기가 있으신가요?',
        hint1KeywordsKo: '아니요 / 알레르기 없음 / 하루에 몇 번',
        hint2FrameEn: 'No allergies. How many times a day should I ___?',
        modelReplyEn: 'No, I have no allergies. How many times a day should I take this medicine?',
        modelReplyKo: '아니요, 알레르기는 없습니다. 이 약은 하루에 몇 번 먹어야 하나요?',
        politeOrDialectEn: 'I am not allergic to anything. Should I take this after meals twice a day?',
        coachingKo: '복용 횟수("How many times a day")와 식후 여부를 묻는 표현은 여행 필수 문장입니다.',
      },
      {
        id: 't3',
        tutorRoleKo: '약사',
        tutorPromptEn: 'Take one tablet after breakfast and dinner with plenty of water.',
        tutorPromptKo: '아침과 저녁 식사 후에 물과 함께 한 알씩 드세요.',
        hint1KeywordsKo: '잘 알겠습니다 / 친절한 설명 감사',
        hint2FrameEn: 'I understand clearly. Thank you for ___.',
        modelReplyEn: 'I understand clearly. Thank you for your kind explanation.',
        modelReplyKo: '잘 알겠습니다. 친절하게 설명해 주셔서 감사합니다.',
        politeOrDialectEn: 'Got it, after breakfast and dinner with water. Thanks so much for your help!',
        coachingKo: '복용 지시를 짧게 되뇌며 확인하면 실수를 줄이고 자연스러운 원어민 호흡이 살아납니다.',
      },
    ],
    keyTakeaways: [
      { en: 'Since yesterday I have had a sore throat and a mild fever.', ko: '어제부터 목이 아프고 미열이 있습니다.', tagKo: 'A2 증상' },
      { en: 'How many times a day should I take this medicine?', ko: '이 약은 하루에 몇 번 먹어야 하나요?', tagKo: 'A2 복용법' },
      { en: 'Thank you for your kind explanation.', ko: '친절한 설명 감사합니다.', tagKo: 'A2 감사' },
    ],
  },

  // ── B1 중급 ───────────────────────────────────────────────────────────────
  {
    id: 'conv_b1_claim',
    level: 'B1',
    titleKo: '호텔·배송 클레임 해결',
    situationKo: '호텔 체크인 후 객실 난방 문제를 정중하면서도 단호하게 해결 요청하는 대화',
    icon: '🏨',
    turns: [
      {
        id: 't1',
        tutorRoleKo: '프런트 매니저',
        tutorPromptEn: 'Good evening, front desk speaking. How may I assist you with your stay?',
        tutorPromptKo: '안녕하세요, 프런트 데스크입니다. 투숙 중 어떤 도움이 필요하신가요?',
        hint1KeywordsKo: '죄송하지만 / 객실 난방 / 작동하지 않음 / 매우 추움',
        hint2FrameEn: 'Excuse me, the heating in my room is not ___, so it is quite cold.',
        modelReplyEn: 'Excuse me, the heating in my room is not working properly, and it is quite cold.',
        modelReplyKo: '죄송하지만 제 방 난방이 제대로 작동하지 않아서 꽤 춥습니다.',
        politeOrDialectEn: 'I am sorry to bother you, but there seems to be an issue with the radiator in my room.',
        coachingKo: '클레임 제기 시 먼저 부드럽게 운을 떼고 현상을 구체적으로 묘사하면 해결 속도가 빨라집니다.',
      },
      {
        id: 't2',
        tutorRoleKo: '프런트 매니저',
        tutorPromptEn: 'I sincerely apologize for the inconvenience. Would you prefer a technician or a room change?',
        tutorPromptKo: '불편을 드려 대단히 죄송합니다. 기사님을 보내드릴까요, 아니면 방을 바꿔드릴까요?',
        hint1KeywordsKo: '가능하다면 / 다른 조용한 방 / 옮기고 싶음',
        hint2FrameEn: 'If possible, I would prefer to ___ to another quiet room.',
        modelReplyEn: 'If possible, I would prefer to move to another quiet room tonight.',
        modelReplyKo: '가능하다면 오늘 밤 다른 조용한 방으로 옮기고 싶습니다.',
        politeOrDialectEn: 'Since it is already late, changing to a warmer room would be much appreciated.',
        coachingKo: '"If possible, I would prefer to..." 패턴은 정중하면서도 원하는 해결책을 분명히 전달하는 B1 핵심 표현입니다.',
      },
      {
        id: 't3',
        tutorRoleKo: '프런트 매니저',
        tutorPromptEn: 'We have prepared a warm room on the fourth floor. I will bring the new key right away.',
        tutorPromptKo: '4층에 따뜻한 방을 준비했습니다. 새 열쇠를 곧바로 가져다드리겠습니다.',
        hint1KeywordsKo: '빠른 조치 감사 / 로비에서 기다릴게요',
        hint2FrameEn: 'Thank you for handling this so quickly. I will ___.',
        modelReplyEn: 'Thank you for handling this so quickly. I appreciate your prompt help.',
        modelReplyKo: '이렇게 신속하게 처리해 주셔서 감사합니다. 빠른 도움에 감사드립니다.',
        politeOrDialectEn: 'That is really helpful of you—thank you for sorting it out right away!',
        coachingKo: '문제가 해결되면 신속한 대응에 감사를 표하며 대화를 기분 좋게 마무리하세요.',
      },
    ],
    keyTakeaways: [
      { en: 'The heating in my room is not working properly.', ko: '제 방 난방이 제대로 작동하지 않습니다.', tagKo: 'B1 문제 제기' },
      { en: 'If possible, I would prefer to move to another quiet room.', ko: '가능하다면 다른 조용한 방으로 옮기고 싶습니다.', tagKo: 'B1 대안 요청' },
      { en: 'Thank you for handling this so quickly.', ko: '신속하게 처리해 주셔서 감사합니다.', tagKo: 'B1 마무리' },
    ],
  },

  // ── B2 중상급 ─────────────────────────────────────────────────────────────
  {
    id: 'conv_b2_meeting',
    level: 'B2',
    titleKo: '업무 회의 의견 조율 · 문화 토론',
    situationKo: '다국적 팀 회의에서 일정 리스크를 짚고 합리적인 절충안을 제안하는 회화',
    icon: '💼',
    turns: [
      {
        id: 't1',
        tutorRoleKo: '프로젝트 리드',
        tutorPromptEn: 'We are considering moving the launch date forward by two weeks. What is your take on this?',
        tutorPromptKo: '출시일을 2주 앞당기는 방안을 검토 중입니다. 이에 대한 의견은 어떠신가요?',
        hint1KeywordsKo: '취지는 이해하지만 / 품질 검증 / 시간이 더 필요',
        hint2FrameEn: 'I understand the urgency, however we need more time to ___.',
        modelReplyEn: 'I understand the urgency, however we need enough time to verify quality without rushing.',
        modelReplyKo: '시급함은 이해하지만, 서두르지 않고 품질을 검증할 충분한 시간이 필요합니다.',
        politeOrDialectEn: 'While I completely see why we want to launch earlier, cutting testing short could create avoidable risks.',
        coachingKo: '회의에서 반론을 펼칠 때는 상대 의도를 먼저 인정("I understand...")한 뒤 리스크를 제시해야 설득력이 높아집니다.',
      },
      {
        id: 't2',
        tutorRoleKo: '프로젝트 리드',
        tutorPromptEn: 'Fair point. What compromise would allow us to meet both the schedule and quality bar?',
        tutorPromptKo: '타당한 지적입니다. 일정과 품질 기준을 모두 충족할 절충안이 있을까요?',
        hint1KeywordsKo: '핵심 기능 먼저 / 단계적 출시 / 제안합니다',
        hint2FrameEn: 'What if we release the core features first and ___ in the next update?',
        modelReplyEn: 'What if we release the core features first and deliver the secondary modules one week later?',
        modelReplyKo: '핵심 기능을 먼저 출시하고 부가 모듈은 일주일 뒤에 배포하는 것은 어떨까요?',
        politeOrDialectEn: 'A phased rollout—shipping core features on time and polishing extras the following week—would balance both goals.',
        coachingKo: '"What if we..." 구문은 강요하지 않으면서도 주도적으로 절충안을 테이블에 올리는 B2 필수 화법입니다.',
      },
      {
        id: 't3',
        tutorRoleKo: '프로젝트 리드',
        tutorPromptEn: 'That phased plan makes a lot of sense. Could you summarize the key milestones by tomorrow?',
        tutorPromptKo: '단계적 출시 계획이 매우 합리적이네요. 내일까지 핵심 마일스톤을 정리해 주실 수 있을까요?',
        hint1KeywordsKo: '물론입니다 / 내일 오전까지 / 공유하겠습니다',
        hint2FrameEn: 'Certainly. I will share the detailed milestone sheet by ___.',
        modelReplyEn: 'Certainly. I will share the detailed milestone plan with the team by tomorrow morning.',
        modelReplyKo: '물론입니다. 내일 오전까지 상세 마일스톤 계획을 팀에 공유하겠습니다.',
        politeOrDialectEn: 'Count on it—I will circulate a concise milestone roadmap first thing tomorrow morning.',
        coachingKo: '마감 시점과 공유 대상을 명확히 못 박아 답하면 신뢰감 있는 업무 마무리가 됩니다.',
      },
    ],
    keyTakeaways: [
      { en: 'I understand the urgency, however we need enough time to verify quality.', ko: '시급함은 이해하지만 품질 검증 시간이 필요합니다.', tagKo: 'B2 의견 조율' },
      { en: 'What if we release the core features first?', ko: '핵심 기능을 먼저 출시하는 것은 어떨까요?', tagKo: 'B2 절충 제안' },
      { en: 'I will share the detailed milestone plan by tomorrow morning.', ko: '내일 오전까지 상세 일정을 공유하겠습니다.', tagKo: 'B2 액션 약속' },
    ],
  },

  // ── C1 고급 ───────────────────────────────────────────────────────────────
  {
    id: 'conv_c1_dialect_shift',
    level: 'C1',
    titleKo: '완곡한 협상 · 지역 사투리/구어체 전환',
    situationKo: '표준 격식체와 지역 사투리(상트페테르부르크·구랄·바이에른·리오플라텐세 등) 화법을 유연하게 전환하는 고급 회화',
    icon: '🎭',
    turns: [
      {
        id: 't1',
        tutorRoleKo: '현지 문화 파트너',
        tutorPromptEn: 'We could sign the exclusive distribution contract today if you accept the current terms.',
        tutorPromptKo: '현재 조건을 수락하시면 오늘 바로 독점 배급 계약을 체결할 수 있습니다.',
        hint1KeywordsKo: '제안 감사 / 독점 조항 / 재검토 여지',
        hint2FrameEn: 'We truly value your proposal; nonetheless, we would like to revisit ___.',
        modelReplyEn: 'We truly value your proposal; nonetheless, we would like to revisit the exclusivity clause before signing.',
        modelReplyKo: '제안에 깊이 감사드리나, 서명 전에 독점 조항에 대해서는 다시 논의하고 싶습니다.',
        politeOrDialectEn: 'As attractive as the offer is, committing to full exclusivity right away is something we must weigh carefully.',
        coachingKo: 'C1 협상에서는 직설적 거절("No") 대신 "revisit(재검토하다)"와 완곡 접속부사("nonetheless")로 여지를 남깁니다.',
      },
      {
        id: 't2',
        tutorRoleKo: '현지 문화 파트너',
        tutorPromptEn: 'Now that business is settled, how do locals here actually speak in everyday neighborhoods?',
        tutorPromptKo: '업무 얘기는 정리되었으니, 이 동네 현지인들은 평소 일상에서 어떤 말투로 이야기하나요?',
        hint1KeywordsKo: '동네 빵집 / 따뜻한 빵 / 현지 사투리 표현',
        hint2FrameEn: 'In the neighborhood bakery, people warmly praise the fresh bread and doughnuts using local words.',
        modelReplyEn: 'Right now the warm bread and doughnuts in this neighborhood bakery are unbelievably delicious!',
        modelReplyKo: '지금 바로 이 동네 빵집의 따뜻한 빵과 도넛은 정말 믿을 수 없을 만큼 맛있습니다!',
        politeOrDialectEn: 'Around here, locals drop stiff textbook phrases and greet each other warmly over fresh pastries.',
        coachingKo: '이 문장이 현재 선택한 49블록 사투리 엔진(G09 상트 булка/пышки, G06 구랄 chlyb, N43 포모르, N49 리투아니아어 등)으로 어떻게 변하는지 귀로 비교해 보세요!',
      },
      {
        id: 't3',
        tutorRoleKo: '현지 문화 파트너',
        tutorPromptEn: 'Hearing the local cadence makes all the difference! Shall we continue over tea?',
        tutorPromptKo: '현지 억양을 들으니 분위기가 완전히 다르네요! 차 한잔하며 대화를 이어갈까요?',
        hint1KeywordsKo: '기꺼이 / 좋은 생각 / 더 배우고 싶음',
        hint2FrameEn: 'I would love nothing more—nothing beats ___ over a warm cup of tea.',
        modelReplyEn: 'I would love nothing more—nothing beats trading regional expressions over a warm cup of tea.',
        modelReplyKo: '더없이 좋습니다. 따뜻한 차 한 잔을 두고 지역 표현을 나누는 것만큼 즐거운 일도 없지요.',
        politeOrDialectEn: 'By all means! Sharing local stories over tea is the finest way to wrap up the afternoon.',
        coachingKo: '관용 표현("nothing beats...", "By all means")을 자연스럽게 얹으면 C1다운 여유로운 화법이 완성됩니다.',
      },
    ],
    keyTakeaways: [
      { en: 'We truly value your proposal; nonetheless, we would like to revisit the clause.', ko: '제안은 감사하나 조항을 재검토하고 싶습니다.', tagKo: 'C1 완곡 협상' },
      { en: 'Right now the warm bread and doughnuts in this bakery are really delicious!', ko: '지금 바로 이 빵집의 따뜻한 빵과 도넛은 정말 맛있습니다!', tagKo: 'C1 방언 전환' },
      { en: 'Nothing beats trading regional expressions over a warm cup of tea.', ko: '따뜻한 차를 마시며 지역 표현을 나누는 것만큼 좋은 일은 없죠.', tagKo: 'C1 관용구' },
    ],
  },

  // ── C2 최고급 ─────────────────────────────────────────────────────────────
  {
    id: 'conv_c2_literature',
    level: 'C2',
    titleKo: '즉흥 심층 토론 · 시대별 어조 자유 전환',
    situationKo: '고전 문학과 현대 언어의 변화, 반어와 함축적 어조를 원어민 수준으로 주고받는 마스터 토론',
    icon: '🏛️',
    turns: [
      {
        id: 't1',
        tutorRoleKo: '문학 평론가',
        tutorPromptEn: 'Some argue that classic orthography and regional dialects are relics best left in museums. Do you agree?',
        tutorPromptKo: '일각에서는 고전 정서법과 지역 방언은 박물관에나 남겨둘 유물이라고 주장합니다. 동의하시나요?',
        hint1KeywordsKo: '겉보기엔 효율적 / 살아있는 기억 / 잃어버림',
        hint2FrameEn: 'Appealing as uniformity may sound, erasing regional cadence strips language of ___.',
        modelReplyEn: 'Appealing as uniformity may sound, erasing regional cadence strips language of its living memory and emotional texture.',
        modelReplyKo: '획일화가 겉보기에 효율적으로 들릴지 몰라도, 지역 억양을 지우는 것은 언어에서 살아있는 기억과 정서의 결을 앗아가는 일입니다.',
        politeOrDialectEn: 'Far from being mere museum relics, dialects preserve centuries of lived history within a single inflection.',
        coachingKo: 'C2 토론에서는 양보 도치("Appealing as ... may sound")와 은유적 어휘("emotional texture", "living memory")로 깊이를 더합니다.',
      },
      {
        id: 't2',
        tutorRoleKo: '문학 평론가',
        tutorPromptEn: 'Well put! Yet how do you reconcile archaic literary nuance with the brisk rhythm of modern speech?',
        tutorPromptKo: '훌륭한 통찰입니다! 그렇다면 고전 문학의 뉘앙스와 현대 구어의 빠른 리듬은 어떻게 조화시킬 수 있을까요?',
        hint1KeywordsKo: '대립이 아니라 / 악보의 음역 / 상황에 맞게 선택',
        hint2FrameEn: 'Rather than treating them as rivals, a fluent speaker moves across eras like ___.',
        modelReplyEn: 'Rather than treating them as rivals, a fluent speaker moves across eras and registers like a musician shifting octaves.',
        modelReplyKo: '둘을 대립항으로 보기보다, 유창한 화자는 음악가가 음역을 넘나들듯 시대와 어조를 자유로이 오갑니다.',
        politeOrDialectEn: 'When you master both classical gravity and modern brevity, every context gains its exact voice.',
        coachingKo: '비유("like a musician shifting octaves")를 자연스럽게 녹여 내면 즉흥 심층 토론에서 설득력이 극대화됩니다.',
      },
      {
        id: 't3',
        tutorRoleKo: '문학 평론가',
        tutorPromptEn: 'A splendid metaphor. In one closing sentence, what does reading a foreign classic aloud mean to you?',
        tutorPromptKo: '멋진 비유군요. 마지막 한 문장으로, 외국어 고전을 소리 내어 읽는다는 것은 당신에게 어떤 의미인가요?',
        hint1KeywordsKo: '활자 너머 / 저자의 호흡 / 오늘날 되살림',
        hint2FrameEn: 'Reading aloud turns silent ink back into ___.',
        modelReplyEn: 'Reading aloud turns silent ink back into human breath, letting distant centuries speak vividly in the present.',
        modelReplyKo: '소리 내어 읽는 일은 침묵하던 활자를 다시 인간의 숨결로 되돌려, 먼 세기의 목소리를 오늘날 생생히 울리게 합니다.',
        politeOrDialectEn: 'In the quiet morning, truth and memory awaken anew whenever we lend our voice to timeless words.',
        coachingKo: '간결하면서도 대칭적인 은유로 토론을 닫으면 C2 최고급 화자의 여운이 남습니다.',
      },
    ],
    keyTakeaways: [
      { en: 'Erasing regional cadence strips language of its living memory.', ko: '지역 억양을 지우는 것은 언어에서 살아있는 기억을 앗아갑니다.', tagKo: 'C2 심층 논지' },
      { en: 'A fluent speaker moves across registers like a musician shifting octaves.', ko: '유창한 화자는 음악가가 음역을 넘나들듯 어조를 오갑니다.', tagKo: 'C2 비유 화법' },
      { en: 'Reading aloud turns silent ink back into human breath.', ko: '낭독은 침묵하던 활자를 다시 인간의 숨결로 되돌립니다.', tagKo: 'C2 문학적 결말' },
    ],
  },
];
