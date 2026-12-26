import {
  buildSpbStage2RetryText,
  chunkSpbTextForTts,
  compileSingleWordAntiDrift,
  compileSpbP2g,
  compileWordFourTierEkanye,
  compileWordWithBoostedEkanye,
  executeSpbTts3StageDegradation,
  resolveConfirmedSpbStressIndex,
  runSpbAristocratGoldenSelfTest,
  runSpbGoldenSelfTest,
  runStage7TtsSafetySanitizer,
  splitRussianTtsChunksSub85,
  SPB_GOLDEN_TESTS_V1,
  SPB_GOLDEN_TESTS_V2,
  SPB_GOLDEN_TESTS_V3,
  SPB_GOLDEN_TESTS_V4,
  SPB_RULES_V1,
  SPB_RULES_V2,
  SPB_RULES_V3,
  SPB_RULES_V4,
  type EkanyeBoostLevel,
  type Spb3StageTtsExecutionParams,
  type SpbGoldenSelfTestReport,
  type SpbGoldenTestItemResult,
  type SpbJsonCompileOptions,
  type SpbJsonCompileResult,
  type SpbWordStageTrace,
} from './spbJsonRuleEngine';
import {
  applySpbEraDialect,
  normalize1841OrthographyForTts,
  resolveNullWithEraGloss,
  SPB_3500_DICT_COUNT,
  SPB_ERA_META,
  type SpbEraMode,
  type SpbEraSubstitution,
  type SpbEraTransformResult,
} from './spbEraDialectEngine';
import {
  assertUniversalStressCoverage,
  B07_SSOT_MANIFEST,
  enforceUniversalStressCoverage,
  formatWordWithAcuteStress,
  getRussianVowelIndices,
  resolveUniversalRussianStressIndex,
  sanitizeForEdgeTtsFirewall5,
  type UniversalStressSource,
} from './spbUniversalStressCompiler';
import spbFirewall5GoldenJson from './spb_universal_stress_golden_v103.json';
import {
  compileLivingSpbHyperMax,
  getStressedVowelChar,
  injectStrongUnstressedSoftE,
  injectStrongUnstressedSoftEWithMeta,
  LIVING_SPB_HYPER_GOLDEN_V5,
  LIVING_SPB_HYPER_RULES_V5,
  normalizeSpbFlatIntonation,
  runLivingSpbHyperMaxGoldenSelfTest,
  runSpbLivingSoftEV9GoldenSelfTest,
  runSpbLivingSoftEV9_1GoldenSelfTest,
  runSpbYatAristocratV2GoldenSelfTest,
  shouldInjectUnstressedSoftE,
  SPB_LIVING_SOFT_E_GOLDEN_V9,
  SPB_LIVING_SOFT_E_GOLDEN_V9_1,
  SPB_LIVING_SOFT_E_V9_CONFIG,
  SPB_LIVING_SOFT_E_V9_1_CONFIG,
  SPB_LIVING_V9_CACHE_PREFIX,
  SPB_LIVING_V9_1_CACHE_PREFIX,
  splitFlatIntonationChunks,
  type LivingSpbHyperCompileFlags,
  type LivingSpbHyperGoldenItemResult,
  type LivingSpbHyperResult,
  type LivingSpbHyperWordTrace,
  type SoftEInjectionResult,
  type SpbLivingSoftEV9GoldenItemResult,
  type SpbYatGoldenItemResult,
} from './spbLivingHyperMaxCompiler';
import {
  normalizeOldOrthographyYatSafe,
  stripDuplicateAcuteOnYo,
  YAT_ARISTOCRAT_GOLDEN_V2,
  YAT_PROSODY_CONFIG_V2,
} from './spbYatSafeNormalizer';
import {
  applySpbAristocratAudioShaping,
  SPB_ARISTOCRAT_PLAYBACK_RATE,
  SPB_INTER_CHUNK_POISE_MS,
} from './spbAristocratAudioShaper';
import {
  applyUniversalSpbPlaybackProfile,
  buildUniversalSpbFlatChunks,
  SPB_UNIVERSAL_INTER_CHUNK_PAUSE_MS,
  SPB_UNIVERSAL_LIVING_PLAYBACK_RATE,
  SPB_UNIVERSAL_LIVING_PRESERVES_PITCH,
  SPB_UNIVERSAL_LIVING_V8_CONFIG,
  type SpbUniversalCompiledPacket,
  type SpbUniversalWordToken,
} from './spbUniversalLivingEngine';
import type { SpbLexicalHit } from './spbLexicalInflectionAdapter';
import {
  compileSpbMaster,
  getStressVowelIndex,
  markWordWithStress,
  SPB_V10_CACHE_PREFIX,
  translateToSpbLexicon,
  translateToSpbLexiconWithHits,
  type SpbCoachMode,
  type SpbMasterFeatureFlags,
  type SpbMasterResult,
  type SpbWordRuleReport,
} from './spbMasterEngineV10';
import {
  analyzeSpbAlive2IceWords,
  applySpbAlive2BalticOkanye,
  applySpbAlive2EYaRules,
  applySpbAlive2EYaSafe,
  applySpbAlive2IceRule,
  applySpbForeignLoanwordOkanye,
  buildSpbAlive2IceCacheKey,
  isRussianPrepositionOrConjunction,
  RUSSIAN_NO_BREAK_AFTER_WORDS,
  SPB_ALIVE2_ICE_CACHE_PREFIX,
  SPB_ALIVE2_ICE_CONFIG,
  SPB_ALIVE2_ICE_PLAYBACK_RATE,
  SPB_ALIVE2_ICE_PRESERVES_PITCH,
  splitRussianAristocraticBreath,
  splitRussianBreathSafe,
  type SpbAlive2IceWordHit,
} from './spbAlive2IceEngine';

export type SpbDialectEra = SpbEraMode;

