import type { LanguageBlockSpec } from '../engine/mdsSpecs';

export type VocabFamilyFilter = 'all' | LanguageBlockSpec['regionFamily'];

export interface VocabFamilyFilterOption {
  id: VocabFamilyFilter;
  labelKo: string;
  pastelHex: string;
}

export const VOCAB_FAMILY_FILTERS: VocabFamilyFilterOption[] = [
  { id: 'all',           labelKo: '전체',       pastelHex: '#FFF3B0' },
  { id: 'uralic',        labelKo: '우랄',       pastelHex: '#A8E6CF' },
  { id: 'slavic',        labelKo: '슬라브',     pastelHex: '#FFD1DC' },
  { id: 'germanic',      labelKo: '게르만',     pastelHex: '#D4F0C7' },
  { id: 'semitic',       labelKo: '셈·아랍',    pastelHex: '#FFE5B4' },
  { id: 'hellenic',      labelKo: '헬레닉',     pastelHex: '#C5F6FA' },
  { id: 'indic',         labelKo: '인도아리아', pastelHex: '#FFDCA8' },
  { id: 'sino_tibetan',  labelKo: '티베트',     pastelHex: '#F3D5F9' },
  { id: 'kra_dai',       labelKo: '크라다이',   pastelHex: '#C4FAF8' },
  { id: 'austroasiatic', labelKo: '오스트로',   pastelHex: '#D9ED92' },
  { id: 'romance',       labelKo: '로망스',     pastelHex: '#F4C2C2' },
  { id: 'turkic',        labelKo: '튀르크',     pastelHex: '#B5E2FA' },
  { id: 'iranic',        labelKo: '이란어군',   pastelHex: '#D8F3DC' },
  { id: 'baltic',        labelKo: '발트어군',   pastelHex: '#FFE066' },
];

export interface EtymologyVocabItem {
  word: string;          // Original word (spoken via block Edge TTS + P2G on tap)
  ttsWord?: string;      // Optional clean TTS override if display includes note/slash
  meaningKo: string;     // Korean meaning
  meaningEn: string;     // English pivot
  originTag: string;     // Pastel etymology badge (forced dark ink #1A1D24)
  originHex: string;     // Pastel hex
  etymologyNote: string; // Concise 1-line origin/lineage explanation
}

export interface BlockEtymologyProfile {
  blockId: string;
  familyTree: string;
  substrates: string;
  items: EtymologyVocabItem[];
}

