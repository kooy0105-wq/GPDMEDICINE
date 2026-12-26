// 금수봉황룡 · GPDMEDICINE V1.00 — ③ 문법교육 탭 (독서 연동 + 49블록 사투리·고전어 분석 + CEFR A1~C2 1:1 과외형 Grammar Tutor)
// - 독서 탭 선택 문장 & 사투리 프로필 실시간 연동 문법 분석·작문 드릴 + 49개 블록 × CEFR A1~C2 6단계
// - 4단계 1:1 과외 루프: Step 1 개념 브리핑 → Step 2 미니 드릴(3문항) → Step 3 1:1 작문 첨삭 → Step 4 마스터 & 복습 저장

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  MDS_BLOCKS,
  getBlockSpec,
  type ActiveReadingContext,
  type BlockId,
  type CefrLevel,
  type GenderSlot,
  type StudyNoteEntry,
} from '../engine/mdsSpecs';
import type { LatinPronunciationMode } from '../engine/latinItalianP2gEngine';
import type { SpbEraMode } from '../engine/spbEkanyeP2gEngine';
import {
  compileSpbDialectSentence,
  type SpbCompilerOptions,
} from '../engines/spb/spbStressDrivenP2gCompiler';
import {
  compileDutchBlockInteractive,
  isDutchBlockId,
  resolveDutchVoiceConfig,
  type SharedDutchCoachState,
} from '../engines/dutch/dutchDialectCompiler';
import { DutchCompactCoachStrip } from '../components/DutchDialectCoachCard';
import {
  CEFR_GRAMMAR_CURRICULUM,
  CEFR_LEVELS,
  buildShuffledWordChips,
  evaluateLearnerSentence,
  type GrammarCurriculumNode,
} from '../data/cefrGrammarCurriculum';
import {
  BLOCK_BASE_LANG_MAP,
  compileSingleTextWithBlockEngine,
} from '../engines/reading/readingLineTranslator';
import { translateSingleLanguageResilient } from '../services/universal36FastTranslator';
import { safeLocalStorageSetItem, safeReadJsonStorage } from '../utils/a35StorageLruGuard';
import { inspectNBlockDialectTransform } from '../engines/nBlocks/nBlocksDialectCompiler';

const MASTERY_STORAGE_KEY = 'gpdmedicine_grammar_mastery_v100';

interface LocalizedSentence {
  displayText: string;
  edgeTtsInputText: string;
  voice: string;
  fallbackLang: string;
  playbackRate: number;
  useSharpCrispEq: boolean;
  isRtl: boolean;
}

interface LocalizedUnitContent {
  unitId: string;
  blockId: BlockId;
  examples: Array<{ id: string; ko: string; focusKo: string; localized: LocalizedSentence }>;
  drills: Array<{
    id: string;
    kind: 'word_order' | 'blank_fill' | 'inflection';
    promptKo: string;
    grammarPointKo: string;
    hintKo: string;
    localizedTarget: LocalizedSentence;
    chips: string[];
  }>;
  writing: {
    promptKo: string;
    checkpointKeywordsKo: string;
    coachingKo: string;
    localizedModel: LocalizedSentence;
    localizedAlt: LocalizedSentence;
  };
}

interface GrammarTutorTabProps {
  selectedBlockId: string;
  genders: Record<string, GenderSlot>;
  rateOffsetPercent: number;
  activeReadingContext?: ActiveReadingContext | null;
  spbEraMode: SpbEraMode;
  spbClassicShchEnabled: boolean;
  spbEkanyeEnabled: boolean;
  spbCompilerOptions: SpbCompilerOptions;
  dutchCoachState: SharedDutchCoachState;
  latinMode: LatinPronunciationMode;
  onSelectBlock: (blockId: string) => void;
  onChangeSpbCompilerOptions: (next: SpbCompilerOptions) => void;
  onChangeDutchCoachState: (next: SharedDutchCoachState) => void;
  onPlayText: (
    label: string,
    text: string,
    voice: string,
    fallbackLang: string,
    rate: number,
    useSharpCrispEq?: boolean,
    blockId?: string,
  ) => void;
  onStopPlayback: () => void;
  onSaveStudyNote: (note: Omit<StudyNoteEntry, 'id' | 'createdAtMs'>) => void;
  onSaveFavoriteWord: (payload: {
    blockId: string;
    word: string;
    meaning: string;
    posLabel: string;
    posPastelHex: string;
    edgeTtsText: string;
    voice: string;
    playbackRate: number;
  }) => void;
  onNotify: (msg: string) => void;
}

type TutorStep = 1 | 2 | 3 | 4;

