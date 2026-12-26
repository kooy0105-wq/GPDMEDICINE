import alive2Cfg from './spb_alive2_ice_config.json';

export const SPB_ALIVE2_ICE_CONFIG = alive2Cfg;
export const SPB_ALIVE2_ICE_CACHE_PREFIX: string = alive2Cfg.cacheKeyPrefix;
export const SPB_ALIVE2_ICE_PLAYBACK_RATE: number =
  alive2Cfg.new_preset_button.audioProfile.playbackRate;
export const SPB_ALIVE2_ICE_PRESERVES_PITCH: boolean =
  alive2Cfg.new_preset_button.audioProfile.preservesPitch;

/**
 * 전치사·접속사 뒤 강제 절단 금지 목록 (구두점 전용 호흡 분절 보조 가드)
 */
export const RUSSIAN_NO_BREAK_AFTER_WORDS = new Set([
  'в', 'во', 'с', 'со', 'у', 'о', 'об', 'по', 'на', 'к', 'ко',
  'и', 'но', 'а', 'из', 'от', 'до', 'за', 'под', 'при', 'над',
]);

export function isRussianPrepositionOrConjunction(word: string): boolean {
  const clean = word
    .toLowerCase()
    .replace(/\u0301/g, '')
    .replace(/^[^а-яё]+|[^а-яё]+$/g, '');
  return RUSSIAN_NO_BREAK_AFTER_WORDS.has(clean);
}

export interface SpbAlive2IceWordHit {
  originalWord: string;
  stressedWord: string;
  iceWord: string;
  hasBalticOkanye: boolean;
  hasStressedEYa: boolean;
  hasUnstressedEYa: boolean;
  ruleTag: string;
}

export function buildSpbAlive2IceCacheKey(
  voiceId: string,
  eraTag: string,
  cleanTtsText: string,
): string {
  return `${SPB_ALIVE2_ICE_CACHE_PREFIX}${voiceId}::${eraTag}::${cleanTtsText}`;
}

/**
 * exactMap 히트 시 기존 강세 부호(\u0301)와 첫 글자 대소문자를 100% 보존하면서
 * 정확히 지정된 1개 위치에만 안전 하이픈('-')을 삽입한다.
 */
function insertExactHyphenPreservingStress(word: string, mappedLower: string): string {
  const hyphenPosInClean = mappedLower.indexOf('-');
  if (hyphenPosInClean < 0) return word;

  if (!word.includes('\u0301')) {
    return word[0] === word[0].toUpperCase() && word[0] !== word[0].toLowerCase()
      ? mappedLower[0].toUpperCase() + mappedLower.slice(1)
      : mappedLower;
  }

  let cleanCursor = 0;
  for (let i = 0; i < word.length; i++) {
    if (word[i] === '\u0301') continue;
    if (cleanCursor === hyphenPosInClean) {
      return word.slice(0, i) + '-' + word.slice(i);
    }
    cleanCursor++;
  }
  return word;
}

export const FOREIGN_LOANWORD_OKANYE_MAP: Record<string, string> = {
  поэт: 'по-эт',
  поэма: 'по-эма',
  поэзия: 'по-эзия',
  сонет: 'со-нет',
  радио: 'ради-о',
  боа: 'бо-а',
  отель: 'о-тель',
  рояль: 'ро-яль',
  оазис: 'о-азис',
};

/**
 * 금수봉황룡 · GPDMEDICINE V1.00
 * 3번 에까니예(극강) 전용 외래어 о 보존 (상단 '외래어 о ON' 토글 연동)
 * - поэт → по-эт, радио → ради-о, сонет → со-нет 등 외래어 9종에만 단어당 1회 안전 하이픈 적용
 */
export function applySpbForeignLoanwordOkanye(word: string): string {
  if (!word || word.includes('-') || !/[Оо]/.test(word)) return word;
  const lower = word.toLowerCase().replace(/\u0301/g, '');
  const mapped = FOREIGN_LOANWORD_OKANYE_MAP[lower];
  if (!mapped) return word;
  return insertExactHyphenPreservingStress(word, mapped);
}

/**
 * 금수봉황룡 · GPDMEDICINE V1.00
 * 상트페테르부르크 ❄️ 살아숨쉰2 전용 발트 귀족 О 보존 (모든 단어 일괄 적용)
 * - 3음절 2중 하이픈 오강세(хо-ро-шо -> 호로슈) 원천 차단: 단어당 최대 1회 안전 하이픈
 * - 오직 살아숨쉰2에서만 호출됨
 */
