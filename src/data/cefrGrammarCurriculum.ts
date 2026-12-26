// 금수봉황룡 · GPDMEDICINE V1.00 — CEFR A1~C2 1:1 과외형 문법 커리큘럼 & 단어 단위 Diff 교정 엔진
// - 36개 블록(G01~G36) 전 언어·사투리에 자동 연동 (기준언어 번역 + 사투리/고전 P2G 컴파일러 통과)

import type { CefrLevel } from '../engine/mdsSpecs';

export interface CefrLevelMeta {
  level: CefrLevel;
  labelKo: string;
  taglineKo: string;
  pastelHex: string;
}

export const CEFR_LEVELS: CefrLevelMeta[] = [
  { level: 'A1', labelKo: 'A1 입문', taglineKo: '기초 어순·인칭·필수 동사·초단문 생존 표현', pastelHex: '#C7F2E3' },
  { level: 'A2', labelKo: 'A2 초급', taglineKo: '시제(과거/미래)·격/전치사 기초·일상 루틴 묘사', pastelHex: '#D6E6F2' },
  { level: 'B1', labelKo: 'B1 중급', taglineKo: '복문/접속사·상(완료/불완료)·조건문·의견 제시', pastelHex: '#FFF0C2' },
  { level: 'B2', labelKo: 'B2 중상급', taglineKo: '피동/분사/부동사·가정법·추상 주제 토론·뉘앙스 비교', pastelHex: '#FFE4C4' },
  { level: 'C1', labelKo: 'C1 고급', taglineKo: '문어체·관용구·화용론적 완곡 표현·지역 방언 화법 전환', pastelHex: '#F9D5E5' },
  { level: 'C2', labelKo: 'C2 최고급', taglineKo: '고어/문학적 구문·미묘한 어조·방언/시대별 스타일 완벽 구사', pastelHex: '#DFD3FF' },
];

export interface GrammarExampleSeed {
  id: string;
  ko: string;
  enPivot: string;
  focusKo: string;
}

export interface GrammarDrillSeed {
  id: string;
  kind: 'word_order' | 'blank_fill' | 'inflection';
  promptKo: string;
  enTarget: string;
  grammarPointKo: string;
  hintKo: string;
}

export interface GrammarWritingSeed {
  promptKo: string;
  enModel: string;
  enAlternative: string;
  checkpointKeywordsKo: string;
  coachingKo: string;
}

export interface GrammarCurriculumNode {
  id: string;
  langGroup: string;
  level: CefrLevel;
  unitNo: number;
  titleKo: string;
  ruleSummaryKo: string;
  patternFormula: string;
  tutorBriefingKo: string;
  examples: GrammarExampleSeed[];
  drills: GrammarDrillSeed[];
  writing: GrammarWritingSeed;
  masteryScore: number;
}