export const BLOCK_ETYMOLOGY_DB: Record<string, BlockEtymologyProfile> = {
  B01: {
    blockId: 'B01',
    familyTree: '우랄어족 > 핀-페름어파 > 발트핀어군 > 표준 핀란드어',
    substrates: '원시 우랄 고유어 + 고대 게르만·발트·스웨덴 차용어',
    items: [
      { word: 'leipä', meaningKo: '빵', meaningEn: 'bread', originTag: '고대 게르만 차용', originHex: '#D4F0C7', etymologyNote: '원시 게르만어 *hlaibaz(영어 loaf, 독일어 Laib와 동원)에서 차용' },
      { word: 'lämmin', meaningKo: '따뜻한', meaningEn: 'warm', originTag: '고유 발트핀어', originHex: '#A8E6CF', etymologyNote: '원시 발트핀어 *lämpimä에서 유래한 순수 우랄계 어휘' },
      { word: 'munkki', meaningKo: '도넛', meaningEn: 'donut', originTag: '스웨덴·라틴 차용', originHex: '#FFDFBA', etymologyNote: '스웨덴어 munk(수도사, 라틴어 monachus)에서 모양을 따온 차용어' },
      { word: 'totuus', meaningKo: '진리', meaningEn: 'truth', originTag: '고유 우랄어', originHex: '#A8E6CF', etymologyNote: 'tosi(참된) + 추상명사 접미사 -uus로 파생된 고유어' },
      { word: 'mieli', meaningKo: '마음', meaningEn: 'mind', originTag: '고유 우랄어', originHex: '#A8E6CF', etymologyNote: '원시 우랄어 *meele에서 온 핵심 감정·인지 어근' },
    ],
  },
  B02: {
    blockId: 'B02',
    familyTree: '우랄어족 > 발트핀어군 > 북부 핀란드어 > 페래포흐욜라 방언',
    substrates: '발트핀 고유어 + 북부 스웨덴어·사미어 음운/어휘 영향',
    items: [
      { word: 'saunhan', meaningKo: '사우나로', meaningEn: 'to sauna', originTag: '고유 발트핀(h보존)', originHex: '#B5EAD7', etymologyNote: '표준 saunaan과 달리 원시 발트핀어 어중 *h를 음위전환해 보존' },
      { word: 'toella', meaningKo: '정말로', meaningEn: 'really', originTag: '발트핀(d탈락)', originHex: '#B5EAD7', etymologyNote: '표준 todella에서 북부 방언 특유의 약화 자음 d 탈락 형태' },
      { word: 'tuareet', meaningKo: '신선한', meaningEn: 'fresh', originTag: '고유 발트핀(이중모음)', originHex: '#B5EAD7', etymologyNote: '표준 tuoreet의 uo 이중모음이 북부 라플란드식으로 ua로 열림' },
      { word: 'meän', meaningKo: '우리의', meaningEn: 'our', originTag: '토르니오·메앤키엘리', originHex: '#C7F2E3', etymologyNote: '표준 meidän에서 d가 탈락한 북부·토르니오 계곡 상징 대명사' },
    ],
  },
  B03: {
    blockId: 'B03',
    familyTree: '인도유럽어족 > 슬라브어파 > 서슬라브어군 > 레흐어군 > 표준 폴란드어',
    substrates: '원시 슬라브 고유어 + 중세 독일어·라틴어·이탈리아어 차용',
    items: [
      { word: 'chleb', meaningKo: '빵', meaningEn: 'bread', originTag: '원시슬라브(고대게르만)', originHex: '#FFD1DC', etymologyNote: '원시 슬라브어 *xlěbъ(고트어 hlaifs 경유 게르만 차용어)' },
      { word: 'piekarnia', meaningKo: '빵집', meaningEn: 'bakery', originTag: '고유 슬라브어', originHex: '#FFD1DC', etymologyNote: '원시 슬라브어 *pekti(굽다)에서 파생된 장소 명사' },
      { word: 'pączki', meaningKo: '도넛', meaningEn: 'donuts', originTag: '고유 슬라브어', originHex: '#FFD1DC', etymologyNote: '원시 슬라브어 *pǫkъ(꽃봉오리·부풀어 오른 것)에서 유래' },
      { word: 'prawda', meaningKo: '진리', meaningEn: 'truth', originTag: '고유 슬라브어', originHex: '#FFD1DC', etymologyNote: '원시 슬라브어 *pravъ(곧은·옳은)에서 파생' },
    ],
  },
  B04: {
    blockId: 'B04',
    familyTree: '인도유럽어족 > 서슬라브어군 > 폴란드어 > 비엘코폴스카(포즈난) 방언',
    substrates: '서슬라브 고유어 + 프로이센·독일어 차용어 다수',
    items: [
      { word: 'Tej', meaningKo: '이봐/저기', meaningEn: 'hey', originTag: '포즈난 고유 구어', originHex: '#FFD8BE', etymologyNote: '폴란드어 ty(너)의 포즈난 특유 호격·감탄사 변형' },
      { word: 'fest', meaningKo: '매우/단단히', meaningEn: 'very', originTag: '독일어 차용', originHex: '#D4F0C7', etymologyNote: '독일어 fest(단단한·강한)가 비엘코폴스카 강조 부사로 정착' },
      { word: 'pyry', meaningKo: '감자', meaningEn: 'potatoes', originTag: '포즈난(페루 유래)', originHex: '#FFD8BE', etymologyNote: '남미 페루(Peru) 지명에서 변형된 포즈난 상징 방언 어휘' },
      { word: 'ino', meaningKo: '오직/단지', meaningEn: 'only', originTag: '고폴란드 고유어', originHex: '#FFD8BE', etymologyNote: '고대 폴란드어 jeno(표준 tylko)의 서부 방언 보존형' },
    ],
  },
  B05: {
    blockId: 'B05',
    familyTree: '인도유럽어족 > 서슬라브어군 > 폴란드어 > 포드할레 구랄(타트라) 방언',
    substrates: '고폴란드어 + 슬로바키아어(첫음절 강세) + 왈라키아·루마니아 목축 어휘',
    items: [
      { word: 'syćko', meaningKo: '모든 것', meaningEn: 'everything', originTag: '구랄 마주르화 고유어', originHex: '#FFC3A0', etymologyNote: '표준 wszystko가 마주르화(sz→s)와 자음 탈락을 거친 타트라형' },
      { word: 'barz', meaningKo: '매우', meaningEn: 'very', originTag: '고슬라브·구랄형', originHex: '#FFC3A0', etymologyNote: '표준 bardzo의 어말 축약형(첫음절 강세와 결합)' },
      { word: 'baca', meaningKo: '우두머리 목동', meaningEn: 'head shepherd', originTag: '왈라키아·헝가리계', originHex: '#FDE4CF', etymologyNote: '카르파티아 목축민(왈라키아·헝가리 bács)에서 유입된 산악 어휘' },
      { word: 'teroz', meaningKo: '지금', meaningEn: 'now', originTag: '구랄 폐모음화(a→o)', originHex: '#FFC3A0', etymologyNote: '표준 teraz의 역사적 장모음 á가 o로 변한 포드할레 특징' },
    ],
  },
  B06: {
    blockId: 'B06',
    familyTree: '인도유럽어족 > 슬라브어파 > 동슬라브어군 > 표준 러시아어 (모스크바)',
    substrates: '원시 동슬라브어 + 교회슬라브어 + 프랑스·독일·튀르크 차용어',
    items: [
      { word: 'батон', meaningKo: '식빵/바게트', meaningEn: 'loaf/bread', originTag: '프랑스어 차용', originHex: '#C7CEEA', etymologyNote: '프랑스어 bâton(막대기)에서 유래한 모스크바 표준 빵 명칭' },
      { word: 'пончики', meaningKo: '도넛', meaningEn: 'donuts', originTag: '폴란드어 차용', originHex: '#FFD1DC', etymologyNote: '폴란드어 pączek에서 차용된 모스크바 표준 도넛 명칭' },
      { word: 'бордюр', meaningKo: '연석', meaningEn: 'curb', originTag: '프랑스어 차용', originHex: '#C7CEEA', etymologyNote: '프랑스어 bordure(가장자리)에서 온 모스크바식 도로 경계석' },
      { word: 'подъезд', meaningKo: '현관/입구', meaningEn: 'entrance', originTag: '고유 동슬라브어', originHex: '#D0C4FF', etymologyNote: '접두사 под-(아래) + езд(타고 감)에서 온 마차 진입구 어원' },
    ],
  },
  B07: {
    blockId: 'B07',
    familyTree: '인도유럽어족 > 동슬라브어군 > 러시아어 > 상트페테르부르크 규범 (정통 에까니예)',
    substrates: '동슬라브어 + 18~19세기 유럽(프랑스·독일·네덜란드) 제국 수도 어휘',
    items: [
      { word: 'булка', meaningKo: '흰 빵', meaningEn: 'white bread', originTag: '폴란드·라틴계', originHex: '#A2D2FF', etymologyNote: '폴란드어 bułka(라틴 bulla 둥근 것)에서 유래, 모스크바 батон과 대립' },
      { word: 'пышки', meaningKo: '도넛', meaningEn: 'donuts', originTag: '고유 동슬라브어', originHex: '#A2D2FF', etymologyNote: 'пышный(폭신한)에서 파생된 페테르부르크 상징 명물 어휘' },
      { word: 'поребрик', meaningKo: '연석', meaningEn: 'curb', originTag: '고유 슬라브어', originHex: '#A2D2FF', etymologyNote: 'ребро(모서리·갈비뼈)에서 파생된 페테르부르크 고유 건축 어휘' },
      { word: 'парадная', meaningKo: '현관', meaningEn: 'entrance', originTag: '프랑스어 차용', originHex: '#C7CEEA', etymologyNote: '프랑스어 parade(정식·의전용)에서 온 제국 수도식 정문 명칭' },
    ],
  },
  B08: {
    blockId: 'B08',
    familyTree: '인도유럽어족 > 게르만어파 > 서게르만어군 > 고지독일어 (Hochdeutsch)',
    substrates: '원시 게르만 고유어 + 라틴어·프랑스어 차용어',
    items: [
      { word: 'Brot', meaningKo: '빵', meaningEn: 'bread', originTag: '고유 서게르만어', originHex: '#D4F0C7', etymologyNote: '원시 게르만어 *braudą(발효된 것, 영어 bread와 동원)' },
      { word: 'Berliner', meaningKo: '도넛', meaningEn: 'jelly donut', originTag: '고지독일 지명파생', originHex: '#D4F0C7', etymologyNote: 'Berliner Pfannkuchen(베를린식 팬케이크)의 표준 축약형' },
      { word: 'Bäckerei', meaningKo: '빵집', meaningEn: 'bakery', originTag: '게르만+로망스접미', originHex: '#D4F0C7', etymologyNote: '게르만 어근 backen(굽다) + 프랑스어 유래 접미사 -ei 결합' },
      { word: 'Wahrheit', meaningKo: '진리', meaningEn: 'truth', originTag: '고유 서게르만어', originHex: '#D4F0C7', etymologyNote: 'wahr(참된, 라틴 verus와 인도유럽 동원) + 추상접미사 -heit' },
    ],
  },
  B09: {
    blockId: 'B09',
    familyTree: '인도유럽어족 > 서게르만어군 > 저지독일어 (Plattdeutsch · 제2차 자음추이 미경험)',
    substrates: '고대 색슨어(영어·네덜란드어와 매우 가까운 북해 게르만어층)',
    items: [
      { word: 'Moin', meaningKo: '안녕(종일인사)', meaningEn: 'hello', originTag: '저지독일·프리슬란트', originHex: '#C9E4CA', etymologyNote: 'mooi(좋은)에서 유래, 아침·낮·밤 언제나 쓰는 북독일 상징 인사' },
      { word: 'wat / dat', ttsWord: 'wat, dat', meaningKo: '무엇 / 그것', meaningEn: 'what / that', originTag: '고대 색슨 고유어', originHex: '#C9E4CA', etymologyNote: '고지독일어(was/das)와 달리 자음추이를 거치지 않아 영어 what/that과 직결' },
      { word: 'bannig', meaningKo: '매우/엄청', meaningEn: 'very', originTag: '저지독일 고유어', originHex: '#C9E4CA', etymologyNote: '북독일 특유의 강조 부사(표준 sehr 대신 사용)' },
      { word: 'Broot', meaningKo: '빵', meaningEn: 'bread', originTag: '고유 저지독일어', originHex: '#C9E4CA', etymologyNote: '장모음 oo 표기로 북독일 특유의 닫힌 장음 /oː/ 보존' },
    ],
  },
  B10: {
    blockId: 'B10',
    familyTree: '아프로아시아어족 > 셈어파 > 중앙셈어군 > 표준 아랍어 (MSA · فصحى)',
    substrates: '고전 꾸란 아랍어 3자음 어근 체계(Triliteral Root)',
    items: [
      { word: 'خُبْز', meaningKo: '빵', meaningEn: 'bread', originTag: '고유 셈어근 خ-ب-ز', originHex: '#FFE5B4', etymologyNote: '3자음 어근 خ-ب-ز(굽다)에서 파생된 아랍어 핵심 명사' },
      { word: 'مَخْبَز', meaningKo: '빵집', meaningEn: 'bakery', originTag: '고유 셈어(장소형)', originHex: '#FFE5B4', etymologyNote: '장소 패턴 مَفْعَل(maf‘al) + 어근 خ-ب-ز(굽다) = 굽는 곳' },
      { word: 'طازَج', meaningKo: '신선한', meaningEn: 'fresh', originTag: '페르시아어 차용', originHex: '#FDE4CF', etymologyNote: '페르시아어 تازه(tāza, 신선한)가 표준 아랍어로 정착한 고전 차용어' },
      { word: 'حَقيقَة', meaningKo: '진리', meaningEn: 'truth', originTag: '고유 셈어근 ح-ق-ق', originHex: '#FFE5B4', etymologyNote: '어근 ح-ق-ق(참되다·확실하다)에서 파생' },
    ],
  },
  B11: {
    blockId: 'B11',
    familyTree: '아프로아시아어족 > 셈어파 > 마그레브 아랍어 > 모로코 다리자 (Darija)',
    substrates: '아랍어 어근 + 아마지그(베르베르) 기층 + 프랑스·스페인어 차용',
    items: [
      { word: 'دابَا', meaningKo: '지금', meaningEn: 'right now', originTag: '모로코 고유 구어', originHex: '#E0BBE4', etymologyNote: '고전 아랍어 هذا الوقت(이 시간)가 모로코식으로 극단 축약된 표현' },
      { word: 'بَزّافْ', meaningKo: '매우/많이', meaningEn: 'very/a lot', originTag: '마그레브 고유 구어', originHex: '#E0BBE4', etymologyNote: 'بالجزاف(한꺼번에·넘치게)에서 유래한 모로코·알제리 핵심 부사' },
      { word: 'سْفَنْجْ', meaningKo: '도넛(스펜지)', meaningEn: 'donuts', originTag: '그리스·라틴계', originHex: '#F4C2C2', etymologyNote: '그리스어 σπόγγος(스펀지)에서 온 북아프리카 전통 튀김 도넛' },
      { word: 'بْنينْ', meaningKo: '맛있는', meaningEn: 'delicious', originTag: '마그레브 아랍어', originHex: '#E0BBE4', etymologyNote: 'بَنَّة(풍미·향기)에서 파생된 마그레브 대표 미각 형용사' },
    ],
  },
  B12: {
    blockId: 'B12',
    familyTree: '아프로아시아어족 > 셈어파 > 마그레브 아랍어 > 알제리 다르자 (Darja)',
    substrates: '아랍어 + 아마지그(카빌) 기층 + 프랑스·오스만 튀르크어 차용',
    items: [
      { word: 'دوكْ', meaningKo: '지금', meaningEn: 'right now', originTag: '알제리 고유 구어', originHex: '#B8F2E6', etymologyNote: 'ذا الوقت(이 시간)가 알제리식으로 날카롭게 축약된 부사(모로코 دابَا와 대조)' },
      { word: 'الْكوشَة', meaningKo: '빵집/화덕', meaningEn: 'bakery', originTag: '스페인·라틴 차용', originHex: '#FFDFBA', etymologyNote: '라틴어 coquere/안달루시아 스페인어에서 유래한 알제리·튀니지식 빵집' },
      { word: 'واشْ', meaningKo: '무엇/어때', meaningEn: 'what/how', originTag: '알제리 고유 의문사', originHex: '#B8F2E6', etymologyNote: 'أي شيء(무슨 것)의 알제리 대표 축약형' },
      { word: 'بَزّافْ', meaningKo: '매우', meaningEn: 'very', originTag: '마그레브 고유어', originHex: '#B8F2E6', etymologyNote: '북아프리카 전역에서 쓰는 강조 부사' },
    ],
  },
  B13: {
    blockId: 'B13',
    familyTree: '인도유럽어족 > 서게르만어군 > 북미 영어 > 미국 뉴욕 방언 (NYC)',
    substrates: '영국 남부(비Rhotic) + 네덜란드(뉴암스테르담)·이탈리아·이디시어 기층',
    items: [
      { word: 'coffee (cawfee)', ttsWord: 'coffee', meaningKo: '커피', meaningEn: 'coffee', originTag: '아랍→튀르크→이탈리아', originHex: '#B8E0F6', etymologyNote: '아랍 qahwa 유래, 뉴욕식 aw-raising(/ɔə/)의 대표 상징어' },
      { word: 'bakery', meaningKo: '빵집', meaningEn: 'bakery', originTag: '고유 게르만어', originHex: '#B8E0F6', etymologyNote: '고대영어 bacan(굽다) + -ery, 뉴욕 방언에서 모음 길어짐' },
      { word: 'donut', meaningKo: '도넛', meaningEn: 'donut', originTag: '네덜란드·미국 영어', originHex: '#B8E0F6', etymologyNote: '뉴욕(뉴암스테르담) 네덜란드 이민자의 olykoek 전통과 결합해 정착' },
      { word: 'stoop', meaningKo: '현관 계단', meaningEn: 'front steps', originTag: '네덜란드어 차용', originHex: '#D4F0C7', etymologyNote: '네덜란드어 stoep에서 유래한 뉴욕 브루클린·맨해튼 상징 어휘' },
    ],
  },
  B14: {
    blockId: 'B14',
    familyTree: '인도유럽어족 > 서게르만어군 > 북미 영어 > 캐나다 영어 (Canadian Raising)',
    substrates: '영국 철자(doughnuts/colour) + 미국 어휘 + 프랑스(퀘벡)·원주민어 차용',
    items: [
      { word: 'eh', meaningKo: '그렇지?/응?', meaningEn: 'right?', originTag: '캐나다 고유 담화표지', originHex: '#D6ECFF', etymologyNote: '스코틀랜드·영국 북부 구어에서 발전한 캐나다 상징 문말 추임새' },
      { word: 'doughnuts', meaningKo: '도넛', meaningEn: 'doughnuts', originTag: '영국식 철자 보존', originHex: '#D6ECFF', etymologyNote: '미국식 donut 대신 영국식 전통 철자 doughnuts 유지' },
      { word: 'toque', meaningKo: '겨울 비니', meaningEn: 'winter hat', originTag: '캐나다 프랑스어', originHex: '#C7CEEA', etymologyNote: '퀘벡 프랑스어 tuque에서 유래한 캐나다 대표 어휘' },
      { word: 'double-double', meaningKo: '크림2·설탕2 커피', meaningEn: 'coffee w/ 2c 2s', originTag: '캐나다 고유 구어', originHex: '#D6ECFF', etymologyNote: '캐나다 도넛·커피 문화에서 탄생해 사전에 등재된 신조어' },
    ],
  },
  B15: {
    blockId: 'B15',
    familyTree: '인도유럽어족 > 서게르만어군 > 현대 표준 영국 영어 (Everyday UK · 영국 시민)',
    substrates: '앵글로색슨(고대영어) + 노르만 프랑스어 + 현대 영국 일상 어휘·철자(-our/-re)',
    items: [
      { word: 'doughnuts', meaningKo: '도넛', meaningEn: 'donuts', originTag: '영국 표준 철자', originHex: '#E5D9F2', etymologyNote: '미국식 donut 대신 영국 시민 일상에서 표준으로 쓰는 전통 철자 doughnuts' },
      { word: 'lovely', meaningKo: '아주 좋은/맛있는', meaningEn: 'really good', originTag: '영국 일상 회화', originHex: '#E5D9F2', etymologyNote: '영국 시민들이 음식·날씨·경험을 칭찬할 때 가장 흔히 쓰는 자연스러운 일상 형용사' },
      { word: 'brilliant', meaningKo: '훌륭한/멋진', meaningEn: 'awesome', originTag: '영국 일상 구어', originHex: '#F4C2C2', etymologyNote: '미국식 awesome 대신 현대 영국 시민들이 일상적으로 애용하는 칭찬 표현' },
      { word: 'kerb', meaningKo: '연석', meaningEn: 'curb', originTag: '노르만 프랑스어', originHex: '#C7CEEA', etymologyNote: '고대프랑스어 courbe(굽은 것) 유래, 영국은 도로 연석에 kerb 철자 구분' },
    ],
  },
  B16: {
    blockId: 'B16',
    familyTree: '인도유럽어족 > 인도이란어파 > 인도아리아어군 > 고전 산스크리트어 (संस्कृतम्)',
    substrates: '원시 인도유럽어(PIE) 직계 고전어 (파니니 문법 규범)',
    items: [
      { word: 'अधुना', meaningKo: '지금', meaningEn: 'now', originTag: '고유 베다·산스크리트', originHex: '#FFDCA8', etymologyNote: '지시 어근 a- + 시간 접미사 -dhunā 결합' },
      { word: 'उष्णा', meaningKo: '따뜻한(여)', meaningEn: 'warm', originTag: '원시 인도유럽어', originHex: '#FFDCA8', etymologyNote: 'PIE *h₁eus-(태우다, 라틴 uro와 동원)에서 파생' },
      { word: 'स्वादु', meaningKo: '맛있는/달콤한', meaningEn: 'sweet/tasty', originTag: '원시 인도유럽어', originHex: '#FFDCA8', etymologyNote: 'PIE *sweh₂dus(영어 sweet, 라틴 suavis와 직계 동원어!)' },
      { word: 'सत्यम्', meaningKo: '진리', meaningEn: 'truth', originTag: '고유 산스크리트어', originHex: '#FFDCA8', etymologyNote: '어근 as-(존재하다)의 현재분사 sat(실재하는 것)에서 파생' },
    ],
  },
  B17: {
    blockId: 'B17',
    familyTree: '인도유럽어족 > 인도아리아어군 > 동부 마가디 프라크리트 > 벵골어 (বাংলা)',
    substrates: '산스크리트어(Tatsama/Tadbhava) + 페르시아·아랍어 + 영어 차용',
    items: [
      { word: 'গরম', meaningKo: '따뜻한/뜨거운', meaningEn: 'warm/hot', originTag: '페르시아어 차용', originHex: '#FDE4CF', etymologyNote: '페르시아어 گرم(garm, 영어 warm과 인도유럽 동원)에서 유입' },
      { word: 'তাজা', meaningKo: '신선한', meaningEn: 'fresh', originTag: '페르시아어 차용', originHex: '#FDE4CF', etymologyNote: '페르시아어 تازه(tāza)에서 차용(아랍어 طازج와 동일 어원!)' },
      { word: 'রুটি', meaningKo: '빵(로티)', meaningEn: 'bread', originTag: '산스크리트 계승', originHex: '#FFDCA8', etymologyNote: '산스크리트어 रोटी/रोटिका(roṭikā)에서 직계 변화(Tadbhava)' },
      { word: 'সুস্বাদু', meaningKo: '매우 맛있는', meaningEn: 'delicious', originTag: '산스크리트 직차용', originHex: '#FFDCA8', etymologyNote: '산스크리트 su-(좋은) + svādu(맛있는)가 원형 그대로 계승(Tatsama)' },
    ],
  },
  B18: {
    blockId: 'B18',
    familyTree: '인도유럽어족 > 이탈리아어파 > 라틴-팔리스크어군 > 고전 라틴어 (Latina)',
    substrates: '원시 이탈리아어 + 고대 그리스어·에트루리아어 차용',
    items: [
      { word: 'panis', meaningKo: '빵', meaningEn: 'bread', originTag: '고유 라틴어', originHex: '#F4C2C2', etymologyNote: '프랑스 pain, 스페인 pan, 포르투갈 pão의 공통 조상 어휘' },
      { word: 'calidus', meaningKo: '따뜻한', meaningEn: 'warm', originTag: '고유 라틴어', originHex: '#F4C2C2', etymologyNote: '프랑스 chaud, 스페인 caliente, 영어 cauldron의 어원' },
      { word: 'pistorium', meaningKo: '빵집', meaningEn: 'bakery', originTag: '고유 라틴어', originHex: '#F4C2C2', etymologyNote: 'pinsere(곡식을 빻다) + 장소 접미사 -orium에서 파생' },
      { word: 'veritas', meaningKo: '진리', meaningEn: 'truth', originTag: '고유 라틴어', originHex: '#F4C2C2', etymologyNote: 'verus(참된) + 추상접미사 -itas(프랑스 vérité, 스페인 verdad 조상)' },
    ],
  },
  B19: {
    blockId: 'B19',
    familyTree: '인도유럽어족 > 로망스어파 > 갈로-로망스어군 > 표준 프랑스어 (Français)',
    substrates: '속라틴어 + 갈리아(켈트) 기층 + 프랑크(게르만) 상층',
    items: [
      { word: 'pain', meaningKo: '빵', meaningEn: 'bread', originTag: '라틴어 직계', originHex: '#F4C2C2', etymologyNote: '라틴어 pānis가 비모음화(/pɛ̃/)를 거쳐 변화' },
      { word: 'chaud', meaningKo: '따뜻한', meaningEn: 'warm', originTag: '라틴어 직계', originHex: '#F4C2C2', etymologyNote: '라틴어 calidus → caldus → 갈로-로망스 구개음화로 chaud 완성' },
      { word: 'frais', meaningKo: '신선한', meaningEn: 'fresh', originTag: '프랑크(게르만) 상층', originHex: '#D4F0C7', etymologyNote: '프랑크어 *frisk(독일어 frisch와 동원)에서 유입된 게르만계 어휘' },
      { word: 'boulangerie', meaningKo: '빵집', meaningEn: 'bakery', originTag: '고대프랑스(게르만)', originHex: '#C7CEEA', etymologyNote: '둥근 빵(boule)을 굽는 사람(boulanger)에서 파생' },
    ],
  },
  B20: {
    blockId: 'B20',
    familyTree: '인도유럽어족 > 로망스어파 > 이베로-로망스어군 > 카스티야 스페인어',
    substrates: '속라틴어 + 안달루시아 아랍어 차용 + 바스크 기층',
    items: [
      { word: 'ahora', meaningKo: '지금', meaningEn: 'now', originTag: '라틴어 직계', originHex: '#F4C2C2', etymologyNote: '라틴어 hac hora(이 시간에)가 융합되어 형성' },
      { word: 'caliente', meaningKo: '따뜻한', meaningEn: 'warm', originTag: '라틴어 직계', originHex: '#F4C2C2', etymologyNote: '라틴어 calens/calentem(뜨거운)에서 이중모음화(e→ie)로 변화' },
      { word: 'rosquillas', meaningKo: '도넛', meaningEn: 'donuts', originTag: '이베로 고유어', originHex: '#FFDFBA', etymologyNote: 'rosca(고리 모양 빵) + 지소사 -illa 결합' },
      { word: 'panadería', meaningKo: '빵집', meaningEn: 'bakery', originTag: '라틴어 파생', originHex: '#F4C2C2', etymologyNote: '라틴 panis → panadero(제빵사) + 장소 접미사 -ía' },
    ],
  },
  B21: {
    blockId: 'B21',
    familyTree: '인도유럽어족 > 이베로-로망스어군 > 아메리카 스페인어 > 콜롬비아 스페인어',
    substrates: '카스티야 스페인어 + 안데스(무이스카·케추아) 기층 + 카리브 어휘',
    items: [
      { word: 'ahorita', meaningKo: '바로 지금', meaningEn: 'right now', originTag: '콜롬비아 지소사 강화', originHex: '#FDE4CF', etymologyNote: 'ahora + 친근함·즉시성을 더하는 지소사 -ita(콜롬비아 대표 구어)' },
      { word: 'buñuelos', meaningKo: '튀김 도넛볼', meaningEn: 'fritters/donuts', originTag: '고대프랑스→스페인', originHex: '#FDE4CF', etymologyNote: '콜롬비아 빵집의 상징인 치즈 튀김 도넛(프랑스 beignet와 동원)' },
      { word: 'calentico', meaningKo: '따끈따끈한', meaningEn: 'nice & warm', originTag: '콜롬비아 -ico 지소사', originHex: '#FDE4CF', etymologyNote: 't로 끝나는 어간에 -ito 대신 -ico를 붙이는 콜롬비아 특유 조어법' },
      { word: 'bacano', meaningKo: '멋진/최고의', meaningEn: 'awesome', originTag: '콜롬비아 고유 슬랭', originHex: '#FDE4CF', etymologyNote: '콜롬비아 전역에서 칭찬·감탄에 쓰이는 핵심 현지 형용사' },
    ],
  },
  B22: {
    blockId: 'B22',
    familyTree: '인도유럽어족 > 이베로-로망스어군 > 리오플라텐세 스페인어 (아르헨티나)',
    substrates: '스페인어 + 이탈리아어(19~20세기 대규모 이민) + 과라니·케추아·룬파르도',
    items: [
      { word: 'che', meaningKo: '이봐/야', meaningEn: 'hey', originTag: '아르헨티나 상징어', originHex: '#BEE9E8', etymologyNote: '과라니어/발렌시아어 기원설이 공존하는 아르헨티나 대표 호칭' },
      { word: 'facturas', meaningKo: '빵집 페이스트리/도넛', meaningEn: 'pastries/donuts', originTag: '라틴(노조 역사어)', originHex: '#BEE9E8', etymologyNote: '19세기 부에노스아이레스 제빵사 노조가 노동 가치를 강조해 붙인 명칭' },
      { word: 'vos / sos', ttsWord: 'vos, sos', meaningKo: '너 / ~이다', meaningEn: 'you / are', originTag: '고스페인 Voseo 보존', originHex: '#BEE9E8', etymologyNote: '라틴어 vos에서 온 고대 스페인어 2인칭 형태가 리오플라텐세 표준으로 정착' },
      { word: 'bárbaro', meaningKo: '끝내주는/최고의', meaningEn: 'awesome', originTag: '아르헨티나 구어', originHex: '#BEE9E8', etymologyNote: '그리스·라틴 barbarus에서 유래했으나 아르헨티나에선 극찬 형용사로 사용' },
    ],
  },
  B23: {
    blockId: 'B23',
    familyTree: '인도유럽어족 > 이베로-로망스어군 > 브라질 포르투갈어 (PT-BR)',
    substrates: '갈리시아-포르투갈어(속라틴어) + 투피(원주민어) + 서아프리카(요루바·킴분두)',
    items: [
      { word: 'pão', meaningKo: '빵', meaningEn: 'bread', originTag: '라틴어 직계', originHex: '#CAFFBF', etymologyNote: '라틴어 pānem에서 어말 -n이 탈락하고 강렬한 이중 비모음 -ão 형성' },
      { word: 'sonhos', meaningKo: '크림 도넛(꿈)', meaningEn: 'cream donuts', originTag: '라틴어(브라질 빵집)', originHex: '#CAFFBF', etymologyNote: '라틴어 somnium(꿈)에서 유래한 브라질 대표 크림 도넛 명칭' },
      { word: 'quentinho', meaningKo: '따끈따끈한', meaningEn: 'nice & warm', originTag: '브라질 -inho 지소사', originHex: '#CAFFBF', etymologyNote: 'quente(라틴 calens) + 친밀감 지소사 -inho 결합' },
      { word: 'padaria', meaningKo: '빵집', meaningEn: 'bakery', originTag: '라틴어 파생', originHex: '#F4C2C2', etymologyNote: 'pão → padeiro(제빵사) + 장소 접미사 -aria' },
    ],
  },
  B24: {
    blockId: 'B24',
    familyTree: '튀르크어족 > 카를루크어파 > 우즈벡어 (Ўзбек тили · 키릴 정서법)',
    substrates: '원시 튀르크어 + 페르시아(타지크)어 강한 층위 + 아랍어·러시아어 차용',
    items: [
      { word: 'нон', meaningKo: '빵', meaningEn: 'bread', originTag: '페르시아어 차용', originHex: '#FDE4CF', etymologyNote: '페르시아어 نان(nān)에서 유래한 중앙아시아 전역의 빵 명칭' },
      { word: 'новвойхона', meaningKo: '빵집', meaningEn: 'bakery', originTag: '페르시아어 복합', originHex: '#FDE4CF', etymologyNote: '페르시아어 nānvāy(제빵사) + xāna(집/방) 결합어' },
      { word: 'ҳозир', meaningKo: '지금', meaningEn: 'now', originTag: '아랍어 차용', originHex: '#FFE5B4', etymologyNote: '아랍어 حاضِر(ḥāḍir, 현재의·참석한)에서 페르시아 경유 차용' },
      { word: 'иссиқ', meaningKo: '따뜻한/뜨거운', meaningEn: 'warm/hot', originTag: '고유 튀르크어', originHex: '#D8F3DC', etymologyNote: '원시 튀르크어 *ïssïg에서 직계 계승된 고유 형용사' },
      { word: 'пончиклар', meaningKo: '도넛들', meaningEn: 'donuts', originTag: '러시아어+튀르크복수', originHex: '#D0C4FF', etymologyNote: '러시아어 пончик + 우즈벡 고유 복수 접미사 -лар 결합' },
    ],
  },
  B25: {
    blockId: 'B25',
    familyTree: '튀르크어족 > 킵차크어파 > 카자흐어 (Қазақ тілі)',
    substrates: '원시 튀르크어(강한 모음조화) + 몽골어·페르시아어·아랍어·러시아어 차용',
    items: [
      { word: 'нан', meaningKo: '빵', meaningEn: 'bread', originTag: '페르시아어 차용', originHex: '#FDE4CF', etymologyNote: '페르시아어 نان(nān)에서 유입되어 중앙아시아 공통 어휘로 정착' },
      { word: 'бауырсақтар', meaningKo: '카자흐 튀김 도넛', meaningEn: 'fried donuts', originTag: '고유 튀르크어', originHex: '#B5E2FA', etymologyNote: '튀르크 어근 бауыр(결속·친족)에서 유래한 유목 전통 튀김 빵 + 복수 -тар' },
      { word: 'жылы', meaningKo: '따뜻한', meaningEn: 'warm', originTag: '고유 튀르크어', originHex: '#B5E2FA', etymologyNote: '원시 튀르크어 *yïlïg에서 킵차크 특유의 y→ж 음운 변화를 거친 고유어' },
      { word: 'қазір', meaningKo: '지금', meaningEn: 'now', originTag: '아랍어 차용', originHex: '#FFE5B4', etymologyNote: '아랍어 حاضِر(ḥāḍir)가 카자흐 모음조화에 맞춰 정착(우즈벡 hozir와 동원)' },
      { word: 'дәмді', meaningKo: '맛있는', meaningEn: 'delicious', originTag: '고유 튀르크어', originHex: '#B5E2FA', etymologyNote: 'дәм(맛) + 형용사 파생 접미사 -ді 결합' },
    ],
  },
  N01: {
    blockId: 'N01',
    familyTree: '인도유럽어족 > 서슬라브어군 > 레흐어군 > 실레시아 방언 (Ślōnsko godka)',
    substrates: '서슬라브 고유어 + 고지/중부 독일어 및 체코어 강한 접촉 층위',
    items: [
      { word: 'terozki', meaningKo: '지금', meaningEn: 'right now', originTag: '실레시아 구어', originHex: '#FBCFE8', etymologyNote: '폴란드어 teraz에 실레시아 특유 지소/강조 접미사 -ki 결합' },
      { word: 'kreple', meaningKo: '도넛', meaningEn: 'donuts', originTag: '독일어 차용', originHex: '#D4F0C7', etymologyNote: '독일어 Krapfen에서 유입되어 실레시아 전역에서 pączki 대신 쓰임' },
      { word: 'bekeraj', meaningKo: '빵집', meaningEn: 'bakery', originTag: '독일어 차용', originHex: '#D4F0C7', etymologyNote: '독일어 Bäckerei에서 직접 차용한 실레시아 생활 어휘' },
      { word: 'godać', meaningKo: '말하다', meaningEn: 'to speak', originTag: '고유 슬라브어', originHex: '#FFD1DC', etymologyNote: '실레시아어 명칭 Ślōnsko godka의 핵심 동사 어근' },
    ],
  },
  N02: {
    blockId: 'N02',
    familyTree: '인도유럽어족 > 서슬라브어군 > 폴란드어 > 쿠야비 방언 (Gwara kujawska)',
    substrates: '비엘코폴스카·마조비아 전이대 슬라브 고유어 + 어두 순음화(o→ło)',
    items: [
      { word: 'tera', meaningKo: '지금', meaningEn: 'now', originTag: '쿠야비 축약형', originHex: '#F9A8D4', etymologyNote: '표준 teraz의 어말 -z가 탈락한 중북부 폴란드 대표 구어' },
      { word: 'dzisioj', meaningKo: '오늘', meaningEn: 'today', originTag: '쿠야비 모음변이', originHex: '#F9A8D4', etymologyNote: '표준 dzisiaj의 a가 좁은 o로 기울어진 쿠야비 특유 어형' },
      { word: 'tutajka', meaningKo: '여기', meaningEn: 'here', originTag: '쿠야비 지소사', originHex: '#F9A8D4', etymologyNote: 'tutaj에 친근한 지역 접미사 -ka가 결합한 형태' },
      { word: 'łokno', meaningKo: '창문', meaningEn: 'window', originTag: '어두 순음화', originHex: '#F9A8D4', etymologyNote: '표준 okno의 어두 o 앞에 순음 ł이 덧나는 쿠야비 핵심 음운 규칙' },
    ],
  },
  N03: {
    blockId: 'N03',
    familyTree: '인도유럽어족 > 서게르만어군 > 상부 독일어 > 바이에른 방언 (Bairisch)',
    substrates: '고대 고지 독일어 + 오스트리아-바이에른 공통 어휘 및 이중모음',
    items: [
      { word: 'Servus', meaningKo: '안녕', meaningEn: 'hello / bye', originTag: '라틴어 차용', originHex: '#A7F3D0', etymologyNote: '라틴어 servus(당신의 종)에서 유래한 바이에른·오스트리아 대표 인사' },
      { word: 'sakrisch', meaningKo: '엄청/매우', meaningEn: 'very / awfully', originTag: '바이에른 강조어', originHex: '#A7F3D0', etymologyNote: '라틴어 sacer(신성한)에서 파생된 남부 독일 특유 강조 부사' },
      { word: 'guad', meaningKo: '좋은/맛있는', meaningEn: 'good', originTag: '상부독일 이중모음', originHex: '#A7F3D0', etymologyNote: '중세 고지 독일어 이중모음 uo가 바이에른어 ua로 보존된 어형' },
      { word: 'Broud', meaningKo: '빵', meaningEn: 'bread', originTag: '바이에른 음운', originHex: '#A7F3D0', etymologyNote: '표준 Brot의 장모음 o가 ou 이중모음화되고 어말 자음이 연음화됨' },
    ],
  },
  N04: {
    blockId: 'N04',
    familyTree: '인도유럽어족 > 서게르만어군 > 알레만어파 > 슈바벤 방언 (Schwäbisch)',
    substrates: '알레만 고유어 + -le 지소사 + st→scht 구개음화',
    items: [
      { word: 'jetzetle', meaningKo: '바로 지금', meaningEn: 'right now', originTag: '슈바벤 -le 지소사', originHex: '#6EE7B7', etymologyNote: 'jetzt + 슈바벤 상징 지소 접미사 -le가 결합한 친근한 표현' },
      { word: 'Brötle', meaningKo: '작은 빵', meaningEn: 'bread roll', originTag: '슈바벤 -le 지소사', originHex: '#6EE7B7', etymologyNote: '표준 Brötchen(-chen) 대신 남서부 특유 -le 접미사 사용' },
      { word: 'isch', meaningKo: '~이다', meaningEn: 'is', originTag: 'st→scht 구개음화', originHex: '#6EE7B7', etymologyNote: '어중·어말 st가 scht/sch로 구개음화되는 슈바벤 대표 특징' },
      { word: 'guat', meaningKo: '좋은/맛있는', meaningEn: 'good', originTag: '알레만 이중모음', originHex: '#6EE7B7', etymologyNote: '중세 고지 독일어 guot의 이중모음을 보존한 슈바벤 정통 발음' },
    ],
  },
  N05: {
    blockId: 'N05',
    familyTree: '아프로아시아어족 > 셈어파 > 아랍어 > 이집트 구어 방언 (المصرية / Masri)',
    substrates: '고전 아랍어 + 콥트어 기층 + 오스만 튀르크·프랑스·이탈리아 차용어',
    items: [
      { word: 'دلوقتي', meaningKo: '지금', meaningEn: 'now', originTag: '이집트 융합어', originHex: '#FDE68A', etymologyNote: '고전 아랍어 ذا الوقت(이 시간)이 카이로 구어에서 한 단어로 융합' },
      { word: 'العيش', meaningKo: '빵', meaningEn: 'bread (life)', originTag: '이집트 고유 의미', originHex: '#FDE68A', etymologyNote: '표준 아랍어 عيش(삶·생명)가 이집트에서는 빵(خبز)을 뜻함' },
      { word: 'قوي', meaningKo: '매우', meaningEn: 'very', originTag: '이집트 부사화', originHex: '#FDE68A', etymologyNote: '강한(قوي)이 이집트 구어에서 [ʔawi]로 발음되며 "매우"를 뜻함' },
      { word: 'إزيك', meaningKo: '잘 지내?', meaningEn: 'how are you', originTag: '카이로 핵심 인사', originHex: '#FDE68A', etymologyNote: 'أي زيّك(네 상태가 어떠니)에서 유래한 이집트 대표 인사말' },
    ],
  },
  N06: {
    blockId: 'N06',
    familyTree: '아프로아시아어족 > 셈어파 > 아랍어 > 걸프·카타르 방언 (القطرية / Khaliji)',
    substrates: '아라비아 반도 베두인 아랍어 + 페르시아어·힌디어·영어 해사 무역 어휘',
    items: [
      { word: 'الحين', meaningKo: '지금', meaningEn: 'now', originTag: '걸프 아랍어', originHex: '#FCD34D', etymologyNote: 'الْحِين(이 시점)이 카타르·걸프 지역 표준 "지금" 표현으로 정착' },
      { word: 'وايد', meaningKo: '매우/많이', meaningEn: 'very / much', originTag: '걸프 y-변이', originHex: '#FCD34D', etymologyNote: 'وَاجِد(풍부한)에서 걸프 특유 ج→ي(y) 음운 변이를 거친 대표 부사' },
      { word: 'زين', meaningKo: '좋은/멋진', meaningEn: 'good / fine', originTag: '고유 셈어근', originHex: '#FCD34D', etymologyNote: 'زَيْن(아름다움·좋음)이 걸프 구어에서 만능 긍정 형용사로 사용됨' },
      { word: 'شلونك', meaningKo: '어떻게 지내?', meaningEn: 'how are you', originTag: '걸프 축약구', originHex: '#FCD34D', etymologyNote: 'أي شيء لونك(네 빛깔이 어떠니)에서 온 걸프권 친근한 인사' },
    ],
  },
  N07: {
    blockId: 'N07',
    familyTree: '중국티베트어족 > 티베트버마어파 > 중앙 티베트어 (라싸 방언 · བོད་སྐད་)',
    substrates: '고전 티베트 문어 정서법(7세기 톤미 삼보타) + 라싸 현대 성조·음운',
    items: [
      { word: 'བཀྲ་ཤིས་བདེ་ལེགས', meaningKo: '안녕하세요 (길상)', meaningEn: 'Tashi Delek', originTag: '고전 티베트어', originHex: '#F3D5F9', etymologyNote: 'བཀྲ་ཤིས(길상) + བདེ་ལེགས(평안) — 묵음 접두자를 통해 라싸음 [tashi delek] 형성' },
      { word: 'བག་ལེབ', meaningKo: '빵', meaningEn: 'bread', originTag: '티베트 생활어', originHex: '#F3D5F9', etymologyNote: '밀가루 반죽(བག) + 납작한 형태(ལེབ)에서 유래한 티베트 빵 명칭' },
      { word: 'ཞིམ་པོ', meaningKo: '맛있는', meaningEn: 'delicious', originTag: '고유 티베트어', originHex: '#F3D5F9', etymologyNote: '어근 ཞིམ(맛있다) + 형용사 명사화 접미사 པོ 결합' },
      { word: 'ད་ལྟ', meaningKo: '지금', meaningEn: 'now', originTag: '고유 티베트어', originHex: '#F3D5F9', etymologyNote: 'ད་(현재) + ལྟ(보다/시점)가 결합된 시간 부사 [tanta]' },
    ],
  },
  N08: {
    blockId: 'N08',
    familyTree: '크라다이어족 > 따이어파 > 남서따이어군 > 표준 태국어 (ภาษาไทย)',
    substrates: '원시 따이 고유어(5성조·SVO) + 팔리어·산스크리트어·고대 크메르어 차용',
    items: [
      { word: 'ขนมปัง', meaningKo: '빵', meaningEn: 'bread', originTag: '태국+프랑스 차용', originHex: '#C4FAF8', etymologyNote: 'ขนม(과자·떡) + 프랑스어 pain(빵)이 결합한 혼종 어휘' },
      { word: 'อร่อย', meaningKo: '맛있는', meaningEn: 'delicious', originTag: '고유 태국어', originHex: '#C4FAF8', etymologyNote: '태국 일상 회화에서 가장 빈번히 쓰이는 미각 형용사 [a-roi]' },
      { word: 'ตอนนี้', meaningKo: '지금', meaningEn: 'right now', originTag: '고유 따이어', originHex: '#C4FAF8', etymologyNote: 'ตอน(구간·때) + นี้(이)가 결합한 시간 표현 [ton-ni]' },
      { word: 'มาก', meaningKo: '매우', meaningEn: 'very / much', originTag: '고유 따이어', originHex: '#C4FAF8', etymologyNote: '형용사 뒤에서 정도를 강조하는 태국어 핵심 부사 [mak]' },
    ],
  },
  N09: {
    blockId: 'N09',
    familyTree: '오스트로아시아어족 > 몬크메르어파 > 크메르어 (ភាសាខ្មែរ)',
    substrates: '고대 앙코르 크메르어(비성조·2레지스터 모음) + 산스크리트어·팔리어·프랑스어',
    items: [
      { word: 'នំប៉័ង', meaningKo: '빵', meaningEn: 'bread', originTag: '크메르+프랑스', originHex: '#D9ED92', etymologyNote: 'នំ(떡·빵) + 프랑스어 pain에서 유래한 캄보디아 바게트/빵 명칭' },
      { word: 'ឆ្ងាញ់', meaningKo: '맛있는', meaningEn: 'delicious', originTag: '고유 크메르어', originHex: '#D9ED92', etymologyNote: '몬크메르 고유 어근으로 이중 자음군(ឆ្ង)과 경구개 비음 받침 보존' },
      { word: 'ឥឡូវនេះ', meaningKo: '지금', meaningEn: 'now', originTag: '고유 크메르어', originHex: '#D9ED92', etymologyNote: 'ឥឡូវ(현재) + នេះ(이) 결합으로 "바로 지금"을 표현' },
      { word: 'ណាស់', meaningKo: '매우', meaningEn: 'very', originTag: '고유 크메르어', originHex: '#D9ED92', etymologyNote: '형용사 뒤에서 최상 강조를 만드는 크메르 핵심 정도 부사' },
    ],
  },
  N10: {
    blockId: 'N10',
    familyTree: '튀르크어족 > 오구즈어파 > 표준 터키어 (Türkçe)',
    substrates: '원시 튀르크어(교착어·모음조화·SOV) + 아랍어·페르시아어·프랑스어 차용',
    items: [
      { word: 'ekmek', meaningKo: '빵', meaningEn: 'bread', originTag: '고유 튀르크어', originHex: '#93C5FD', etymologyNote: '고대 튀르크어 etmek(반죽·빵)에서 유래한 튀르키예 주식 명칭' },
      { word: 'fırın', meaningKo: '빵집/화덕', meaningEn: 'bakery / oven', originTag: '그리스·라틴 차용', originHex: '#93C5FD', etymologyNote: '라틴어 furnus(오븐)가 비잔틴 그리스어를 거쳐 터키어에 정착' },
      { word: 'şimdi', meaningKo: '지금', meaningEn: 'now', originTag: '고유 튀르크어', originHex: '#93C5FD', etymologyNote: '고대 튀르크어 *şu emdi(바로 이 때)가 융합된 시간 부사' },
      { word: 'lezzetli', meaningKo: '맛있는', meaningEn: 'delicious', originTag: '아랍어+터키접미사', originHex: '#93C5FD', etymologyNote: '아랍어 لذة(맛·즐거움) + 터키어 소유 형용사 접미사 -li 결합' },
    ],
  },
  N11: {
    blockId: 'N11',
    familyTree: '인도유럽어족 > 인도이란어파 > 서이란어군 > 타지크 페르시아어 (Тоҷикӣ)',
    substrates: '고전 페르시아어(키릴 정서법) + 아랍어·튀르크(우즈벡)어·러시아어 접촉',
    items: [
      { word: 'нон', meaningKo: '빵', meaningEn: 'bread', originTag: '고유 이란어', originHex: '#D8F3DC', etymologyNote: '중세 페르시아어 nān에서 직계 계승되어 중앙아시아 전역으로 확산' },
      { word: 'нонвойхона', meaningKo: '빵집', meaningEn: 'bakery', originTag: '페르시아 복합어', originHex: '#D8F3DC', etymologyNote: 'нонвой(제빵사) + хона(집) — 우즈벡어 новвойхона의 직접 기원' },
      { word: 'болаззат', meaningKo: '맛있는', meaningEn: 'delicious', originTag: '페르시아+아랍어', originHex: '#D8F3DC', etymologyNote: '페르시아어 전치사 бо(~와 함께) + 아랍어 лаззат(맛) 결합' },
      { word: 'ҳоло', meaningKo: '지금', meaningEn: 'now', originTag: '페르시아·아랍어', originHex: '#D8F3DC', etymologyNote: '페르시아어 حالا(hālā, 지금)의 타지크 키릴 정서법 표기' },
    ],
  },
  N37: {
    blockId: 'N37',
    familyTree: '인도유럽어족 > 서게르만어군 > 저지프랑크어 > 표준 네덜란드어',
    substrates: '고대 저지프랑크 고유어 + 중세 프랑스어·독일어·라틴어 차용',
    items: [
      { word: 'brood', meaningKo: '빵', meaningEn: 'bread', originTag: '서게르만 고유어', originHex: '#FFE8CC', etymologyNote: '원시 게르만어 *braudą(독일어 Brot, 영어 bread와 동원)' },
      { word: 'bakkerij', meaningKo: '빵집', meaningEn: 'bakery', originTag: '게르만+프랑스접미', originHex: '#FFE8CC', etymologyNote: 'bakken(굽다) + 로망스계 장소 접미사 -erij 결합' },
      { word: 'waarheid', meaningKo: '진리', meaningEn: 'truth', originTag: '서게르만 추상명사', originHex: '#FFE8CC', etymologyNote: 'waar(참된) + 추상 접미사 -heid(독일어 Wahrheit와 동원)' },
      { word: 'ochtend', meaningKo: '아침', meaningEn: 'morning', originTag: '고유 저지프랑크', originHex: '#FFE8CC', etymologyNote: '고대 네덜란드어 *uhtand(동틀 녘)에서 계승된 고유 어휘' },
    ],
  },
  N38: {
    blockId: 'N38',
    familyTree: '인도유럽어족 > 서게르만어군 > 저지프랑크·라인-뫼즈 > 림뷔르흐 방언',
    substrates: '네덜란드어·고지독일어 전이지대(성조 대립 + ik→ich 자음추이)',
    items: [
      { word: 'ich', meaningKo: '나', meaningEn: 'I', originTag: '제2차 자음추이', originHex: '#FFD8A8', etymologyNote: '표준 네덜란드어 ik와 달리 독일어식 마찰음화(Benrath선 이남) 반영' },
      { word: 'hoes', meaningKo: '집', meaningEn: 'house', originTag: '고대 단모음 보존', originHex: '#FFD8A8', etymologyNote: '표준 huis로 이중모음화되기 전의 고대 장모음 [uː] 보존' },
      { word: 'sjoen', meaningKo: '아름다운/맑은', meaningEn: 'beautiful / clean', originTag: '구개음화(s→sj)', originHex: '#FFD8A8', etymologyNote: '표준 schoon의 어두가 림뷔르흐 특유의 sj-[ʃ]로 발음됨' },
      { word: 'kalle', meaningKo: '말하다', meaningEn: 'to speak', originTag: '라인-뫼즈 고유어', originHex: '#FFD8A8', etymologyNote: '고대 게르만어 *kallōną(영어 call과 동원)이 회화 동사로 보존' },
    ],
  },
  N39: {
    blockId: 'N39',
    familyTree: '인도유럽어족 > 서게르만어군 > 홀란드 방언군 > 북홀란드 방언',
    substrates: '서프리슬란트어 기층(sk- 보존) + 네덜란드 북부 해안 구어',
    items: [
      { word: 'skool', meaningKo: '학교', meaningEn: 'school', originTag: '프리슬란트 기층(sk)', originHex: '#FFEC99', etymologyNote: '표준 school[sxoːl] 대신 어두 sk- 파열음을 보존한 북홀란드 특징' },
      { word: 'wèter', meaningKo: '물', meaningEn: 'water', originTag: '북홀란드 개음화', originHex: '#FFEC99', etymologyNote: '표준 water의 장모음 a가 북홀란드 특유의 전설 모음 è로 변함' },
      { word: 'hois', meaningKo: '집', meaningEn: 'house', originTag: '해안 이중모음', originHex: '#FFEC99', etymologyNote: '표준 huis의 전설 원순 이중모음이 개구도 높은 oi로 실현' },
      { word: 'mörge', meaningKo: '내일/아침', meaningEn: 'tomorrow', originTag: '어말 -n 탈락', originHex: '#FFEC99', etymologyNote: '표준 morgen에서 어말 비음 -n 탈락과 원순모음화 결합' },
    ],
  },
  N40: {
    blockId: 'N40',
    familyTree: '인도유럽어족 > 북게르만어군 > 동노르드어 > 스웨덴 달라르나 방언',
    substrates: '고대 노르드어 이중모음(ei/au/ai) 보존 + 고대 룬문자 전승지 방언',
    items: [
      { word: 'heim', meaningKo: '집/고향', meaningEn: 'home', originTag: '고대 노르드 이중모음', originHex: '#D0EBFF', etymologyNote: '표준 hem과 달리 고대 노르드어 heimr의 이중모음 ei를 원형 보존' },
      { word: 'haus', meaningKo: '집', meaningEn: 'house', originTag: '달라르나 이중모음화', originHex: '#D0EBFF', etymologyNote: '고대 장모음 ū(표준 hus)가 au로 분화된 달라르나 핵심 음운' },
      { word: 'myttjy', meaningKo: '매우/많이', meaningEn: 'very / much', originTag: '북게르만 구개음화', originHex: '#D0EBFF', etymologyNote: '표준 mycket의 어중 k가 경구개 파찰음으로 변한 중부 내륙형' },
      { word: 'skaug', meaningKo: '숲', meaningEn: 'forest', originTag: '고대 노르드어', originHex: '#D0EBFF', etymologyNote: '표준 skog(숲)가 고대 이중모음 au를 유지한 북유럽 고어형' },
    ],
  },
  N41: {
    blockId: 'N41',
    familyTree: '인도유럽어족 > 북게르만어군 > 서노르드어 > 북부 노르웨이어 (Nordnorsk)',
    substrates: '고대 서노르드어 + 북극권 어업 어휘 + 사미어 접촉 영향',
    items: [
      { word: 'æ', meaningKo: '나', meaningEn: 'I', originTag: '북부 노르웨이 상징', originHex: '#A5D8FF', etymologyNote: '표준 보크몰 jeg가 북부 전역에서 단모음 æ로 축약된 1인칭 대명사' },
      { word: 'ikkje', meaningKo: '아니다', meaningEn: 'not', originTag: '구개음화 부정사', originHex: '#A5D8FF', etymologyNote: '표준 ikke의 k가 구개음화된 형태(고대 노르드어 ekki에서 유래)' },
      { word: 'ka', meaningKo: '무엇', meaningEn: 'what', originTag: 'hv- → k- 변화', originHex: '#A5D8FF', etymologyNote: '표준 hva의 어두 hv-가 북부·서부 노르웨이에서 k-로 변화' },
      { word: 'dåkker', meaningKo: '너희들', meaningEn: 'you (pl.)', originTag: '서노르드 고유형', originHex: '#A5D8FF', etymologyNote: '표준 dere 대신 고대 여격·대격에서 발달한 북부 노르웨이 복수 대명사' },
    ],
  },
  N42: {
    blockId: 'N42',
    familyTree: '우랄어족 > 발트핀어군 > 동부 핀란드어 > 사보 방언 (Savon murre)',
    substrates: '고유 발트핀어(장모음 이중모음화 + 모음 삽입 Svarabhakti + 자음 중복)',
    items: [
      { word: 'miä', meaningKo: '나', meaningEn: 'I', originTag: '동부 핀란드 고유형', originHex: '#C7F9CC', etymologyNote: '표준 minä에서 n이 탈락하고 부드럽게 이어지는 사보·카렐리아 대명사' },
      { word: 'moa', meaningKo: '땅/나라', meaningEn: 'land / earth', originTag: '사보 이중모음(aa→oa)', originHex: '#C7F9CC', etymologyNote: '표준 maa의 장모음 aa가 사보 방언에서 oa로 분화된 대표 음운' },
      { word: 'kylymä', meaningKo: '차가운', meaningEn: 'cold', originTag: '모음 삽입(Svarabhakti)', originHex: '#C7F9CC', etymologyNote: '표준 kylmä의 자음군 l-m 사이에 모음 y가 삽입되어 부드럽게 발음' },
      { word: 'hyvvää', meaningKo: '좋은', meaningEn: 'good', originTag: '사보 자음중복', originHex: '#C7F9CC', etymologyNote: '표준 hyvää의 단자음 v가 강세 모음 뒤에서 장자음 vv로 강화됨' },
    ],
  },
  N43: {
    blockId: 'N43',
    familyTree: '인도유럽어족 > 동슬라브어군 > 북부 러시아 방언 > 백해 포모르 방언',
    substrates: '고대 노브고로드 공화국 방언(오카니예·초카니예) + 발트핀 기층 어휘',
    items: [
      { word: 'баско', meaningKo: '매우 아름답게/훌륭히', meaningEn: 'very / beautifully', originTag: '포모르·우랄 고유어', originHex: '#BDE0FE', etymologyNote: '북부 러시아·백해 연안에서 "아름답다·매우" 뜻으로 쓰이는 상징 부사' },
      { word: 'баять', meaningKo: '이야기하다', meaningEn: 'to speak / narrate', originTag: '고대 동슬라브어', originHex: '#BDE0FE', etymologyNote: '원시 슬라브어 *bajati(이야기·주문)가 포모르 구술 전통에 보존' },
      { word: 'целовек', meaningKo: '사람', meaningEn: 'person', originTag: '초카니예(ч→ц)', originHex: '#BDE0FE', etymologyNote: '고대 노브고로드 방언 이래 ч와 ц가 합류한 북부 포모르 핵심 음운' },
      { word: 'нынце', meaningKo: '지금', meaningEn: 'now', originTag: '고대 슬라브 시간부사', originHex: '#BDE0FE', etymologyNote: '고대 러시아어 нынѣ(지금) + 초카니예 변화형' },
    ],
  },
  N44: {
    blockId: 'N44',
    familyTree: '우랄어족 > 발트핀어군 > 남발트핀 > 표준 에스토니아어 (Eesti keel)',
    substrates: '원시 우랄·발트핀 고유어(Q1/Q2/Q3 3단계 음장) + 중세 저지독일어 차용',
    items: [
      { word: 'leib', meaningKo: '호밀빵', meaningEn: 'bread', originTag: '발트핀(고대게르만)', originHex: '#A0E7E5', etymologyNote: '핀란드어 leipä와 동원이나 어말 모음이 탈락한 에스토니아 특유형' },
      { word: 'tõde', meaningKo: '진리', meaningEn: 'truth', originTag: '고유 우랄어(õ모음)', originHex: '#A0E7E5', etymologyNote: '에스토니아 고유 비원순 중설모음 õ를 품은 핵심 철학 어휘' },
      { word: 'valgus', meaningKo: '빛', meaningEn: 'light', originTag: '고유 발트핀어', originHex: '#A0E7E5', etymologyNote: '핀란드어 valo(빛)와 동원인 원시 발트핀어 *valkeda에서 파생' },
      { word: 'hommik', meaningKo: '아침', meaningEn: 'morning', originTag: '고유 발트핀어', originHex: '#A0E7E5', etymologyNote: '핀란드어 huomen(내일·아침)과 같은 원시 발트핀어 어근 계승' },
    ],
  },
  N45: {
    blockId: 'N45',
    familyTree: '인도유럽어족 > 서게르만어군 > 최상부 알레만어 > 스위스 발리스 방언',
    substrates: '고대 고지독일어 완전모음(-u/-ä) 보존 + 알프스 고산 지형 어휘',
    items: [
      { word: 'Huus', meaningKo: '집', meaningEn: 'house', originTag: '중세 장모음 보존', originHex: '#E9F5DB', etymologyNote: '표준 독일어 Haus 이중모음화가 일어나지 않은 알레만 고형' },
      { word: 'Chind', meaningKo: '아이', meaningEn: 'child', originTag: '어두 k→ch 마찰화', originHex: '#E9F5DB', etymologyNote: '최상부 알레만어 특유의 어두 무성 연구개 마찰음 [x] 발음' },
      { word: 'redu', meaningKo: '말하다', meaningEn: 'to speak', originTag: '고대 어미 -u 보존', originHex: '#E9F5DB', etymologyNote: '고대 고지독일어의 완전모음 어미(-u)를 현대까지 유지한 발리스 보물' },
      { word: 'fescht', meaningKo: '매우/단단히', meaningEn: 'very / firm', originTag: '알레만 st→scht', originHex: '#E9F5DB', etymologyNote: '어중·어말의 모든 st가 scht[ʃt]로 발음되는 스위스 알레만 특징' },
    ],
  },
  N46: {
    blockId: 'N46',
    familyTree: '인도유럽어족 > 헬레닉어파 > 아티카·이오니아 기반 > 코이네 그리스어',
    substrates: '고전 아티카 그리스어 + 헬레니즘 공용어(신약·70인역 문헌 어휘)',
    items: [
      { word: 'ἀλήθεια', meaningKo: '진리(숨겨지지 않음)', meaningEn: 'truth', originTag: '고전 헬레닉 철학어', originHex: '#C5F6FA', etymologyNote: '부정접두사 ἀ- + λήθη(망각·은폐) — "베일이 벗겨진 진실" 어원' },
      { word: 'ἄρτος', meaningKo: '빵', meaningEn: 'bread', originTag: '코이네 핵심 명사', originHex: '#C5F6FA', etymologyNote: '신약·고대 지중해 문헌에서 일용할 양식을 뜻하는 대표 명사' },
      { word: 'φῶς', meaningKo: '빛', meaningEn: 'light', originTag: '고유 헬레닉어', originHex: '#C5F6FA', etymologyNote: '호메로스 φάος에서 축약되어 영어 photo-/phosphorus의 어원이 됨' },
      { word: 'νοῦς', meaningKo: '지성/마음', meaningEn: 'mind / intellect', originTag: '고전 그리스 철학', originHex: '#C5F6FA', etymologyNote: '아티카 νόος의 축약형으로 이성·통찰·정신을 뜻하는 핵심 개념' },
    ],
  },
  N47: {
    blockId: 'N47',
    familyTree: '아프리카아시아어족 > 셈어파 > 북서셈어군 > 가나안어 > 성서 히브리어',
    substrates: '3자음 어근 체계(Shoresh) + 티베리아 모음부호(니쿠드) + 아람어 접촉',
    items: [
      { word: 'אֱמֶת', meaningKo: '진리/신실함', meaningEn: 'truth', originTag: '3자음 어근 א-מ-ן', originHex: '#E7D8FF', etymologyNote: '어근 אמן(견고하다·믿다, 아멘의 어원)에서 파생된 성서 핵심어' },
      { word: 'לֶחֶם', meaningKo: '빵/양식', meaningEn: 'bread', originTag: '북서셈 고유어', originHex: '#E7D8FF', etymologyNote: '베들레헴(בֵּית לֶחֶם, 빵의 집) 지명의 어원이 된 셈어 핵심 어휘' },
      { word: 'אוֹר', meaningKo: '빛', meaningEn: 'light', originTag: '성서 창세 어휘', originHex: '#E7D8FF', etymologyNote: '창세기 "빛이 있으라(יְהִי אוֹר)"의 기본 어근 א-ו-ר' },
      { word: 'לֵב', meaningKo: '마음/중심', meaningEn: 'heart / mind', originTag: '원시 셈어 *libb-', originHex: '#E7D8FF', etymologyNote: '아랍어 lubb(핵심)와 동원으로 고대 히브리 사고에서 지성과 감정의 좌소' },
    ],
  },
  N48: {
    blockId: 'N48',
    familyTree: '인도유럽어족 > 발트슬라브어파 > 동발트어군 > 라트비아어 (여성 전담 ♀)',
    substrates: '원시 발트어(장모음 ā·ē·ī·ū + 제1음절 강세) + 리보니아어(우랄) 기층',
    items: [
      { word: 'maize', meaningKo: '빵', meaningEn: 'bread', originTag: '고유 동발트어', originHex: '#FFCCD5', etymologyNote: '고대 프로이센어 geits와 대비되는 라트비아 고유 주식 어휘' },
      { word: 'patiesība', meaningKo: '진리', meaningEn: 'truth', originTag: '발트 추상파생', originHex: '#FFCCD5', etymologyNote: 'patiess(참된) + 추상명사 접미사 -ība 결합(리투아니아어 tiesa와 동원)' },
      { word: 'gaisma', meaningKo: '빛', meaningEn: 'light', originTag: '원시 발트어', originHex: '#FFCCD5', etymologyNote: '고대 인도유럽어 어근 *gʰōy-(빛나다)에서 유래한 발트 핵심어' },
      { word: 'prāts', meaningKo: '마음/지성', meaningEn: 'mind', originTag: '발트슬라브 동원', originHex: '#FFCCD5', etymologyNote: '리투아니아어 protas(지성)와 대응하며 장모음 ā를 보존' },
    ],
  },
  N49: {
    blockId: 'N49',
    familyTree: '인도유럽어족 > 발트슬라브어파 > 동발트어군 > 리투아니아어 (49왕관 👑)',
    substrates: '인도유럽조어(PIE)의 고형 격어미(7격)·고저성조를 가장 충실히 보존한 산 고전어',
    items: [
      { word: 'duona', meaningKo: '호밀빵', meaningEn: 'bread', originTag: '고대 인도유럽 어근', originHex: '#FFE066', etymologyNote: '산스크리트어 dhānā(곡식)·PIE *dʰoHnéh₂를 고스란히 간직한 보석 어휘' },
      { word: 'tiesa', meaningKo: '진리/정의', meaningEn: 'truth', originTag: '고유 발트어', originHex: '#FFE066', etymologyNote: 'tiesus(곧은·바른)에서 파생된 리투아니아 핵심 철학 명사' },
      { word: 'šviesa', meaningKo: '빛', meaningEn: 'light', originTag: 'PIE *ḱweyt- 직계', originHex: '#FFE066', etymologyNote: '산스크리트어 śvetá(희다)·러시아어 свет(빛)와 직계 동원' },
      { word: 'protas', meaningKo: '지성/마음', meaningEn: 'mind / reason', originTag: '발트 7격 보존', originHex: '#FFE066', etymologyNote: '주격 남성 단수 어미 -as(산스크리트 -aḥ, 라틴 -us 대응) 원형 유지' },
    ],
  },
};