export function applySpbAlive2BalticOkanye(word: string): string {
  if (word.includes('-') || !/[Оо]/.test(word)) return word;

  const lower = word.toLowerCase().replace(/\u0301/g, '');

  const exactMap: Record<string, string> = {
    ...FOREIGN_LOANWORD_OKANYE_MAP,
    хорошо: 'хо-рошо',
    молоко: 'мо-локо',
    молочка: 'мо-лочка',
    один: 'о-дин',
    холодной: 'хо-лодной',
    холодный: 'хо-лодный',
    водой: 'во-дой',
    вода: 'во-да',
    погода: 'по-года',
    поребрика: 'по-ребрика',
    поребрик: 'по-ребрик',
    родной: 'ро-дной',
    собой: 'со-бой',
    само: 'са-мо',
  };

  if (exactMap[lower]) {
    return insertExactHyphenPreservingStress(word, exactMap[lower]);
  }

  const vowelCount = (word.match(/[АЕЁИОУЫЭЮЯаеёиоуыэюя]/g) || []).length;
  if (vowelCount >= 2) {
    if (/^[Оо](?!\u0301)[БВГДЖЗЙКЛМНПРСТФХЦЧШЩбвгджзйклмнпрстфхцчшщ]/.test(word)) {
      return word.replace(
        /^([Оо])([БВГДЖЗЙКЛМНПРСТФХЦЧШЩбвгджзйклмнпрстфхцчшщ])/,
        '$1-$2',
      );
    }
    return word.replace(
      /^([БВГДЖЗЙКЛМНПРСТФХЦЧШЩбвгджзйклмнпрстфхцчшщ]{1,2}[Оо])(?!\u0301)([БВГДЖЗЙКЛМНПРСТФХЦЧШЩбвгджзйклмнпрстфхцчшщ][АЕЁИОУЫЭЮЯаеёиоуыэюя\u0301])/,
      '$1-$2',
    );
  }

  return word;
}

/**
 * 금수봉황룡 · GPDMEDICINE V1.00
 * 살아숨쉰2 전용 Е/Я 안전 변환 (모음 뒤/어두 ь 금지 + 어말 이중 ьэ 파열 완충)
 * - читает -> читайэт (모음 뒤 ь 차단), язык -> йэзык (어두 ь 차단)
 * - земле́ -> зьэмлеэ, тепле́ -> тьэплеэ (어말 이중 ьэ 파열 [짐을베] 완충)
 */
export function applySpbAlive2EYaSafe(word: string): string {
  const hasExplicitStress = /\u0301/.test(word);
  const vowelCount = (word.match(/[АЕЁИОУЫЭЮЯаеёиоуыэюя]/g) || []).length;
  const isMonoSyllable = !hasExplicitStress && vowelCount === 1;

  let out = '';
  for (let i = 0; i < word.length; i++) {
    const ch = word[i];
    const next = word[i + 1];
    const prev = i > 0 ? word[i - 1] : '';
    const isStressed = next === '\u0301' || isMonoSyllable;
    const isStartOrAfterVowel =
      i === 0 || /[АЕЁИОУЫЭЮЯаеёиоуыэюяЪъЬь\u0301-]/.test(prev);

    if (ch === 'е' || ch === 'Е') {
      const upper = ch === 'Е';
      if (isStressed) {
        out += isStartOrAfterVowel
          ? (upper ? 'ЙЭЭ' : 'йээ')
          : (upper ? 'ЬЭЭ' : 'ьээ');
        if (next === '\u0301') i++;
      } else {
        out += isStartOrAfterVowel
          ? (upper ? 'ЙЭ' : 'йэ')
          : (upper ? 'ЬЭ' : 'ьэ');
      }
    } else if (ch === 'я' || ch === 'Я') {
      const upper = ch === 'Я';
      if (isStressed) {
        out += isStartOrAfterVowel
          ? (upper ? 'ЙЭЭ' : 'йээ')
          : (upper ? 'ЬЙЭЭ' : 'ьйээ');
        if (next === '\u0301') i++;
      } else {
        out += isStartOrAfterVowel
          ? (upper ? 'ЙЭ' : 'йэ')
          : (upper ? 'ЬЙЭ' : 'ьйэ');
      }
    } else {
      out += ch;
    }
  }

  // 1) 연음부호 중복 정리
  out = out.replace(/ьь/gi, 'ь');

  // 2) 한 단어에 ьэ가 2번 이상 겹치며 어말이 ьээ로 끝나는 경우 파열음([짐을베]) 방지 완충
  // 예: зьэмльээ -> зьэмлеэ, тьэпльээ -> тьэплеэ
  if ((out.match(/ьэ/gi) || []).length >= 2 && /ьээ$/i.test(out)) {
    out = out.replace(/ьээ$/i, 'еэ');
  }

  return out;
}

/** 하위 호환 별칭: 기존 import 호출부를 applySpbAlive2EYaSafe로 단일 연결 */
export const applySpbAlive2EYaRules = applySpbAlive2EYaSafe;

/**
 * 금수봉황룡 · GPDMEDICINE V1.00
 * 살아숨쉰1·2 전용 80~110자 안전 호흡 병합기
 * - 구두점(, . ; : ! ?)에서만 분할, 전치사/접속사 뒤 절대 분할 금지
 * - 2.5~4초 공백 방지를 위해 80자 미만 조각은 다음 구두점 절과 110자 한도까지 병합
 */