export {
  applySpbAristocratAudioShaping,
  applySpbEraDialect,
  applyUniversalSpbPlaybackProfile,
  assertUniversalStressCoverage,
  B07_SSOT_MANIFEST,
  buildSpbStage2RetryText,
  buildUniversalSpbFlatChunks,
  chunkSpbTextForTts,
  compileLivingSpbHyperMax,
  compileSingleWordAntiDrift,
  compileSpbP2g,
  compileWordFourTierEkanye,
  compileWordWithBoostedEkanye,
  enforceUniversalStressCoverage,
  executeSpbTts3StageDegradation,
  formatWordWithAcuteStress,
  getRussianVowelIndices,
  getStressedVowelChar,
  injectStrongUnstressedSoftE,
  injectStrongUnstressedSoftEWithMeta,
  LIVING_SPB_HYPER_GOLDEN_V5,
  LIVING_SPB_HYPER_RULES_V5,
  normalize1841OrthographyForTts,
  normalizeOldOrthographyYatSafe,
  normalizeSpbFlatIntonation,
  resolveConfirmedSpbStressIndex,
  resolveNullWithEraGloss,
  resolveUniversalRussianStressIndex,
  runLivingSpbHyperMaxGoldenSelfTest,
  runSpbAristocratGoldenSelfTest,
  runSpbGoldenSelfTest,
  runSpbLivingSoftEV9GoldenSelfTest,
  runSpbLivingSoftEV9_1GoldenSelfTest,
  runSpbYatAristocratV2GoldenSelfTest,
  runStage7TtsSafetySanitizer,
  sanitizeForEdgeTtsFirewall5,
  shouldInjectUnstressedSoftE,
  SPB_ARISTOCRAT_PLAYBACK_RATE,
  SPB_INTER_CHUNK_POISE_MS,
  SPB_LIVING_SOFT_E_GOLDEN_V9,
  SPB_LIVING_SOFT_E_GOLDEN_V9_1,
  SPB_LIVING_SOFT_E_V9_CONFIG,
  SPB_LIVING_SOFT_E_V9_1_CONFIG,
  SPB_LIVING_V9_CACHE_PREFIX,
  SPB_LIVING_V9_1_CACHE_PREFIX,
  type SoftEInjectionResult,
  SPB_UNIVERSAL_INTER_CHUNK_PAUSE_MS,
  SPB_UNIVERSAL_LIVING_PLAYBACK_RATE,
  SPB_UNIVERSAL_LIVING_PRESERVES_PITCH,
  SPB_UNIVERSAL_LIVING_V8_CONFIG,
  splitFlatIntonationChunks,
  splitRussianTtsChunksSub85,
  SPB_3500_DICT_COUNT,
  SPB_ERA_META,
  SPB_GOLDEN_TESTS_V1,
  SPB_GOLDEN_TESTS_V2,
  SPB_GOLDEN_TESTS_V3,
  SPB_GOLDEN_TESTS_V4,
  SPB_RULES_V1,
  SPB_RULES_V2,
  SPB_RULES_V3,
  SPB_RULES_V4,
  stripDuplicateAcuteOnYo,
  YAT_ARISTOCRAT_GOLDEN_V2,
  YAT_PROSODY_CONFIG_V2,
  type EkanyeBoostLevel,
  type LivingSpbHyperCompileFlags,
  type LivingSpbHyperGoldenItemResult,
  type LivingSpbHyperResult,
  type LivingSpbHyperWordTrace,
  type Spb3StageTtsExecutionParams,
  type SpbEraMode,
  type SpbEraSubstitution,
  type SpbEraTransformResult,
  type SpbGoldenSelfTestReport,
  type SpbGoldenTestItemResult,
  type SpbJsonCompileOptions,
  type SpbJsonCompileResult,
  type SpbLivingSoftEV9GoldenItemResult,
  type SpbUniversalCompiledPacket,
  type SpbUniversalWordToken,
  type SpbWordStageTrace,
  type SpbYatGoldenItemResult,
  compileSpbMaster,
  getStressVowelIndex,
  markWordWithStress,
  SPB_V10_CACHE_PREFIX,
  translateToSpbLexicon,
  translateToSpbLexiconWithHits,
  type SpbCoachMode,
  type SpbMasterFeatureFlags,
  type SpbMasterResult,
  type SpbWordRuleReport,
  type UniversalStressSource,
  analyzeSpbAlive2IceWords,
  applySpbAlive2BalticOkanye,
  applySpbAlive2EYaRules,
  applySpbAlive2EYaSafe,
  applySpbAlive2IceRule,
  applySpbForeignLoanwordOkanye,
  buildSpbAlive2IceCacheKey,
  isRussianPrepositionOrConjunction,
  RUSSIAN_NO_BREAK_AFTER_WORDS,
  SPB_ALIVE2_ICE_CACHE_PREFIX,
  SPB_ALIVE2_ICE_CONFIG,
  SPB_ALIVE2_ICE_PLAYBACK_RATE,
  SPB_ALIVE2_ICE_PRESERVES_PITCH,
  splitRussianAristocraticBreath,
  splitRussianBreathSafe,
  type SpbAlive2IceWordHit,
};

export interface SpbCompilerOptions {
  eraMode: SpbDialectEra;               // V1.00 3대 시대 상호배타 토글 ('era_1841' | 'era_1920' | 'era_2026', 기본 'era_2026')
  enableEkanye: boolean;                // 기본 true (stage6 에까니예 활성화)
  ekanyeBoostLevel: EkanyeBoostLevel;   // 기본 'enhanced' (표준 / 강화★ / 극강 / 귀족극강👑 / 🔥살아숨쉰1 / ❄️살아숨쉰2)
  enableChnPreservation: boolean;       // 기본 true (stage4 чн → ч-н [tɕn] 보존, OOV 자동 적용)
  enableShchAffricate: boolean;         // 기본 true (stage3 щ/сч/зч/жч → шч [ɕtɕ], OOV 자동 적용)
  enableHardForeignE: boolean;          // 기본 true (stage5 외래어 접미사/어간 е → э 경음화)
  enableForeignO: boolean;              // 기본 true (3번 극강 모드 외래어 о 보존: по-эт, ради-о, со-нет)
  enableHardZhzAndZhi: boolean;         // 기본 true (stage4 зж→жж + 3음절 이상 жи→жы, 2음절 보호)
  enableClassicalChto: boolean;         // 기본 false (era_1920 활성화 시 자동 ON: что→ч-то)
  enableArchaicLexicon: boolean;        // legacy 호환용 (V1.00에서는 eraMode='era_1841'로 제어)
  enableRhythmDash: boolean;            // 기본 false (강제 대시 '—' 삽입 전면 폐기 — Edge TTS 502 방지)
}

export const DEFAULT_SPB_COMPILER_OPTIONS: SpbCompilerOptions = {
  eraMode: 'era_2026',
  enableEkanye: true,
  ekanyeBoostLevel: 'enhanced',
  enableChnPreservation: true,
  enableShchAffricate: true,
  enableHardForeignE: true,
  enableForeignO: true,
  enableHardZhzAndZhi: true,
  enableClassicalChto: false,
  enableArchaicLexicon: false,
  enableRhythmDash: false,
};

export interface SpbTriggeredRuleBadge {
  ruleCode: string;
  shortTag: string;
  detailKo: string;
  pastelHex: string;
}

export interface SpbWordCoachBreakdown {
  wordIndex: number;
  displayWord: string;
  stressedWord: string;
  ttsP2gWord: string;
  syllableCount: number;
  stressSyllableIdx: number;
  stressPositionLabel: string;
  rulesTriggered: SpbTriggeredRuleBadge[];
  nativeCoachTip: string;
}

