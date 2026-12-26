// 금수봉황룡 · GPDMEDICINE V1.00 — ④ 생활회화 탭 (독서 문맥 연동 + 49블록 사투리·고전어 + CEFR A1~C2 1:1 과외형 Daily Conversation Coach)
// - 독서 문장·사투리 프로필 실시간 연동 1:1 롤플레이 + 49블록 CEFR A1~C2 시나리오 + 3단계 힌트 + STT + 즉각 교정 + 0.85x→에코→원속도 따라 말하기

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
import type { SpbCompilerOptions } from '../engines/spb/spbStressDrivenP2gCompiler';
import {
  isDutchBlockId,
  type SharedDutchCoachState,
} from '../engines/dutch/dutchDialectCompiler';
import { DutchCompactCoachStrip } from '../components/DutchDialectCoachCard';
import { CEFR_LEVELS, evaluateLearnerSentence } from '../data/cefrGrammarCurriculum';
import {
  CEFR_CONV_SCENARIOS,
  type ConvScenarioSpec,
} from '../data/cefrConversationScenarios';
import {
  BLOCK_BASE_LANG_MAP,
  compileSingleTextWithBlockEngine,
} from '../engines/reading/readingLineTranslator';
import { translateSingleLanguageResilient } from '../services/universal36FastTranslator';
import type { EchoSilenceMs } from '../services/polyglotTrainingRunner';

interface CompiledUtterance {
  displayText: string;
  edgeTtsInputText: string;
  voice: string;
  fallbackLang: string;
  playbackRate: number;
  useSharpCrispEq: boolean;
  isRtl: boolean;
}

interface LocalizedTurn {
  id: string;
  tutorRoleKo: string;
  tutorPromptKo: string;
  tutorPrompt: CompiledUtterance;
  hint1KeywordsKo: string;
  hint2Frame: string;
  modelReplyKo: string;
  modelReply: CompiledUtterance;
  politeOrDialect: CompiledUtterance;
  coachingKo: string;
}

interface LocalizedScenario {
  scenarioId: string;
  blockId: BlockId;
  turns: LocalizedTurn[];
  takeaways: Array<{ ko: string; tagKo: string; compiled: CompiledUtterance }>;
}

interface SubmittedTurnRecord {
  turnIndex: number;
  userText: string;
  score: number;
  feedbackKo: string;
}

