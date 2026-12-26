/**
 * 금수봉황룡 · GPDMEDICINE
 * B07 상트페테르부르크 사투리 V10 마스터 엔진 (강세 선행 파싱 → 현지인 정음 7단계 P2G)
 * 파이프라인:
 *   1) translateToSpbLexicon()  -> ① 블록7 번역본 전광판 (22대 SPb 어휘 + 성·수·격 자동 일치)
 *   2) markWordWithStress()     -> ② 블록7 강세문장 (전 단어 U+0301 악센트 확정, ё 고유강세 보호)
 *   3) compileSpbMaster()       -> ③ 블록7 TTS읽힘문장 (강세 위치 선행 파싱 → 7단계 현지인 정음 P2G)
 *
 * 핵심 불변 규범:
 *   - 제1 강세전 음절(curV === stressVowelIdx - 1)에서만 에까니예(ьэ/йэ/э/че) 발동
 *   - 제2+ 강세전(Петербу́рг, перево́д, деревя́нный), 강세 후(о́чень, ве́чер, вку́сные), и(лиса́) 절대 차단
 */

import { resolveUniversalRussianStressIndex } from './spbUniversalStressCompiler';
import { applySpbForeignLoanwordOkanye } from './spbAlive2IceEngine';

export const SPB_V10_CACHE_PREFIX = 'gpd_v100_spb_pincette_v3::';

export type SpbCoachMode =
  | 'native_standard'     // 현대 상트페테르부르크 현지인 정음 (기본 추천, 0.98x)
  | 'native_enhanced'     // 레닌그라드 인텔리겐치아 (자음 경계·에까니예·если→эсли 강화, 0.97x)
  | 'classic_1920s'       // 1920년대 고전 지식인 (что→ч-то, чтобы→ч-тобы, если→эсли 포함, 0.97x)
  | 'salon_aristocrat';   // 제정 페테르부르크 살롱 귀족 (0.96x 평탄 억양)

export interface SpbMasterFeatureFlags {
  enableLexicon?: boolean;
  enableEkanye?: boolean;
  enableChnPreservation?: boolean;
  enableShchAffricate?: boolean;
  enableHardForeignE?: boolean;
  /** True when 상단 '외래어 о ON' 토글 + 극강(ultra_classic) 모드에서 по-эт/ради-о/со-нет 보존 */
  enableForeignO?: boolean;
  enableHardZhzAndZhi?: boolean;
  enableClassicalChto?: boolean;
  /** True when ❄️ 살아숨쉰2 handles Baltic Okanye + global Е/Я rules directly after Alive1 consonant/lexicon rules */
  deferEYaToAlive2?: boolean;
}

export interface SpbMasterLexicalHit {
  moscowForm: string;
  spbForm: string;
  category: string;
  noteKo: string;
}

export interface SpbWordRuleReport {
  original: string;
  stressed: string;
  ttsForm: string;
  stressVowelIdx: number;
  syllableCount: number;
  rules: string[];
  coachTip?: string;
}

export interface SpbMasterResult {
  displayText: string;     // ① 블록7 번역본 전광판
  stressedText: string;    // ② 블록7 강세문장 (U+0301)
  ttsText: string;         // ③ 블록7 TTS읽힘문장
  wordReports: SpbWordRuleReport[];
  lexicalHits: SpbMasterLexicalHit[];
  audioConfig: {
    playbackRate: number;
    preservesPitch: boolean;
  };
  cacheKeyPrefix: string;
}

const VOWEL_RE = /[аеёиоуыэюя]/i;
const HARD_SIBILANTS = new Set(['ж', 'ш', 'ц']);
const CYR_BOUNDARY_L = '(?<![А-Яа-яЁё])';
const CYR_BOUNDARY_R = '(?![А-Яа-яЁё])';

function cyrPhraseRx(pattern: string): RegExp {
  return new RegExp(`${CYR_BOUNDARY_L}(?:${pattern})${CYR_BOUNDARY_R}`, 'gi');
}

interface SpbLexiconRule {
  rx: RegExp;
  replacement: string;
  noteKo: string;
}

