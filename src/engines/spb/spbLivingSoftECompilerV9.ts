// 금수봉황룡 · GPDMEDICINE V1.03 — 블록 G09 (B07 상트페테르부르크 사투리 ★)
// [🔥 살아숨쉰 상트페테르부르크 초극강모드 V9.1 — О강세 보호 게이트 + 평탄억양 청크 + 단일 SSOT 컴파일러]
// - 강세 모음이 'о'(о́)인 단어: 비강세 е 원형 유지 (강세 오가 '아'로 무너지는 아카니예 원천 방지)
// - 강세 모음이 а, е, и, у, я, ы, ю 및 ё인 단어: 비강세 е -> ьэ / йэ / э 전면 강화
// - 강세 있는 е́ 자체는 항상 100% 보호
// - 단어 칩과 ③ TTS읽힘문장이 100% 동일한 단일 토큰 결과를 공유

import cfgV91Raw from './spb_living_unstressed_soft_e_v9_1.json';
import goldenV91Raw from './spb_living_unstressed_soft_e_golden_v9_1.json';
import {
  resolveUniversalRussianStressIndex,
  getRussianVowelIndices,
} from './spbUniversalStressCompiler';
import { restoreUndottedYoWord } from './spbMasterEngineV10';
import { buildUniversalSpbFlatChunks } from './spbUniversalLivingEngine';

function deepFreeze<T>(obj: T): Readonly<T> {
  if (obj && typeof obj === 'object') {
    Object.freeze(obj);
    for (const val of Object.values(obj as Record<string, unknown>)) {
      if (val && typeof val === 'object' && !Object.isFrozen(val)) {
        deepFreeze(val);
      }
    }
  }
  return obj;
}

const cfgV91 = deepFreeze(cfgV91Raw);
const goldenV91 = deepFreeze(goldenV91Raw);

export const SPB_LIVING_SOFT_E_V9_1_CONFIG = cfgV91;
export const SPB_LIVING_SOFT_E_GOLDEN_V9_1 = goldenV91;
export const SPB_LIVING_V9_1_CACHE_PREFIX = cfgV91.cacheKeyPrefix;

// Backward-compatible V9 export aliases pointing to V9.1 SSOT
export const SPB_LIVING_SOFT_E_V9_CONFIG = cfgV91;
export const SPB_LIVING_SOFT_E_GOLDEN_V9 = goldenV91;
export const SPB_LIVING_V9_CACHE_PREFIX = cfgV91.cacheKeyPrefix;

export type SpbBoostLevel =
  | 'standard'
  | 'enhanced'
  | 'ultra_1920s'
  | 'aristocrat_soft_e'
  | 'living_spb_hyper_max';

export interface SpbTokenMeta {
  original: string;
  compiled: string;
  appliedRules: string[];
  oStressProtected: boolean;
  badgeText?: string;
}

export interface SpbCompileResult {
  boostLevel: SpbBoostLevel;
  ttsText: string;
  ttsChunks: string[];
  tokens: SpbTokenMeta[];
  totalRuleCount: number;
  audioConfig: {
    playbackRate: number;
    preservesPitch: boolean;
    chunkPauseMs: number;
  };
  cacheKeyPrefix: string;
}

export interface SoftEInjectionResult {
  word: string;
  applied: boolean;
  blockedByOStress: boolean;
  stressedVowel: string;
  reasonKo: string;
}

const RU_VOWEL_RE = /[аеёиоуыэюя]/i;
const ALLOWED_STRESSED_VOWELS = new Set<string>(cfgV91.unstressedSoftERules.allowedStressedVowels);
const SOFT_C = new Set<string>(cfgV91.unstressedSoftERules.softConsonantsInsertSoftSignE);
const HARD_C = new Set<string>(cfgV91.unstressedSoftERules.hardConsonantsInsertPlainE);
const VOWELS = new Set<string>(cfgV91.unstressedSoftERules.vowelsInsertYotE);
const SIGNS = new Set<string>(cfgV91.unstressedSoftERules.signsInsertPlainE);
const KNOWN_STRESS_DICT = cfgV91.knownStressDictionary as Record<string, number>;
const FOREIGN_HARD_E_DICT = cfgV91.foreignHardEWords as Record<string, string>;

function preserveCase(orig: string, next: string): string {
  if (!orig || !next) return next;
  const isCap = orig[0] === orig[0].toUpperCase() && orig[0] !== orig[0].toLowerCase();
  return isCap ? next[0].toUpperCase() + next.slice(1) : next;
}

/**
 * 단어와 강세 음절 인덱스로부터 실제 강세 모음 문자(а, е, ё, и, о, у, ы, э, ю, я) 추출
 */