export function GrammarTutorTab({
  selectedBlockId,
  genders,
  rateOffsetPercent,
  activeReadingContext,
  spbEraMode,
  spbClassicShchEnabled,
  spbEkanyeEnabled,
  spbCompilerOptions,
  dutchCoachState,
  latinMode,
  onSelectBlock,
  onChangeSpbCompilerOptions,
  onChangeDutchCoachState,
  onPlayText,
  onStopPlayback,
  onSaveStudyNote,
  onSaveFavoriteWord,
  onNotify,
}: GrammarTutorTabProps) {
  const activeBlockId = (getBlockSpec(selectedBlockId).id) as BlockId;
  const activeSpec = getBlockSpec(activeBlockId);

  const [level, setLevel] = useState<CefrLevel>('A1');
  const [step, setStep] = useState<TutorStep>(1);
  const [unitId, setUnitId] = useState<string>(CEFR_GRAMMAR_CURRICULUM[0].id);

  const [masteryMap, setMasteryMap] = useState<Record<string, number>>(() =>
    safeReadJsonStorage<Record<string, number>>(MASTERY_STORAGE_KEY, {}),
  );

  const [localizedUnit, setLocalizedUnit] = useState<LocalizedUnitContent | null>(null);
  const [isLocalizing, setIsLocalizing] = useState<boolean>(false);

  // Step 2: 3개 드릴 상태
  const [drillInputs, setDrillInputs] = useState<Record<string, string>>({});
  const [drillResults, setDrillResults] = useState<
    Record<string, ReturnType<typeof evaluateLearnerSentence>>
  >({});

  // Step 3: 1:1 영작/작문 첨삭 상태
  const [writingInput, setWritingInput] = useState<string>('');
  const [writingResult, setWritingResult] = useState<ReturnType<typeof evaluateLearnerSentence> | null>(
    null,
  );

  // 독서 연동 문장 1:1 작문 드릴 상태
  const [readingDrillInput, setReadingDrillInput] = useState<string>('');
  const [readingDrillResult, setReadingDrillResult] = useState<ReturnType<
    typeof evaluateLearnerSentence
  > | null>(null);

  const localizeSeqRef = useRef<number>(0);

  useEffect(() => {
    setReadingDrillInput('');
    setReadingDrillResult(null);
  }, [activeReadingContext?.selectedLineNo, activeReadingContext?.translatedLineText]);

  const readingGrammarAnalysis = useMemo(() => {
    if (!activeReadingContext) return null;
    const target = (activeReadingContext.translatedLineText || '').trim();
    if (!target) return null;
    const tokens = target.split(/\s+/).filter(Boolean);
    const isQuestion = /[?؟]/.test(target);
    const isExclamation = /!/.test(target);
    const hasSubordinateClause = /[,;:—–]/.test(target);
    const sentenceKind = isQuestion
      ? '의문문 (어순 도치 / 의문 억양 확인)'
      : isExclamation
        ? '감탄·강조문 (강세 어절 중심 발화)'
        : hasSubordinateClause
          ? '복문/중문 (쉼표·절 경계 호흡 및 접속 구조)'
          : '평서문 (기본 주어-서술어-목적어 어순)';

    const dialectNote =
      activeReadingContext.edgeTtsInputText &&
      activeReadingContext.edgeTtsInputText !== target
        ? `사투리/P2G 음운 변환 활성 (${activeReadingContext.activeDialectProfile.labelKo})`
        : `${activeReadingContext.activeDialectProfile.labelKo} 표준 표기·억양 프로필 적용`;

    const chips = buildShuffledWordChips(
      target,
      `reading_${activeReadingContext.selectedLineNo}_${activeReadingContext.activeDialectProfile.blockId}`,
    );

    return {
      tokenCount: tokens.length,
      sentenceKind,
      dialectNote,
      chips,
      keyTokens: tokens.slice(0, 5),
    };
  }, [activeReadingContext]);

  const levelUnits = useMemo(
    () => CEFR_GRAMMAR_CURRICULUM.filter((u) => u.level === level),
    [level],
  );

  const activeUnit: GrammarCurriculumNode = useMemo(() => {
    const found = levelUnits.find((u) => u.id === unitId);
    return found ?? levelUnits[0] ?? CEFR_GRAMMAR_CURRICULUM[0];
  }, [levelUnits, unitId]);

  const activeLevelMeta = useMemo(
    () => CEFR_LEVELS.find((l) => l.level === level) ?? CEFR_LEVELS[0],
    [level],
  );

  const runtimeOptions = useMemo(
    () => ({
      genders,
      origGender: 'primary' as GenderSlot,
      rateOffsetPercent,
      spbEraMode,
      spbClassicShchEnabled,
      spbEkanyeEnabled,
      spbCompilerOptions,
      dutchCoachState,
      latinMode,
    }),
    [
      dutchCoachState,
      genders,
      latinMode,
      rateOffsetPercent,
      spbClassicShchEnabled,
      spbCompilerOptions,
      spbEkanyeEnabled,
      spbEraMode,
    ],
  );

  const compileForActiveBlock = useCallback(
    (baseText: string): LocalizedSentence =>
      compileSingleTextWithBlockEngine(activeBlockId, baseText, runtimeOptions),
    [activeBlockId, runtimeOptions],
  );

  // 선택한 36블록 언어·사투리로 현재 문법 단원의 예문·드릴·작문 모범답안을 실시간 번역 + 사투리 P2G 컴파일
  useEffect(() => {
    const seq = ++localizeSeqRef.current;
    const targetLang = BLOCK_BASE_LANG_MAP[activeBlockId];

    setIsLocalizing(true);
    setDrillInputs({});
    setDrillResults({});
    setWritingInput('');
    setWritingResult(null);

    void (async () => {
      try {
        const translateOrKeep = async (enText: string) => {
          if (targetLang === 'en') return enText;
          return translateSingleLanguageResilient(enText, 'en', targetLang);
        };

        const [examplesRaw, drillsRaw, modelRaw, altRaw] = await Promise.all([
          Promise.all(activeUnit.examples.map((ex) => translateOrKeep(ex.enPivot))),
          Promise.all(activeUnit.drills.map((dr) => translateOrKeep(dr.enTarget))),
          translateOrKeep(activeUnit.writing.enModel),
          translateOrKeep(activeUnit.writing.enAlternative),
        ]);

        if (localizeSeqRef.current !== seq) return;

        const examples = activeUnit.examples.map((ex, i) => ({
          id: ex.id,
          ko: ex.ko,
          focusKo: ex.focusKo,
          localized: compileForActiveBlock(examplesRaw[i] || ex.enPivot),
        }));

        const drills = activeUnit.drills.map((dr, i) => {
          const localizedTarget = compileForActiveBlock(drillsRaw[i] || dr.enTarget);
          return {
            id: dr.id,
            kind: dr.kind,
            promptKo: dr.promptKo,
            grammarPointKo: dr.grammarPointKo,
            hintKo: dr.hintKo,
            localizedTarget,
            chips: buildShuffledWordChips(localizedTarget.displayText, `${activeUnit.id}_${dr.id}_${activeBlockId}`),
          };
        });

        setLocalizedUnit({
          unitId: activeUnit.id,
          blockId: activeBlockId,
          examples,
          drills,
          writing: {
            promptKo: activeUnit.writing.promptKo,
            checkpointKeywordsKo: activeUnit.writing.checkpointKeywordsKo,
            coachingKo: activeUnit.writing.coachingKo,
            localizedModel: compileForActiveBlock(modelRaw || activeUnit.writing.enModel),
            localizedAlt: compileForActiveBlock(altRaw || activeUnit.writing.enAlternative),
          },
        });
      } finally {
        if (localizeSeqRef.current === seq) {
          setIsLocalizing(false);
        }
      }
    })();
  }, [activeBlockId, activeUnit, compileForActiveBlock]);

  const nBlockDialectInspection = useMemo(() => {
    if (!activeSpec.nDialectId) return null;
    const sampleText =
      (activeReadingContext &&
      activeReadingContext.activeDialectProfile.blockId === activeBlockId
        ? activeReadingContext.translatedLineText
        : localizedUnit?.examples[0]?.localized.displayText) ?? '';
    return inspectNBlockDialectTransform(activeSpec.nDialectId, sampleText);
  }, [activeBlockId, activeReadingContext, activeSpec.nDialectId, localizedUnit]);

  const isSpbAlive2Active =
    activeBlockId === 'B07' && spbCompilerOptions.ekanyeBoostLevel === 'spb_alive_2_ice';

  const spbAlive2GrammarHits = useMemo(() => {
    if (!isSpbAlive2Active) return [];
    const sampleRu =
      (activeReadingContext && activeReadingContext.activeDialectProfile.blockId === 'B07'
        ? activeReadingContext.translatedLineText
        : localizedUnit?.examples[0]?.localized.displayText) ||
      'Поэт читает сонет о земле и тепле; хорошо, молоко и по радио русский язык.';
    const compiled = compileSpbDialectSentence(sampleRu, spbCompilerOptions);
    return compiled.wordBreakdowns
      .map((w) => {
        const hasBalticOkanye =
          w.ttsP2gWord.includes('-') &&
          !w.displayWord.includes('-') &&
          !/ч-н|ч-то/i.test(w.ttsP2gWord) &&
          /[оО]-|-[оО]/.test(w.ttsP2gWord);
        const hasDoubleSoftEBuffer = /еэ$/i.test(w.ttsP2gWord) && /ьэ/i.test(w.ttsP2gWord);
        const hasStressedEYa = /(?:ьйээ|ьээ|йээ)/i.test(w.ttsP2gWord) || hasDoubleSoftEBuffer;
        const hasUnstressedEYa = /(?:ьйэ(?!э)|ьэ(?!э)|йэ(?!э))/i.test(w.ttsP2gWord);
        return {
          originalWord: w.displayWord,
          stressedWord: w.stressedWord,
          ttsForm: w.ttsP2gWord,
          hasBalticOkanye,
          hasDoubleSoftEBuffer,
          hasStressedEYa,
          hasUnstressedEYa,
        };
      })
      .filter((w) => w.hasBalticOkanye || w.hasStressedEYa || w.hasUnstressedEYa);
  }, [activeReadingContext, isSpbAlive2Active, localizedUnit, spbCompilerOptions]);

  const dutchGrammarCompiled = useMemo(() => {
    if (!isDutchBlockId(activeBlockId)) return null;
    const sampleStd =
      (activeReadingContext && isDutchBlockId(activeReadingContext.activeDialectProfile.blockId)
        ? activeReadingContext.translatedLineText
        : localizedUnit?.examples[0]?.localized.displayText) ||
      'Vandaag smaken het warme brood en de verse broodjes van deze bakkerij echt goed.';
    return compileDutchBlockInteractive(activeBlockId, sampleStd, dutchCoachState);
  }, [activeBlockId, activeReadingContext, dutchCoachState, localizedUnit]);

  const speakSentence = (label: string, sent: LocalizedSentence) => {
    onPlayText(
      `${activeSpec.gridSlot} ${label}`,
      sent.edgeTtsInputText || sent.displayText,
      sent.voice,
      sent.fallbackLang,
      sent.playbackRate,
      sent.useSharpCrispEq,
      activeBlockId,
    );
  };

  const handleGradeDrill = (drillId: string, expectedText: string) => {
    const res = evaluateLearnerSentence(drillInputs[drillId] ?? '', expectedText);
    setDrillResults((prev) => ({ ...prev, [drillId]: res }));
  };

  const handleGradeWriting = () => {
    if (!localizedUnit) return;
    const resMain = evaluateLearnerSentence(
      writingInput,
      localizedUnit.writing.localizedModel.displayText,
    );
    const resAlt = evaluateLearnerSentence(
      writingInput,
      localizedUnit.writing.localizedAlt.displayText,
    );
    setWritingResult(resAlt.score > resMain.score ? resAlt : resMain);
  };

  const computedSessionScore = useMemo(() => {
    const scores: number[] = [];
    for (const dr of activeUnit.drills) {
      if (drillResults[dr.id]) scores.push(drillResults[dr.id].score);
    }
    if (writingResult) scores.push(writingResult.score);
    if (scores.length === 0) return 0;
    return Math.round(scores.reduce((a, b) => a + b, 0) / scores.length);
  }, [activeUnit.drills, drillResults, writingResult]);

  const weakTags = useMemo(() => {
    const tags: string[] = [];
    for (const dr of activeUnit.drills) {
      const r = drillResults[dr.id];
      if (r && !r.isPass) tags.push(dr.grammarPointKo);
    }
    if (writingResult && !writingResult.isPass) {
      tags.push(activeUnit.writing.checkpointKeywordsKo);
    }
    return tags;
  }, [activeUnit, drillResults, writingResult]);

  const handleSaveMasteryAndReview = () => {
    const key = `${activeBlockId}::${activeUnit.id}`;
    const best = Math.max(masteryMap[key] ?? 0, computedSessionScore || 80);
    const nextMap = { ...masteryMap, [key]: best };
    setMasteryMap(nextMap);
    safeLocalStorageSetItem(MASTERY_STORAGE_KEY, JSON.stringify(nextMap));

    if (localizedUnit) {
      onSaveStudyNote({
        sourceTab: 'grammar_tutor',
        badgeLabel: `🎓 문법 ${level} · ${activeUnit.titleKo}`,
        blockId: activeBlockId,
        level,
        sourceText: localizedUnit.writing.promptKo,
        targetDisplayText: localizedUnit.writing.localizedModel.displayText,
        edgeTtsText: localizedUnit.writing.localizedModel.edgeTtsInputText,
        voice: localizedUnit.writing.localizedModel.voice,
        playbackRate: localizedUnit.writing.localizedModel.playbackRate,
        noteKo:
          weakTags.length > 0
            ? `정답률 ${computedSessionScore}% · 보강 포인트: ${weakTags.join(', ')}`
            : `정답률 ${computedSessionScore}% · 단원 마스터 완료 (${activeUnit.patternFormula})`,
      });
    }
    onNotify(`✅ [${level} ${activeUnit.titleKo}] 마스터 점수(${best}%) 및 복습 노트 저장 완료!`);
  };

  const handleNextUnit = () => {
    const idx = CEFR_GRAMMAR_CURRICULUM.findIndex((u) => u.id === activeUnit.id);
    const next = CEFR_GRAMMAR_CURRICULUM[(idx + 1) % CEFR_GRAMMAR_CURRICULUM.length];
    onStopPlayback();
    setLevel(next.level);
    setUnitId(next.id);
    setStep(1);
  };

  const savedMastery = masteryMap[`${activeBlockId}::${activeUnit.id}`] ?? 0;

  return (
    <div className="mds-tab-stack">
      {/* 📚 독서 탭 실시간 연동 문법 구조 & 1:1 작문 연습 */}
      {activeReadingContext && readingGrammarAnalysis && (
        <section
          className="mds-panel mds-reading-linked-panel"
          style={{ ['--card-pastel' as string]: '#FFE4C4' }}
        >
          <div className="mds-row-between mds-wrap-gap">
            <div className="mds-chip-row">
              <span className="mds-pastel-badge" style={{ backgroundColor: '#C7F2E3' }}>
                📚 현재 독서 연동 문장
              </span>
              <span
                className="mds-pastel-badge"
                style={{ backgroundColor: activeReadingContext.activeDialectProfile.pastelHex }}
              >
                [{activeReadingContext.activeDialectProfile.slotCode}]{' '}
                {activeReadingContext.activeDialectProfile.labelKo}
              </span>
              <span className="mds-pastel-badge" style={{ backgroundColor: '#DFD3FF' }}>
                {activeReadingContext.currentDocumentTitle} · L.{activeReadingContext.selectedLineNo}
              </span>
            </div>
            <button
              type="button"
              className="mds-mini-btn"
              style={{ backgroundColor: '#C7F2E3' }}
              onClick={() =>
                onPlayText(
                  `독서 문법 L.${activeReadingContext.selectedLineNo}`,
                  activeReadingContext.edgeTtsInputText || activeReadingContext.translatedLineText,
                  activeReadingContext.voice,
                  activeReadingContext.fallbackLang,
                  activeReadingContext.playbackRate,
                  activeReadingContext.useSharpCrispEq,
                  activeReadingContext.activeTargetSlot === 'ORIG'
                    ? undefined
                    : activeReadingContext.activeDialectProfile.blockId,
                )
              }
            >
              🔊 문장 듣기
            </button>
          </div>

          <div className="mds-reading-linked-quote">
            <div className="mds-reading-linked-src">원문 의미: {activeReadingContext.selectedLineText}</div>
            <div
              className={`mds-reading-linked-target ${activeReadingContext.isRtl ? 'arabic-rtl' : ''}`}
              dir={activeReadingContext.isRtl ? 'rtl' : 'ltr'}
            >
              {activeReadingContext.translatedLineText}
            </div>
          </div>

          <div className="mds-chip-row mds-wrap-gap">
            <span className="mds-pastel-badge" style={{ backgroundColor: '#FFF3B0' }}>
              🧩 {readingGrammarAnalysis.tokenCount}어절 · {readingGrammarAnalysis.sentenceKind}
            </span>
            <span className="mds-pastel-badge" style={{ backgroundColor: '#D6E6F2' }}>
              🎛️ {readingGrammarAnalysis.dialectNote}
            </span>
          </div>

          <div className="mds-reading-grammar-drill">
            <div className="mds-helper-text">
              <strong>✍️ 독서 문장 1:1 어순·작문 연습:</strong> 아래 어절 칩을 순서대로 누르거나 직접 입력해 독서 문장을 재구성해 보세요.
            </div>
            {readingGrammarAnalysis.chips.length > 1 && (
              <div className="mds-chip-row mds-wrap-gap">
                {readingGrammarAnalysis.chips.map((chip, idx) => (
                  <button
                    key={`rgc_${idx}_${chip}`}
                    type="button"
                    className="mds-filter-chip"
                    onClick={() =>
                      setReadingDrillInput((prev) => (prev.trim() ? `${prev.trim()} ${chip}` : chip))
                    }
                  >
                    + {chip}
                  </button>
                ))}
              </div>
            )}
            <div className="mds-action-row">
              <input
                type="text"
                className="mds-text-input"
                style={{ flex: '1 1 220px' }}
                value={readingDrillInput}
                onChange={(e) => setReadingDrillInput(e.target.value)}
                placeholder="독서 문장을 대상 언어·사투리로 직접 조합해 보세요..."
              />
              <button
                type="button"
                className="mds-pastel-btn"
                style={{ backgroundColor: '#C7F2E3' }}
                onClick={() =>
                  setReadingDrillResult(
                    evaluateLearnerSentence(
                      readingDrillInput,
                      activeReadingContext.translatedLineText,
                    ),
                  )
                }
              >
                ✅ 1:1 채점
              </button>
              <button
                type="button"
                className="mds-mini-btn"
                style={{ backgroundColor: '#FFCBC1' }}
                onClick={() => {
                  setReadingDrillInput('');
                  setReadingDrillResult(null);
                }}
              >
                지우기
              </button>
              <button
                type="button"
                className="mds-mini-btn"
                style={{ backgroundColor: '#E3D5F9' }}
                onClick={() => {
                  onSaveStudyNote({
                    sourceTab: 'grammar_tutor',
                    badgeLabel: `🎓 독서문법 · L.${activeReadingContext.selectedLineNo}`,
                    blockId: activeReadingContext.activeDialectProfile.blockId,
                    level,
                    sourceText: activeReadingContext.selectedLineText,
                    targetDisplayText: activeReadingContext.translatedLineText,
                    edgeTtsText:
                      activeReadingContext.edgeTtsInputText ||
                      activeReadingContext.translatedLineText,
                    voice: activeReadingContext.voice,
                    playbackRate: activeReadingContext.playbackRate,
                    noteKo: `${readingGrammarAnalysis.sentenceKind} · ${readingGrammarAnalysis.dialectNote}`,
                  });
                  onNotify('✅ 독서 연동 문법 노트를 복습 탭에 저장했습니다!');
                }}
              >
                🔖 복습 저장
              </button>
            </div>

            {readingDrillResult && (
              <div className="mds-diff-box">
                <div className="mds-row-between">
                  <span
                    className="mds-pastel-badge"
                    style={{ backgroundColor: readingDrillResult.isPass ? '#C7F2E3' : '#FFCBC1' }}
                  >
                    점수 {readingDrillResult.score}% · {readingDrillResult.isPass ? '통과!' : '보강 필요'}
                  </span>
                  <span className="mds-helper-text">{readingDrillResult.feedbackKo}</span>
                </div>
                <div className="mds-diff-tokens">
                  {readingDrillResult.userDiff.map((dt, i) => (
                    <span
                      key={`rdiff_u_${i}`}
                      className={`mds-diff-chip ${dt.status === 'match' ? 'correct' : 'extra'}`}
                      style={{
                        backgroundColor: dt.status === 'match' ? '#C7F2E3' : '#FFCBC1',
                        padding: '4px 8px',
                        borderRadius: '8px',
                        fontWeight: 700,
                      }}
                    >
                      {dt.status === 'match' ? `✓ ${dt.text}` : `✕ ${dt.text}`}
                    </span>
                  ))}
                  {readingDrillResult.expectedDiff
                    .filter((dt) => dt.status === 'missing')
                    .map((dt, i) => (
                      <span
                        key={`rdiff_m_${i}`}
                        className="mds-diff-chip missing"
                        style={{
                          backgroundColor: '#FFF0C2',
                          padding: '4px 8px',
                          borderRadius: '8px',
                          fontWeight: 700,
                        }}
                      >
                        [누락: {dt.text}]
                      </span>
                    ))}
                </div>
              </div>
            )}
          </div>
        </section>
      )}

      {/* 상단 과외 설정 패널: 49블록 언어 선택 + CEFR A1~C2 레벨 선택 */}
      <section className="mds-panel" style={{ ['--card-pastel' as string]: '#F9D5E5' }}>
        <div className="mds-row-between mds-wrap-gap">
          <div>
            <h2 className="mds-section-title">🎓 CEFR A1~C2 1:1 과외형 문법 교실</h2>
            <p className="mds-helper-text">
              49개 언어·사투리·고전어(P2G + Edge TTS)와 연동되는 4단계 맞춤형 과외 루프: 브리핑 → 미니 드릴 → 1:1 작문 첨삭 → 마스터 저장
            </p>
          </div>
          <span className="mds-pastel-badge" style={{ backgroundColor: activeSpec.pastelHex }}>
            {activeSpec.gridSlot} {activeSpec.flag ?? ''} · {activeSpec.nameKo}
            {activeSpec.isCrownSanctuary ? ' 👑' : activeSpec.genderLocked === 'female' ? ' ♀고정' : ''}
          </span>
        </div>

        {/* 49블록 학습 대상 언어 선택 */}
        <div className="mds-tutor-lang-row">
          <label className="mds-tutor-select-label" htmlFor="grammar-lang-select">
            학습 대상 언어 (49블록)
          </label>
          <select
            id="grammar-lang-select"
            className="mds-text-input mds-tutor-select"
            value={activeBlockId}
            onChange={(e) => {
              onStopPlayback();
              onSelectBlock(e.target.value);
            }}
          >
            {MDS_BLOCKS.map((b) => (
              <option key={b.id} value={b.id}>
                [{b.gridSlot}] {b.flag ? `${b.flag} ` : ''}{b.nameKo} ({b.nativeSubtitle})
              </option>
            ))}
          </select>
        </div>

        {/* G09(B07) 상트페테르부르크 ❄️ 살아숨쉰2 실시간 문법·음운 분석 배너 */}
        {activeBlockId === 'B07' && (
          <div className="mds-spb-ice-banner" data-testid="grammar_spb_alive2_banner">
            <div className="mds-row-between mds-wrap-gap">
              <div className="mds-chip-row">
                {isSpbAlive2Active ? (
                  <span className="mds-spb-ice-pill">❄️ 살아숨쉰2 활성</span>
                ) : (
                  <span className="mds-pastel-badge" style={{ backgroundColor: '#DFD3FF' }}>
                    G09 상트페테르부르크 음운 모드
                  </span>
                )}
                <span className="mds-helper-text">
                  {isSpbAlive2Active
                    ? '발트 귀족 О 보존(1회 하이픈) · Е/Я 안전(читайэт·йэзык·зьэмлеэ) · 80~110자 귀족 호흡 병합 (0.96x)'
                    : '❄️ 살아숨쉰2 얼음버튼을 켜면 발트 귀족 О 보존 및 Е/Я 안전 변환(читайэт·йэзык·зьэмлеэ) 내역을 실시간 표시합니다.'}
                </span>
              </div>
              <button
                type="button"
                className={`mds-filter-chip mds-spb-ice-chip ${isSpbAlive2Active ? 'active' : ''}`}
                onClick={() =>
                  onChangeSpbCompilerOptions({
                    ...spbCompilerOptions,
                    enableEkanye: true,
                    ekanyeBoostLevel: isSpbAlive2Active ? 'living_spb_hyper_max' : 'spb_alive_2_ice',
                  })
                }
              >
                {isSpbAlive2Active ? '❄️ 살아숨쉰2 ON' : '❄️ 살아숨쉰2 켜기'}
              </button>
            </div>
            {isSpbAlive2Active && spbAlive2GrammarHits.length > 0 && (
              <div className="mds-spb-ice-word-list">
                {spbAlive2GrammarHits.map((hit, idx) => (
                  <button
                    key={`spb_ice_g_${idx}_${hit.originalWord}`}
                    type="button"
                    className="mds-spb-ice-word-chip"
                    onClick={() =>
                      onPlayText(
                        `❄️ 살아숨쉰2 · ${hit.originalWord}`,
                        hit.ttsForm,
                        activeSpec.primaryVoice,
                        activeSpec.fallbackLang,
                        0.96,
                        false,
                        'B07',
                      )
                    }
                    title="탭하여 ❄️ 살아숨쉰2 발음 듣기"
                  >
                    <span>{hit.stressedWord}</span>
                    <span>→</span>
                    <strong>{hit.ttsForm}</strong>
                    {hit.hasBalticOkanye && <span className="tag-stressed">발트 О 보존</span>}
                    {hit.hasDoubleSoftEBuffer ? (
                      <span className="tag-stressed">어말 еэ 완충</span>
                    ) : (
                      hit.hasStressedEYa && <span className="tag-stressed">강세 Е/Я</span>
                    )}
                    {hit.hasUnstressedEYa && <span className="tag-unstressed">무강세 Е/Я</span>}
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        {/* 네덜란드 3대 블록(N37~N39) 실시간 컴팩트 코치 & 1:1 문법 변환 단어 칩 */}
        {isDutchBlockId(activeBlockId) && (
          <>
            <DutchCompactCoachStrip
              blockId={activeBlockId}
              coachState={dutchCoachState}
              onChangeCoachState={onChangeDutchCoachState}
              onJumpToDutchBlock={(id) => {
                onStopPlayback();
                onSelectBlock(id);
              }}
              contextLabel="문법교육 탭 실시간 1:1 연동"
            />
            {dutchGrammarCompiled && (activeBlockId === 'N38' || activeBlockId === 'N39') && (
              <div className="mds-formula-card" style={{ borderColor: activeSpec.pastelHex }}>
                <div className="mds-formula-label">
                  🇳🇱 {activeBlockId} 방언 문법 치환 단어 칩 (탭하면 현지인 화자 즉시 발화 ·{' '}
                  {resolveDutchVoiceConfig(activeBlockId, undefined, dutchCoachState).voice})
                </div>
                <div className="mds-dutch-chips-wrap">
                  {dutchGrammarCompiled.chips.map((chip, cIdx) => (
                    <button
                      key={`g_nl_${cIdx}_${chip.original}`}
                      type="button"
                      className={`mds-dutch-word-chip ${chip.changed ? 'changed' : 'unchanged'}`}
                      onClick={() => {
                        const v = resolveDutchVoiceConfig(activeBlockId, undefined, dutchCoachState);
                        onPlayText(
                          `${activeBlockId} 문법 단어 · ${chip.compiled}`,
                          chip.compiled,
                          v.voice,
                          activeSpec.fallbackLang,
                          v.rate,
                          false,
                          activeBlockId,
                        );
                      }}
                    >
                      {chip.changed ? (
                        <>
                          <span className="orig">{chip.original}</span>
                          <span className="arrow">→</span>
                          <strong className="comp">{chip.compiled}</strong>
                          {chip.ruleTag ? <em className="tag">{chip.ruleTag}</em> : null}
                        </>
                      ) : (
                        <span className="plain">{chip.original}</span>
                      )}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </>
        )}

        {/* N37~N49 사투리·고전어 음운/어휘 치환 분석 카드 */}
        {nBlockDialectInspection && !isDutchBlockId(activeBlockId) && (
          <div className="mds-formula-card" style={{ borderColor: activeSpec.pastelHex }}>
            <div className="mds-row-between mds-wrap-gap">
              <span className="mds-formula-label">
                🔬 [{activeSpec.gridSlot}] {activeSpec.flag ?? ''} {nBlockDialectInspection.label} · 사투리·고전어 음운/어휘 규칙 분석
              </span>
              <div className="mds-chip-row">
                {activeSpec.familyEn && (
                  <span className="mds-pastel-badge" style={{ backgroundColor: activeSpec.pastelHex }}>
                    {activeSpec.familyEn}
                  </span>
                )}
                {activeSpec.genderLocked === 'female' && (
                  <span className="mds-pastel-badge" style={{ backgroundColor: '#F9D5E5' }}>
                    🔒 ♀ lv-LV-EveritaNeural 고정
                  </span>
                )}
                {activeSpec.isCrownSanctuary && (
                  <span className="mds-pastel-badge" style={{ backgroundColor: '#FDE68A' }}>
                    👑 Crown Sanctuary
                  </span>
                )}
                {activeSpec.preservesPitch === false && (
                  <span className="mds-pastel-badge" style={{ backgroundColor: '#D6E6F2' }}>
                    🎙️ 저음역 톤 (preservesPitch OFF)
                  </span>
                )}
              </div>
            </div>
            <p className="mds-helper-text">{nBlockDialectInspection.phoneticRuleSummary}</p>
            {nBlockDialectInspection.lexicalHits.length > 0 && (
              <div className="mds-chip-row mds-wrap-gap">
                <span className="mds-pastel-badge" style={{ backgroundColor: '#C7F2E3' }}>
                  현재 문장 치환 감지 ({nBlockDialectInspection.appliedRulesCount}건)
                </span>
                {nBlockDialectInspection.lexicalHits.map((hit, hi) => (
                  <span key={`nhit_${hi}`} className="mds-pastel-badge" style={{ backgroundColor: '#FFF3B0' }}>
                    {hit.from} → {hit.to}
                  </span>
                ))}
              </div>
            )}
            {nBlockDialectInspection.sampleLexicalPairs.length > 0 && (
              <div className="mds-chip-row mds-wrap-gap">
                <span className="mds-helper-text">대표 치환표:</span>
                {nBlockDialectInspection.sampleLexicalPairs.map((pair, pi) => (
                  <span key={`npair_${pi}`} className="mds-pastel-badge" style={{ backgroundColor: '#EEF2FF' }}>
                    {pair.from} → {pair.to}
                  </span>
                ))}
              </div>
            )}
          </div>
        )}

        {/* CEFR 6단계 레벨 셀렉터 */}
        <div className="mds-cefr-bar">
          {CEFR_LEVELS.map((lv) => {
            const active = lv.level === level;
            return (
              <button
                key={lv.level}
                type="button"
                className={`mds-cefr-pill ${active ? 'active' : ''}`}
                style={active ? { backgroundColor: lv.pastelHex } : undefined}
                onClick={() => {
                  onStopPlayback();
                  setLevel(lv.level);
                  const first = CEFR_GRAMMAR_CURRICULUM.find((u) => u.level === lv.level);
                  if (first) setUnitId(first.id);
                  setStep(1);
                }}
              >
                <strong>{lv.level}</strong>
                <span>{lv.labelKo.replace(`${lv.level} `, '')}</span>
              </button>
            );
          })}
        </div>
        <div className="mds-helper-text">
          <strong>{activeLevelMeta.labelKo}:</strong> {activeLevelMeta.taglineKo}
        </div>

        {/* 단원 선택 + 마스터 점수 */}
        <div className="mds-row-between mds-wrap-gap">
          <div className="mds-chip-row">
            {levelUnits.map((u) => (
              <button
                key={u.id}
                type="button"
                className={`mds-filter-chip ${u.id === activeUnit.id ? 'active' : ''}`}
                style={u.id === activeUnit.id ? { backgroundColor: activeLevelMeta.pastelHex } : undefined}
                onClick={() => {
                  onStopPlayback();
                  setUnitId(u.id);
                  setStep(1);
                }}
              >
                Unit {u.unitNo}. {u.titleKo}
              </button>
            ))}
          </div>
          <span className="mds-pastel-badge" style={{ backgroundColor: '#FFF0C2' }}>
            🏆 누적 마스터: {savedMastery}%
          </span>
        </div>

        {/* 4단계 과외 스테퍼 */}
        <div className="mds-stepper-row">
          {(
            [
              { n: 1, label: 'Step 1 · 개념 브리핑' },
              { n: 2, label: 'Step 2 · 미니 드릴(3)' },
              { n: 3, label: 'Step 3 · 1:1 작문 첨삭' },
              { n: 4, label: 'Step 4 · 마스터 체크' },
            ] as const
          ).map((s) => (
            <button
              key={s.n}
              type="button"
              className={`mds-step-btn ${step === s.n ? 'active' : ''}`}
              style={step === s.n ? { backgroundColor: '#F9D5E5' } : undefined}
              onClick={() => setStep(s.n)}
            >
              {s.label}
            </button>
          ))}
        </div>
      </section>

      {isLocalizing || !localizedUnit ? (
        <section className="mds-panel" style={{ ['--card-pastel' as string]: '#FFF0C2' }}>
          <p className="mds-helper-text">
            ⚡ {activeSpec.nameKo}({activeSpec.gridSlot}) 문법 예문·드릴을 사투리/P2G 규칙으로 실시간 컴파일하는 중입니다...
          </p>
        </section>
      ) : (
        <>
          {/* STEP 1: 개념 1:1 브리핑 */}
          {step === 1 && (
            <section className="mds-panel" style={{ ['--card-pastel' as string]: activeLevelMeta.pastelHex }}>
              <div className="mds-tutor-bubble">
                <div className="mds-tutor-avatar">👩‍🏫</div>
                <div className="mds-tutor-bubble-body">
                  <div className="mds-row-between mds-wrap-gap">
                    <strong>1:1 전담 문법 튜터 · {level} Unit {activeUnit.unitNo}</strong>
                    <span className="mds-pastel-badge" style={{ backgroundColor: activeSpec.pastelHex }}>
                      {activeSpec.nameKo}
                    </span>
                  </div>
                  <p className="mds-tutor-speech">{activeUnit.tutorBriefingKo}</p>
                </div>
              </div>

              <div className="mds-formula-card">
                <div className="mds-formula-label">핵심 문법 공식</div>
                <div className="mds-formula-text">{activeUnit.patternFormula}</div>
                <p className="mds-helper-text">{activeUnit.ruleSummaryKo}</p>
              </div>

              <div className="mds-example-list">
                {localizedUnit.examples.map((ex, idx) => (
                  <article key={ex.id} className="mds-example-card">
                    <div className="mds-row-between mds-wrap-gap">
                      <span className="mds-pastel-badge" style={{ backgroundColor: '#D6E6F2' }}>
                        모범 예문 {idx + 1} · {ex.focusKo}
                      </span>
                      <div className="mds-action-row">
                        <button
                          type="button"
                          className="mds-mini-btn"
                          style={{ backgroundColor: '#C7F2E3' }}
                          onClick={() => speakSentence(`예문 ${idx + 1}`, ex.localized)}
                        >
                          🔊 원어민 청취
                        </button>
                        <button
                          type="button"
                          className="mds-mini-btn"
                          style={{ backgroundColor: '#FFF0C2' }}
                          onClick={() =>
                            onSaveFavoriteWord({
                              blockId: activeBlockId,
                              word: ex.localized.displayText.slice(0, 48),
                              meaning: ex.ko,
                              posLabel: `문법 ${level}`,
                              posPastelHex: activeLevelMeta.pastelHex,
                              edgeTtsText: ex.localized.edgeTtsInputText,
                              voice: ex.localized.voice,
                              playbackRate: ex.localized.playbackRate,
                            })
                          }
                        >
                          ★ 단어장
                        </button>
                      </div>
                    </div>
                    <div
                      className={`mds-example-target ${ex.localized.isRtl ? 'arabic-rtl' : ''}`}
                      dir={ex.localized.isRtl ? 'rtl' : 'ltr'}
                    >
                      {ex.localized.displayText}
                    </div>
                    <div className="mds-helper-text">{ex.ko}</div>
                  </article>
                ))}
              </div>

              <div className="mds-action-row" style={{ justifyContent: 'flex-end' }}>
                <button
                  type="button"
                  className="mds-pastel-btn"
                  style={{ backgroundColor: '#C7F2E3' }}
                  onClick={() => setStep(2)}
                >
                  Step 2 · 미니 드릴(3문항) 시작 ▶
                </button>
              </div>
            </section>
          )}

          {/* STEP 2: 빈칸/어순/굴절 미니 드릴 (3문항) */}
          {step === 2 && (
            <section className="mds-panel" style={{ ['--card-pastel' as string]: '#FFF0C2' }}>
              <h3 className="mds-section-title">✏️ Step 2 · 빈칸 / 어순 / 굴절 미니 드릴 (3문항)</h3>
              <p className="mds-helper-text">
                아래 어절 칩을 순서대로 탭하거나 직접 입력해 제출하면, 틀린 어미·어순을 빨간색 Diff로 즉시 교정해 드립니다.
              </p>

              <div className="mds-drill-list">
                {localizedUnit.drills.map((dr, idx) => {
                  const val = drillInputs[dr.id] ?? '';
                  const res = drillResults[dr.id];
                  return (
                    <article key={dr.id} className="mds-drill-card">
                      <div className="mds-row-between mds-wrap-gap">
                        <span className="mds-pastel-badge" style={{ backgroundColor: '#FFE4C4' }}>
                          문항 {idx + 1}/3 · {dr.grammarPointKo}
                        </span>
                        <button
                          type="button"
                          className="mds-mini-btn"
                          style={{ backgroundColor: '#D6E6F2' }}
                          onClick={() => speakSentence(`드릴 ${idx + 1} 정답`, dr.localizedTarget)}
                        >
                          🔊 정답 발음 힌트
                        </button>
                      </div>
                      <p className="mds-drill-prompt">{dr.promptKo}</p>
                      <p className="mds-helper-text">💡 {dr.hintKo}</p>

                      {/* 어절 조립 칩 */}
                      <div className="mds-chip-row mds-wrap-gap">
                        {dr.chips.map((chip, cIdx) => (
                          <button
                            key={`${dr.id}_c_${cIdx}`}
                            type="button"
                            className="mds-word-assembly-chip"
                            onClick={() =>
                              setDrillInputs((prev) => ({
                                ...prev,
                                [dr.id]: prev[dr.id] ? `${prev[dr.id]} ${chip}` : chip,
                              }))
                            }
                          >
                            + {chip}
                          </button>
                        ))}
                        <button
                          type="button"
                          className="mds-mini-btn"
                          style={{ backgroundColor: '#FFCBC1' }}
                          onClick={() => setDrillInputs((prev) => ({ ...prev, [dr.id]: '' }))}
                        >
                          비우기
                        </button>
                      </div>

                      <div className="mds-drill-input-row">
                        <input
                          type="text"
                          className={`mds-text-input ${dr.localizedTarget.isRtl ? 'arabic-rtl' : ''}`}
                          dir={dr.localizedTarget.isRtl ? 'rtl' : 'ltr'}
                          value={val}
                          placeholder={`${activeSpec.nameKo} 문장을 조립하거나 직접 입력하세요...`}
                          onChange={(e) =>
                            setDrillInputs((prev) => ({ ...prev, [dr.id]: e.target.value }))
                          }
                        />
                        <button
                          type="button"
                          className="mds-pastel-btn"
                          style={{ backgroundColor: '#C7F2E3' }}
                          onClick={() => handleGradeDrill(dr.id, dr.localizedTarget.displayText)}
                        >
                          채점하기
                        </button>
                      </div>

                      {res && (
                        <div className={`mds-diff-box ${res.isPass ? 'pass' : 'fail'}`}>
                          <div className="mds-row-between mds-wrap-gap">
                            <strong>
                              {res.isPass ? '✅ 정답 통과' : '🔍 교정 필요'} ({res.score}점)
                            </strong>
                            <button
                              type="button"
                              className="mds-mini-btn"
                              style={{ backgroundColor: '#C7F2E3' }}
                              onClick={() => speakSentence(`교정문 ${idx + 1}`, dr.localizedTarget)}
                            >
                              🔊 교정문 듣기
                            </button>
                          </div>
                          <p className="mds-helper-text">{res.feedbackKo}</p>

                          <div className="mds-diff-line">
                            <span className="mds-diff-tag">내 답안:</span>
                            <div className="mds-diff-tokens">
                              {res.userDiff.map((t, ti) => (
                                <span key={ti} className={`mds-diff-tok ${t.status}`}>
                                  {t.text}
                                </span>
                              ))}
                            </div>
                          </div>
                          <div className="mds-diff-line">
                            <span className="mds-diff-tag">교정문:</span>
                            <div
                              className={`mds-diff-tokens ${dr.localizedTarget.isRtl ? 'arabic-rtl' : ''}`}
                              dir={dr.localizedTarget.isRtl ? 'rtl' : 'ltr'}
                            >
                              {res.expectedDiff.map((t, ti) => (
                                <span key={ti} className={`mds-diff-tok ${t.status}`}>
                                  {t.text}
                                </span>
                              ))}
                            </div>
                          </div>
                        </div>
                      )}
                    </article>
                  );
                })}
              </div>

              <div className="mds-row-between">
                <button
                  type="button"
                  className="mds-mini-btn"
                  style={{ backgroundColor: '#D6E6F2' }}
                  onClick={() => setStep(1)}
                >
                  ◀ 개념 브리핑
                </button>
                <button
                  type="button"
                  className="mds-pastel-btn"
                  style={{ backgroundColor: '#C7F2E3' }}
                  onClick={() => setStep(3)}
                >
                  Step 3 · 1:1 작문 첨삭 ▶
                </button>
              </div>
            </section>
          )}

          {/* STEP 3: 1:1 영작/작문 첨삭 실습 */}
          {step === 3 && (
            <section className="mds-panel" style={{ ['--card-pastel' as string]: '#FFE4C4' }}>
              <h3 className="mds-section-title">✍️ Step 3 · 1:1 작문 첨삭 실습</h3>
              <div className="mds-formula-card">
                <div className="mds-formula-label">한국어 작문 과제</div>
                <div className="mds-formula-text">{localizedUnit.writing.promptKo}</div>
                <p className="mds-helper-text">
                  체크 포인트: {localizedUnit.writing.checkpointKeywordsKo}
                </p>
              </div>

              <textarea
                className={`mds-textarea ${localizedUnit.writing.localizedModel.isRtl ? 'arabic-rtl' : ''}`}
                dir={localizedUnit.writing.localizedModel.isRtl ? 'rtl' : 'ltr'}
                rows={3}
                value={writingInput}
                onChange={(e) => setWritingInput(e.target.value)}
                placeholder={`위 한국어 문장을 ${activeSpec.nameKo}로 직접 작문해 보세요...`}
              />

              <div className="mds-action-row">
                <button
                  type="button"
                  className="mds-pastel-btn"
                  style={{ backgroundColor: '#C7F2E3' }}
                  onClick={handleGradeWriting}
                >
                  🧑‍🏫 1:1 첨삭 받기
                </button>
                <button
                  type="button"
                  className="mds-mini-btn"
                  style={{ backgroundColor: '#FFF0C2' }}
                  onClick={() => setWritingInput(localizedUnit.writing.localizedModel.displayText)}
                >
                  모범 답안 채워보기
                </button>
              </div>

              {writingResult && (
                <div className={`mds-diff-box ${writingResult.isPass ? 'pass' : 'fail'}`}>
                  <div className="mds-row-between mds-wrap-gap">
                    <strong>첨삭 점수: {writingResult.score}점</strong>
                    <span className="mds-pastel-badge" style={{ backgroundColor: activeSpec.pastelHex }}>
                      {activeSpec.nameKo}
                    </span>
                  </div>
                  <p className="mds-helper-text">{writingResult.feedbackKo}</p>
                  <p className="mds-helper-text">💡 튜터 코칭: {localizedUnit.writing.coachingKo}</p>

                  <div className="mds-compare-box">
                    <div className="mds-compare-row">
                      <span className="mds-pastel-badge" style={{ backgroundColor: '#D6E6F2' }}>
                        모범 교정문
                      </span>
                      <div
                        className={`mds-example-target ${localizedUnit.writing.localizedModel.isRtl ? 'arabic-rtl' : ''}`}
                        dir={localizedUnit.writing.localizedModel.isRtl ? 'rtl' : 'ltr'}
                      >
                        {localizedUnit.writing.localizedModel.displayText}
                      </div>
                      <button
                        type="button"
                        className="mds-mini-btn"
                        style={{ backgroundColor: '#C7F2E3' }}
                        onClick={() => speakSentence('모범 교정문', localizedUnit.writing.localizedModel)}
                      >
                        🔊 교정문 듣기
                      </button>
                    </div>

                    <div className="mds-compare-row">
                      <span className="mds-pastel-badge" style={{ backgroundColor: '#DFD3FF' }}>
                        자연스러운 대안문
                      </span>
                      <div
                        className={`mds-example-target ${localizedUnit.writing.localizedAlt.isRtl ? 'arabic-rtl' : ''}`}
                        dir={localizedUnit.writing.localizedAlt.isRtl ? 'rtl' : 'ltr'}
                      >
                        {localizedUnit.writing.localizedAlt.displayText}
                      </div>
                      <button
                        type="button"
                        className="mds-mini-btn"
                        style={{ backgroundColor: '#DFD3FF' }}
                        onClick={() => speakSentence('대안문', localizedUnit.writing.localizedAlt)}
                      >
                        🔊 대안문 비교 청취
                      </button>
                    </div>
                  </div>
                </div>
              )}

              <div className="mds-row-between">
                <button
                  type="button"
                  className="mds-mini-btn"
                  style={{ backgroundColor: '#D6E6F2' }}
                  onClick={() => setStep(2)}
                >
                  ◀ 미니 드릴
                </button>
                <button
                  type="button"
                  className="mds-pastel-btn"
                  style={{ backgroundColor: '#E3D5F9' }}
                  onClick={() => setStep(4)}
                >
                  Step 4 · 단원 마스터 체크 ▶
                </button>
              </div>
            </section>
          )}

          {/* STEP 4: 단원 마스터 체크 & 복습 저장 */}
          {step === 4 && (
            <section className="mds-panel" style={{ ['--card-pastel' as string]: '#E3D5F9' }}>
              <h3 className="mds-section-title">🏆 Step 4 · 단원 마스터 리포트 &amp; 복습 연동</h3>

              <div className="mds-mastery-grid">
                <div className="mds-mastery-stat">
                  <span className="mds-helper-text">이번 세션 정답률</span>
                  <strong className="mds-mastery-big">{computedSessionScore}%</strong>
                </div>
                <div className="mds-mastery-stat">
                  <span className="mds-helper-text">학습 레벨 · 단원</span>
                  <strong>{level} · {activeUnit.titleKo}</strong>
                </div>
                <div className="mds-mastery-stat">
                  <span className="mds-helper-text">대상 언어 / 사투리</span>
                  <strong>{activeSpec.gridSlot} {activeSpec.nameKo}</strong>
                </div>
              </div>

              <div className="mds-formula-card">
                <div className="mds-formula-label">
                  {weakTags.length > 0 ? '⚠️ 집중 복습이 필요한 문법 태그' : '✅ 취약 문법 없음 — 다음 단원으로 넘어갈 준비 완료!'}
                </div>
                <div className="mds-chip-row mds-wrap-gap">
                  {weakTags.length > 0 ? (
                    weakTags.map((t, i) => (
                      <span key={i} className="mds-pastel-badge" style={{ backgroundColor: '#FFCBC1' }}>
                        {t}
                      </span>
                    ))
                  ) : (
                    <span className="mds-pastel-badge" style={{ backgroundColor: '#C7F2E3' }}>
                      {activeUnit.patternFormula}
                    </span>
                  )}
                </div>
              </div>

              <div className="mds-action-row">
                <button
                  type="button"
                  className="mds-pastel-btn"
                  style={{ backgroundColor: '#E3D5F9' }}
                  onClick={handleSaveMasteryAndReview}
                >
                  🗂️ 마스터 기록 &amp; 복습 탭에 저장
                </button>
                <button
                  type="button"
                  className="mds-pastel-btn"
                  style={{ backgroundColor: '#FFF0C2' }}
                  onClick={() => {
                    for (const ex of localizedUnit.examples) {
                      onSaveFavoriteWord({
                        blockId: activeBlockId,
                        word: ex.localized.displayText.slice(0, 48),
                        meaning: ex.ko,
                        posLabel: `문법 ${level}`,
                        posPastelHex: activeLevelMeta.pastelHex,
                        edgeTtsText: ex.localized.edgeTtsInputText,
                        voice: ex.localized.voice,
                        playbackRate: ex.localized.playbackRate,
                      });
                    }
                    onNotify(`⭐ ${activeUnit.titleKo} 핵심 예문 3개를 단어 탭으로 전송했습니다!`);
                  }}
                >
                  📖 핵심 예문 3개 단어 탭 전송
                </button>
                <button
                  type="button"
                  className="mds-pastel-btn"
                  style={{ backgroundColor: '#C7F2E3' }}
                  onClick={handleNextUnit}
                >
                  ▶ 다음 단원 진행
                </button>
              </div>
            </section>
          )}
        </>
      )}
    </div>
  );
}