// 1단계: SPb 전용 22대 어휘 치환 (키릴 안전 경계 + 성·수·격 자동 일치 구문 최우선)
const SPB_LEXICON_RULES: SpbLexiconRule[] = [
  // батон / белый хлеб → булка (여성형 성·격 자동 일치)
  { rx: cyrPhraseRx('т[ёе]плый\\s+батон'), replacement: 'тёплая булка', noteKo: '피테르 제과 어휘 + 여성형 성일치 (батон→булка)' },
  { rx: cyrPhraseRx('т[ёе]плый\\s+булка'), replacement: 'тёплая булка', noteKo: '피테르 여성형 성일치 보정 (тёплая булка)' },
  { rx: cyrPhraseRx('свежий\\s+батон'), replacement: 'свежая булка', noteKo: '피테르 제과 어휘 + 여성형 성일치 (батон→булка)' },
  { rx: cyrPhraseRx('свежий\\s+булка'), replacement: 'свежая булка', noteKo: '피테르 여성형 성일치 보정 (свежая булка)' },
  { rx: cyrPhraseRx('белый\\s+хлеб'), replacement: 'булка', noteKo: '상트페테르부르크에서 흰 빵은 булка' },
  { rx: cyrPhraseRx('белого\\s+хлеба'), replacement: 'булки', noteKo: '생격 치환 (белого хлеба→булки)' },
  { rx: cyrPhraseRx('батона'), replacement: 'булки', noteKo: '생격 치환 (батона→булки)' },
  { rx: cyrPhraseRx('батону'), replacement: 'булке', noteKo: '여격 치환 (батону→булке)' },
  { rx: cyrPhraseRx('батоном'), replacement: 'булкой', noteKo: '조격 치환 (батоном→булкой)' },
  { rx: cyrPhraseRx('батоне'), replacement: 'булке', noteKo: '전치격 치환 (батоне→булке)' },
  { rx: cyrPhraseRx('батоны'), replacement: 'булки', noteKo: '복수형 치환 (батоны→булки)' },
  { rx: cyrPhraseRx('батон'), replacement: 'булка', noteKo: '피테르 제과 어휘 (батон→булка)' },

  // подъезд → парадная (성·격 자동 일치)
  { rx: cyrPhraseRx('в\\s+этом\\s+подъезде'), replacement: 'в этой парадной', noteKo: '지시사 여성형 일치 (в этой парадной)' },
  { rx: cyrPhraseRx('у\\s+этого\\s+подъезда'), replacement: 'у этой парадной', noteKo: '지시사 여성형 일치 (у этой парадной)' },
  { rx: cyrPhraseRx('чистый\\s+подъезд'), replacement: 'чистая парадная', noteKo: '형용사 여성형 일치 (чистая парадная)' },
  { rx: cyrPhraseRx('старый\\s+подъезд'), replacement: 'старая парадная', noteKo: '형용사 여성형 일치 (старая парадная)' },
  { rx: cyrPhraseRx('новый\\s+подъезд'), replacement: 'новая парадная', noteKo: '형용사 여성형 일치 (новая парадная)' },
  { rx: cyrPhraseRx('подъезде'), replacement: 'парадной', noteKo: '피테르 건축 어휘 전치격 (подъезде→парадной)' },
  { rx: cyrPhraseRx('подъезда'), replacement: 'парадной', noteKo: '피테르 건축 어휘 생격 (подъезда→парадной)' },
  { rx: cyrPhraseRx('подъездом'), replacement: 'парадной', noteKo: '피테르 건축 어휘 조격 (подъездом→парадной)' },
  { rx: cyrPhraseRx('подъезду'), replacement: 'парадной', noteKo: '피테르 건축 어휘 여격 (подъезду→парадной)' },
  { rx: cyrPhraseRx('подъезды'), replacement: 'парадные', noteKo: '피테르 건축 어휘 복수 (подъезды→парадные)' },
  { rx: cyrPhraseRx('подъезд'), replacement: 'парадная', noteKo: '피테르 대표 어휘 (подъезд→парадная)' },

  // бордюр → поребрик
  { rx: cyrPhraseRx('бордюре'), replacement: 'поребрике', noteKo: '피테르 도로 어휘 전치격 (бордюре→поребрике)' },
  { rx: cyrPhraseRx('бордюра'), replacement: 'поребрика', noteKo: '피테르 도로 어휘 생격 (бордюра→поребрика)' },
  { rx: cyrPhraseRx('бордюром'), replacement: 'поребриком', noteKo: '피테르 도로 어휘 조격 (бордюром→поребриком)' },
  { rx: cyrPhraseRx('бордюру'), replacement: 'поребрику', noteKo: '피테르 도로 어휘 여격 (бордюру→поребрику)' },
  { rx: cyrPhraseRx('бордюры'), replacement: 'поребрики', noteKo: '피테르 도로 어휘 복수 (бордюры→поребрики)' },
  { rx: cyrPhraseRx('бордюр'), replacement: 'поребрик', noteKo: '피테르 대표 어휘 (бордюр→поребрик)' },

  // пончик / пончики → пышка / пышки
  { rx: cyrPhraseRx('пончики'), replacement: 'пышки', noteKo: '피테르 명물 도넛 복수 (пончики→пышки)' },
  { rx: cyrPhraseRx('пончиков'), replacement: 'пышек', noteKo: '피테르 명물 도넛 생격복수 (пончиков→пышек)' },
  { rx: cyrPhraseRx('пончикам'), replacement: 'пышкам', noteKo: '피테르 명물 도넛 여격복수 (пончикам→пышкам)' },
  { rx: cyrPhraseRx('пончиками'), replacement: 'пышками', noteKo: '피테르 명물 도넛 조격복수 (пончиками→пышками)' },
  { rx: cyrPhraseRx('пончика'), replacement: 'пышки', noteKo: '피테르 명물 도넛 생격 (пончика→пышки)' },
  { rx: cyrPhraseRx('пончик'), replacement: 'пышка', noteKo: '피테르 명물 도넛 단수 (пончик→пышка)' },

  // шаурма → шаверма
  { rx: cyrPhraseRx('шаурму'), replacement: 'шаверму', noteKo: '피테르 길거리 음식 대격 (шаурму→шаверму)' },
  { rx: cyrPhraseRx('шаурмы'), replacement: 'шавермы', noteKo: '피테르 길거리 음식 생격 (шаурмы→шавермы)' },
  { rx: cyrPhraseRx('шаурмой'), replacement: 'шавермой', noteKo: '피테르 길거리 음식 조격 (шаурмой→шавермой)' },
  { rx: cyrPhraseRx('шаурма'), replacement: 'шаверма', noteKo: '피테르 대표 어휘 (шаурма→шаверма)' },

  // курица → кура
  { rx: cyrPhraseRx('курицу'), replacement: 'куру', noteKo: '피테르 생활 어휘 대격 (курицу→куру)' },
  { rx: cyrPhraseRx('курицы'), replacement: 'куры', noteKo: '피테르 생활 어휘 생격 (курицы→куры)' },
  { rx: cyrPhraseRx('курицей'), replacement: 'курой', noteKo: '피테르 생활 어휘 조격 (курицей→курой)' },
  { rx: cyrPhraseRx('курица'), replacement: 'кура', noteKo: '피테르 생활 어휘 (курица→кура)' },

  // гречка → греча
  { rx: cyrPhraseRx('гречку'), replacement: 'гречу', noteKo: '피테르 식자재 대격 (гречку→гречу)' },
  { rx: cyrPhraseRx('гречки'), replacement: 'гречи', noteKo: '피테르 식자재 생격 (гречки→гречи)' },
  { rx: cyrPhraseRx('гречка'), replacement: 'греча', noteKo: '피테르 식자재 어휘 (гречка→греча)' },

  // 기타 핵심 피테르 어휘 15쌍
  { rx: cyrPhraseRx('водолазку'), replacement: 'бадлон', noteKo: '피테르 의류 어휘 (водолазку→бадлон)' },
  { rx: cyrPhraseRx('водолазка'), replacement: 'бадлон', noteKo: '피테르 의류 어휘 (водолазка→бадлон)' },
  { rx: cyrPhraseRx('половник'), replacement: 'поварёшка', noteKo: '피테르 주방 어휘 (половник→поварёшка)' },
  { rx: cyrPhraseRx('ст[ёе]рку'), replacement: 'ластик', noteKo: '피테르 문구 어휘 (стёрку→ластик)' },
  { rx: cyrPhraseRx('ст[ёе]рка'), replacement: 'ластик', noteKo: '피테르 문구 어휘 (стёрка→ластик)' },
  { rx: cyrPhraseRx('плечики'), replacement: 'вешалка', noteKo: '피테르 생활 어휘 (плечики→вешалка)' },
  { rx: cyrPhraseRx('бычок'), replacement: 'хабарик', noteKo: '피테르 구어 어휘 (бычок→хабарик)' },
  { rx: cyrPhraseRx('сквере'), replacement: 'садике', noteKo: '피테르 도시 어휘 전치격 (сквере→садике)' },
  { rx: cyrPhraseRx('сквер'), replacement: 'садик', noteKo: '피테르 도시 어휘 (сквер→садик)' },
  { rx: cyrPhraseRx('палатку'), replacement: 'ларёк', noteKo: '피테르 상점 어휘 (палатку→ларёк)' },
  { rx: cyrPhraseRx('палатка'), replacement: 'ларёк', noteKo: '피테르 상점 어휘 (палатка→ларёк)' },
  { rx: cyrPhraseRx('эстакаде'), replacement: 'виадуке', noteKo: '피테르 교통 어휘 전치격 (эстакаде→виадуке)' },
  { rx: cyrPhraseRx('эстакада'), replacement: 'виадук', noteKo: '피테르 교통 어휘 (эстакада→виадук)' },
  { rx: cyrPhraseRx('ч[ёе]рный\\s+ход'), replacement: 'чёрная лестница', noteKo: '피테르 건축 어휘 (чёрный ход→чёрная лестница)' },
  { rx: cyrPhraseRx('прихожей'), replacement: 'передней', noteKo: '피테르 주거 어휘 전치격 (прихожей→передней)' },
  { rx: cyrPhraseRx('прихожая'), replacement: 'передняя', noteKo: '피테르 주거 어휘 (прихожая→передняя)' },
];