export interface SpbCompiledSentencePacket {
  eraMode: SpbDialectEra;
  displayText: string;
  stressedText: string;
  ttsP2gText: string;
  safeFallbackP2gText: string;
  ipaSummary: string;
  lexicalHits: SpbLexicalHit[];
  eraSubstitutions: SpbEraSubstitution[];
  wordBreakdowns: SpbWordCoachBreakdown[];
  wordTokens: SpbUniversalWordToken[];
  activeRuleCount: number;
  ttsChunks: string[];
  boostLevel: EkanyeBoostLevel;
  playbackRate: number;
  preservesPitch: boolean;
  interChunkPauseMs: number;
}

function mapStageIdToBadge(stageId: string, trace: SpbWordStageTrace): SpbTriggeredRuleBadge | null {
  if (stageId === 'stage2_shchn_pre_rule') {
    return {
      ruleCode: 'Stage2 щн→шн',
      shortTag: 'щн→шн',
      detailKo: '직전 음절 강세가 인접한 щн을 피테르식 [шн]으로 간소화해 발음합니다 (помо́шник).',
      pastelHex: '#FFD8BE',
    };
  }
  if (stageId === 'stage2_shchn_protected') {
    return {
      ruleCode: 'Guard5 강세보호',
      shortTag: 'щн 강세보호',
      detailKo: '강세가 앞선 파생어(беспо́мощный·не́мощный)의 щн 원형을 보호합니다.',
      pastelHex: '#E5D9F2',
    };
  }
  if (stageId === 'stage3_affricate_shch') {
    return {
      ruleCode: 'Stage3 щ→шч',
      shortTag: '[ɕtɕ] шч',
      detailKo: '모스크바 장마찰음 [ɕː] 대신 2단계 파찰음 [шч]로 또박또박 분리 조음합니다.',
      pastelHex: '#C7F2E3',
    };
  }
  if (
    stageId.startsWith('stage4:medial_zzh') ||
    stageId.startsWith('stage4:initial_szhi') ||
    stageId.startsWith('stage4:trisyllabic')
  ) {
    return {
      ruleCode: 'Stage4 경음 ж/жы',
      shortTag: '경음 [ʐː]',
      detailKo: '3음절 이상 경음 ж/зж/сж를 단단한 피테르 경음 [жж/жжы/жы]로 발음합니다 (2음절 어말 보호).',
      pastelHex: '#FFE5B4',
    };
  }
  if (stageId === 'stage4_dozhd_retention') {
    return {
      ruleCode: 'Stage4 дождь',
      shortTag: "до[шт']",
      detailKo: '어말 дождь를 피테르 정음 경음 파열 [дошть]로 끊어 읽습니다.',
      pastelHex: '#D0C4FF',
    };
  }
  if (stageId === 'stage4_gk_assimilation') {
    return {
      ruleCode: 'Stage4 гк→кк',
      shortTag: '[kk] 동화',
      detailKo: '페테르부르크 규범에 따라 гк를 [кк](лекка, мякка)로 동화해 발음합니다.',
      pastelHex: '#E0BBE4',
    };
  }
  if (stageId === 'stage4_chn_retention') {
    return {
      ruleCode: 'Stage4 чн 유지',
      shortTag: '[tɕn] ч-н',
      detailKo: '모스크바처럼 [шн]으로 뭉개지 않고 철자 그대로 [чн]을 선명하게 지킵니다.',
      pastelHex: '#A2D2FF',
    };
  }
  if (stageId === 'stage4_classic_chto') {
    return {
      ruleCode: 'Stage4 고전 что',
      shortTag: '[tɕto] ч-то',
      detailKo: "1920s 보수 지식인체로 [што] 대신 [ч'то]로 발음합니다.",
      pastelHex: '#F4C2C2',
    };
  }
  if (stageId === 'stage5_initial_j_drop') {
    return {
      ruleCode: 'Stage5 어두 э',
      shortTag: 'если→эсли',
      detailKo: '어두 [j] 반모음을 빼고 단호한 [э́сли]로 개시합니다.',
      pastelHex: '#FFD1DC',
    };
  }
  if (stageId.startsWith('stage5_oov_suffix:')) {
    const sufId = stageId.slice('stage5_oov_suffix:'.length).replace('suffix_', '-');
    return {
      ruleCode: 'Stage5 외래어 경음 э',
      shortTag: `외래어 ${sufId}→э`,
      detailKo: `유럽 외래어 접미사는 귀족식 원어 경음 + [э]로 분리 유지합니다 (${trace.baseWord} → ${trace.finalTtsWord}).`,
      pastelHex: '#FFD1DC',
    };
  }
  if (stageId.startsWith('stage5_loanword:')) {
    const stem = stageId.slice('stage5_loanword:'.length);
    return {
      ruleCode: 'Stage5 외래어 경음 э',
      shortTag: `${stem}→э`,
      detailKo: `프랑스·독일 외래어 어간(${stem})은 연음화하지 않고 경음 [э]를 유지합니다.`,
      pastelHex: '#FFD1DC',
    };
  }
  if (stageId === 'stage6:aristocrat_soft_e') {
    return {
      ruleCode: 'Stage6 귀족극강 ьэ 👑',
      shortTag: 'ьэ 귀족극강',
      detailKo: `제정러시아 상트페테르부르크 궁정 정음에 따라 고유어 연자음 제1 강세전 전체에 'ьэ'를 전면 발현합니다 ("${trace.baseWord}" → "${trace.finalTtsWord}").`,
      pastelHex: '#FFE8A3',
    };
  }
  if (stageId === 'stage6_aristocrat_proclitic_soft_e') {
    return {
      ruleCode: 'Stage6 귀족 전접어 👑',
      shortTag: `${trace.baseWord}→${trace.finalTtsWord}`,
      detailKo: `첫음절 강세어 앞 전접어를 귀족 정음 '${trace.finalTtsWord}'로 전면 발현합니다.`,
      pastelHex: '#FFE8A3',
    };
  }
  if (stageId === 'stage6:boosted_soft_direct_e') {
    return {
      ruleCode: 'Stage6 에까니예 강화 ★',
      shortTag: '직결 э [e]',
      detailKo: `ь 없이 직결 'э'로 치환("${trace.baseWord}" → "${trace.finalTtsWord}")해 음절 분리 없이 열린 상트페테르부르크 [e] 음색을 살립니다.`,
      pastelHex: '#A8E6CF',
    };
  }
  if (stageId === 'stage6_boosted_proclitic_ekanye') {
    return {
      ruleCode: 'Stage6 전접어 강화 ★',
      shortTag: `${trace.baseWord}→${trace.finalTtsWord}`,
      detailKo: `첫음절 강세어 앞 전접어를 ь 없는 직결 '${trace.finalTtsWord}'로 발화합니다.`,
      pastelHex: '#A8E6CF',
    };
  }
  if (stageId === 'stage6_coach_ui_soft_ekanye') {
    return {
      ruleCode: '코치 [eᶦ] 에까니예',
      shortTag: '코치 [eᶦ] · 원형 보호',
      detailKo: `제1 강세전 연자음 뒤를 [eᶦ]로 살짝 열되, 강세 보호를 위해 원형("${trace.finalTtsWord}") 강세를 유지합니다.`,
      pastelHex: '#B8F2E6',
    };
  }
  if (stageId === 'stage6_coach_ui_proclitic_ekanye') {
    return {
      ruleCode: '코치 전접어 [eᶦ]',
      shortTag: '전접어 [eᶦ]',
      detailKo: `뒤 단어 첫음절 강세 앞 전접어("${trace.baseWord}")는 피테르 코치 기준 [eᶦ]로 발음합니다.`,
      pastelHex: '#B8F2E6',
    };
  }
  if (stageId === 'stage6_guard_vowel_i') {
    return {
      ruleCode: 'Stage6 и 분리유지',
      shortTag: 'и [ɪ] 보호',
      detailKo: '제1 강세전 음절의 и는 е/я와 섞지 않고 순수 [ɪ]로 분리 유지합니다.',
      pastelHex: '#D6ECFF',
    };
  }
  if (stageId === 'stage6:word_initial_e_or_ya') {
    return {
      ruleCode: 'Stage6 어두 에까니예',
      shortTag: '제1강세전 йэ',
      detailKo: `어두 '${trace.baseWord}' → '${trace.finalTtsWord}'를 선명한 [je](йэ)로 엽니다.`,
      pastelHex: '#A8E6CF',
    };
  }
  if (stageId === 'stage6:hard_sibilant_or_ch_plus_e') {
    return {
      ruleCode: 'Stage6 경음·ч 에까니예',
      shortTag: '제1강세전 э',
      detailKo: `강세 바로 앞 경음/ч 뒤 '${trace.baseWord}' → '${trace.finalTtsWord}'를 [э]로 엽니다.`,
      pastelHex: '#A8E6CF',
    };
  }
  return null;
}

