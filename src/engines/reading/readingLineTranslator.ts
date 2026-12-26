// 금수봉황룡 · GPDMEDICINE V1.00 — 독서 탭 37종 드롭다운(00 원본언어 + G01~G36) 1:1 행 보존 번역 + 사투리 P2G 컴파일러
// - 제1출력창의 지정 행(fromLine..toLine)만 배치 번역 (행 번호 1:1 누락 0%)
// - G01~G36 선택 시 현 buildAllPackets의 36블록 사투리·고전·특수 P2G 규칙 100% 동일 적용
// - 00 원본언어 선택 시 번역 없이 원문 그대로 표시 + 자동 언어 감지 기반 단일언어 Edge TTS 화자 매핑

import {
  AUX_VOICES,
  MDS_BLOCKS,
  getBlockSpec,
  type BlockId,
  type GenderSlot,
  type LanguageBlockSpec,
  type MultilingualSentenceBundle,
} from '../../engine/mdsSpecs';
import { buildAllPackets } from '../../engine/p2gEngines';
import type { LatinPronunciationMode } from '../../engine/latinItalianP2gEngine';
import type { SpbEraMode } from '../../engine/spbEkanyeP2gEngine';
import type { SpbCompilerOptions } from '../spb/spbStressDrivenP2gCompiler';
import { detectInputLanguageInstant } from '../translate/languageAutoDetector';
import { translateSingleLanguageResilient } from '../../services/universal36FastTranslator';
import { sanitizeForBookReading } from '../common/bookReadingSanitizer';
import type { SharedDutchCoachState } from '../dutch/dutchDialectCompiler';
import type { ReadingLineItem } from './largeTxtIndexer';

export type ReadingTargetSlot = 'ORIG' | BlockId;

export interface ReadingDropdownOption {
  slotKey: ReadingTargetSlot; // 'ORIG' | 'B01'..'N11'
  slotCode: string; // '00' | 'G01'..'G36'
  labelKo: string;
  subtitle: string;
  group: 'original' | 'standard' | 'dialect_regional' | 'classical_p2g';
  pastelHex: string;
  spec?: LanguageBlockSpec;
}

export const READING_37_DROPDOWN_OPTIONS: ReadingDropdownOption[] = [
  {
    slotKey: 'ORIG',
    slotCode: '00',
    labelKo: '원본언어 (Original · 자동 감지)',
    subtitle: '번역 없이 원문 표시 & 자동 감지 Edge TTS',
    group: 'original',
    pastelHex: '#DFD3FF',
  },
  ...MDS_BLOCKS.map((spec) => ({
    slotKey: spec.id as ReadingTargetSlot,
    slotCode: spec.gridSlot,
    labelKo: spec.flag ? `${spec.flag} ${spec.nameKo}` : spec.nameKo,
    subtitle: `${spec.gridSlot} · ${spec.nativeSubtitle}`,
    group: spec.group,
    pastelHex: spec.pastelHex,
    spec,
  })),
];
export const READING_50_DROPDOWN_OPTIONS = READING_37_DROPDOWN_OPTIONS;

export const BLOCK_BASE_LANG_MAP: Readonly<Record<BlockId, string>> = Object.freeze({
  B01: 'fi',
  B02: 'fi',
  B03: 'pl',
  B04: 'pl',
  B05: 'pl',
  N01: 'pl',
  N02: 'pl',
  B06: 'ru',
  B07: 'ru',
  B08: 'de',
  B09: 'de',
  N03: 'de',
  N04: 'de',
  B10: 'ar',
  B11: 'ar',
  B12: 'ar',
  N05: 'ar',
  N06: 'ar',
  B13: 'en',
  B14: 'en',
  B15: 'en',
  B16: 'sa',
  B17: 'bn',
  N07: 'bo',
  N08: 'th',
  N09: 'km',
  B18: 'la',
  B19: 'fr',
  B20: 'es',
  B21: 'es',
  B22: 'es',
  B23: 'pt',
  N10: 'tr',
  N11: 'tg',
  B24: 'uz',
  B25: 'kk',
  N37: 'nl',
  N38: 'nl',
  N39: 'nl',
  N40: 'sv',
  N41: 'no',
  N42: 'fi',
  N43: 'ru',
  N44: 'et',
  N45: 'de',
  N46: 'el',
  N47: 'he',
  N48: 'lv',
  N49: 'lt',
});