// 핵심 강세 사전 (모든 주요 어휘 및 격변화 포함, 0-based 모음 인덱스)
const RUSSIAN_STRESS_DICT: Record<string, number> = {
  'сейчас': 1, 'этой': 0, 'этот': 0, 'эта': 0, 'это': 0, 'эти': 0,
  'булочной': 0, 'булочная': 0, 'булочную': 0,
  'тёплая': 0, 'тёплый': 0, 'тёплого': 0, 'тёплые': 0,
  'булка': 0, 'булки': 0, 'булку': 0, 'булкой': 0, 'булке': 0,
  'свежие': 0, 'свежий': 0, 'свежая': 0, 'свежего': 0,
  'пышки': 0, 'пышка': 0, 'пышек': 0, 'пышкам': 0, 'пышками': 0,
  'очень': 0, 'вкусные': 0, 'вкусный': 0, 'вкусная': 0, 'вкусное': 0,
  'петербург': 2, 'петербурга': 2, 'петербурге': 2, 'петербургу': 2,
  'перевод': 2, 'перевода': 2, 'переводе': 2,
  'переулок': 2, 'переулке': 2, 'деревянный': 2, 'деревянной': 2,
  'телефон': 2, 'телефона': 2, 'генерал': 2, 'генерала': 2,
  'леса': 1, 'лесов': 1, 'лесу': 1, 'лесом': 1, 'лиса': 1, 'лисы': 1,
  'весна': 1, 'весны': 1, 'весне': 1, 'весной': 1,
  'река': 1, 'реки': 1, 'реке': 1, 'рекой': 1,
  'земля': 1, 'земли': 1, 'земле': 1, 'землёй': 1,
  'стена': 1, 'стены': 1, 'стене': 1, 'стеной': 1,
  'сестра': 1, 'сестры': 1, 'сестре': 1, 'сестрой': 1,
  'звезда': 1, 'звезды': 1, 'звезде': 1, 'село': 1, 'села': 1, 'селу': 1,
  'тепло': 1, 'тепле': 1,
  'весьма': 1, 'теперь': 1, 'неделя': 1, 'недели': 1, 'неделе': 1,
  'несу': 1, 'несёшь': 1, 'несёт': 1, 'несём': 1,
  'летит': 1, 'лечу': 1, 'летят': 1,
  'пятно': 1, 'ряды': 1, 'вязать': 1, 'глядеть': 1,
  'часы': 1, 'часов': 1, 'щадить': 1, 'щавель': 1,
  'придать': 1, 'предать': 1, 'спиши': 1, 'спеши': 1, 'мила': 1, 'мела': 1,
  'призреть': 1, 'презреть': 1, 'прибывать': 2, 'пребывать': 2,
  'развивать': 2, 'развевать': 2,
  'ещё': 1, 'еще': 1, 'его': 1, 'ему': 1, 'едва': 1, 'еда': 1,
  'единый': 1, 'еловый': 1, 'язык': 1, 'яйцо': 1, 'январь': 1,
  'жена': 1, 'жены': 1, 'жене': 1, 'цена': 1, 'цены': 1, 'шестой': 1,
  'желток': 1, 'шептать': 1, 'ценить': 1, 'цепочка': 1,
  'жестокий': 1, 'желать': 1, 'железо': 1,
  'жалеть': 1, 'шаги': 1, 'лошадей': 2, 'жара': 1,
  'знаю': 0, 'знает': 0, 'дела': 0, 'соли': 0, 'был': 0, 'мог': 0,
  'вечер': 0, 'вечером': 0, 'ветер': 0, 'поле': 0, 'море': 0,
  'память': 0, 'время': 0, 'осень': 0, 'зелень': 0, 'девять': 0, 'десять': 0,
  'после': 0, 'может': 0, 'хочет': 0, 'чтобы': 0,
  'парадная': 1, 'парадной': 1, 'парадные': 1,
  'поребрик': 1, 'поребрике': 1, 'поребрика': 1, 'поребриком': 1,
  'шаверма': 1, 'шаверму': 1, 'шавермы': 1,
  'кура': 0, 'куру': 0, 'греча': 0, 'гречу': 0,
  'бадлон': 1, 'ластик': 0, 'вешалка': 0, 'хабарик': 1,
  'садик': 0, 'садике': 0, 'виадук': 2, 'виадуке': 2,
  'передняя': 1, 'передней': 1, 'лестница': 0, 'лестницы': 0,
  'если': 0, 'поедете': 1, 'грецию': 0, 'пролог': 1,
  'тихий': 0, 'ранний': 0, 'утренний': 0, 'туман': 1, 'медленно': 0,
  'спускался': 1, 'невой': 1, 'свет': 0, 'просачивался': 1, 'через': 0,
  'окно': 1, 'небольшой': 2, 'пекарни': 1, 'пекарне': 1, 'углу': 1, 'улицы': 0, 'улица': 0,
  'ароматный': 2, 'запах': 0, 'хлеба': 0, 'наполнил': 1, 'линия': 0,
  'путешественник': 2, 'поправил': 1, 'воротник': 2, 'пальто': 1,
  'открыл': 1, 'дверь': 0, 'поприветствовал': 2, 'меня': 1, 'тихим': 0, 'голосом': 0,
  'глава': 1, 'дождь': 0, 'дождя': 1, 'дожди': 1, 'старик': 1, 'улыбнулся': 2,
  'предложил': 2, 'чашки': 0, 'горячего': 1, 'чёрного': 0, 'чая': 0,
  'мосту': 1, 'проезжал': 2, 'трамвай': 1, 'звонили': 1, 'колокола': 3,
  'сегодня': 1, 'начинается': 2, 'путешествие': 2, 'акцента': 1, 'незнакомого': 2,
  'города': 0, 'заметки': 1, 'спокойно': 1, 'записал': 2, 'уникальный': 2,
  'словарный': 1, 'запас': 1, 'интересно': 2, 'было': 0, 'узнать': 1,
  'который': 1, 'москве': 1, 'называется': 2, 'здесь': 0,
  'помощник': 1, 'сущность': 0, 'хищник': 0, 'изящный': 1, 'мощный': 0,
  'овощной': 2, 'жилищный': 1, 'легка': 1, 'мягка': 1,
  'щука': 0, 'счастье': 0, 'вещи': 0, 'площадь': 0, 'ищу': 1,
  'тащить': 1, 'считать': 1, 'мужчина': 1, 'рассказчик': 1, 'подписчик': 1,
  'коричневый': 1, 'молочный': 1, 'прачечная': 0, 'скворечник': 1, 'яичница': 1,
  'горчичник': 1, 'копеечный': 1, 'порядочный': 1, 'подсвечник': 1,
  'перечница': 0, 'пряничный': 0, 'табачный': 1, 'цветочный': 1, 'шапочный': 0,
  'девичник': 1, 'лавочник': 0, 'отличник': 1, 'двоечник': 0,
  'конечно': 1, 'скучно': 0, 'нарочно': 1, 'пустячный': 1,
  'дрожжи': 0, 'езжу': 0, 'позже': 0, 'визжать': 1, 'брюзжать': 1,
  'можжевельник': 2, 'жужжать': 1, 'приезжать': 2, 'уезжать': 2,
  'жизнь': 0, 'машина': 1,
  'фанера': 1, 'пионер': 2, 'бассейн': 1, 'музей': 1, 'шинель': 1,
  'термин': 0, 'теннис': 0, 'прогресс': 1, 'конгресс': 1, 'пресса': 0,
  'экспресс': 1, 'энергия': 1, 'декан': 1, 'партер': 1, 'интервью': 2,
  'терапия': 2, 'паштет': 1, 'свитер': 0, 'кофе': 0, 'кафе': 1,
  'тема': 0, 'газета': 1, 'студент': 1, 'билет': 1, 'директор': 1, 'секрет': 1,
  'кремом': 0, 'семья': 1, 'берегов': 2, 'первозданных': 2,
  'всегда': 1, 'радио': 0, 'хорошо': 2, 'молоко': 2, 'молочка': 2,
  'поэт': 1, 'поэма': 1, 'поэзия': 1, 'сонет': 1, 'отель': 1, 'рояль': 1,
  'оазис': 1, 'боа': 1, 'один': 1, 'холодной': 1, 'холодный': 1,
  'водой': 1, 'вода': 1, 'погода': 1, 'родной': 1, 'собой': 1, 'само': 1,
  'дедушка': 0, 'читает': 1, 'берегу': 2, 'потом': 1, 'русский': 0,
  'тебя': 1, 'себя': 1, 'небо': 0, 'чистое': 0,
};