function buildNativeSpbCoachTip(trace: SpbWordStageTrace, badges: SpbTriggeredRuleBadge[]): string {
  if (trace.coachUiSoftEkanyeHint) {
    return `"${trace.stressedWord}" → "${trace.finalTtsWord}": ${trace.coachUiSoftEkanyeHint}`;
  }
  if (trace.confirmedStressSylIdx === null && badges.length === 0) {
    return `"${trace.baseWord}" — 미등록(OOV) 단어 강세 이탈을 막기 위해 원형 강세를 100% 보존했습니다.`;
  }
  if (badges.length === 0) {
    return `"${trace.stressedWord}" — 강세 음절을 늘이지 말고 건조하고 또박또박하게, 어말까지 깔끔히 닫아 주세요.`;
  }
  const primary = badges[0];
  return `"${trace.stressedWord}" → "${trace.finalTtsWord}": ${primary.detailKo}`;
}

function traceToBreakdown(trace: SpbWordStageTrace, wordIndex: number): SpbWordCoachBreakdown {
  const badges: SpbTriggeredRuleBadge[] = [];
  for (const stageId of trace.triggeredStageIds) {
    const b = mapStageIdToBadge(stageId, trace);
    if (b) badges.push(b);
  }

  const sylCount = trace.vowelIndices.length;
  const stressIdx = trace.confirmedStressSylIdx ?? -1;
  const stressPositionLabel =
    trace.confirmedStressSylIdx === null
      ? sylCount <= 1
        ? '단음절·기능어 (원형 통과)'
        : `${sylCount}음절 (OOV 강세보호 패스)`
      : `${sylCount}음절 중 ${trace.confirmedStressSylIdx + 1}번째 강세`;

  return {
    wordIndex,
    displayWord: trace.baseWord,
    stressedWord: trace.stressedWord,
    ttsP2gWord: trace.finalTtsWord,
    syllableCount: sylCount,
    stressSyllableIdx: stressIdx,
    stressPositionLabel,
    rulesTriggered: badges,
    nativeCoachTip: buildNativeSpbCoachTip(trace, badges),
  };
}

const COMBINING_ACUTE_1841 = '\u0301';
const EXT_CYRILLIC_VOWEL_SET = new Set([
  'а', 'е', 'ё', 'и', 'о', 'у', 'ы', 'э', 'ю', 'я',
  'ѣ', 'і', 'ѵ',
]);

function insertAcuteOn1841Word(uiWord: string, stressSylIdx: number | null): string {
  // 'ё' 포함 단어(идётъ, ещё, тёплая 등)는 강세가 이미 확정 -> 절대 \u0301 중복 부착 금지!
  if (/ё/i.test(uiWord)) return stripDuplicateAcuteOnYo(uiWord);
  const vowelPositions: number[] = [];
  for (let i = 0; i < uiWord.length; i++) {
    if (EXT_CYRILLIC_VOWEL_SET.has(uiWord[i].toLowerCase())) {
      vowelPositions.push(i);
    }
  }
  if (vowelPositions.length < 2) return stripDuplicateAcuteOnYo(uiWord);
  const effectiveIdx =
    stressSylIdx !== null && stressSylIdx >= 0 && stressSylIdx < vowelPositions.length
      ? stressSylIdx
      : vowelPositions.length === 2
        ? 0
        : Math.max(0, vowelPositions.length - 2);
  const charIdx = vowelPositions[effectiveIdx];
  if (charIdx === undefined) return stripDuplicateAcuteOnYo(uiWord);
  const ch = uiWord[charIdx];
  if (ch === 'ё' || ch === 'Ё') return stripDuplicateAcuteOnYo(uiWord);
  return stripDuplicateAcuteOnYo(
    uiWord.slice(0, charIdx + 1) + COMBINING_ACUTE_1841 + uiWord.slice(charIdx + 1),
  );
}

/**
 * 1841 고어체 UI 문장(구정서법 ѣ, і, ѳ, ѵ, 어말 ъ 보존)에 현대화 단어 강세 인덱스를 1:1 투영하여
 * ② 강세문장에서도 구정서법과 강세 부호(́)를 동시에 표시한다.
 */
function projectStressOnto1841UiText(
  uiEraText: string,
  wordTraces: SpbWordStageTrace[],
): { stressedUiText: string; uiWords: string[]; stressedUiWords: string[] } {
  const parts = uiEraText.match(/[А-Яа-яЁёѢѣІіѲѳѴѵ\u0301]+|[^А-Яа-яЁёѢѣІіѲѳѴѵ\u0301]+/g) ?? [];
  let wordCursor = 0;
  const uiWords: string[] = [];
  const stressedUiWords: string[] = [];

  const rebuilt = parts
    .map((part) => {
      if (!/[А-Яа-яЁёѢѣІіѲѳѴѵ]/.test(part)) return part;
      const cleanUiWord = part.replace(/\u0301/g, '');
      const trace = wordTraces[wordCursor];
      wordCursor += 1;
      const stressed = insertAcuteOn1841Word(
        cleanUiWord,
        trace ? trace.confirmedStressSylIdx : null,
      );
      uiWords.push(cleanUiWord);
      stressedUiWords.push(stressed);
      return stressed;
    })
    .join('');

  return { stressedUiText: rebuilt, uiWords, stressedUiWords };
}