export function getStressedVowelChar(word: string, stressSylIdx: number): string {
  const clean = word.replace(/\u0301/g, '').toLowerCase();
  const vowelChars: string[] = [];
  for (let i = 0; i < clean.length; i++) {
    if (RU_VOWEL_RE.test(clean[i])) {
      vowelChars.push(clean[i]);
    }
  }
  return vowelChars[stressSylIdx] ?? '';
}

/**
 * V9.1 강세 모음 인덱스 판별기:
 * 1) 명시적 강세 부호(\u0301) 우선
 * 2) 'ё' 고유 강세
 * 3) V9.1 knownStressDictionary 사전 조회 (очень, может, хочет, осень, после, перевод, берегов, поедете 등 100% 정확)
 * 4) 범용 러시아어 강세 컴파일러(resolveUniversalRussianStressIndex) 폴백
 */
export function detectStressVowelIdx(word: string): number {
  const lower = word.toLowerCase();
  let vIdx = -1;
  for (let i = 0; i < lower.length; i++) {
    if (RU_VOWEL_RE.test(lower[i])) {
      vIdx++;
      if (lower[i + 1] === '\u0301') return vIdx;
    }
  }
  const clean = lower.replace(/\u0301/g, '');
  const vowels = [...clean].filter((ch) => RU_VOWEL_RE.test(ch));
  const yoIdx = vowels.indexOf('ё');
  if (yoIdx !== -1) return yoIdx;

  if (Object.prototype.hasOwnProperty.call(KNOWN_STRESS_DICT, clean)) {
    return Math.min(KNOWN_STRESS_DICT[clean], Math.max(0, vowels.length - 1));
  }

  const resolved = resolveUniversalRussianStressIndex(clean);
  if (resolved.stressSylIdx >= 0) {
    return resolved.stressSylIdx;
  }

  if (vowels.length <= 1) return 0;
  return Math.max(0, vowels.length - 2);
}

/**
 * [V9.1 핵심 게이트]
 * - О가 강세일 때: allowed=false, blockedByOStress=true (아카니예 방지, е 원형 유지)
 * - Э가 강세일 때: allowed=false (е 원형 유지)
 * - А, Е, И, У, Я, Ы, Ю가 강세일 때: allowed=true (비강세 е -> ьэ 전면 강화)
 * - Ё가 강세일 때: allowOnStressedYo 따름 (기본 true)
 */
export function shouldInjectUnstressedSoftE(
  originalWordForStress: string,
  stressSylIdx: number,
  allowOnStressedYo = cfgV91.unstressedSoftERules.allowOnStressedYo,
): { allowed: boolean; blockedByOStress: boolean; stressedVowel: string } {
  const stressedVowel = getStressedVowelChar(originalWordForStress, stressSylIdx);

  if (stressedVowel === 'о' && cfgV91.unstressedSoftERules.blockWhenStressedVowelIsO) {
    return { allowed: false, blockedByOStress: true, stressedVowel };
  }
  if (stressedVowel === 'э') {
    return { allowed: false, blockedByOStress: false, stressedVowel };
  }
  if (stressedVowel === 'ё') {
    return {
      allowed: allowOnStressedYo,
      blockedByOStress: false,
      stressedVowel,
    };
  }
  return {
    allowed: ALLOWED_STRESSED_VOWELS.has(stressedVowel),
    blockedByOStress: false,
    stressedVowel,
  };
}

/**
 * [V9.1 상세 결과 반환형 — 단어 칩 배지 설명 및 ③ TTS읽힘문장 단일 SSOT용]
 */