const CHN_EXCEPTIONS = new Set([
  'конечно', 'скучно', 'нарочно', 'пустячный', 'ильинична', 'никитична', 'кузьминична',
]);

const FOREIGN_SOFT_E_EXCEPTIONS = new Set([
  'тема', 'темы', 'теме', 'тему', 'газета', 'газеты', 'газете', 'газету',
  'текст', 'текста', 'тексте', 'студент', 'студента', 'студенты',
  'билет', 'билета', 'билеты', 'директор', 'директора', 'секрет', 'секрета',
]);

const FOREIGN_HARD_E: Record<string, string> = {
  'крем': 'крэм', 'кремом': 'крэмом', 'фанера': 'фанэра', 'пионер': 'пионэр',
  'бассейн': 'бассэйн', 'музей': 'музэй', 'шинель': 'шинэль', 'термин': 'тэрмин',
  'темп': 'тэмп', 'теннис': 'тэннис', 'прогресс': 'прогрэсс', 'конгресс': 'конгрэсс',
  'пресса': 'прэсса', 'экспресс': 'экспрэсс', 'энергия': 'энэргия',
  'декан': 'дэкан', 'партер': 'партэр', 'интервью': 'интэрвью',
  'терапия': 'тэрапия', 'паштет': 'паштэт', 'свитер': 'свитэр', 'кофе': 'кофэ', 'кафе': 'кафэ',
};