function eraSubToLexicalHit(
  sub: SpbEraSubstitution,
  eraMode: SpbDialectEra,
): SpbLexicalHit {
  const eraShort = SPB_ERA_META[eraMode].shortLabel;
  const category =
    sub.source === 'null_gloss'
      ? `${eraShort} · NULL 뜻풀이`
      : sub.source === 'nuance'
        ? `${eraShort} · 시대 뉘앙스`
        : `${eraShort} · 3500사전`;
  return {
    moscowForm: sub.from,
    spbForm: sub.to,
    category,
    noteKo: sub.note || `${eraShort} 시대 어휘 치환 (${sub.from} → ${sub.to})`,
  };
}

export function buildSpbSafeFallbackP2gText(ttsP2gText: string): string {
  const withoutDash = ttsP2gText.replace(/\s*[—–]\s*/g, ', ');
  return sanitizeForEdgeTtsFirewall5(buildSpbStage2RetryText(withoutDash));
}

function mapBoostToV10CoachMode(
  boostLevel: EkanyeBoostLevel,
  eraMode: SpbDialectEra,
): SpbCoachMode {
  if (
    boostLevel === 'spb_alive_2_ice' ||
    boostLevel === 'living_spb_hyper_max' ||
    boostLevel === 'aristocrat_soft_e'
  ) {
    return 'salon_aristocrat';
  }
  if (boostLevel === 'ultra_classic' || eraMode === 'era_1920') {
    return 'classic_1920s';
  }
  if (boostLevel === 'enhanced') {
    return 'native_enhanced';
  }
  return 'native_standard';
}

function attachStressMarkByVowelIndex(word: string, stressVowelIdx: number): string {
  const clean = word.replace(/\u0301/g, '');
  if (!clean || /ё/i.test(clean)) return clean;
  const vowelIndices = getRussianVowelIndices(clean);
  if (vowelIndices.length < 2) return clean;
  const idx =
    stressVowelIdx >= 0 && stressVowelIdx < vowelIndices.length
      ? stressVowelIdx
      : resolveUniversalRussianStressIndex(clean).stressSylIdx;
  if (idx < 0 || idx >= vowelIndices.length) return clean;
  const charPos = vowelIndices[idx];
  return clean.slice(0, charPos + 1) + '\u0301' + clean.slice(charPos + 1);
}

function mapV10RuleToBadge(ruleLabel: string, report: SpbWordRuleReport): SpbTriggeredRuleBadge {
  if (ruleLabel.includes('E1') || ruleLabel.includes('에까니예')) {
    return {
      ruleCode: '규칙 E1 제1강세전',
      shortTag: ruleLabel.replace(/^규칙\s*E1\s*/, ''),
      detailKo: `"${report.stressed}" → "${report.ttsForm}": 강세 바로 앞 1음절만 열린 [e]로 조음합니다.`,
      pastelHex: '#A8E6CF',
    };
  }
  if (ruleLabel.includes('E3')) {
    return {
      ruleCode: '규칙 E3 어두/모음뒤',
      shortTag: 'йэ [je]',
      detailKo: `"${report.stressed}" → "${report.ttsForm}": 제1 강세전 어두/모음 뒤를 선명한 [йэ]로 엽니다.`,
      pastelHex: '#B8F2E6',
    };
  }
  if (ruleLabel.includes('E4')) {
    return {
      ruleCode: '규칙 E4 경음뒤 э',
      shortTag: 'ж/ш/ц+э',
      detailKo: `"${report.stressed}" → "${report.ttsForm}": 경음 치찰음 뒤 제1 강세전을 열린 [э]로 조음합니다.`,
      pastelHex: '#C7F2E3',
    };
  }
  if (ruleLabel.includes('E5')) {
    return {
      ruleCode: '규칙 E5 전접어',
      shortTag: 'не/без→ьэ',
      detailKo: `"${report.original}" → "${report.ttsForm}": 첫음절 강세어 앞 전접어를 열린 [e]로 조음합니다.`,
      pastelHex: '#FFE8A3',
    };
  }
  if (ruleLabel.includes('C1')) {
    return {
      ruleCode: '규칙 C1 щн→шн',
      shortTag: 'щн→шн',
      detailKo: '어중 щн을 피테르식 간결한 [шн]으로 조음합니다.',
      pastelHex: '#FFD8BE',
    };
  }
  if (ruleLabel.includes('C2')) {
    return {
      ruleCode: '규칙 C2 파찰음',
      shortTag: 'шч [ɕtɕ]',
      detailKo: '모스크바 장마찰음 대신 2단계 파찰음 [шч]로 분리 조음합니다.',
      pastelHex: '#C7F2E3',
    };
  }
  if (ruleLabel.includes('C3')) {
    return {
      ruleCode: '규칙 C3 чн 유지',
      shortTag: 'ч-н [tɕn]',
      detailKo: '모스크바(шн)와 달리 철자 그대로 [ч-н]을 또박또박 조음합니다.',
      pastelHex: '#A2D2FF',
    };
  }
  if (ruleLabel.includes('C4') || ruleLabel.includes('C6')) {
    return {
      ruleCode: '규칙 C4/C6 경음',
      shortTag: ruleLabel.replace(/^규칙\s*C\d\s*/, ''),
      detailKo: '경음 치찰음(ж/ш)과 장자음을 단단하고 명료하게 발음합니다.',
      pastelHex: '#FFE5B4',
    };
  }
  if (ruleLabel.includes('C5')) {
    return {
      ruleCode: '규칙 C5 дождь',
      shortTag: 'дошть',
      detailKo: '어말 дождь를 페테르부르크 정음 경음 파열 [дошть]로 발음합니다.',
      pastelHex: '#D0C4FF',
    };
  }
  if (ruleLabel.includes('C7')) {
    return {
      ruleCode: '규칙 C7 гк→кк',
      shortTag: '[kk] 동화',
      detailKo: '페테르부르크 규범에 따라 гк를 [кк]로 동화해 조음합니다.',
      pastelHex: '#E0BBE4',
    };
  }
  if (ruleLabel.includes('외래어 о')) {
    return {
      ruleCode: '규칙 C8 외래어 о 보존',
      shortTag: '외래어 о (по-эт·ради-о)',
      detailKo: `"${report.stressed}" → "${report.ttsForm}": 극강 모드 외래어 о 보존 토글이 켜져 원어 [о] 음가를 선명하게 지킵니다.`,
      pastelHex: '#BAE6FD',
    };
  }
  if (ruleLabel.includes('C8') || ruleLabel.includes('C9')) {
    return {
      ruleCode: '규칙 C8/C9 경음 э',
      shortTag: ruleLabel.replace(/^규칙\s*C\d\s*/, ''),
      detailKo: '외래어 원어 경음 [э] 또는 단호한 어두 [эсли]를 유지합니다.',
      pastelHex: '#FFD1DC',
    };
  }
  return {
    ruleCode: '규칙 C10 고전',
    shortTag: ruleLabel.replace(/^규칙\s*C\d+\s*/, ''),
    detailKo: '1920년대 보수 지식인 정음으로 철자 그대로 조음합니다.',
    pastelHex: '#F4C2C2',
  };
}