const DETECTED_CODE_TO_EDGE_VOICE: Readonly<Record<string, { primary: string; secondary: string; fallbackLang: string }>> =
  Object.freeze({
    ko: { primary: AUX_VOICES.koPrimary, secondary: AUX_VOICES.koSecondary, fallbackLang: 'ko-KR' },
    en: { primary: 'en-US-GuyNeural', secondary: 'en-US-MichelleNeural', fallbackLang: 'en-US' },
    zh: { primary: AUX_VOICES.zhPrimary, secondary: AUX_VOICES.zhSecondary, fallbackLang: 'zh-CN' },
    ja: { primary: 'ja-JP-NanamiNeural', secondary: 'ja-JP-KeitaNeural', fallbackLang: 'ja-JP' },
    ru: { primary: 'ru-RU-SvetlanaNeural', secondary: 'ru-RU-DmitryNeural', fallbackLang: 'ru-RU' },
    pl: { primary: 'pl-PL-ZofiaNeural', secondary: 'pl-PL-MarekNeural', fallbackLang: 'pl-PL' },
    fi: { primary: 'fi-FI-HarriNeural', secondary: 'fi-FI-NooraNeural', fallbackLang: 'fi-FI' },
    et: { primary: 'et-EE-AnuNeural', secondary: 'et-EE-KertNeural', fallbackLang: 'et-EE' },
    de: { primary: 'de-DE-ConradNeural', secondary: 'de-DE-KatjaNeural', fallbackLang: 'de-DE' },
    nl: { primary: 'nl-NL-FennaNeural', secondary: 'nl-NL-MaartenNeural', fallbackLang: 'nl-NL' },
    sv: { primary: 'sv-SE-SofieNeural', secondary: 'sv-SE-MattiasNeural', fallbackLang: 'sv-SE' },
    no: { primary: 'nb-NO-PernilleNeural', secondary: 'nb-NO-FinnNeural', fallbackLang: 'nb-NO' },
    nb: { primary: 'nb-NO-PernilleNeural', secondary: 'nb-NO-FinnNeural', fallbackLang: 'nb-NO' },
    ar: { primary: 'ar-SA-HamedNeural', secondary: 'ar-SA-ZariyahNeural', fallbackLang: 'ar-SA' },
    he: { primary: 'he-IL-HilaNeural', secondary: 'he-IL-AvriNeural', fallbackLang: 'he-IL' },
    el: { primary: 'el-GR-AthinaNeural', secondary: 'el-GR-NestorasNeural', fallbackLang: 'el-GR' },
    fr: { primary: 'fr-FR-HenriNeural', secondary: 'fr-FR-DeniseNeural', fallbackLang: 'fr-FR' },
    es: { primary: 'es-ES-AlvaroNeural', secondary: 'es-ES-ElviraNeural', fallbackLang: 'es-ES' },
    pt: { primary: 'pt-BR-AntonioNeural', secondary: 'pt-BR-FranciscaNeural', fallbackLang: 'pt-BR' },
    tr: { primary: 'tr-TR-AhmetNeural', secondary: 'tr-TR-EmelNeural', fallbackLang: 'tr-TR' },
    th: { primary: 'th-TH-NiwatNeural', secondary: 'th-TH-PremwadeeNeural', fallbackLang: 'th-TH' },
    bn: { primary: 'bn-IN-BashkarNeural', secondary: 'bn-IN-TanishaaNeural', fallbackLang: 'bn-IN' },
    km: { primary: 'km-KH-PisethNeural', secondary: 'km-KH-SreymomNeural', fallbackLang: 'km-KH' },
    uz: { primary: 'uz-UZ-SardorNeural', secondary: 'uz-UZ-MadinaNeural', fallbackLang: 'uz-UZ' },
    kk: { primary: 'kk-KZ-DauletNeural', secondary: 'kk-KZ-AigulNeural', fallbackLang: 'kk-KZ' },
    lv: { primary: 'lv-LV-EveritaNeural', secondary: 'lv-LV-EveritaNeural', fallbackLang: 'lv-LV' },
    lt: { primary: 'lt-LT-OnaNeural', secondary: 'lt-LT-LeonasNeural', fallbackLang: 'lt-LT' },
    it: { primary: 'it-IT-DiegoNeural', secondary: 'it-IT-ElsaNeural', fallbackLang: 'it-IT' },
    hi: { primary: 'hi-IN-MadhurNeural', secondary: 'hi-IN-SwaraNeural', fallbackLang: 'hi-IN' },
  });