// 고빈도 무점 'ё'(е로 표기된 강세 ё 단어) 복원 사전 — B07 에까니예(ьэ) 적용 전 선행 복원 필수!
const ADJ_ENDINGS_HARD = ['ый', 'ая', 'ое', 'ого', 'ой', 'ому', 'ую', 'ым', 'ом', 'ые', 'ых', 'ыми'] as const;
const ADJ_ENDINGS_VELAR = ['ий', 'ая', 'ое', 'ого', 'ой', 'ому', 'ую', 'им', 'ом', 'ие', 'их', 'ими'] as const;

function buildAdjYoMap(stemE: string, stemYo: string, endings: readonly string[]): Record<string, string> {
  const out: Record<string, string> = {};
  for (const end of endings) {
    out[stemE + end] = stemYo + end;
  }
  return out;
}

const UNDOTTED_YO_RESTORE_MAP: Record<string, string> = {
  ...buildAdjYoMap('тепл', 'тёпл', ADJ_ENDINGS_HARD),
  ...buildAdjYoMap('свежеиспеченн', 'свежеиспечённ', ADJ_ENDINGS_HARD),
  ...buildAdjYoMap('испеченн', 'испечённ', ADJ_ENDINGS_HARD),
  ...buildAdjYoMap('зелен', 'зелён', ADJ_ENDINGS_HARD),
  ...buildAdjYoMap('черн', 'чёрн', ADJ_ENDINGS_HARD),
  ...buildAdjYoMap('желт', 'жёлт', ADJ_ENDINGS_HARD),
  ...buildAdjYoMap('темн', 'тёмн', ADJ_ENDINGS_HARD),
  ...buildAdjYoMap('тверд', 'твёрд', ADJ_ENDINGS_HARD),
  ...buildAdjYoMap('легк', 'лёгк', ADJ_ENDINGS_VELAR),
  ...buildAdjYoMap('дешев', 'дешёв', ADJ_ENDINGS_HARD),
  ...buildAdjYoMap('серьезн', 'серьёзн', ADJ_ENDINGS_HARD),
  'твердо': 'твёрдо',
  'серьезно': 'серьёзно',
  'еще': 'ещё',
  'звезды': 'звёзды', 'звездам': 'звёздам', 'звездами': 'звёздами', 'звездах': 'звёздах',
  'слезы': 'слёзы', 'слезам': 'слёзам', 'слезами': 'слёзами', 'слезах': 'слёзах',
  'идет': 'идёт', 'идешь': 'идёшь', 'идем': 'идём', 'идете': 'идёте',
  'придет': 'придёт', 'пойдет': 'пойдёт', 'уйдет': 'уйдёт', 'найдет': 'найдёт', 'пройдет': 'пройдёт', 'войдет': 'войдёт',
  'живет': 'живёт', 'живешь': 'живёшь', 'живем': 'живём', 'живете': 'живёте',
  'берет': 'берёт', 'берешь': 'берёшь', 'берем': 'берём', 'берете': 'берёте',
  'дает': 'даёт', 'даешь': 'даёшь', 'даем': 'даём', 'даете': 'даёте',
  'передает': 'передаёт', 'продает': 'продаёт', 'отдает': 'отдаёт', 'узнает': 'узнаёт',
  'зовет': 'зовёт', 'зовешь': 'зовёшь', 'зовем': 'зовём', 'зовете': 'зовёте',
  'несет': 'несёт', 'несешь': 'несёшь', 'несем': 'несём', 'несете': 'несёте',
  'принесет': 'принесёт', 'унесет': 'унесёт',
  'везет': 'везёт', 'везешь': 'везёшь', 'везем': 'везём', 'везете': 'везёте',
  'привезет': 'привезёт', 'повезет': 'повезёт',
};

export function restoreUndottedYoWord(word: string): string {
  const hasAcute = word.includes('\u0301');
  const clean = word.replace(/\u0301/g, '');
  const lower = clean.toLowerCase();
  if (Object.prototype.hasOwnProperty.call(UNDOTTED_YO_RESTORE_MAP, lower)) {
    return preserveInitialCase(clean, UNDOTTED_YO_RESTORE_MAP[lower]);
  }
  return hasAcute ? word : clean;
}