export function injectStrongUnstressedSoftEWithMeta(
  compiledWord: string,
  originalWordForStress: string,
): SoftEInjectionResult {
  const lowOrig = originalWordForStress.replace(/\u0301/g, '').toLowerCase();

  // 1) 전접어(не, без) 즉시 'ньэ / бьэз' 변환
  const procMap = cfgV91.unstressedSoftERules.procliticSoftEMap as Record<string, string>;
  if (lowOrig in procMap) {
    return {
      word: preserveCase(compiledWord, procMap[lowOrig]),
      applied: true,
      blockedByOStress: false,
      stressedVowel: '',
      reasonKo: '전접어 е→ьэ 강화',
    };
  }

  // 2) 원단어 기준 강세 음절 인덱스 확정 (V9.1 knownStressDictionary 우선)
  const stressSylIdx = detectStressVowelIdx(originalWordForStress);
  const vowelPositions = getRussianVowelIndices(compiledWord);
  if (vowelPositions.length <= 1 || stressSylIdx < 0) {
    return {
      word: compiledWord,
      applied: false,
      blockedByOStress: false,
      stressedVowel: getStressedVowelChar(originalWordForStress, Math.max(0, stressSylIdx)),
      reasonKo: '단음절/미적용',
    };
  }

  // 3) [V9.1 강세 모음 게이트] О 강세 보호 & 7대 모음(А, Е, И, У, Я, Ы, Ю) + Ё 허용 판별
  const gate = shouldInjectUnstressedSoftE(originalWordForStress, stressSylIdx);
  if (!gate.allowed) {
    return {
      word: compiledWord,
      applied: false,
      blockedByOStress: gate.blockedByOStress,
      stressedVowel: gate.stressedVowel,
      reasonKo: gate.blockedByOStress
        ? cfgV91.stressVowelGate.oStressBadgeText
        : `강세 모음(${gate.stressedVowel}) 유지`,
    };
  }

  // 4) 뒤에서 앞으로 비강세 'е' 전면 치환 (인덱스 밀림 방지)
  let out = compiledWord;
  let changed = false;

  for (let sylIdx = vowelPositions.length - 1; sylIdx >= 0; sylIdx--) {
    // 강세 음절 자체의 'е́'는 100% 보호
    if (sylIdx === stressSylIdx) continue;

    const pos = vowelPositions[sylIdx];
    const ch = out[pos];
    if (!ch || ch.toLowerCase() !== 'е') continue;

    const prev = pos > 0 ? out[pos - 1].toLowerCase() : '';
    const prev2 = pos > 1 ? out[pos - 2].toLowerCase() : '';

    let replacement = 'е';
    if (pos === 0 || VOWELS.has(prev)) {
      replacement = 'йэ';
    } else if (SIGNS.has(prev) || HARD_C.has(prev)) {
      replacement = 'э';
    } else if (SOFT_C.has(prev)) {
      if (prev === 'ч' && prev2 === 'ш' && cfgV91.unstressedSoftERules.forbidAfterShchCluster) {
        replacement = 'е';
      } else {
        replacement = 'ьэ';
      }
    }

    if (replacement !== 'е') {
      out = out.slice(0, pos) + replacement + out.slice(pos + 1);
      changed = true;
    }
  }

  return {
    word: preserveCase(compiledWord, out),
    applied: changed,
    blockedByOStress: false,
    stressedVowel: gate.stressedVowel,
    reasonKo: changed ? `V9.1 (${gate.stressedVowel.toUpperCase()}강세) 비강세 е→ьэ 강화` : '변경 없음',
  };
}

/**
 * [호환 래퍼] 기존 문자열 반환 시그니처 100% 유지
 */
export function injectStrongUnstressedSoftE(
  compiledWord: string,
  originalWordForStress: string,
): string {
  return injectStrongUnstressedSoftEWithMeta(compiledWord, originalWordForStress).word;
}

/**
 * V9.1 단일 단어 SSOT 메타 컴파일러 (5단계 모드 지원)
 */