export interface CompiledReadingLine {
  lineNo: number;
  sourceText: string;
  displayText: string;
  edgeTtsInputText: string;
  safeFallbackP2gText?: string;
  voice: string;
  fallbackLang: string;
  playbackRate: number;
  useSharpCrispEq: boolean;
  isRtl: boolean;
  detectedLangLabel?: string;
}

export interface ReadingCompileRuntimeOptions {
  genders: Record<string, GenderSlot>;
  origGender: GenderSlot;
  rateOffsetPercent: number;
  spbEraMode: SpbEraMode;
  spbClassicShchEnabled: boolean;
  spbEkanyeEnabled: boolean;
  spbCompilerOptions: SpbCompilerOptions;
  latinMode: LatinPronunciationMode;
  dutchCoachState?: SharedDutchCoachState;
}

// 행별 번역 캐시 (메모리 LRU 최대 1,500행, Clear All 시 즉시 초기화)
const READING_TRANS_CACHE_MAX = 1500;
const readingTransCache = new Map<string, string>();

function hashLineKey(text: string): string {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return `${text.length}_${(h >>> 0).toString(36)}`;
}

function setReadingCache(key: string, val: string): void {
  if (!val) return;
  if (readingTransCache.has(key)) readingTransCache.delete(key);
  readingTransCache.set(key, val);
  while (readingTransCache.size > READING_TRANS_CACHE_MAX) {
    const oldest = readingTransCache.keys().next().value;
    if (oldest === undefined) break;
    readingTransCache.delete(oldest);
  }
}

export function clearReadingTranslationCache(): void {
  readingTransCache.clear();
}

export function resolveOriginalVoiceForText(
  text: string,
  gender: GenderSlot,
): { voice: string; fallbackLang: string; label: string; isRtl: boolean } {
  const det = detectInputLanguageInstant(text);
  const voiceSpec =
    DETECTED_CODE_TO_EDGE_VOICE[det.code] ?? DETECTED_CODE_TO_EDGE_VOICE.ko;
  return {
    voice: gender === 'secondary' ? voiceSpec.secondary : voiceSpec.primary,
    fallbackLang: voiceSpec.fallbackLang,
    label: `${det.flag} ${det.nameKo}`,
    isRtl: det.code === 'ar' || det.code === 'he' || det.code === 'fa',
  };
}

/**
 * 단일 행(번역된 기준 텍스트)을 현 36블록 P2G 마스터 엔진(buildAllPackets)에 통과시켜
 * displayText + edgeTtsInputText + safeFallbackP2gText + voice + playbackRate를 100% 동일 규격으로 생성
 */