export const CEFR_GRAMMAR_CURRICULUM: GrammarCurriculumNode[] = [
  // ── A1 입문 ───────────────────────────────────────────────────────────────
  {
    id: 'g_a1_u1',
    langGroup: 'universal_36',
    level: 'A1',
    unitNo: 1,
    titleKo: '기본 어순과 현재형 인칭 동사',
    ruleSummaryKo: '주어(S) + 현재 동사(V) + 목적어/보어(O)의 기본 어순을 익히고, 1인칭·2인칭 현재 어미를 정확히 일치시킵니다.',
    patternFormula: '[주어 (나/너)] + [현재형 동사 (인칭 일치)] + [핵심 목적어]',
    tutorBriefingKo: '첫 수업에서는 가장 자주 쓰는 "원하다 / 마시다 / 먹다" 현재형 문장을 주어와 짝지어 입에 붙여 봅시다. 어순만 흔들리지 않으면 어떤 언어든 50%는 이미 통과입니다!',
    examples: [
      { id: 'e1', ko: '나는 매일 아침 따뜻한 커피를 마십니다.', enPivot: 'I drink warm coffee every morning.', focusKo: '1인칭 현재 동사 + 목적어' },
      { id: 'e2', ko: '나는 이 빵집의 신선한 빵을 좋아합니다.', enPivot: 'I like fresh bread from this bakery.', focusKo: '소속 전치사 + 명사구' },
      { id: 'e3', ko: '당신은 지금 따뜻한 차를 원하십니까?', enPivot: 'Do you want warm tea right now?', focusKo: '2인칭 의문문 어순' },
    ],
    drills: [
      {
        id: 'd1',
        kind: 'word_order',
        promptKo: '어절을 올바른 순서로 조립하거나 직접 입력해 보세요: "나는 따뜻한 빵을 원합니다."',
        enTarget: 'I want warm bread.',
        grammarPointKo: '1인칭 주어 + 현재 동사 + 형용사 + 명사',
        hintKo: '주어 → 원하다 → 따뜻한 → 빵 순서로 배열하세요.',
      },
      {
        id: 'd2',
        kind: 'blank_fill',
        promptKo: '빈칸에 알맞은 동사/표현을 채워 문장을 완성하세요: "나는 매일 물을 마십니다."',
        enTarget: 'I drink water every day.',
        grammarPointKo: '습관을 나타내는 현재시제 + 시간 부사',
        hintKo: '"마시다"의 1인칭 현재형과 "매일" 표현을 확인하세요.',
      },
      {
        id: 'd3',
        kind: 'inflection',
        promptKo: '의문문 형태로 정확히 작성하세요: "당신은 커피를 좋아합니까?"',
        enTarget: 'Do you like coffee?',
        grammarPointKo: '2인칭 현재 의문문 구조',
        hintKo: '문장 끝에 물음표(?)를 붙이고 2인칭 동사 형태를 맞추세요.',
      },
    ],
    writing: {
      promptKo: '나는 오늘 아침에 따뜻한 빵과 커피를 원합니다.',
      enModel: 'This morning I want warm bread and coffee.',
      enAlternative: 'I would like warm bread and coffee this morning.',
      checkpointKeywordsKo: '1인칭 현재 동사 + 접속사(and) + 명사 2개 나열',
      coachingKo: '목적어가 2개(빵과 커피)일 때는 등위접속사로 연결하고, 시간 표현(오늘 아침에)은 문장 맨 앞이나 맨 뒤에 안정적으로 배치하세요.',
    },
    masteryScore: 0,
  },
  {
    id: 'g_a1_u2',
    langGroup: 'universal_36',
    level: 'A1',
    unitNo: 2,
    titleKo: '위치 전치사와 존재 구문 ("~에 ~가 있다")',
    ruleSummaryKo: '장소를 나타내는 전치사(in / at / near)와 존재 표현을 결합하여 길 묻기와 사물 위치를 말합니다.',
    patternFormula: '[존재 동사] + [대상 명사] + [위치 전치사 + 장소(전치격/여격)]',
    tutorBriefingKo: '여행과 독서에서 가장 많이 나오는 구문이 바로 "어디에 무엇이 있다"입니다. 러시아어·폴란드어·독일어·핀란드어는 장소 앞에서 명사 어미(격)가 변하는 점에 주목하세요!',
    examples: [
      { id: 'e1', ko: '역 근처에 작은 약국이 있습니다.', enPivot: 'There is a small pharmacy near the station.', focusKo: '존재 구문 + 근처(near)' },
      { id: 'e2', ko: '빵집은 이 거리 모퉁이에 있습니다.', enPivot: 'The bakery is on the corner of this street.', focusKo: '장소 지정 + 전치사구' },
      { id: 'e3', ko: '가장 가까운 버스 정류장은 어디에 있습니까?', enPivot: 'Where is the nearest bus stop?', focusKo: '장소 의문사(Where)' },
    ],
    drills: [
      {
        id: 'd1',
        kind: 'word_order',
        promptKo: '문장을 완성하세요: "약국은 어디에 있습니까?"',
        enTarget: 'Where is the pharmacy?',
        grammarPointKo: '위치 의문사 + 계사(be) + 명사',
        hintKo: '의문사를 문장 맨 앞에 배치하세요.',
      },
      {
        id: 'd2',
        kind: 'blank_fill',
        promptKo: '위치 표현을 완성하세요: "여기에 따뜻한 빵이 있습니다."',
        enTarget: 'There is warm bread here.',
        grammarPointKo: '존재 구문 + 부사(여기)',
        hintKo: '장소 부사와 존재 동사를 결합하세요.',
      },
      {
        id: 'd3',
        kind: 'inflection',
        promptKo: '전치사구를 넣어 완성하세요: "그 카페는 공원 안에 있습니다."',
        enTarget: 'The cafe is in the park.',
        grammarPointKo: '내부 위치 전치사 + 장소 명사 격변화',
        hintKo: '"~안에"에 해당하는 전치사와 장소 명사를 연결하세요.',
      },
    ],
    writing: {
      promptKo: '이 거리 끝에 아주 좋은 빵집이 있습니다.',
      enModel: 'There is a very good bakery at the end of this street.',
      enAlternative: 'At the end of this street, you can find a great bakery.',
      checkpointKeywordsKo: '존재 표현 + 형용사 수식(아주 좋은) + 위치 전치사구',
      coachingKo: '장소 표현을 문장 앞에 두면 회화에서 훨씬 자연스럽게 시선을 유도할 수 있습니다.',
    },
    masteryScore: 0,
  },

  // ── A2 초급 ───────────────────────────────────────────────────────────────
  {
    id: 'g_a2_u1',
    langGroup: 'universal_36',
    level: 'A2',
    unitNo: 1,
    titleKo: '과거시제와 미래시제로 일상 루틴 말하기',
    ruleSummaryKo: '어제 한 일(과거)과 내일 할 일(미래)을 시간 부사와 시제 변화로 명확히 구분해 서술합니다.',
    patternFormula: '[시간 부사(어제/내일)] + [주어] + [과거/미래 동사] + [목적어/장소]',
    tutorBriefingKo: 'A2 단계의 핵심은 "지금"을 벗어나 어제와 내일을 자유롭게 오가는 것입니다. 시제가 바뀔 때 동사의 어간이나 조동사가 어떻게 달라지는지 예문 3개로 바로 체감해 봅시다.',
    examples: [
      { id: 'e1', ko: '어제 저녁에 나는 친구와 함께 저녁을 먹었습니다.', enPivot: 'Yesterday evening I had dinner with my friend.', focusKo: '과거시제 + 동반 전치사(with)' },
      { id: 'e2', ko: '내일 아침에 나는 약국에서 약을 받을 것입니다.', enPivot: 'Tomorrow morning I will pick up medicine at the pharmacy.', focusKo: '미래시제 조동사 + 장소' },
      { id: 'e3', ko: '지난 주말에 우리는 기차를 타고 산에 갔습니다.', enPivot: 'Last weekend we went to the mountains by train.', focusKo: '이동 동사 과거 + 수단(by)' },
    ],
    drills: [
      {
        id: 'd1',
        kind: 'word_order',
        promptKo: '과거 문장을 구성하세요: "어제 나는 책을 읽었습니다."',
        enTarget: 'Yesterday I read a book.',
        grammarPointKo: '과거 시간 부사 + 과거 동사',
        hintKo: '어제(시간) + 나 + 읽었다 + 책 순서로 정리하세요.',
      },
      {
        id: 'd2',
        kind: 'blank_fill',
        promptKo: '미래 표현을 완성하세요: "내일 우리는 일찍 출발할 것입니다."',
        enTarget: 'Tomorrow we will leave early.',
        grammarPointKo: '미래 조동사/어미 + 양태 부사(일찍)',
        hintKo: '미래형 동사 구조와 "일찍" 부사를 확인하세요.',
      },
      {
        id: 'd3',
        kind: 'inflection',
        promptKo: '과거 의문문으로 작성하세요: "어제 비가 내렸습니까?"',
        enTarget: 'Did it rain yesterday?',
        grammarPointKo: '날씨 비인칭 구문 + 과거 의문문',
        hintKo: '날씨 표현의 과거형에 주의하세요.',
      },
    ],
    writing: {
      promptKo: '어제는 비가 왔지만 내일은 날씨가 맑을 것입니다.',
      enModel: 'It rained yesterday, but tomorrow the weather will be clear.',
      enAlternative: 'Although it rained yesterday, it will be sunny tomorrow.',
      checkpointKeywordsKo: '과거시제 + 역접 접속사(but) + 미래시제',
      coachingKo: '한 문장 안에서 과거와 미래를 대조할 때는 역접 접속사 앞뒤로 시제 표지를 또렷하게 세워 주세요.',
    },
    masteryScore: 0,
  },

  // ── B1 중급 ───────────────────────────────────────────────────────────────
  {
    id: 'g_b1_u1',
    langGroup: 'universal_36',
    level: 'B1',
    unitNo: 1,
    titleKo: '복문 접속사(원인·양보·조건)와 의견 제시',
    ruleSummaryKo: '"~이기 때문에(because)", "비록 ~하지만(although)", "만약 ~한다면(if)"을 사용해 논리적인 복문을 구성합니다.',
    patternFormula: '[종속접속사 + 종속절 (조건/원인/양보)] , [주절 (결론/의견)]',
    tutorBriefingKo: 'B1 중급부터는 단문 나열을 졸업하고 "왜냐하면 / 만약 ~라면"으로 생각을 연결합니다. 독일어처럼 종속절에서 동사가 맨 뒤로 이동하는 언어는 어순 변화를 꼭 확인하세요!',
    examples: [
      { id: 'e1', ko: '비가 내리고 있기 때문에 우리는 실내 카페에 머물렀습니다.', enPivot: 'Because it was raining, we stayed in an indoor cafe.', focusKo: '원인 종속절 + 주절' },
      { id: 'e2', ko: '만약 내일 시간이 있다면 함께 박물관에 갑시다.', enPivot: 'If you have time tomorrow, let us visit the museum together.', focusKo: '조건절(if) + 권유 주절' },
      { id: 'e3', ko: '발음이 조금 어렵지만 매일 따라 읽으면 금세 익숙해집니다.', enPivot: 'Although pronunciation is a bit difficult, you get used to it quickly if you read aloud daily.', focusKo: '양보절(although) + 일반 사실' },
    ],
    drills: [
      {
        id: 'd1',
        kind: 'word_order',
        promptKo: '조건문을 완성하세요: "만약 날씨가 좋으면 우리는 걸을 것입니다."',
        enTarget: 'If the weather is good, we will walk.',
        grammarPointKo: '조건절 현재형 + 주절 미래형',
        hintKo: '조건절(if)을 먼저 두고 쉼표 뒤에 주절을 연결하세요.',
      },
      {
        id: 'd2',
        kind: 'blank_fill',
        promptKo: '원인 접속사로 연결하세요: "빵이 신선해서 정말 맛있습니다."',
        enTarget: 'The bread is really delicious because it is fresh.',
        grammarPointKo: '주절 + 원인 접속사(because) + 종속절',
        hintKo: '결과를 앞에, 이유를 접속사 뒤에 배치하세요.',
      },
      {
        id: 'd3',
        kind: 'inflection',
        promptKo: '의견 제시 문장을 작성하세요: "나는 매일 독서하는 것이 중요하다고 생각합니다."',
        enTarget: 'I think that reading every day is important.',
        grammarPointKo: '의견 동사 + 명사절 접속사(that)',
        hintKo: '주절 "나는 ~라고 생각한다" 뒤에 명사절을 이어 주세요.',
      },
    ],
    writing: {
      promptKo: '비록 바쁘지만 나는 매일 밤 원서를 열 줄씩 읽습니다.',
      enModel: 'Although I am busy, I read ten lines of an original book every night.',
      enAlternative: 'Even though I am busy, I make sure to read ten lines every night.',
      checkpointKeywordsKo: '양보 접속사 + 현재 습관 + 수량 표현(10줄)',
      coachingKo: '양보절(비록 ~지만) 뒤에는 습관적 현재형을 쓰면 의지가 선명하게 전달됩니다.',
    },
    masteryScore: 0,
  },

  // ── B2 중상급 ─────────────────────────────────────────────────────────────
  {
    id: 'g_b2_u1',
    langGroup: 'universal_36',
    level: 'B2',
    unitNo: 1,
    titleKo: '가정법·피동태·분사구문으로 정교한 뉘앙스 표현',
    ruleSummaryKo: '현재 사실과 반대되는 가정법과 행위의 대상을 부각하는 피동/분사 구문을 익혀 토론과 기사 독해에 활용합니다.',
    patternFormula: '[가정 조건절 (과거/접속법)] , [주절 (조동사 would / бы / würde + 동사)]',
    tutorBriefingKo: 'B2 중상급에서는 "만약 ~였다면 ~했을 텐데" 같은 가정법과, 문어·뉴스에 필수적인 피동·분사 구문을 다룹니다. 공손한 제안에도 가정법이 핵심 무기입니다!',
    examples: [
      { id: 'e1', ko: '내가 현지 사투리를 안다면 지역 주민들과 더 깊게 대화할 수 있을 텐데요.', enPivot: 'If I knew the local dialect, I could talk more deeply with the locals.', focusKo: '현재 사실 반대 가정법' },
      { id: 'e2', ko: '이 고전 소설은 백 년 전에 상트페테르부르크에서 쓰였습니다.', enPivot: 'This classic novel was written in Saint Petersburg a hundred years ago.', focusKo: '과거 피동태(was written)' },
      { id: 'e3', ko: '강가를 천천히 걸으면서 그는 오래된 기억을 떠올렸습니다.', enPivot: 'Walking slowly along the river, he recalled an old memory.', focusKo: '동시 동작 분사/부동사 구문' },
    ],
    drills: [
      {
        id: 'd1',
        kind: 'word_order',
        promptKo: '가정법 문장을 완성하세요: "시간이 더 있다면 나는 여행할 것입니다."',
        enTarget: 'If I had more time, I would travel.',
        grammarPointKo: '가정법 과거(비현실 가정)',
        hintKo: '조건절의 과거/접속법과 주절의 가정 조동사를 짝지으세요.',
      },
      {
        id: 'd2',
        kind: 'blank_fill',
        promptKo: '피동태 문장을 완성하세요: "이 빵은 매일 새벽에 구워집니다."',
        enTarget: 'This bread is baked every dawn.',
        grammarPointKo: '현재 피동태(be + 과거분사)',
        hintKo: '행위자가 아닌 대상(이 빵)을 주어로 놓으세요.',
      },
      {
        id: 'd3',
        kind: 'inflection',
        promptKo: '공손한 가정법 요청문을 만드세요: "조금 더 천천히 말씀해 주시겠습니까?"',
        enTarget: 'Could you speak a little more slowly?',
        grammarPointKo: '완곡 가정 조동사 + 비교급 부사',
        hintKo: '직접 명령 대신 가정 조동사로 부드럽게 요청하세요.',
      },
    ],
    writing: {
      promptKo: '그 편지가 어제 도착했더라면 우리는 계획을 바꾸었을 것입니다.',
      enModel: 'If that letter had arrived yesterday, we would have changed our plan.',
      enAlternative: 'Had that letter arrived yesterday, we would have revised our plan.',
      checkpointKeywordsKo: '과거 사실 반대 가정법 + 완료형',
      coachingKo: '이미 지나간 일에 대한 가정은 조건절과 주절 모두 과거 완료/가정 표지를 맞춰 주어야 시제 충돌이 나지 않습니다.',
    },
    masteryScore: 0,
  },

  // ── C1 고급 ───────────────────────────────────────────────────────────────
  {
    id: 'g_c1_u1',
    langGroup: 'universal_36',
    level: 'C1',
    unitNo: 1,
    titleKo: '화용론적 완곡 표현 · 문어 구문 · 방언 화법 전환',
    ruleSummaryKo: '협상·토론에서 쓰는 완곡한 반박 구문과 표준 문어체 ↔ 지역 방언(SPb·구랄·바이에른·리오플라텐세) 간 레지스터 전환을 연습합니다.',
    patternFormula: '[양보 인정 표지] + [완곡한 전환 (however / nevertheless)] + [핵심 논지/방언 어휘]',
    tutorBriefingKo: 'C1 고급에서는 문법적 정확성을 넘어 "상대의 체면을 살리면서 설득하는 화용론"과 "표준어 ↔ 현지 사투리 레지스터 전환"을 익힙니다. 지금 선택한 49블록의 사투리·고전어 P2G 차이를 귀로 확인해 보세요!',
    examples: [
      { id: 'e1', ko: '귀하의 관점도 일리가 있으나 장기적 관점에서는 대안 검토가 필요합니다.', enPivot: 'While your perspective has merit, from a long-term standpoint we ought to examine alternatives.', focusKo: '완곡한 학술/비즈니스 반박' },
      { id: 'e2', ko: '그럼에도 불구하고 지역 방언 속에 담긴 역사적 어휘는 보존될 가치가 있습니다.', enPivot: 'Nevertheless, the historical vocabulary embedded in regional dialects deserves to be preserved.', focusKo: '분사 수식 + 문어 접속부사' },
      { id: 'e3', ko: '현지인의 억양과 호흡을 그대로 익힐 때 비로소 문장의 숨은 결이 들립니다.', enPivot: 'Only when you absorb the local cadence and rhythm do the subtle nuances of a sentence become audible.', focusKo: '도치 강조 구문(Only when...)' },
    ],
    drills: [
      {
        id: 'd1',
        kind: 'word_order',
        promptKo: '완곡한 거절 문장을 완성하세요: "제안은 감사하지만 이번에는 수락하기 어렵습니다."',
        enTarget: 'I appreciate the offer, yet I am afraid I cannot accept it this time.',
        grammarPointKo: '감사 선행 + 완곡 거절 표지',
        hintKo: '먼저 감사를 표하고 부드러운 역접 접속사로 거절을 이으세요.',
      },
      {
        id: 'd2',
        kind: 'blank_fill',
        promptKo: '문어 접속부사를 활용해 완성하세요: "어려움이 많았음에도 프로젝트는 예정대로 완료되었습니다."',
        enTarget: 'Despite numerous challenges, the project was completed on schedule.',
        grammarPointKo: '양보 전치사구(Despite + 명사구) + 피동 완료',
        hintKo: '절 대신 명사구를 받는 양보 전치사를 사용하세요.',
      },
      {
        id: 'd3',
        kind: 'inflection',
        promptKo: '강조 구문을 작성하세요: "우리가 놓치지 말아야 할 것은 바로 문맥의 미묘한 어조입니다."',
        enTarget: 'What we must not overlook is the subtle tone of the context.',
        grammarPointKo: '관계절 분열 강조 구문(What... is...)',
        hintKo: '문장 주어를 명사절로 묶어 뒤의 핵심어에 초점을 맞추세요.',
      },
    ],
    writing: {
      promptKo: '비록 번역기가 편리하지만 원문의 호흡과 지역 방언의 정서는 직접 읽어야 온전히 느낄 수 있습니다.',
      enModel: 'Convenient as translators may be, one can only truly appreciate the rhythm of the original and the warmth of regional dialects by reading directly.',
      enAlternative: 'Although translators are convenient, the cadence of the original text and regional dialects can only be fully felt through direct reading.',
      checkpointKeywordsKo: '양보 도치/복문 + 한정 강조(only) + 수단(by -ing)',
      coachingKo: 'C1 작문에서는 단순한 "but" 대신 양보절과 한정 강조("오직 ~해야만")를 결합하면 설득력이 한층 높아집니다.',
    },
    masteryScore: 0,
  },

  // ── C2 최고급 ─────────────────────────────────────────────────────────────
  {
    id: 'g_c2_u1',
    langGroup: 'universal_36',
    level: 'C2',
    unitNo: 1,
    titleKo: '문학적 구문 · 시대별 고어 스타일 · 미묘한 어조 제어',
    ruleSummaryKo: '19세기 고전 문학체, 1920년대 근대 문체, 현대 구어체 간의 문체적 경계를 넘나들며 함축과 리듬을 완벽히 제어합니다.',
    patternFormula: '[도치/은유 도입] + [중층 수식절] + [절제된 함축 결말]',
    tutorBriefingKo: 'C2 마스터 클래스입니다. 고전 원서와 시대별 사투리(예: B07 1841 고어체 vs 1920 근대체 vs 2026 현대체, 라틴 고전/교회, 산스크리트·티베트)의 문체적 격조와 어조 차이를 직접 구현해 봅니다.',
    examples: [
      { id: 'e1', ko: '안개 자욱한 새벽 강변에 서 있노라면 수 세기 전의 목소리가 문득 되살아나는 듯하다.', enPivot: 'Standing by the misty riverbank at dawn, one feels as though voices from centuries past were suddenly reawakening.', focusKo: '비유 가정법(as though) + 문어 분사' },
      { id: 'e2', ko: '말해진 것보다 차라리 침묵 속에 남겨진 여백이 화자의 진심을 더 적나라하게 드러낸다.', enPivot: 'Rather than what is spoken, it is the silence left unsaid that reveals the speaker’s true intent more candidly.', focusKo: '대조 강조 분열문(It is ... that)' },
      { id: 'e3', ko: '언어의 경계를 허무는 일은 결국 타인의 역사와 숨결을 내 목소리로 다시 호흡하는 작업이다.', enPivot: 'To dissolve the boundaries of language is, ultimately, to breathe another’s history and cadence through one’s own voice.', focusKo: '부정사 주어 + 정의적 은유 구문' },
    ],
    drills: [
      {
        id: 'd1',
        kind: 'word_order',
        promptKo: '문학적 도치 구문을 완성하세요: "그토록 고요한 아침은 내가 일찍이 본 적이 없었다."',
        enTarget: 'Never before had I witnessed so serene a morning.',
        grammarPointKo: '부정부사 문두 도치(Never before + 조동사 + 주어)',
        hintKo: '강조할 부정부사를 맨 앞에 두고 주어와 조동사를 도치하세요.',
      },
      {
        id: 'd2',
        kind: 'blank_fill',
        promptKo: '함축적 문어 표현을 완성하세요: "그의 짧은 미소에는 말로 다할 수 없는 그리움이 담겨 있었다."',
        enTarget: 'His brief smile carried a longing too deep for words.',
        grammarPointKo: '압축 수식 구문(too ~ for ...)',
        hintKo: '장황한 종속절 대신 압축된 형용사구로 여운을 남기세요.',
      },
      {
        id: 'd3',
        kind: 'inflection',
        promptKo: '격식 있는 반어/완곡 논평을 작성하세요: "그 주장은 언뜻 그럴듯해 보이나 면밀히 들여다보면 근거가 희박하다."',
        enTarget: 'Plausible though the argument may appear at first glance, it rests on scant evidence upon closer scrutiny.',
        grammarPointKo: '형용사 선행 양보 도치 + 격식 명사화',
        hintKo: '양보와 대조를 절제된 문어 어휘로 균형 있게 배치하세요.',
      },
    ],
    writing: {
      promptKo: '오랜 세월을 견딘 고전 문장은 시대와 방언이 바뀌어도 여전히 독자의 마음속에 생생한 울림을 남긴다.',
      enModel: 'A classic sentence that has endured the test of time still leaves a vivid resonance in the reader’s heart, regardless of how eras and dialects shift.',
      enAlternative: 'Even as eras and dialects evolve, a timeless sentence continues to echo vividly within the reader’s mind.',
      checkpointKeywordsKo: '관계절 수식 + 양보/무관 구문(regardless of / even as) + 문학적 은유',
      coachingKo: 'C2 수준에서는 어휘 선택의 격조(endure, resonance, evolve)와 절의 리듬 대칭이 문장의 품격을 결정합니다.',
    },
    masteryScore: 0,
  },
];