export function compileSpbWordTokenV91(
  rawWord: string,
  boostLevel: SpbBoostLevel,
): SpbTokenMeta {
  const appliedRules: string[] = [];
  const cleanOriginal = restoreUndottedYoWord(rawWord).replace(/\u0301/g, '');
  const lower = cleanOriginal.toLowerCase();

  if (!/[а-яё]/i.test(cleanOriginal)) {
    return {
      original: cleanOriginal,
      compiled: cleanOriginal,
      appliedRules,
      oStressProtected: false,
    };
  }

  let word = lower;

  // 1) 공통 상속 규칙: 외래어 경음 17종 + -тет/-мент
  if (Object.prototype.hasOwnProperty.call(FOREIGN_HARD_E_DICT, word)) {
    word = FOREIGN_HARD_E_DICT[word];
    appliedRules.push('외래어 경음');
  } else {
    if (/тет$/i.test(word)) {
      word = word.replace(/тет$/i, 'тэт');
      appliedRules.push('외래어 -тэт');
    }
    if (/мент$/i.test(word)) {
      word = word.replace(/мент$/i, 'мэнт');
      appliedRules.push('외래어 -мэнт');
    }
  }

  // 어두 Если → Эсли (enhanced 이상 & living_spb_hyper_max 필수 상속)
  if (word === 'если' && boostLevel !== 'standard') {
    word = 'эсли';
    appliedRules.push('어두 Эсли');
  }

  // дождь/дожди → дошть/дошти
  if (/^дожд[ьи]/.test(word)) {
    word = word.replace(/^дожд/, 'дошт');
    appliedRules.push('дошть 정음');
  }

  // щ / сч / зч → шч
  if (/(щ|сч|зч)/.test(word)) {
    word = word.replace(/щ|сч|зч/g, 'шч');
    appliedRules.push('파찰음 шч');
  }

  // чн → ч-н
  if (/чн/.test(word)) {
    word = word.replace(/чн/g, 'ч-н');
    appliedRules.push('철자조음 ч-н');
  }

  // 3음절 이상 어말 жи → жы (свежие → свежые)
  if (/жи(е|х|м|ми)$/i.test(word) && getRussianVowelIndices(word).length >= 3) {
    word = word.replace(/жи(е|х|м|ми)$/gi, 'жы$1');
    appliedRules.push('경음 жы');
  }

  // 2) 강세 위치 및 О강세 보호 게이트 판정
  const stressVowelIdx = detectStressVowelIdx(rawWord);
  let oStressProtected = false;
  let badgeText: string | undefined;

  if (boostLevel === 'living_spb_hyper_max') {
    const meta = injectStrongUnstressedSoftEWithMeta(word, rawWord);
    if (meta.blockedByOStress && word.includes('е')) {
      oStressProtected = true;
      badgeText = cfgV91.stressVowelGate.oStressBadgeText;
      appliedRules.push('О강세 보호');
    } else if (meta.applied) {
      word = meta.word.toLowerCase();
      appliedRules.push('비강세 е→ьэ');
    }
  } else if (
    boostLevel === 'aristocrat_soft_e' ||
    boostLevel === 'enhanced' ||
    boostLevel === 'ultra_1920s'
  ) {
    let currentVowelIdx = -1;
    let rebuilt = '';
    for (let i = 0; i < word.length; i++) {
      const ch = word[i];
      const isVowel = RU_VOWEL_RE.test(ch);
      if (isVowel) currentVowelIdx++;

      if (ch === 'е' && currentVowelIdx === stressVowelIdx - 1) {
        const prevChar = i > 0 ? word[i - 1] : '';
        if (boostLevel === 'aristocrat_soft_e') {
          rebuilt += i === 0 || RU_VOWEL_RE.test(prevChar) ? 'йэ' : 'ьэ';
          appliedRules.push('귀족 ьэ');
        } else {
          rebuilt += 'э';
          appliedRules.push('강세전 에까니예');
        }
      } else {
        rebuilt += ch;
      }
    }
    word = rebuilt;
  }

  const finalWord = preserveCase(cleanOriginal, word);
  return {
    original: cleanOriginal,
    compiled: finalWord,
    appliedRules: Array.from(new Set(appliedRules)),
    oStressProtected,
    badgeText,
  };
}

/**
 * 구두점 전용 안전 청크 분리:
 * - 형용사-명사 중간 강제 절단(35~55자) 완전 폐기
 * - 오직 실제 구두점(, ; — : . ! ?) 위치에서만 분리
 * - 구두점이 없는 120자 이하 단문은 1행 통째로 1청크 유지
 * - 앞 조각이 18자 미만이면 분리하지 않고 다음 조각과 병합
 */
export function buildSpbFlatProsodyChunks(
  compiledSentence: string,
  boostLevel: SpbBoostLevel,
): string[] {
  const normalized = compiledSentence.replace(/\s+/g, ' ').trim();
  if (!normalized) return [];

  if (boostLevel !== 'living_spb_hyper_max') {
    return [normalized];
  }

  return buildUniversalSpbFlatChunks(normalized);
}

/**
 * V9.1 문장 단위 단일 SSOT 컴파일러
 */
export function compileSpbSentence(
  inputText: string,
  boostLevel: SpbBoostLevel,
): SpbCompileResult {
  const parts = inputText.match(/([а-яё\u0301-]+|[^а-яё\u0301-]+)/gi) ?? [];
  const tokens: SpbTokenMeta[] = [];
  let totalRuleCount = 0;

  const rebuilt = parts
    .map((part) => {
      if (/[а-яё]/i.test(part)) {
        const meta = compileSpbWordTokenV91(part, boostLevel);
        tokens.push(meta);
        totalRuleCount += meta.appliedRules.length;
        return meta.compiled;
      }
      return part;
    })
    .join('');

  const ttsChunks = buildSpbFlatProsodyChunks(rebuilt, boostLevel);

  const audioConfig =
    boostLevel === 'living_spb_hyper_max'
      ? {
          playbackRate: cfgV91.audioProfile.playbackRate,
          preservesPitch: cfgV91.audioProfile.preservesPitch,
          chunkPauseMs: cfgV91.audioProfile.chunkPauseMs,
        }
      : boostLevel === 'standard'
        ? { playbackRate: 0.98, preservesPitch: true, chunkPauseMs: 0 }
        : { playbackRate: 0.97, preservesPitch: true, chunkPauseMs: 0 };

  return {
    boostLevel,
    ttsText: rebuilt,
    ttsChunks,
    tokens,
    totalRuleCount,
    audioConfig,
    cacheKeyPrefix: cfgV91.cacheKeyPrefix,
  };
}