export function compileSingleTextWithBlockEngine(
  blockId: BlockId,
  baseTranslatedText: string,
  runtime: ReadingCompileRuntimeOptions,
  originalSourceText?: string,
): {
  displayText: string;
  edgeTtsInputText: string;
  safeFallbackP2gText?: string;
  voice: string;
  fallbackLang: string;
  playbackRate: number;
  useSharpCrispEq: boolean;
  isRtl: boolean;
} {
  const spec = getBlockSpec(blockId);
  const clean = baseTranslatedText.trim();
  if (!clean) {
    const slot = runtime.genders[blockId] ?? 'primary';
    return {
      displayText: '',
      edgeTtsInputText: '',
      voice: slot === 'secondary' ? spec.secondaryVoice : spec.primaryVoice,
      fallbackLang: spec.fallbackLang,
      playbackRate: spec.defaultRate,
      useSharpCrispEq: Boolean(spec.useSharpCrispEq),
      isRtl: spec.isRtl,
    };
  }

  const rawBlockTexts: Record<string, string> = {};
  rawBlockTexts[blockId] = clean;
  // 방언 차별화 게이트가 표준 블록을 참조할 때 기준 원문을 제공
  if (blockId === 'B02' || blockId === 'N42') rawBlockTexts.B01 = clean;
  if (blockId === 'B04' || blockId === 'B05' || blockId === 'N01' || blockId === 'N02') {
    rawBlockTexts.B03 = clean;
  }
  if (blockId === 'B07' || blockId === 'N43') rawBlockTexts.B06 = clean;
  if (blockId === 'B09' || blockId === 'N03' || blockId === 'N04' || blockId === 'N45') {
    rawBlockTexts.B08 = clean;
  }
  if (blockId === 'N38' || blockId === 'N39') rawBlockTexts.N37 = clean;
  if (blockId === 'B11' || blockId === 'B12' || blockId === 'N05' || blockId === 'N06') {
    rawBlockTexts.B10 = clean;
  }
  if (blockId === 'B14' || blockId === 'B15') rawBlockTexts.B13 = clean;
  if (blockId === 'B21' || blockId === 'B22') rawBlockTexts.B20 = clean;

  const syntheticBundle: MultilingualSentenceBundle = {
    id: `reading_line_${blockId}`,
    titleKo: '독서 행',
    categoryTag: '독서',
    sourceInput: clean,
    koreanText: clean,
    chineseSimplifiedText: '',
    englishUsText: BLOCK_BASE_LANG_MAP[blockId] === 'en' ? clean : '',
    englishUkText: BLOCK_BASE_LANG_MAP[blockId] === 'en' ? clean : '',
    rawBlockTexts,
    ipaOverrides: {},
  };

  const packets = buildAllPackets(
    syntheticBundle,
    runtime.genders,
    runtime.rateOffsetPercent,
    runtime.spbClassicShchEnabled,
    runtime.latinMode,
    runtime.spbEraMode,
    runtime.spbEkanyeEnabled,
    runtime.spbCompilerOptions,
    true, // 독서 탭 전용 '책읽기(문학 낭독체)' 모드 강제 활성화
    runtime.dutchCoachState,
  );
  const pkt = packets[blockId];
  const sanitizeOpts = {
    originalSourceText: originalSourceText ?? clean,
    dialectId: blockId,
    isBookReadingMode: true,
  };
  const cleanDisplay = sanitizeForBookReading(pkt.displayText, sanitizeOpts);
  const cleanTts = sanitizeForBookReading(pkt.edgeTtsInputText, sanitizeOpts);
  const cleanFallback = pkt.safeFallbackP2gText
    ? sanitizeForBookReading(pkt.safeFallbackP2gText, sanitizeOpts)
    : undefined;
  return {
    displayText: cleanDisplay,
    edgeTtsInputText: cleanTts,
    safeFallbackP2gText: cleanFallback,
    voice: pkt.voice,
    fallbackLang: pkt.spec.fallbackLang,
    playbackRate: pkt.playbackRate,
    useSharpCrispEq: Boolean(pkt.spec.useSharpCrispEq),
    isRtl: pkt.spec.isRtl,
  };
}

/**
 * 제1출력창의 지정 행 배열을 제2출력창용(00 원본언어 또는 G01~G36)으로 1:1 행 번호 보존 번역 + P2G 컴파일
 */