interface DailyConvTabProps {
  selectedBlockId: string;
  genders: Record<string, GenderSlot>;
  rateOffsetPercent: number;
  echoSilenceMs: EchoSilenceMs;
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
  onPlayShadowEchoCycle: (
    label: string,
    utterance: CompiledUtterance,
    echoMs: EchoSilenceMs,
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

interface BrowserSpeechRecognition {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  onresult: ((ev: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: ((ev: { error?: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

export function DailyConvTab({
  selectedBlockId,
  genders,
  rateOffsetPercent,
  echoSilenceMs,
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
  onPlayShadowEchoCycle,
  onStopPlayback,
  onSaveStudyNote,
  onSaveFavoriteWord,
  onNotify,
}: DailyConvTabProps) {
  const activeBlockId = getBlockSpec(selectedBlockId).id as BlockId;
  const activeSpec = getBlockSpec(activeBlockId);

  const [convMode, setConvMode] = useState<'reading_sync' | 'cefr_preset'>(() =>
    activeReadingContext ? 'reading_sync' : 'cefr_preset',
  );
  const [level, setLevel] = useState<CefrLevel>('A1');
  const [scenarioId, setScenarioId] = useState<string>(CEFR_CONV_SCENARIOS[0].id);
  const [autoSpeakTutor, setAutoSpeakTutor] = useState<boolean>(false);
  const [showKoMap, setShowKoMap] = useState<Record<string, boolean>>({});

  const [localized, setLocalized] = useState<LocalizedScenario | null>(null);
  const [isLoadingScenario, setIsLoadingScenario] = useState<boolean>(false);

  const [currentTurnIdx, setCurrentTurnIdx] = useState<number>(0);
  const [submittedTurns, setSubmittedTurns] = useState<SubmittedTurnRecord[]>([]);
  const [userDraft, setUserDraft] = useState<string>('');
  const [hintLevel, setHintLevel] = useState<0 | 1 | 2 | 3>(0);
  const [isListeningStt, setIsListeningStt] = useState<boolean>(false);

  const loadSeqRef = useRef<number>(0);
  const sttRef = useRef<BrowserSpeechRecognition | null>(null);

  const levelScenarios = useMemo(
    () => CEFR_CONV_SCENARIOS.filter((s) => s.level === level),
    [level],
  );

  const activeScenario: ConvScenarioSpec = useMemo(() => {
    return (
      levelScenarios.find((s) => s.id === scenarioId) ??
      levelScenarios[0] ??
      CEFR_CONV_SCENARIOS[0]
    );
  }, [levelScenarios, scenarioId]);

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

  const compileUtterance = useCallback(
    (text: string): CompiledUtterance =>
      compileSingleTextWithBlockEngine(activeBlockId, text, runtimeOptions),
    [activeBlockId, runtimeOptions],
  );

  // 독서 탭에서 새 TXT를 열거나 줄을 클릭하면 즉시 독서 연동 모드로 갱신
  useEffect(() => {
    if (activeReadingContext) {
      setConvMode('reading_sync');
    } else {
      setConvMode('cefr_preset');
    }
  }, [activeReadingContext?.currentDocumentTitle, activeReadingContext?.selectedLineNo]);

  useEffect(() => {
    const seq = ++loadSeqRef.current;
    const targetLang = BLOCK_BASE_LANG_MAP[activeBlockId];

    setIsLoadingScenario(true);
    setCurrentTurnIdx(0);
    setSubmittedTurns([]);
    setUserDraft('');
    setHintLevel(0);
    setShowKoMap({});

    void (async () => {
      try {
        const tr = async (en: string) => {
          if (targetLang === 'en') return en;
          return translateSingleLanguageResilient(en, 'en', targetLang);
        };

        // 📚 독서 연동 실시간 1:1 롤플레이 자동 생성
        if (convMode === 'reading_sync' && activeReadingContext) {
          const readingLineTarget = (
            activeReadingContext.translatedLineText || activeReadingContext.selectedLineText
          ).trim();
          const readingLineSrc = activeReadingContext.selectedLineText.trim();
          const nextNonEmpty =
            activeReadingContext.rawLines
              .slice(activeReadingContext.selectedLineIndex + 1)
              .find((l) => l.text.trim().length > 0)?.text.trim() ?? readingLineSrc;

          const words = readingLineTarget.split(/\s+/).filter(Boolean);
          const hintFrame1 =
            words.length >= 3
              ? `${words[0]} ___ ${words.slice(-1)[0]}`
              : `${words[0] ?? '___'} ___`;

          const [t1Prompt, t2Prompt, t2Model, t2Polite, t3Prompt, t3Model, t3Polite] =
            await Promise.all([
              tr('We just read this passage together. How would you say this key line naturally?'),
              tr('That sounds vivid! What happens next in this scene from your point of view?'),
              tr('I think the situation continues calmly, and we should pay close attention to it.'),
              tr('In my humble opinion, this scene reveals a deeper feeling we should remember.'),
              tr('Great dialogue! Could you give one closing line to wrap up our reading talk?'),
              tr('Thank you for practicing this passage with me today.'),
              tr('I truly appreciated discussing this chapter with you in the local style.'),
            ]);

          if (loadSeqRef.current !== seq) return;

          const readingCompiled: CompiledUtterance =
            activeReadingContext.activeTargetSlot === 'ORIG'
              ? {
                  displayText: readingLineTarget,
                  edgeTtsInputText: activeReadingContext.edgeTtsInputText || readingLineTarget,
                  voice: activeReadingContext.voice,
                  fallbackLang: activeReadingContext.fallbackLang,
                  playbackRate: activeReadingContext.playbackRate,
                  useSharpCrispEq: activeReadingContext.useSharpCrispEq,
                  isRtl: activeReadingContext.isRtl,
                }
              : compileUtterance(readingLineTarget);

          const readingTurns: LocalizedTurn[] = [
            {
              id: `reading_t1_${activeReadingContext.selectedLineNo}`,
              tutorRoleKo: `독서 튜터 (${activeReadingContext.activeDialectProfile.labelKo})`,
              tutorPromptKo: `방금 읽은 [${activeReadingContext.currentDocumentTitle} L.${activeReadingContext.selectedLineNo}] 문장("${readingLineSrc.slice(0, 48)}")을 자연스럽게 말해 볼까요?`,
              tutorPrompt: compileUtterance(t1Prompt),
              hint1KeywordsKo: `핵심 어절: ${words.slice(0, 4).join(' · ')}`,
              hint2Frame: hintFrame1,
              modelReplyKo: readingLineSrc,
              modelReply: readingCompiled,
              politeOrDialect: readingCompiled,
              coachingKo: `독서 탭 L.${activeReadingContext.selectedLineNo} 문장을 선택한 사투리(${activeReadingContext.activeDialectProfile.labelKo}) 억양으로 그대로 발화해 보세요.`,
            },
            {
              id: `reading_t2_${activeReadingContext.selectedLineNo}`,
              tutorRoleKo: `독서 파트너 (${activeReadingContext.activeDialectProfile.labelKo})`,
              tutorPromptKo: `생생하네요! 이어지는 문맥("${nextNonEmpty.slice(0, 48)}")에서 당신이라면 어떻게 이어 말하시겠어요?`,
              tutorPrompt: compileUtterance(t2Prompt),
              hint1KeywordsKo: '상황 이어가기 · 차분히 · 주의 깊게',
              hint2Frame: t2Model.split(/\s+/).slice(0, 3).join(' ') + ' ___',
              modelReplyKo: '상황이 차분히 이어지고 있으며 우리가 주의 깊게 살펴야 한다고 생각합니다.',
              modelReply: compileUtterance(t2Model),
              politeOrDialect: compileUtterance(t2Polite),
              coachingKo: '독서 장면에 대한 자신의 생각이나 반응을 자연스럽게 이어 말하면 회화 체화 효과가 2배로 높아집니다.',
            },
            {
              id: `reading_t3_${activeReadingContext.selectedLineNo}`,
              tutorRoleKo: `독서 튜터 (${activeReadingContext.activeDialectProfile.labelKo})`,
              tutorPromptKo: '멋진 대화였습니다! 오늘 독서 롤플레이를 마무리하는 인사 한마디로 끝내 볼까요?',
              tutorPrompt: compileUtterance(t3Prompt),
              hint1KeywordsKo: '감사 · 함께 연습 · 오늘 구절',
              hint2Frame: t3Model.split(/\s+/).slice(0, 2).join(' ') + ' ___',
              modelReplyKo: '오늘 이 구절을 함께 연습해 주셔서 감사합니다.',
              modelReply: compileUtterance(t3Model),
              politeOrDialect: compileUtterance(t3Polite),
              coachingKo: '대화 마무리 표현을 정중체/현지 사투리 버전과 비교하며 따라 말해 보세요.',
            },
          ];

          setLocalized({
            scenarioId: `reading_sync_${activeReadingContext.selectedLineNo}`,
            blockId: activeBlockId,
            turns: readingTurns,
            takeaways: [
              {
                ko: `독서 핵심 문장: ${readingLineSrc.slice(0, 60)}`,
                tagKo: `독서 L.${activeReadingContext.selectedLineNo}`,
                compiled: readingCompiled,
              },
              {
                ko: '독서 장면 반응 표현',
                tagKo: '장면 응답',
                compiled: compileUtterance(t2Model),
              },
              {
                ko: '롤플레이 마무리 인사',
                tagKo: '정중 마무리',
                compiled: compileUtterance(t3Polite),
              },
            ],
          });
          return;
        }

        const turns: LocalizedTurn[] = [];
        for (const seed of activeScenario.turns) {
          const [promptBase, frameBase, modelBase, politeBase] = await Promise.all([
            tr(seed.tutorPromptEn),
            tr(seed.hint2FrameEn),
            tr(seed.modelReplyEn),
            tr(seed.politeOrDialectEn),
          ]);
          if (loadSeqRef.current !== seq) return;
          turns.push({
            id: seed.id,
            tutorRoleKo: seed.tutorRoleKo,
            tutorPromptKo: seed.tutorPromptKo,
            tutorPrompt: compileUtterance(promptBase || seed.tutorPromptEn),
            hint1KeywordsKo: seed.hint1KeywordsKo,
            hint2Frame: frameBase || seed.hint2FrameEn,
            modelReplyKo: seed.modelReplyKo,
            modelReply: compileUtterance(modelBase || seed.modelReplyEn),
            politeOrDialect: compileUtterance(politeBase || seed.politeOrDialectEn),
            coachingKo: seed.coachingKo,
          });
        }

        const takeaways = await Promise.all(
          activeScenario.keyTakeaways.map(async (tk) => {
            const base = await tr(tk.en);
            return {
              ko: tk.ko,
              tagKo: tk.tagKo,
              compiled: compileUtterance(base || tk.en),
            };
          }),
        );

        if (loadSeqRef.current !== seq) return;
        setLocalized({
          scenarioId: activeScenario.id,
          blockId: activeBlockId,
          turns,
          takeaways,
        });
      } finally {
        if (loadSeqRef.current === seq) {
          setIsLoadingScenario(false);
        }
      }
    })();
  }, [
    activeBlockId,
    activeReadingContext,
    activeScenario,
    compileUtterance,
    convMode,
  ]);

  useEffect(() => {
    return () => {
      try {
        sttRef.current?.stop();
      } catch {
        // ignore
      }
    };
  }, []);

  const speakUtterance = useCallback(
    (label: string, utt: CompiledUtterance) => {
      onPlayText(
        `${activeSpec.gridSlot} ${label}`,
        utt.edgeTtsInputText || utt.displayText,
        utt.voice,
        utt.fallbackLang,
        utt.playbackRate,
        utt.useSharpCrispEq,
        activeBlockId,
      );
    },
    [activeBlockId, activeSpec.gridSlot, onPlayText],
  );

  // 자동 재생 옵션 ON 시 새 튜터 턴 자동 발화
  useEffect(() => {
    if (!autoSpeakTutor || !localized) return;
    const turn = localized.turns[currentTurnIdx];
    if (turn) {
      speakUtterance(`${turn.tutorRoleKo} 발화`, turn.tutorPrompt);
    }
  }, [autoSpeakTutor, currentTurnIdx, localized, speakUtterance]);

  const handleStartMicStt = () => {
    const win = window as unknown as {
      SpeechRecognition?: new () => BrowserSpeechRecognition;
      webkitSpeechRecognition?: new () => BrowserSpeechRecognition;
    };
    const Rec = win.SpeechRecognition || win.webkitSpeechRecognition;
    if (!Rec) {
      onNotify('⚠️ 현재 브라우저/WebView에서 마이크 STT를 지원하지 않습니다. 키보드로 입력해 주세요.');
      return;
    }

    if (isListeningStt) {
      try {
        sttRef.current?.stop();
      } catch {
        // ignore
      }
      setIsListeningStt(false);
      return;
    }

    onStopPlayback();
    const rec = new Rec();
    rec.lang = activeSpec.fallbackLang || 'en-US';
    rec.interimResults = false;
    rec.continuous = false;
    rec.onresult = (ev) => {
      const transcript = ev.results?.[0]?.[0]?.transcript?.trim() ?? '';
      if (transcript) {
        setUserDraft((prev) => (prev ? `${prev} ${transcript}` : transcript));
      }
    };
    rec.onerror = (ev) => {
      onNotify(`🎙️ 음성 인식 안내: ${ev.error ?? '마이크 권한을 확인해 주세요.'}`);
      setIsListeningStt(false);
    };
    rec.onend = () => {
      setIsListeningStt(false);
    };
    sttRef.current = rec;
    setIsListeningStt(true);
    try {
      rec.start();
    } catch {
      setIsListeningStt(false);
    }
  };

  const handleSubmitLearnerTurn = () => {
    if (!localized) return;
    const activeTurn = localized.turns[currentTurnIdx];
    if (!activeTurn) return;
    const clean = userDraft.trim();
    if (!clean) {
      onNotify('💬 응답을 입력하거나 💡 힌트를 눌러 문장을 완성해 보세요.');
      return;
    }

    const evalMain = evaluateLearnerSentence(clean, activeTurn.modelReply.displayText);
    const evalPolite = evaluateLearnerSentence(clean, activeTurn.politeOrDialect.displayText);
    const best = evalPolite.score > evalMain.score ? evalPolite : evalMain;

    setSubmittedTurns((prev) => [
      ...prev.filter((r) => r.turnIndex !== currentTurnIdx),
      {
        turnIndex: currentTurnIdx,
        userText: clean,
        score: best.score,
        feedbackKo: best.feedbackKo,
      },
    ]);
    setUserDraft('');
    setHintLevel(0);
  };

  const isConversationCompleted =
    Boolean(localized) &&
    localized !== null &&
    submittedTurns.length >= localized.turns.length;

  const avgScore = useMemo(() => {
    if (submittedTurns.length === 0) return 0;
    return Math.round(
      submittedTurns.reduce((sum, t) => sum + t.score, 0) / submittedTurns.length,
    );
  }, [submittedTurns]);

  const currentTurn = localized?.turns[currentTurnIdx] ?? null;
  const currentTurnSubmitted = submittedTurns.find((r) => r.turnIndex === currentTurnIdx);

  return (
    <div className="mds-tab-stack">
      {/* 📚 독서 탭 실시간 연동 롤플레이 배너 */}
      {activeReadingContext && (
        <section
          className="mds-panel mds-reading-linked-panel"
          style={{ ['--card-pastel' as string]: '#FFE4C4' }}
        >
          <div className="mds-row-between mds-wrap-gap">
            <div className="mds-chip-row">
              <span className="mds-pastel-badge" style={{ backgroundColor: '#C7F2E3' }}>
                📚 현재 독서 연동 문맥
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
            <div className="mds-chip-row">
              <button
                type="button"
                className={`mds-filter-chip ${convMode === 'reading_sync' ? 'active' : ''}`}
                style={convMode === 'reading_sync' ? { backgroundColor: '#C7F2E3' } : undefined}
                onClick={() => {
                  onStopPlayback();
                  setConvMode('reading_sync');
                }}
              >
                📖 독서 문맥 1:1 롤플레이
              </button>
              <button
                type="button"
                className={`mds-filter-chip ${convMode === 'cefr_preset' ? 'active' : ''}`}
                style={convMode === 'cefr_preset' ? { backgroundColor: '#FFF3B0' } : undefined}
                onClick={() => {
                  onStopPlayback();
                  setConvMode('cefr_preset');
                }}
              >
                🌐 CEFR A1~C2 시나리오
              </button>
            </div>
          </div>

          <div className="mds-reading-linked-quote">
            <div className="mds-reading-linked-src">연동 장면 원문: {activeReadingContext.selectedLineText}</div>
            <div
              className={`mds-reading-linked-target ${activeReadingContext.isRtl ? 'arabic-rtl' : ''}`}
              dir={activeReadingContext.isRtl ? 'rtl' : 'ltr'}
            >
              {activeReadingContext.translatedLineText}
            </div>
          </div>
        </section>
      )}

      {/* 상단 회화 과외 설정: 49블록 언어 선택 + CEFR A1~C2 + 상황 시나리오 */}
      <section className="mds-panel" style={{ ['--card-pastel' as string]: '#C1F0F6' }}>
        <div className="mds-row-between mds-wrap-gap">
          <div>
            <h2 className="mds-section-title">
              {convMode === 'reading_sync' && activeReadingContext
                ? '💬 독서 문맥 연동 1:1 사투리 롤플레이'
                : '💬 CEFR A1~C2 1:1 실전 생활회화 과외 (49블록)'}
            </h2>
            <p className="mds-helper-text">
              튜터 턴제 롤플레이 · 3단계 힌트 · 즉각 교정 카드 · 0.85x 느림 → 에코 무음 → 원속도 따라 말하기
            </p>
          </div>
          <div className="mds-chip-row">
            {activeSpec.genderLocked === 'female' && (
              <span className="mds-pastel-badge" style={{ backgroundColor: '#F9D5E5' }}>
                🔒 ♀ lv-LV-EveritaNeural 고정
              </span>
            )}
            {activeSpec.isCrownSanctuary && (
              <span className="mds-pastel-badge" style={{ backgroundColor: '#FDE68A' }}>
                👑 N49 Crown Sanctuary
              </span>
            )}
            <button
              type="button"
              className={`mds-filter-chip ${autoSpeakTutor ? 'active' : ''}`}
              style={autoSpeakTutor ? { backgroundColor: '#C7F2E3' } : undefined}
              onClick={() => setAutoSpeakTutor((v) => !v)}
            >
              {autoSpeakTutor ? '🔊 튜터 자동 발화 ON' : '🔇 튜터 자동 발화 OFF'}
            </button>
          </div>
        </div>

        {/* 49블록 학습 언어 선택 */}
        <div className="mds-tutor-lang-row">
          <label className="mds-tutor-select-label" htmlFor="conv-lang-select">
            회화 언어·사투리 (49블록)
          </label>
          <select
            id="conv-lang-select"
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

        {/* G09(B07) 상트 ❄️ 살아숨쉰2 생활회화 실시간 연동 토글 */}
        {activeBlockId === 'B07' && (
          <div className="mds-spb-ice-banner" data-testid="daily_conv_spb_alive2_bar">
            <div className="mds-row-between mds-wrap-gap">
              <div className="mds-chip-row">
                {spbCompilerOptions.ekanyeBoostLevel === 'spb_alive_2_ice' ? (
                  <span className="mds-spb-ice-pill">❄️ 살아숨쉰2 활성 (회화 발화 적용)</span>
                ) : (
                  <span className="mds-pastel-badge" style={{ backgroundColor: '#DFD3FF' }}>
                    G09 상트 회화 억양 모드
                  </span>
                )}
                <span className="mds-helper-text">
                  AI 롤플레이 모든 러시아어 발화에 발트 귀족 О 보존(1회 하이픈) · Е/Я 안전(читайэт·йэзык·зьэмлеэ) · 80~110자 귀족 호흡 병합 실시간 적용
                </span>
              </div>
              <button
                type="button"
                className={`mds-filter-chip mds-spb-ice-chip ${
                  spbCompilerOptions.ekanyeBoostLevel === 'spb_alive_2_ice' ? 'active' : ''
                }`}
                onClick={() =>
                  onChangeSpbCompilerOptions({
                    ...spbCompilerOptions,
                    enableEkanye: true,
                    ekanyeBoostLevel:
                      spbCompilerOptions.ekanyeBoostLevel === 'spb_alive_2_ice'
                        ? 'living_spb_hyper_max'
                        : 'spb_alive_2_ice',
                  })
                }
              >
                {spbCompilerOptions.ekanyeBoostLevel === 'spb_alive_2_ice'
                  ? '❄️ 살아숨쉰2 ON'
                  : '❄️ 살아숨쉰2 켜기'}
              </button>
            </div>
          </div>
        )}

        {/* 네덜란드 3대 블록(N37~N39) 생활회화 실시간 컴팩트 코치 스트립 */}
        {isDutchBlockId(activeBlockId) && (
          <DutchCompactCoachStrip
            blockId={activeBlockId}
            coachState={dutchCoachState}
            onChangeCoachState={onChangeDutchCoachState}
            onJumpToDutchBlock={(id) => {
              onStopPlayback();
              onSelectBlock(id);
            }}
            contextLabel="생활회화 1:1 롤플레이 실시간 방언 발화 연동"
          />
        )}

        {/* CEFR A1~C2 6단계 선택 */}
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
                  const first = CEFR_CONV_SCENARIOS.find((s) => s.level === lv.level);
                  if (first) setScenarioId(first.id);
                }}
              >
                <strong>{lv.level}</strong>
                <span>{lv.labelKo.replace(`${lv.level} `, '')}</span>
              </button>
            );
          })}
        </div>

        {/* 상황 시나리오 카드 */}
        <div className="mds-chip-row mds-wrap-gap">
          {levelScenarios.map((sc) => {
            const active = sc.id === activeScenario.id;
            return (
              <button
                key={sc.id}
                type="button"
                className={`mds-filter-chip ${active ? 'active' : ''}`}
                style={active ? { backgroundColor: activeLevelMeta.pastelHex } : undefined}
                onClick={() => {
                  onStopPlayback();
                  setScenarioId(sc.id);
                }}
              >
                {sc.icon} {sc.titleKo}
              </button>
            );
          })}
        </div>
        <p className="mds-helper-text">
          <strong>상황:</strong> {activeScenario.situationKo}
        </p>
      </section>

      {isLoadingScenario || !localized ? (
        <section className="mds-panel" style={{ ['--card-pastel' as string]: '#FFF0C2' }}>
          <p className="mds-helper-text">
            ⚡ {activeSpec.nameKo}({activeSpec.gridSlot}) 실전 회화 대본을 사투리/P2G 규칙으로 준비 중입니다...
          </p>
        </section>
      ) : (
        <>
          {/* 1:1 롤플레이 대화 스트림 */}
          <section className="mds-panel" style={{ ['--card-pastel' as string]: activeSpec.pastelHex }}>
            <div className="mds-row-between mds-wrap-gap">
              <h3 className="mds-section-title">
                {activeScenario.icon} 1:1 롤플레이 ({Math.min(currentTurnIdx + 1, localized.turns.length)} / {localized.turns.length}턴)
              </h3>
              <button
                type="button"
                className="mds-mini-btn"
                style={{ backgroundColor: '#FFE4C4' }}
                onClick={() => {
                  onStopPlayback();
                  setCurrentTurnIdx(0);
                  setSubmittedTurns([]);
                  setUserDraft('');
                  setHintLevel(0);
                }}
              >
                ↺ 처음부터 다시 연습
              </button>
            </div>

            <div className="mds-conv-stream">
              {localized.turns.slice(0, currentTurnIdx + 1).map((turn, idx) => {
                const sub = submittedTurns.find((r) => r.turnIndex === idx);
                const koOpen = Boolean(showKoMap[turn.id]);

                return (
                  <div key={turn.id} className="mds-conv-turn-block">
                    {/* 튜터 발화 말풍선 */}
                    <div className="mds-tutor-bubble">
                      <div className="mds-tutor-avatar">🗣️</div>
                      <div className="mds-tutor-bubble-body">
                        <div className="mds-row-between mds-wrap-gap">
                          <strong>
                            Turn {idx + 1} · {turn.tutorRoleKo} ({activeSpec.nameKo})
                          </strong>
                          <div className="mds-chip-row">
                            <button
                              type="button"
                              className="mds-mini-btn"
                              style={{ backgroundColor: '#C7F2E3' }}
                              onClick={() => speakUtterance(`Turn ${idx + 1} 튜터`, turn.tutorPrompt)}
                            >
                              🔊 원어민 듣기
                            </button>
                            <button
                              type="button"
                              className="mds-mini-btn"
                              style={{ backgroundColor: '#FFF0C2' }}
                              onClick={() =>
                                setShowKoMap((prev) => ({ ...prev, [turn.id]: !prev[turn.id] }))
                              }
                            >
                              {koOpen ? '해석 숨김' : '한국어 해석'}
                            </button>
                          </div>
                        </div>

                        <div
                          className={`mds-example-target ${turn.tutorPrompt.isRtl ? 'arabic-rtl' : ''}`}
                          dir={turn.tutorPrompt.isRtl ? 'rtl' : 'ltr'}
                        >
                          {turn.tutorPrompt.displayText}
                        </div>
                        {koOpen && <div className="mds-helper-text">🇰🇷 {turn.tutorPromptKo}</div>}
                      </div>
                    </div>

                    {/* 학습자 응답 + 즉각 1:1 과외 교정 카드 */}
                    {sub && (
                      <div className="mds-learner-correction-wrap">
                        <div className="mds-learner-bubble">
                          <span className="mds-pastel-badge" style={{ backgroundColor: '#D6E6F2' }}>
                            내 문장 · {sub.score}점
                          </span>
                          <div
                            className={`mds-learner-text ${turn.modelReply.isRtl ? 'arabic-rtl' : ''}`}
                            dir={turn.modelReply.isRtl ? 'rtl' : 'ltr'}
                          >
                            {sub.userText}
                          </div>
                        </div>

                        <div className="mds-correction-card">
                          <div className="mds-row-between mds-wrap-gap">
                            <strong>🧑‍🏫 즉각 1:1 과외 교정 카드</strong>
                            <button
                              type="button"
                              className="mds-mini-btn"
                              style={{ backgroundColor: '#DFD3FF' }}
                              onClick={() =>
                                onPlayShadowEchoCycle(
                                  `Turn ${idx + 1} 교정문`,
                                  turn.modelReply,
                                  echoSilenceMs,
                                  activeBlockId,
                                )
                              }
                            >
                              🔁 따라 말하기 (0.85x→에코 {(echoSilenceMs / 1000).toFixed(1)}s→1.0x)
                            </button>
                          </div>
                          <p className="mds-helper-text">{sub.feedbackKo}</p>
                          <p className="mds-helper-text">💡 코칭: {turn.coachingKo}</p>

                          <div className="mds-compare-box">
                            <div className="mds-compare-row">
                              <span className="mds-pastel-badge" style={{ backgroundColor: '#C7F2E3' }}>
                                자연스러운 원어민 교정문
                              </span>
                              <div
                                className={`mds-example-target ${turn.modelReply.isRtl ? 'arabic-rtl' : ''}`}
                                dir={turn.modelReply.isRtl ? 'rtl' : 'ltr'}
                              >
                                {turn.modelReply.displayText}
                              </div>
                              <div className="mds-helper-text">뜻: {turn.modelReplyKo}</div>
                              <button
                                type="button"
                                className="mds-mini-btn"
                                style={{ backgroundColor: '#C7F2E3' }}
                                onClick={() => speakUtterance('교정문', turn.modelReply)}
                              >
                                🔊 교정문 발화
                              </button>
                            </div>

                            <div className="mds-compare-row">
                              <span className="mds-pastel-badge" style={{ backgroundColor: '#FFE4C4' }}>
                                더 정중 / 현지 사투리 버전
                              </span>
                              <div
                                className={`mds-example-target ${turn.politeOrDialect.isRtl ? 'arabic-rtl' : ''}`}
                                dir={turn.politeOrDialect.isRtl ? 'rtl' : 'ltr'}
                              >
                                {turn.politeOrDialect.displayText}
                              </div>
                              <button
                                type="button"
                                className="mds-mini-btn"
                                style={{ backgroundColor: '#FFE4C4' }}
                                onClick={() => speakUtterance('현지/정중 버전', turn.politeOrDialect)}
                              >
                                🔊 현지 버전 발화
                              </button>
                            </div>
                          </div>

                          {idx === currentTurnIdx && idx + 1 < localized.turns.length && (
                            <div className="mds-action-row" style={{ justifyContent: 'flex-end' }}>
                              <button
                                type="button"
                                className="mds-pastel-btn"
                                style={{ backgroundColor: '#C7F2E3' }}
                                onClick={() => {
                                  setCurrentTurnIdx(idx + 1);
                                  setHintLevel(0);
                                }}
                              >
                                다음 턴 (Turn {idx + 2}) 진행 ▶
                              </button>
                            </div>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            {/* 학습자 응답 입력 바 (현재 턴 미제출 상태일 때) */}
            {currentTurn && !currentTurnSubmitted && (
              <div className="mds-conv-input-panel">
                <div className="mds-row-between mds-wrap-gap">
                  <span className="mds-pastel-badge" style={{ backgroundColor: '#FFF0C2' }}>
                    💡 3단계 힌트 ({hintLevel}/3)
                  </span>
                  <div className="mds-chip-row">
                    <button
                      type="button"
                      className="mds-mini-btn"
                      style={{ backgroundColor: '#FFF0C2' }}
                      onClick={() =>
                        setHintLevel((prev) => (prev < 3 ? ((prev + 1) as 1 | 2 | 3) : 3))
                      }
                    >
                      💡 힌트 보기 ({hintLevel === 0 ? '1단계 키워드' : hintLevel === 1 ? '2단계 문장 틀' : '3단계 모범답안'})
                    </button>
                    {hintLevel >= 3 && (
                      <button
                        type="button"
                        className="mds-mini-btn"
                        style={{ backgroundColor: '#C7F2E3' }}
                        onClick={() => setUserDraft(currentTurn.modelReply.displayText)}
                      >
                        모범답안 자동 입력
                      </button>
                    )}
                  </div>
                </div>

                {hintLevel >= 1 && (
                  <div className="mds-hint-stack">
                    <div className="mds-hint-item">
                      <strong>1단계 키워드:</strong> {currentTurn.hint1KeywordsKo}
                    </div>
                    {hintLevel >= 2 && (
                      <div className="mds-hint-item">
                        <strong>2단계 문장 틀:</strong> {currentTurn.hint2Frame}
                      </div>
                    )}
                    {hintLevel >= 3 && (
                      <div className="mds-hint-item">
                        <strong>3단계 모범답안:</strong> {currentTurn.modelReply.displayText} ({currentTurn.modelReplyKo})
                      </div>
                    )}
                  </div>
                )}

                <textarea
                  className={`mds-textarea ${currentTurn.modelReply.isRtl ? 'arabic-rtl' : ''}`}
                  dir={currentTurn.modelReply.isRtl ? 'rtl' : 'ltr'}
                  rows={2}
                  value={userDraft}
                  onChange={(e) => setUserDraft(e.target.value)}
                  placeholder={`${activeSpec.nameKo}로 답장을 입력하거나 🎙️ 마이크로 말해 보세요...`}
                />

                <div className="mds-action-row">
                  <button
                    type="button"
                    className="mds-pastel-btn"
                    style={{ backgroundColor: isListeningStt ? '#FFCBC1' : '#D6E6F2' }}
                    onClick={handleStartMicStt}
                  >
                    {isListeningStt ? '⏹ 마이크 듣는 중...' : '🎙️ 마이크 STT 입력'}
                  </button>
                  <button
                    type="button"
                    className="mds-pastel-btn"
                    style={{ backgroundColor: '#C7F2E3' }}
                    onClick={handleSubmitLearnerTurn}
                  >
                    📨 응답 제출 &amp; 1:1 교정 받기
                  </button>
                </div>
              </div>
            )}
          </section>

          {/* 대화 종료 시 회화 요약 리포트 (핵심 표현 3개 자동 추출 → 단어/복습 탭 저장) */}
          {isConversationCompleted && (
            <section className="mds-panel" style={{ ['--card-pastel' as string]: '#E3D5F9' }}>
              <div className="mds-row-between mds-wrap-gap">
                <div>
                  <h3 className="mds-section-title">📋 회화 종료 요약 리포트 · 핵심 표현 3선</h3>
                  <p className="mds-helper-text">
                    평균 교정 점수 <strong>{avgScore}점</strong> · 아래 핵심 표현 3개를 단어 탭과 복습 탭으로 즉시 저장할 수 있습니다.
                  </p>
                </div>
                <span className="mds-pastel-badge" style={{ backgroundColor: '#C7F2E3' }}>
                  {level} · {activeScenario.titleKo} 완료!
                </span>
              </div>

              <div className="mds-example-list">
                {localized.takeaways.map((tk, i) => (
                  <article key={i} className="mds-example-card">
                    <div className="mds-row-between mds-wrap-gap">
                      <span className="mds-pastel-badge" style={{ backgroundColor: activeLevelMeta.pastelHex }}>
                        핵심 {i + 1} · {tk.tagKo}
                      </span>
                      <div className="mds-chip-row">
                        <button
                          type="button"
                          className="mds-mini-btn"
                          style={{ backgroundColor: '#C7F2E3' }}
                          onClick={() => speakUtterance(`핵심표현 ${i + 1}`, tk.compiled)}
                        >
                          🔊 듣기
                        </button>
                        <button
                          type="button"
                          className="mds-mini-btn"
                          style={{ backgroundColor: '#FFF0C2' }}
                          onClick={() =>
                            onSaveFavoriteWord({
                              blockId: activeBlockId,
                              word: tk.compiled.displayText.slice(0, 48),
                              meaning: tk.ko,
                              posLabel: `회화 ${level}`,
                              posPastelHex: activeLevelMeta.pastelHex,
                              edgeTtsText: tk.compiled.edgeTtsInputText,
                              voice: tk.compiled.voice,
                              playbackRate: tk.compiled.playbackRate,
                            })
                          }
                        >
                          ★ 단어 탭
                        </button>
                      </div>
                    </div>
                    <div
                      className={`mds-example-target ${tk.compiled.isRtl ? 'arabic-rtl' : ''}`}
                      dir={tk.compiled.isRtl ? 'rtl' : 'ltr'}
                    >
                      {tk.compiled.displayText}
                    </div>
                    <div className="mds-helper-text">{tk.ko}</div>
                  </article>
                ))}
              </div>

              <div className="mds-action-row">
                <button
                  type="button"
                  className="mds-pastel-btn"
                  style={{ backgroundColor: '#E3D5F9' }}
                  onClick={() => {
                    for (const tk of localized.takeaways) {
                      onSaveStudyNote({
                        sourceTab: 'daily_conv',
                        badgeLabel: `💬 회화 ${level} · ${activeScenario.titleKo}`,
                        blockId: activeBlockId,
                        level,
                        sourceText: tk.ko,
                        targetDisplayText: tk.compiled.displayText,
                        edgeTtsText: tk.compiled.edgeTtsInputText,
                        voice: tk.compiled.voice,
                        playbackRate: tk.compiled.playbackRate,
                        noteKo: `${tk.tagKo} · 롤플레이 평균 ${avgScore}점`,
                      });
                    }
                    onNotify('✅ 핵심 회화 표현 3개를 복습 탭에 저장했습니다!');
                  }}
                >
                  🗂️ 핵심 표현 3개 모두 복습 탭 저장
                </button>
                <button
                  type="button"
                  className="mds-pastel-btn"
                  style={{ backgroundColor: '#FFF0C2' }}
                  onClick={() => {
                    for (const tk of localized.takeaways) {
                      onSaveFavoriteWord({
                        blockId: activeBlockId,
                        word: tk.compiled.displayText.slice(0, 48),
                        meaning: tk.ko,
                        posLabel: `회화 ${level}`,
                        posPastelHex: activeLevelMeta.pastelHex,
                        edgeTtsText: tk.compiled.edgeTtsInputText,
                        voice: tk.compiled.voice,
                        playbackRate: tk.compiled.playbackRate,
                      });
                    }
                    onNotify('⭐ 핵심 회화 표현 3개를 단어 탭에 저장했습니다!');
                  }}
                >
                  📖 핵심 표현 3개 단어 탭 저장
                </button>
              </div>
            </section>
          )}
        </>
      )}
    </div>
  );
}