function preserveInitialCase(orig: string, target: string): string {
  if (!orig || !target) return target;
  const f = orig[0];
  if (f === f.toUpperCase() && f !== f.toLowerCase()) {
    return target[0].toUpperCase() + target.slice(1);
  }
  return target;
}

export function translateToSpbLexiconWithHits(text: string): {
  text: string;
  lexicalHits: SpbMasterLexicalHit[];
} {
  let out = text;
  const lexicalHits: SpbMasterLexicalHit[] = [];
  const seen = new Set<string>();

  for (const rule of SPB_LEXICON_RULES) {
    rule.rx.lastIndex = 0;
    out = out.replace(rule.rx, (matched) => {
      const replaced = preserveInitialCase(matched, rule.replacement);
      const dedupeKey = `${matched.toLowerCase()}::${replaced.toLowerCase()}`;
      if (!seen.has(dedupeKey)) {
        seen.add(dedupeKey);
        lexicalHits.push({
          moscowForm: matched,
          spbForm: replaced,
          category: 'SPb 22대 현지 어휘',
          noteKo: rule.noteKo,
        });
      }
      return replaced;
    });
  }
  return { text: out, lexicalHits };
}

export function translateToSpbLexicon(text: string): string {
  return translateToSpbLexiconWithHits(text).text;
}

export function getStressVowelIndex(word: string): number {
  const restored = restoreUndottedYoWord(word);
  const lower = restored.toLowerCase();
  // 1) 이미 U+0301 악센트가 있으면 그대로 파싱
  let vIdx = -1;
  for (let i = 0; i < lower.length; i++) {
    if (VOWEL_RE.test(lower[i])) {
      vIdx++;
      if (lower[i + 1] === '\u0301') return vIdx;
    }
  }
  const clean = lower.replace(/\u0301/g, '');
  const vowels = [...clean].filter((c) => VOWEL_RE.test(c));
  if (vowels.length === 0) return -1;
  // 2) ё 고유 강세
  const yoIdx = vowels.indexOf('ё');
  if (yoIdx !== -1) return yoIdx;
  // 3) V10 정밀 사전 조회
  if (Object.prototype.hasOwnProperty.call(RUSSIAN_STRESS_DICT, clean)) {
    return Math.min(RUSSIAN_STRESS_DICT[clean], vowels.length - 1);
  }
  // 4) 단음절 0
  if (vowels.length === 1) return 0;
  // 5) 범용 러시아어 확장 사전 + 13대 형태소 규칙 폴백 (미등록 독서 어휘 정확도 보장)
  const universal = resolveUniversalRussianStressIndex(clean);
  if (universal.stressSylIdx >= 0 && universal.stressSylIdx < vowels.length) {
    return universal.stressSylIdx;
  }
  return Math.max(0, vowels.length - 2);
}

export function markWordWithStress(word: string): {
  stressed: string;
  stressVowelIdx: number;
  syllableCount: number;
} {
  const clean = restoreUndottedYoWord(word).replace(/\u0301/g, '');
  const vowels = [...clean].filter((c) => VOWEL_RE.test(c));
  const stressVowelIdx = getStressVowelIndex(clean);
  // 단음절이거나 ё가 있으면 U+0301 추가 불필요 (ё 고유 강세 보호)
  if (vowels.length <= 1 || clean.toLowerCase().includes('ё') || stressVowelIdx < 0) {
    return { stressed: clean, stressVowelIdx, syllableCount: vowels.length };
  }
  let vCount = -1;
  let out = '';
  for (let i = 0; i < clean.length; i++) {
    out += clean[i];
    if (VOWEL_RE.test(clean[i])) {
      vCount++;
      if (vCount === stressVowelIdx) {
        out += '\u0301';
      }
    }
  }
  return { stressed: out, stressVowelIdx, syllableCount: vowels.length };
}

function findNextCyrillicTokenInClause(tokens: string[], startIdx: number): string | null {
  for (let k = startIdx + 1; k < tokens.length; k++) {
    const tk = tokens[k];
    if (/^\s+$/.test(tk)) continue;
    if (/[а-яё]/i.test(tk)) return tk;
    // 쉼표·마침표 등 구두점을 넘지 않음
    return null;
  }
  return null;
}