export interface TokenDiffPiece {
  text: string;
  status: 'match' | 'missing' | 'extra';
}

function normalizeForCompare(str: string): string {
  return str
    .toLowerCase()
    .replace(/[.,!?;:'"«»„“”()[\]—–-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * 학습자 입력과 모범 답안을 단어 단위로 비교해 정확도(0~100)와 빨강/초록 교정 Diff 생성
 */
export function evaluateLearnerSentence(
  userInput: string,
  expectedTarget: string,
): {
  score: number;
  isPass: boolean;
  userDiff: TokenDiffPiece[];
  expectedDiff: TokenDiffPiece[];
  feedbackKo: string;
} {
  const normUser = normalizeForCompare(userInput);
  const normExp = normalizeForCompare(expectedTarget);

  if (!normUser) {
    return {
      score: 0,
      isPass: false,
      userDiff: [],
      expectedDiff: expectedTarget
        .split(/\s+/)
        .filter(Boolean)
        .map((w) => ({ text: w, status: 'missing' })),
      feedbackKo: '답안을 입력하거나 아래 단어 칩을 눌러 문장을 조립한 뒤 제출해 보세요.',
    };
  }

  const userTokens = normUser.split(' ').filter(Boolean);
  const expTokens = normExp.split(' ').filter(Boolean);
  const rawUserWords = userInput.trim().split(/\s+/).filter(Boolean);
  const rawExpWords = expectedTarget.trim().split(/\s+/).filter(Boolean);

  const expSet = new Set(expTokens);
  const userSet = new Set(userTokens);

  let exactPosMatches = 0;
  let bagMatches = 0;
  for (let i = 0; i < expTokens.length; i++) {
    if (userTokens[i] === expTokens[i]) exactPosMatches++;
    if (userSet.has(expTokens[i])) bagMatches++;
  }

  const bagRatio = expTokens.length > 0 ? bagMatches / expTokens.length : 0;
  const orderRatio = expTokens.length > 0 ? exactPosMatches / expTokens.length : 0;
  const lengthPenalty =
    Math.abs(userTokens.length - expTokens.length) / Math.max(expTokens.length, 1);

  const score = Math.max(
    0,
    Math.min(100, Math.round((bagRatio * 0.65 + orderRatio * 0.35 - lengthPenalty * 0.15) * 100)),
  );

  const userDiff: TokenDiffPiece[] = rawUserWords.map((w, idx) => {
    const clean = normalizeForCompare(w);
    const exactOrPresent =
      clean === expTokens[idx] || (clean.length > 0 && expSet.has(clean));
    return { text: w, status: exactOrPresent ? 'match' : 'extra' };
  });

  const expectedDiff: TokenDiffPiece[] = rawExpWords.map((w, idx) => {
    const clean = normalizeForCompare(w);
    const matched = clean === userTokens[idx] || (clean.length > 0 && userSet.has(clean));
    return { text: w, status: matched ? 'match' : 'missing' };
  });

  const isPass = score >= 75;
  let feedbackKo: string;
  if (score >= 95) {
    feedbackKo = '🎉 완벽합니다! 어순과 핵심 어미가 원어민 모범 답안과 정확히 일치합니다.';
  } else if (score >= 75) {
    feedbackKo = '✅ 아주 좋습니다! 핵심 문법 구조를 잘 구현했습니다. 빨간색 표시 부분의 철자/어순만 한 번 더 다듬어 보세요.';
  } else if (score >= 45) {
    feedbackKo = '📝 방향은 맞았습니다! 누락된 핵심 어휘(빨간색)와 어순을 교정문과 대조하며 소리로 따라 읽어 보세요.';
  } else {
    feedbackKo = '💡 아직 구조가 다릅니다. 아래 모범 교정문을 먼저 원어민 음성으로 듣고 핵심 표현을 익혀 보세요.';
  }

  return { score, isPass, userDiff, expectedDiff, feedbackKo };
}

/**
 * 어절 조립 드릴용 셔플 칩 생성 (결정론적 셔플로 리렌더 시 흔들림 방지)
 */
export function buildShuffledWordChips(sentence: string, seedStr: string): string[] {
  const words = sentence.trim().split(/\s+/).filter(Boolean);
  if (words.length <= 1) return words;
  const arr = [...words];
  let seed = 0;
  for (let i = 0; i < seedStr.length; i++) {
    seed = (seed * 31 + seedStr.charCodeAt(i)) >>> 0;
  }
  for (let i = arr.length - 1; i > 0; i--) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    const j = seed % (i + 1);
    const tmp = arr[i];
    arr[i] = arr[j];
    arr[j] = tmp;
  }
  // 우연히 원순서와 똑같으면 첫 두 어절 스왑
  if (arr.every((w, i) => w === words[i]) && arr.length >= 2) {
    [arr[0], arr[1]] = [arr[1], arr[0]];
  }
  return arr;
}