function buildV10WordCoachTip(report: SpbWordRuleReport): string {
  if (report.coachTip) {
    return `"${report.stressed}" → "${report.ttsForm}": ${report.coachTip}`;
  }
  if (report.syllableCount <= 1) {
    return `"${report.original}" — 단음절·기능어는 강세 리듬을 해치지 않도록 원형 그대로 깔끔하게 연결해 발음합니다.`;
  }
  if (report.stressVowelIdx === 0 && /[ея]/i.test(report.original)) {
    return `"${report.stressed}" — 첫음절 강세 단어이므로 강세 뒤 음절(е/я)에는 에까니예를 적용하지 않고 원형을 보존합니다.`;
  }
  return `"${report.stressed}" — 강세 음절을 늘이지 말고 명료하고 절제된 페테르부르크 억양으로 발음합니다.`;
}

function v10ReportToBreakdown(report: SpbWordRuleReport, wordIndex: number): SpbWordCoachBreakdown {
  const badges = report.rules.map((r) => mapV10RuleToBadge(r, report));
  const stressPositionLabel =
    report.syllableCount <= 1
      ? '단음절·기능어 (원형 유지)'
      : report.stressVowelIdx >= 0
        ? `${report.syllableCount}음절 중 ${report.stressVowelIdx + 1}번째 강세`
        : `${report.syllableCount}음절`;

  return {
    wordIndex,
    displayWord: report.original,
    stressedWord: report.stressed,
    ttsP2gWord: report.ttsForm,
    syllableCount: report.syllableCount,
    stressSyllableIdx: report.stressVowelIdx,
    stressPositionLabel,
    rulesTriggered: badges,
    nativeCoachTip: buildV10WordCoachTip(report),
  };
}