export async function translateAndCompileReadingLines(params: {
  lines: ReadingLineItem[];
  targetSlot: ReadingTargetSlot;
  runtime: ReadingCompileRuntimeOptions;
  signal?: AbortSignal;
  onProgress?: (done: number, total: number, partial: CompiledReadingLine[]) => void;
}): Promise<CompiledReadingLine[]> {
  const { lines, targetSlot, runtime, signal, onProgress } = params;

  if (targetSlot === 'ORIG') {
    const out: CompiledReadingLine[] = lines.map((item) => {
      const trimmed = item.text.trim();
      const origVoice = resolveOriginalVoiceForText(trimmed, runtime.origGender);
      const rate = Math.min(
        1.0,
        Math.max(0.75, Number((1.0 * (1 + runtime.rateOffsetPercent / 100)).toFixed(2))),
      );
      return {
        lineNo: item.lineNo,
        sourceText: item.text,
        displayText: item.text,
        edgeTtsInputText: trimmed,
        voice: origVoice.voice,
        fallbackLang: origVoice.fallbackLang,
        playbackRate: rate,
        useSharpCrispEq: false,
        isRtl: origVoice.isRtl,
        detectedLangLabel: trimmed ? origVoice.label : undefined,
      };
    });
    onProgress?.(lines.length, lines.length, out);
    return out;
  }

  const blockId: BlockId = targetSlot;
  const targetLang = BLOCK_BASE_LANG_MAP[blockId];
  const spec = getBlockSpec(blockId);
  const results: CompiledReadingLine[] = lines.map((item) => ({
    lineNo: item.lineNo,
    sourceText: item.text,
    displayText: item.text.trim() ? '… 번역 중' : '',
    edgeTtsInputText: '',
    voice: (runtime.genders[blockId] ?? 'primary') === 'secondary' ? spec.secondaryVoice : spec.primaryVoice,
    fallbackLang: spec.fallbackLang,
    playbackRate: spec.defaultRate,
    useSharpCrispEq: Boolean(spec.useSharpCrispEq),
    isRtl: spec.isRtl,
  }));

  const nonEmptyIndices: number[] = [];
  for (let i = 0; i < lines.length; i++) {
    if (lines[i].text.trim().length > 0) {
      nonEmptyIndices.push(i);
    } else {
      results[i].displayText = '';
    }
  }

  if (nonEmptyIndices.length === 0) {
    onProgress?.(lines.length, lines.length, results);
    return results;
  }

  let cursor = 0;
  let completed = 0;
  const totalWork = nonEmptyIndices.length;
  const CONCURRENCY = 4;

  async function worker(workerIdx: number): Promise<void> {
    if (workerIdx > 0) {
      await new Promise((r) => window.setTimeout(r, workerIdx * 55));
    }
    while (cursor < nonEmptyIndices.length) {
      if (signal?.aborted) return;
      const idx = nonEmptyIndices[cursor++];
      const srcLine = lines[idx];
      const cleanSrc = srcLine.text.trim();
      const det = detectInputLanguageInstant(cleanSrc);
      const cacheKey = `reading_trans_book_v91::${targetLang}::${hashLineKey(cleanSrc)}`;

      let baseTranslated = readingTransCache.get(cacheKey);
      if (!baseTranslated) {
        baseTranslated = await translateSingleLanguageResilient(
          cleanSrc,
          det.code === 'auto' ? 'auto' : det.code,
          targetLang,
        );
        if (signal?.aborted) return;
        setReadingCache(cacheKey, baseTranslated);
      }

      const compiled = compileSingleTextWithBlockEngine(
        blockId,
        baseTranslated,
        runtime,
        cleanSrc,
      );
      const sanitizeOpts = {
        originalSourceText: cleanSrc,
        dialectId: blockId,
        isBookReadingMode: true,
      };
      const safeDisplay = sanitizeForBookReading(
        compiled.displayText || baseTranslated || cleanSrc,
        sanitizeOpts,
      );
      const safeTts = sanitizeForBookReading(
        compiled.edgeTtsInputText || safeDisplay || cleanSrc,
        sanitizeOpts,
      );
      results[idx] = {
        lineNo: srcLine.lineNo,
        sourceText: srcLine.text,
        displayText: safeDisplay,
        edgeTtsInputText: safeTts,
        safeFallbackP2gText: compiled.safeFallbackP2gText,
        voice: compiled.voice,
        fallbackLang: compiled.fallbackLang,
        playbackRate: compiled.playbackRate,
        useSharpCrispEq: compiled.useSharpCrispEq,
        isRtl: compiled.isRtl,
      };

      completed++;
      onProgress?.(completed, totalWork, [...results]);
    }
  }

  await Promise.all(
    Array.from({ length: Math.min(CONCURRENCY, nonEmptyIndices.length) }, (_, i) => worker(i)),
  );

  return results;
}