export function splitRussianAristocraticBreath(text: string): string[] {
  const normalized = text.replace(/\s+/g, ' ').trim();
  if (!normalized) return [];

  const sentences = normalized.split(/(?<=[.!?])\s+/);
  const finalChunks: string[] = [];

  for (const sent of sentences) {
    const clauses = sent.split(/(?<=[,;:])\s+/);
    let buffer = '';

    for (const clause of clauses) {
      const trimmed = clause.trim();
      if (!trimmed) continue;

      if (!buffer) {
        buffer = trimmed;
      } else if ((buffer + ' ' + trimmed).length <= 110) {
        buffer += ' ' + trimmed;
      } else {
        finalChunks.push(buffer);
        buffer = trimmed;
      }
    }
    if (buffer) finalChunks.push(buffer);
  }

  return finalChunks;
}

/**
 * 금수봉황룡 · GPDMEDICINE V1.00
 * 구두점 전용 안전 호흡 분절기 (표준·강화·극강·귀족극강 모드용 · 전치사/접속사 절단 원천 차단)
 */
export function splitRussianBreathSafe(text: string): string[] {
  const normalized = text.replace(/\s+/g, ' ').trim();
  if (!normalized) return [];

  const rawChunks = normalized.split(/(?<=[,.;:!?])\s+/);
  const merged: string[] = [];
  for (const chunk of rawChunks) {
    const trimmed = chunk.trim();
    if (!trimmed) continue;
    if (merged.length > 0 && trimmed.split(/\s+/).length <= 2) {
      merged[merged.length - 1] += ' ' + trimmed;
    } else {
      merged.push(trimmed);
    }
  }
  return merged;
}

/**
 * 금수봉황룡 · GPDMEDICINE V1.00
 * 상트페테르부르크 [❄️ 살아숨쉰2] 얼음버튼 전역 변환 파이프라인:
 *   ① 강세 부호(\u0301) 선행 부여 (markStressFn)
 *   ② 살아숨쉰1 자음·어휘·외래어 규범 계승 (applySpbAlive1Rule)
 *   ③ 발트 귀족 О 보존 (applySpbAlive2BalticOkanye — 단어당 최대 1회 안전 하이픈)
 *   ④ Е/Я 안전 변환 (applySpbAlive2EYaSafe — 어두/모음뒤 ь 차단 + 어말 이중 ьэ→еэ 완충)
 */
export function applySpbAlive2IceRule(
  text: string,
  applySpbAlive1Rule: (input: string) => string,
  markStressFn?: (input: string) => string,
): string {
  if (!text) return '';

  const stressReadyText = markStressFn ? markStressFn(text) : text;
  const afterAlive1 = applySpbAlive1Rule(stressReadyText);

  return afterAlive1.replace(/[А-Яа-яЁё\u0301-]+/g, (word) => {
    if (!/[А-Яа-яЁё]/.test(word)) return word;
    const withBalticO = applySpbAlive2BalticOkanye(word);
    return applySpbAlive2EYaSafe(withBalticO);
  });
}

/**
 * 문법교육 탭 · 코치 카드용 ❄️ 살아숨쉰2 적용 단어 분석기
 */
export function analyzeSpbAlive2IceWords(
  words: Array<{ original: string; stressed: string; alive1TtsWithStress: string }>,
): SpbAlive2IceWordHit[] {
  const hits: SpbAlive2IceWordHit[] = [];
  for (const item of words) {
    const iceRaw = applySpbAlive2IceRule(item.alive1TtsWithStress, (s) => s);
    const cleanIce = iceRaw.replace(/\u0301/g, '');
    const cleanOrig = item.original.replace(/\u0301/g, '');
    const hasBalticOkanye =
      cleanIce.includes('-') &&
      !cleanOrig.includes('-') &&
      !/ч-н|ч-то/i.test(cleanIce) &&
      /[оО]-|-[оО]/.test(cleanIce);
    const hasStressedEYa = /(?:ьйээ|ьээ|йээ|еэ$)/i.test(cleanIce);
    const hasUnstressedEYa = /(?:ьйэ(?!э)|ьэ(?!э)|йэ(?!э))/i.test(cleanIce);
    if (!hasBalticOkanye && !hasStressedEYa && !hasUnstressedEYa) continue;

    const tags: string[] = [];
    if (hasBalticOkanye) tags.push('발트 О 보존');
    if (hasStressedEYa) tags.push('강세 Е/Я 안전');
    if (hasUnstressedEYa) tags.push('무강세 Е/Я 안전');
    hits.push({
      originalWord: item.original,
      stressedWord: item.stressed,
      iceWord: cleanIce,
      hasBalticOkanye,
      hasStressedEYa,
      hasUnstressedEYa,
      ruleTag: tags.join(' · '),
    });
  }
  return hits;
}