export function compileSpbDialectSentence(
  rawRussianInput: string,
  options: Partial<SpbCompilerOptions> = {},
): SpbCompiledSentencePacket {
  const opts: SpbCompilerOptions = { ...DEFAULT_SPB_COMPILER_OPTIONS, ...options };
  const activeEra: SpbDialectEra = opts.eraMode ?? 'era_2026';
  const coachMode = mapBoostToV10CoachMode(opts.ekanyeBoostLevel, activeEra);
  const eraShortLabel = SPB_ERA_META[activeEra].shortLabel;

  // 1단계: 시대·어휘 전처리
  // - 2026현대체: V10 22대 어휘+성·격 일치 치환을 최우선 실행한 뒤 3500사전 보강 (тёплый батон→тёплая булка 완벽 보존)
  // - 1841/1920 시대체: 해당 시대 3500사전 및 뉘앙스 변환 적용
  const preLex2026 =
    activeEra === 'era_2026'
      ? translateToSpbLexiconWithHits(rawRussianInput)
      : { text: rawRussianInput, lexicalHits: [] };
  const eraResult = applySpbEraDialect(preLex2026.text, activeEra);

  const isAlive2Ice = opts.enableEkanye && opts.ekanyeBoostLevel === 'spb_alive_2_ice';
  const isLivingHyperMax = opts.enableEkanye && opts.ekanyeBoostLevel === 'living_spb_hyper_max';

  // 2단계 & 3단계: V10 강세 선행 파싱 → 현지인 정음 7단계 P2G 마스터 컴파일
  // - ❄️ 살아숨쉰2 활성 시: Alive1 자음·어휘·외래어·전접어 규범은 100% 계승하되,
  //   단어 내부 Е/Я 규칙은 applySpbAlive2BalticOkanye → applySpbAlive2EYaRules 파이프라인에 위임 (язык→йьэзык 100% 보장)
  const v10 = compileSpbMaster(eraResult.ttsSafeModernizedText, coachMode, {
    enableLexicon: activeEra !== 'era_1841',
    enableEkanye: opts.enableEkanye,
    enableChnPreservation: opts.enableChnPreservation,
    enableShchAffricate: opts.enableShchAffricate,
    enableHardForeignE: opts.enableHardForeignE,
    enableForeignO: (opts.enableForeignO ?? true) && opts.ekanyeBoostLevel === 'ultra_classic',
    enableHardZhzAndZhi: opts.enableHardZhzAndZhi,
    enableClassicalChto:
      activeEra === 'era_1920' || opts.ekanyeBoostLevel === 'ultra_classic'
        ? true
        : opts.enableClassicalChto,
    deferEYaToAlive2: isAlive2Ice,
  });

  let rawTtsOutput = v10.ttsText;
  let finalDisplayText = v10.displayText;
  let finalStressedText = stripDuplicateAcuteOnYo(v10.stressedText);
  let wordBreakdowns: SpbWordCoachBreakdown[] = v10.wordReports.map((rep, idx) =>
    v10ReportToBreakdown(rep, idx),
  );

  // 🔥 살아숨쉰1 (living_spb_hyper_max): V9.1 비강세 е 전면 주입 (О 강세 보호 게이트 적용, 발트 오까니예 미개방)
  if (isLivingHyperMax) {
    const tokens = v10.ttsText.match(/[А-Яа-яЁё\u0301-]+|[^А-Яа-яЁё\u0301-]+/g) ?? [];
    let cursor = 0;
    const upgradedWordResults: Array<{ word: string; applied: boolean; reasonKo: string }> = [];
    rawTtsOutput = tokens
      .map((tok) => {
        if (!/[А-Яа-яЁё]/.test(tok)) return tok;
        const rep = v10.wordReports[cursor];
        cursor += 1;
        const origForStress = rep ? rep.original : tok;
        const meta = injectStrongUnstressedSoftEWithMeta(tok, origForStress);
        upgradedWordResults.push({ word: meta.word, applied: meta.applied, reasonKo: meta.reasonKo });
        return meta.word;
      })
      .join('');

    wordBreakdowns = wordBreakdowns.map((wb, idx) => {
      const up = upgradedWordResults[idx];
      if (!up || !up.applied || up.word === wb.ttsP2gWord) return wb;
      const nextRules = [
        ...wb.rulesTriggered,
        {
          ruleCode: '🔥 살아숨쉰1',
          shortTag: up.reasonKo,
          detailKo: `"${wb.stressedWord}" → "${up.word}": 강세 없는 е에 귀족 정음 ьэ/йэ를 확장 주입합니다 (О 강세 보호).`,
          pastelHex: '#FDBA74',
        },
      ];
      return {
        ...wb,
        ttsP2gWord: sanitizeForEdgeTtsFirewall5(up.word),
        rulesTriggered: nextRules,
        nativeCoachTip: `🔥 [살아숨쉰1] "${wb.stressedWord}" → "${up.word}" (${up.reasonKo})`,
      };
    });
  }

  // ❄️ 살아숨쉰2 (spb_alive_2_ice):
  //   ① 강세 부호(\u0301) 선행 부여 →
  //   ② 살아숨쉰1 자음·어휘·외래어 계승 →
  //   ③ applySpbAlive2BalticOkanye() (발트 귀족 О 보존 · 단어당 최대 1회 안전 하이픈) →
  //   ④ applySpbAlive2EYaRules() (강세 Е→ЬЭЭ/ЙЭЭ, Я→ЙЬЭЭ · 무강세 Е→ЬЭ/ЙЭ, Я→ЙЬЭ · 어두 ь 차단)
  if (isAlive2Ice) {
    const markStressForSentence = (src: string): string =>
      src.replace(/[А-Яа-яЁё]+/g, (w) => markWordWithStress(w).stressed);

    const applyAlive1PreservingStress = (stressedInput: string): string => {
      const tokens = v10.ttsText.match(/[А-Яа-яЁё\u0301-]+|[^А-Яа-яЁё\u0301-]+/g) ?? [];
      if (tokens.length === 0) return stressedInput;
      let cursor = 0;
      return tokens
        .map((tok) => {
          if (!/[А-Яа-яЁё]/.test(tok)) return tok;
          const rep = v10.wordReports[cursor];
          cursor += 1;
          const stressIdx = rep ? rep.stressVowelIdx : getStressVowelIndex(tok);
          return attachStressMarkByVowelIndex(tok, stressIdx);
        })
        .join('');
    };

    rawTtsOutput = applySpbAlive2IceRule(
      eraResult.ttsSafeModernizedText,
      applyAlive1PreservingStress,
      markStressForSentence,
    );

    wordBreakdowns = wordBreakdowns.map((wb, idx) => {
      const rep = v10.wordReports[idx];
      const stressIdx = rep ? rep.stressVowelIdx : wb.stressSyllableIdx;
      const alive1StressedWord = attachStressMarkByVowelIndex(wb.ttsP2gWord, stressIdx);
      const afterBalticO = applySpbAlive2BalticOkanye(alive1StressedWord);
      const hasBalticOkanye = afterBalticO !== alive1StressedWord && afterBalticO.includes('-');
      const iceWordRaw = applySpbAlive2EYaSafe(afterBalticO);
      const iceWordClean = sanitizeForEdgeTtsFirewall5(iceWordRaw);
      const hasDoubleSoftEBuffer = /еэ$/i.test(iceWordClean) && /ьэ/i.test(iceWordClean);
      const hasStressedIce = /(?:ьйээ|ьээ|йээ)/i.test(iceWordClean) || hasDoubleSoftEBuffer;
      const hasUnstressedIce = /(?:ьйэ(?!э)|ьэ(?!э)|йэ(?!э))/i.test(iceWordClean);
      const nextRules = [...wb.rulesTriggered];
      if (hasBalticOkanye) {
        nextRules.push({
          ruleCode: '❄️ 발트 귀족 О 보존',
          shortTag: 'О 보존 (1회 하이픈)',
          detailKo: `"${wb.stressedWord}" → "${iceWordClean}": 비강세 오(о)가 아(а)로 무너지지 않도록 단어당 1회 안전 하이픈으로 발트 귀족 [о] 음가를 보존합니다.`,
          pastelHex: '#A5F3FC',
        });
      }
      if (hasDoubleSoftEBuffer) {
        nextRules.push({
          ruleCode: '❄️ 어말 이중 ьэ 완충',
          shortTag: 'ьээ→еэ 파열 차단',
          detailKo: `"${wb.stressedWord}" → "${iceWordClean}": 한 단어 안 이중 ьэ 뒤 어말 ьээ를 еэ로 완충해 [짐을베] 파열 오독을 원천 차단합니다.`,
          pastelHex: '#DDD6FE',
        });
      } else if (hasStressedIce) {
        nextRules.push({
          ruleCode: '❄️ 살아숨쉰2 강세',
          shortTag: '강세 Е/Я 안전 연장',
          detailKo: `"${wb.stressedWord}" → "${iceWordClean}": 자음 뒤 ЬЭЭ/ЬЙЭЭ, 어두·모음 뒤 ЙЭЭ로 연음부호 오배치 없이 연장합니다.`,
          pastelHex: '#BAE6FD',
        });
      }
      if (hasUnstressedIce) {
        nextRules.push({
          ruleCode: '❄️ 살아숨쉰2 무강세',
          shortTag: '무강세 Е/Я (어두·모음뒤 ь 차단)',
          detailKo: `"${wb.stressedWord}" → "${iceWordClean}": 자음 뒤 ЬЭ/ЬЙЭ, 어두·모음 뒤 ЙЭ(читайэт·йэзык)로 유령 자음을 차단합니다.`,
          pastelHex: '#CFFAFE',
        });
      }
      const activeParts: string[] = [];
      if (hasBalticOkanye) activeParts.push('발트 О 보존(1회 하이픈)');
      if (hasDoubleSoftEBuffer) activeParts.push('어말 이중 ьэ→еэ 완충');
      else if (hasStressedIce) activeParts.push('강세 Е/Я 안전');
      if (hasUnstressedIce) activeParts.push('무강세 Е/Я 안전');

      return {
        ...wb,
        ttsP2gWord: iceWordClean,
        rulesTriggered: nextRules,
        nativeCoachTip:
          activeParts.length > 0
            ? `❄️ [살아숨쉰2] "${wb.stressedWord}" → "${iceWordClean}" (${activeParts.join(' + ')})`
            : wb.nativeCoachTip,
      };
    });
  }

  // [방화벽 5] Edge TTS 전송 텍스트에서 \u0301 및 1841 구정서법 100% 정제 (절제된 호흡 대시 '—' 보존)
  const safeTtsText = sanitizeForEdgeTtsFirewall5(rawTtsOutput);
  const safeRetryText = buildSpbSafeFallbackP2gText(safeTtsText);

  // 1841 고어체 선택 시 UI 전광판·강세문장에 구정서법(ѣ, і, ѳ, ѵ, 어말 ъ) 투영 유지
  if (activeEra === 'era_1841') {
    finalDisplayText = eraResult.uiEraText.replace(/\u0301/g, '');
    const syntheticTraces: SpbWordStageTrace[] = v10.wordReports.map((rep) => ({
      baseWord: rep.original,
      baseLower: rep.original.toLowerCase(),
      stressedWord: rep.stressed,
      finalTtsWord: rep.ttsForm,
      vowelIndices: getRussianVowelIndices(rep.original),
      confirmedStressSylIdx: rep.stressVowelIdx >= 0 ? rep.stressVowelIdx : null,
      stressSource: 'confirmed_dict',
      triggeredStageIds: [],
      hadGkAssimilation: false,
    }));
    const projected = projectStressOnto1841UiText(eraResult.uiEraText, syntheticTraces);
    finalStressedText = stripDuplicateAcuteOnYo(projected.stressedUiText);
    wordBreakdowns = wordBreakdowns.map((wb, idx) => ({
      ...wb,
      displayWord: projected.uiWords[idx] ?? wb.displayWord,
      stressedWord: stripDuplicateAcuteOnYo(projected.stressedUiWords[idx] ?? wb.stressedWord),
      ttsP2gWord: sanitizeForEdgeTtsFirewall5(wb.ttsP2gWord),
    }));
  }

  // 어휘 치환 히트 병합 (V10 22대 어휘 + 시대 사전, 중복 제거)
  const mergedLexicalHits: SpbLexicalHit[] = [];
  const seenPair = new Set<string>();
  const pushHit = (hit: SpbLexicalHit) => {
    const key = `${hit.moscowForm.toLowerCase()}::${hit.spbForm.toLowerCase()}`;
    if (!seenPair.has(key)) {
      seenPair.add(key);
      mergedLexicalHits.push(hit);
    }
  };
  for (const hit of preLex2026.lexicalHits) pushHit(hit);
  for (const hit of v10.lexicalHits) pushHit(hit);
  for (const sub of eraResult.appliedEraSubstitutions) {
    pushHit(eraSubToLexicalHit(sub, activeEra));
  }

  const activeRuleCount = wordBreakdowns.reduce((acc, w) => acc + w.rulesTriggered.length, 0);
  const modeLabel = isAlive2Ice
    ? '❄️ 살아숨쉰2 발트귀족 О보존·Е/Я 0.96x'
    : isLivingHyperMax
      ? '🔥 살아숨쉰1 초극강 0.96x'
      : coachMode === 'salon_aristocrat'
        ? '살롱 귀족 0.96x'
        : coachMode === 'classic_1920s'
          ? '1920s 고전 지식인 0.97x'
          : coachMode === 'native_enhanced'
            ? '레닌그라드 강화 ★ 0.97x'
            : '현대 피테르 표준 0.98x';

  const ssotWordTokens: SpbUniversalWordToken[] = wordBreakdowns.map((wb, idx) => ({
    index: idx,
    uiWord: wb.displayWord,
    stressedWord: wb.stressedWord,
    ttsWord: wb.ttsP2gWord,
    ruleApplied: wb.rulesTriggered.length > 0 || wb.ttsP2gWord !== wb.displayWord,
  }));

  // ⑤ 살아숨쉰1·2 전용 80~110자 귀족 호흡 병합기 (구두점 전용 · 전치사·접속사 절단 원천 차단)
  const ttsChunks = safeTtsText
    ? isAlive2Ice || isLivingHyperMax
      ? splitRussianAristocraticBreath(safeTtsText)
      : buildUniversalSpbFlatChunks(safeTtsText)
    : [];

  const interChunkPauseMs =
    (isAlive2Ice || isLivingHyperMax || coachMode === 'salon_aristocrat') && ttsChunks.length > 1
      ? Math.min(120, SPB_INTER_CHUNK_POISE_MS)
      : 0;

  return {
    eraMode: activeEra,
    displayText: finalDisplayText,
    stressedText: finalStressedText,
    ttsP2gText: safeTtsText,
    safeFallbackP2gText: safeRetryText,
    ipaSummary: `[SPb V10 강세선행 · ${eraShortLabel} · ${modeLabel} · 규칙 ${activeRuleCount}건 · ${(isAlive2Ice ? SPB_ALIVE2_ICE_PLAYBACK_RATE : v10.audioConfig.playbackRate).toFixed(2)}x]`,
    lexicalHits: mergedLexicalHits,
    eraSubstitutions: eraResult.appliedEraSubstitutions,
    wordBreakdowns,
    wordTokens: ssotWordTokens,
    activeRuleCount,
    ttsChunks,
    boostLevel: opts.ekanyeBoostLevel,
    playbackRate: isAlive2Ice ? SPB_ALIVE2_ICE_PLAYBACK_RATE : v10.audioConfig.playbackRate,
    preservesPitch: isAlive2Ice ? SPB_ALIVE2_ICE_PRESERVES_PITCH : v10.audioConfig.preservesPitch,
    interChunkPauseMs,
  };
}