export function compileSpbMaster(
  sourceRussianText: string,
  mode: SpbCoachMode = 'native_standard',
  flags: SpbMasterFeatureFlags = {},
): SpbMasterResult {
  const enableLexicon = flags.enableLexicon ?? true;
  const enableEkanye = flags.enableEkanye ?? true;
  const enableChnPreservation = flags.enableChnPreservation ?? true;
  const enableShchAffricate = flags.enableShchAffricate ?? true;
  const enableHardForeignE = flags.enableHardForeignE ?? true;
  const enableForeignO = flags.enableForeignO ?? false;
  const enableHardZhzAndZhi = flags.enableHardZhzAndZhi ?? true;
  const enableClassicalChto = flags.enableClassicalChto ?? (mode === 'classic_1920s');
  const deferEYaToAlive2 = flags.deferEYaToAlive2 ?? false;

  // 1단계: 블록7 번역본 전광판 (22대 SPb 어휘 + 성·수·격 치환)
  const lexResult = enableLexicon
    ? translateToSpbLexiconWithHits(sourceRussianText)
    : { text: sourceRussianText, lexicalHits: [] };
  const displayText = lexResult.text;

  const tokens = displayText.match(/([а-яё\u0301-]+|[^а-яё\u0301-]+)/gi) ?? [];
  const wordReports: SpbWordRuleReport[] = [];
  const stressedParts: string[] = [];
  const ttsParts: string[] = [];

  for (let t = 0; t < tokens.length; t++) {
    const part = tokens[t];
    if (!/[а-яё]/i.test(part)) {
      stressedParts.push(part);
      ttsParts.push(part);
      continue;
    }

    // 2단계: 무점 ё 선행 복원 후 블록7 강세문장 확정 (теплого → тёплого, 강세 음절 ьэ 오변환 원천 차단!)
    const yoRestoredPart = restoreUndottedYoWord(part);
    const { stressed, stressVowelIdx, syllableCount } = markWordWithStress(yoRestoredPart);
    stressedParts.push(stressed);

    // 3단계: 강세 위치 기반 7단계 현지인 정음 P2G 파이프라인
    const cleanOrig = yoRestoredPart.replace(/\u0301/g, '');
    let w = cleanOrig.toLowerCase();
    const rules: string[] = [];
    let coachTip: string | undefined;

    // Stage 2 (규칙 C1): 어중 щн → шн 선행 (반드시 щ→шч보다 선행!)
    if (/щн/.test(w)) {
      w = w.replace(/щн/g, 'шн');
      rules.push('규칙 C1 щн→шн');
      coachTip = '상트페테르부르크 규범에 따라 щн을 간결한 [шн]으로 조음합니다.';
    }

    // Stage 3 (규칙 C2): щ / сч / зч / жч → 2단계 파찰음 шч
    if (enableShchAffricate && /(щ|сч|зч|жч)/.test(w)) {
      w = w.replace(/щ|сч|зч|жч/g, 'шч');
      rules.push('규칙 C2 파찰음 шч');
      coachTip = coachTip ?? '모스크바 장마찰음 [ɕː] 대신 2단계 파찰음 [шч]로 또박또박 분리 조음합니다.';
    }

    // Stage 4 (규칙 C3~C7): жж/зж, дождь, легка/мягка, чн 철자조음, жие/шие 경음 명료화
    if (enableHardZhzAndZhi) {
      if (/жжи/.test(w)) {
        w = w.replace(/жжи/g, 'жжы');
        rules.push('규칙 C4 경음 жжы');
        coachTip = coachTip ?? '경음 장자음 жж 뒤 모음을 단단한 [жжы]로 조음합니다.';
      }
      if (/зж/.test(w)) {
        w = w.replace(/зж/g, 'жж');
        rules.push('규칙 C4 경음 жж');
        coachTip = coachTip ?? 'зж를 페테르부르크식 단단한 경음 장자음 [жж]로 조음합니다.';
      }
    }
    if (w === 'дождь') {
      w = 'дошть';
      rules.push('규칙 C5 дождь→дошть');
      coachTip = '어말 дождь를 페테르부르크 정음 경음 파열 [дошть]로 끊어 발음합니다.';
    }
    if (w === 'легка') {
      w = 'лекка';
      rules.push('규칙 C7 гк→кк');
      coachTip = '보수 페테르부르크 동화 규범에 따라 гк를 [кк]로 조음합니다.';
    }
    if (w === 'мягка') {
      w = 'мякка';
      rules.push('규칙 C7 гк→кк');
      coachTip = '보수 페테르부르크 동화 규범에 따라 гк를 [кк]로 조음합니다.';
    }
    if (enableChnPreservation && /чн/.test(w) && !CHN_EXCEPTIONS.has(w)) {
      w = w.replace(/чн/g, 'ч-н');
      rules.push('규칙 C3 чн 철자조음 유지');
      coachTip = '상트페테르부르크 현지인은 모스크바(шн)와 달리 чн을 또박또박 [ч-н]으로 발음합니다.';
    }
    if (enableHardZhzAndZhi && /(жие|шие)$/.test(w)) {
      w = w.replace(/жие$/g, 'жые').replace(/шие$/g, 'шые');
      rules.push('규칙 C6 경음 치찰음 жы/шы');
      coachTip = coachTip ?? '경음 치찰음 ж/ш 뒤 모음을 선명한 [жы/шы]로 명료하게 발음합니다.';
    }

    // Stage 5 (규칙 C8, C9): 외래어 경음 е→э & 어두 если→эсли
    if (enableHardForeignE && !FOREIGN_SOFT_E_EXCEPTIONS.has(w)) {
      if (Object.prototype.hasOwnProperty.call(FOREIGN_HARD_E, w)) {
        w = FOREIGN_HARD_E[w];
        rules.push('규칙 C8 외래어 경음 э');
        coachTip = '유럽 외래어 원어 발음을 살려 자음 뒤를 연음화하지 않고 경음 [э]로 유지합니다.';
      } else if (/тет$/.test(w)) {
        w = w.replace(/тет$/, 'тэт');
        rules.push('규칙 C8 외래어 -тэт');
        coachTip = '외래어 접미사 -тет를 페테르부르크 정음 경음 [-тэт]으로 발음합니다.';
      } else if (/мент$/.test(w)) {
        w = w.replace(/мент$/, 'мэнт');
        rules.push('규칙 C8 외래어 -мэнт');
        coachTip = '외래어 접미사 -мент를 페테르부르크 정음 경음 [-мэнт]으로 발음합니다.';
      }
    }

    if (enableForeignO && !deferEYaToAlive2) {
      const foreignOApplied = applySpbForeignLoanwordOkanye(w);
      if (foreignOApplied !== w) {
        w = foreignOApplied;
        rules.push('규칙 C8 외래어 о 보존');
        coachTip = '극강 모드 외래어 о 보존 규범에 따라 원어 [о] 음가를 유지합니다 (по-эт·ради-о·со-нет).';
      }
    }

    if (w === 'если' && mode !== 'native_standard') {
      w = 'эсли';
      rules.push('규칙 C9 어두 эсли');
      coachTip = '강화·고전 페테르부르크 정음에 따라 어두 반모음을 빼고 단호한 [эсли]로 발화합니다.';
    }

    // Stage 6 (규칙 E1~E7): 제1 강세전 음절 전용 에까니예 (강세 바로 앞 1칸 엄수!)
    // - native_standard(표준): 어두 йэ + 경음(ж/ш/ц) э + ч+а→че 만 부드럽게 적용 (강화★와 명확히 차등!)
    // - native_enhanced(강화★) / classic_1920s(극강) / salon_aristocrat(귀족극강): 연자음 제1 강세전 ьэ + 전접어 ньэ/бьэз 활성
    // - deferEYaToAlive2(❄️ 살아숨쉰2): 전 단어 Е/Я 규칙(ЬЭЭ/ЙЬЭЭ/ЬЭ/ЙЬЭ)은 applySpbAlive2EYaRules에 일임하고 ч+а→че·전접어만 선행 계승
    if (enableEkanye) {
      const allowSoftConsonantEkanye = mode !== 'native_standard';
      // [규칙 E5] 전접어 не, без + 단음절/어두강세 단어 → ньэ, бьэз (강화★ 이상에서 발동)
      if (allowSoftConsonantEkanye && (w === 'не' || w === 'без')) {
        const nextTok = findNextCyrillicTokenInClause(tokens, t);
        if (nextTok) {
          const nextStressIdx = getStressVowelIndex(nextTok);
          if (nextStressIdx === 0) {
            w = w === 'не' ? 'ньэ' : 'бьэз';
            rules.push('규칙 E5 전접어 제1 강세전 ьэ');
            coachTip = `뒤 단어("${nextTok.replace(/\u0301/g, '')}") 첫음절 강세 바로 앞 전접어를 열린 [e](${w})로 발음합니다.`;
          }
        }
      } else if (stressVowelIdx > 0) {
        let curV = -1;
        let rebuilt = '';
        for (let i = 0; i < w.length; i++) {
          const ch = w[i];
          const isV = VOWEL_RE.test(ch);
          if (isV) curV++;

          // 오직 제1 강세전(curV === stressVowelIdx - 1)에서만 발동! (제2+ 강세전·강세후·и 절대 차단!)
          if (curV === stressVowelIdx - 1) {
            const prev = i > 0 ? w[i - 1] : '';
            if (!deferEYaToAlive2 && (ch === 'е' || ch === 'я')) {
              if (i === 0 || VOWEL_RE.test(prev) || prev === 'ь' || prev === 'ъ') {
                rebuilt += 'йэ';
                rules.push('규칙 E3 제1 강세전 йэ');
                coachTip = coachTip ?? '어두·모음 뒤 제1 강세전 음절을 선명한 [je](йэ)로 여는 페테르부르크 정음입니다.';
              } else if (HARD_SIBILANTS.has(prev)) {
                rebuilt += 'э';
                rules.push('규칙 E4 경음뒤 제1 강세전 э');
                coachTip = coachTip ?? '경음 치찰음(ж/ш/ц) 뒤 제1 강세전 е를 열린 [э]로 조음합니다.';
              } else if (allowSoftConsonantEkanye) {
                rebuilt += 'ьэ';
                rules.push('규칙 E1 제1 강세전 에까니예 ьэ');
                coachTip = coachTip ?? '강세 바로 앞 1음절만 열린 [e](ьэ)로 발음하는 상트페테르부르크 정통 에까니예입니다.';
              } else {
                rebuilt += ch;
              }
            } else if (ch === 'а' && prev === 'ч') {
              // [규칙 E1] ч, щ(→шч) 뒤 제1 강세전 а → е (часы→чесы, щадить→шчедить)
              rebuilt += 'е';
              rules.push('규칙 E1 ч/щ+а 제1 강세전 е');
              coachTip = coachTip ?? '연자음 ч/щ 뒤 제1 강세전 а를 [e]에 가깝게 여는 페테르부르크 정음입니다.';
            } else {
              rebuilt += ch;
            }
          } else {
            rebuilt += ch;
          }
        }
        w = rebuilt;
      }
    }

    // Stage 7 (규칙 C10): 고전 선택 옵션 (1920s)
    if (enableClassicalChto) {
      if (w === 'что') {
        w = 'ч-то';
        rules.push('규칙 C10 고전 ч-то');
        coachTip = '1920년대 보수 지식인 정음으로 [што] 대신 철자식 [ч-то]로 발음합니다.';
      } else if (w === 'чтобы') {
        w = 'ч-тобы';
        rules.push('규칙 C10 고전 ч-тобы');
        coachTip = '1920년대 보수 지식인 정음으로 [ч-тобы]로 발음합니다.';
      }
    }

    const finalTtsWord = preserveInitialCase(cleanOrig, w);
    ttsParts.push(finalTtsWord);

    wordReports.push({
      original: cleanOrig,
      stressed,
      ttsForm: finalTtsWord,
      stressVowelIdx,
      syllableCount,
      rules,
      coachTip,
    });
  }

  let ttsText = ttsParts.join('');
  // 페테르부르크 절제된 호흡 대시(—) 보정 (예: булоч-ной тёплая → булоч-ной — тёплая)
  ttsText = ttsText.replace(/(булоч-ной)\s+(тёплая)/gi, '$1 — $2');

  const audioConfig =
    mode === 'salon_aristocrat'
      ? { playbackRate: 0.96, preservesPitch: false }
      : mode === 'native_standard'
        ? { playbackRate: 0.98, preservesPitch: true }
        : { playbackRate: 0.97, preservesPitch: true };

  return {
    displayText,
    stressedText: stressedParts.join(''),
    ttsText,
    wordReports,
    lexicalHits: lexResult.lexicalHits,
    audioConfig,
    cacheKeyPrefix: SPB_V10_CACHE_PREFIX,
  };
}