export interface SpbFirewall5GoldenResultItem {
  id: string;
  input: string;
  boostLevel: EkanyeBoostLevel;
  actualStressed: string;
  actualTts: string;
  stressCoverageOk: boolean;
  passed: boolean;
}

/**
 * [방화벽 4] spb_universal_stress_golden_v103.json (FW01~FW03) 자동 회귀 검증기
 */
export function runSpbFirewall5GoldenSelfTest(): {
  suiteName: string;
  total: number;
  passedCount: number;
  failedCount: number;
  allPassed: boolean;
  results: SpbFirewall5GoldenResultItem[];
} {
  const tests = spbFirewall5GoldenJson.tests as ReadonlyArray<{
    id: string;
    boostLevel: EkanyeBoostLevel;
    input: string;
    expectedStressed?: string;
    expectedTtsContains?: string[];
    mustPassStressCoverage: boolean;
  }>;

  const results: SpbFirewall5GoldenResultItem[] = tests.map((tc) => {
    const compiled = compileSpbDialectSentence(tc.input, {
      eraMode: 'era_2026',
      ekanyeBoostLevel: tc.boostLevel,
    });
    const coverageOk = assertUniversalStressCoverage(compiled.stressedText);
    const stressedMatch = tc.expectedStressed ? compiled.stressedText === tc.expectedStressed : true;
    const ttsContainsOk = tc.expectedTtsContains
      ? tc.expectedTtsContains.every((sub) => compiled.ttsP2gText.includes(sub))
      : true;
    const ttsSanitizedOk = !/\u0301|[ѣѢіІѳѲѵѴ]/.test(compiled.ttsP2gText);
    const passed =
      (!tc.mustPassStressCoverage || coverageOk) && stressedMatch && ttsContainsOk && ttsSanitizedOk;

    return {
      id: tc.id,
      input: tc.input,
      boostLevel: tc.boostLevel,
      actualStressed: compiled.stressedText,
      actualTts: compiled.ttsP2gText,
      stressCoverageOk: coverageOk,
      passed,
    };
  });

  const passedCount = results.filter((r) => r.passed).length;
  return {
    suiteName: spbFirewall5GoldenJson.suiteName,
    total: results.length,
    passedCount,
    failedCount: results.length - passedCount,
    allPassed: passedCount === results.length,
    results,
  };
}
