import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  APP_VERSION,
  AUX_VOICES,
  CATCHPHRASE_BANK,
  MDS_BLOCKS,
  MDS_TABS,
  getBlockSpec,
  normalizeLegacyBlockId,
  type ActiveReadingContext,
  type BlockFilterMode,
  type FavoriteWordEntry,
  type GenderSlot,
  type MdsTabId,
  type MultilingualSentenceBundle,
  type RenderedBlockPacket,
  type ReviewHistoryEntry,
  type StudyNoteEntry,
} from './engine/mdsSpecs';
import { buildAllPackets } from './engine/p2gEngines';
import type { SpbEraMode } from './engine/spbEkanyeP2gEngine';
import type { LatinPronunciationMode } from './engine/latinItalianP2gEngine';
import {
  buildSpbSafeFallbackP2gText,
  DEFAULT_SPB_COMPILER_OPTIONS,
  SPB_ERA_META,
  type SpbCompilerOptions,
} from './engines/spb/spbStressDrivenP2gCompiler';
import { resolveB07EdgeVoice } from './engines/spb/spbVoiceGenderResolver';
import {
  DEFAULT_SHARED_DUTCH_COACH_STATE,
  resolveDutchVoiceConfig,
  type SharedDutchCoachState,
} from './engines/dutch/dutchDialectCompiler';
import {
  assertPurePolishGoralUi,
  buildGoralAsciiSafeRetryText,
} from './engines/goral/podhaleGoralCompiler';
import {
  EDGE_TTS_SEQUENTIAL_COOLDOWN_MS,
  SCRIPT_MISMATCH_ERROR_MESSAGE,
  beginTrackedFetchAbortController,
  build3StepCycleMasterMp3Blob,
  build3StepCycleMasterWavBlob,
  buildMergedMasterMp3Blob,
  buildMergedMasterWavBlob,
  cacheKeyForPacket,
  fetchEdgeTtsBytes,
  getCurrentPlaybackGeneration,
  isScriptMismatchForVoice,
  makeEdgeCacheKey,
  playAudioUrlWithGeneration,
  resolveWorkerUrl,
  sanitizeCleanTtsText,
  saveWorkerUrl,
  setActiveB07BoostLevelForCache,
  setActiveB07EraModeForCache,
  triggerBlobDownload,
  unlockMobileAudioContext,
  type CachedAudioEntry,
  type PolyglotCycleAudioTrackPair,
} from './engine/edgeAudioService';
import { playZeroFallbackEdgeTts } from './services/universalZeroFallbackEdgeTts';
import {
  IDLE_SHADOWING_PROGRESS,
  runPolyglot3StepCycle,
  stopPolyglotTraining,
  type EchoSilenceMs,
  type ShadowingProgress,
} from './services/polyglotTrainingRunner';
import { translateAll25Blocks } from './engines/fastParallelTranslator';
import {
  detectInputLanguageInstant,
  type DetectedLanguageResult,
} from './engines/translate/languageAutoDetector';
import { GlobalHeaderBar } from './components/GlobalHeaderBar';
import { HeroBanner } from './components/HeroBanner';
import { SpeedGapModal } from './components/SpeedGapModal';
import { ReadingTab, type ReadingExportLinePayload } from './tabs/ReadingTab';
import { GrammarTutorTab } from './tabs/GrammarTutorTab';
import { DailyConvTab } from './tabs/DailyConvTab';
import { LanguageEngineTab } from './tabs/LanguageEngineTab';
import { ReviewHistoryTab } from './tabs/ReviewHistoryTab';
import { EdgeExportTab } from './tabs/EdgeExportTab';
import { VocabEtymologyScreen } from './screens/VocabEtymologyScreen';
import type {
  CompiledReadingLine,
  ReadingTargetSlot,
} from './engines/reading/readingLineTranslator';
import {
  mergeReadingLinesToMp3Fast,
  playReadingLinesWithPrefetchQueue,
  type FastMp3MergeProgress,
} from './engines/reading/fastReadingMp3Engine';
import {
  copyTextToClipboardSafe,
  formatAll25BlocksForClipboard,
  formatCompact28LinesForClipboard,
} from './utils/clipboardExporter';
import {
  A35_OBJECT_URL_LRU_MAX,
  A35ObjectUrlLruCache,
  playStreamingTtsWithA35Guard,
} from './engines/a35StreamingTtsGuard';
import {
  safeLocalStorageSetItem,
  safeReadJsonStorage,
  safeReadStorage,
} from './utils/a35StorageLruGuard';
import { A35ErrorBoundary } from './components/A35ErrorBoundary';

const HISTORY_KEY = 'gpdmedicine_review_history_v100';
const FAVORITES_KEY = 'gpdmedicine_favorite_words_v100';
const STUDY_NOTES_KEY = 'gpdmedicine_study_notes_v100';
const THEME_KEY = 'gpdmedicine_theme_v100';
const LATIN_MODE_KEY = 'gpdmedicine_latin_mode_v100';
const SPB_ERA_KEY = 'gpdmedicine_spb_era_v100';
const SPB_EKANYE_KEY = 'gpdmedicine_spb_ekanye_v100';

const VALID_BLOCK_ID_SET = new Set<string>(MDS_BLOCKS.map((b) => b.id));

function resolveSafeBlockId(candidate: string | null | undefined, fallbackId = 'B01'): string {
  if (typeof candidate === 'string' && candidate.trim()) {
    const normalized = normalizeLegacyBlockId(candidate.trim());
    if (VALID_BLOCK_ID_SET.has(normalized)) return normalized;
  }
  return VALID_BLOCK_ID_SET.has(fallbackId) ? fallbackId : (MDS_BLOCKS[0]?.id ?? 'B01');
}

function isValidReviewHistoryArray(value: unknown): value is ReviewHistoryEntry[] {
  if (!Array.isArray(value)) return false;
  return value.every(
    (entry) =>
      entry &&
      typeof entry === 'object' &&
      typeof (entry as ReviewHistoryEntry).id === 'string' &&
      typeof (entry as ReviewHistoryEntry).selectedBlockId === 'string' &&
      Boolean((entry as ReviewHistoryEntry).bundle) &&
      typeof (entry as ReviewHistoryEntry).bundle === 'object' &&
      Boolean((entry as ReviewHistoryEntry).bundle.rawBlockTexts) &&
      typeof (entry as ReviewHistoryEntry).bundle.rawBlockTexts === 'object',
  );
}

function isValidFavoriteWordsArray(value: unknown): value is FavoriteWordEntry[] {
  if (!Array.isArray(value)) return false;
  return value.every(
    (entry) =>
      entry &&
      typeof entry === 'object' &&
      typeof (entry as FavoriteWordEntry).id === 'string' &&
      typeof (entry as FavoriteWordEntry).blockId === 'string' &&
      typeof (entry as FavoriteWordEntry).word === 'string',
  );
}

function isValidStudyNotesArray(value: unknown): value is StudyNoteEntry[] {
  if (!Array.isArray(value)) return false;
  return value.every(
    (entry) =>
      entry &&
      typeof entry === 'object' &&
      typeof (entry as StudyNoteEntry).id === 'string' &&
      typeof (entry as StudyNoteEntry).targetDisplayText === 'string',
  );
}

function initialGenderMap(): Record<string, GenderSlot> {
  const map: Record<string, GenderSlot> = {};
  for (const b of MDS_BLOCKS) map[b.id] = 'primary';
  return map;
}

export default function App() {
  const [activeTab, setActiveTab] = useState<MdsTabId>('reading');
  const [isDarkTheme, setIsDarkTheme] = useState<boolean>(
    () => safeReadStorage(THEME_KEY, 'dark') !== 'light',
  );
  const [edgeEnabled, setEdgeEnabled] = useState<boolean>(true);
  const [genders, setGenders] = useState<Record<string, GenderSlot>>(initialGenderMap);
  const [interBlockSilenceMs, setInterBlockSilenceMs] = useState<number>(1000);
  const [rateOffsetPercent, setRateOffsetPercent] = useState<number>(0);
  const [spbEraMode, setSpbEraMode] = useState<SpbEraMode>(() =>
    safeReadStorage(SPB_ERA_KEY, 'modernSpb') === 'classic1920' ? 'classic1920' : 'modernSpb',
  );
  const [spbClassicShchEnabled, setSpbClassicShchEnabled] = useState<boolean>(true);
  const [spbEkanyeEnabled, setSpbEkanyeEnabled] = useState<boolean>(
    () => safeReadStorage(SPB_EKANYE_KEY, 'on') !== 'off',
  );
  const [spbCompilerOptions, setSpbCompilerOptions] = useState<SpbCompilerOptions>(() => ({
    ...DEFAULT_SPB_COMPILER_OPTIONS,
  }));
  const [dutchCoachState, setDutchCoachState] = useState<SharedDutchCoachState>(
    DEFAULT_SHARED_DUTCH_COACH_STATE,
  );
  const [latinMode, setLatinMode] = useState<LatinPronunciationMode>(() =>
    safeReadStorage(LATIN_MODE_KEY, 'classical') === 'ecclesiastical'
      ? 'ecclesiastical'
      : 'classical',
  );
  const [workerUrl, setWorkerUrl] = useState<string>(() => resolveWorkerUrl());

  const [currentBundle, setCurrentBundle] = useState<MultilingualSentenceBundle>(
    CATCHPHRASE_BANK[0],
  );
  const [inputText, setInputText] = useState<string>(CATCHPHRASE_BANK[0].sourceInput);
  const [gtxConfirmedDetection, setGtxConfirmedDetection] = useState<{
    text: string;
    result: DetectedLanguageResult;
  } | null>(null);
  const [isTranslating, setIsTranslating] = useState<boolean>(false);

  const detectedInputLanguage = useMemo<DetectedLanguageResult>(() => {
    const trimmed = inputText.trim();
    if (trimmed && gtxConfirmedDetection && gtxConfirmedDetection.text === trimmed) {
      return gtxConfirmedDetection.result;
    }
    return detectInputLanguageInstant(inputText);
  }, [gtxConfirmedDetection, inputText]);
  const [selectedBlockId, setSelectedBlockId] = useState<string>(() =>
    resolveSafeBlockId('B07', 'B01'),
  );
  const [filterMode, setFilterMode] = useState<BlockFilterMode>('all');
  const [showP2gDebug, setShowP2gDebug] = useState<boolean>(false);

  const [playingBlockId, setPlayingBlockId] = useState<string | null>(null);
  const [activePlayingLabel, setActivePlayingLabel] = useState<string | null>(null);
  const [echoSilenceMs, setEchoSilenceMs] = useState<EchoSilenceMs>(1500);
  const [trainingProgress, setTrainingProgress] = useState<ShadowingProgress>(
    IDLE_SHADOWING_PROGRESS,
  );
  const [statusNotice, setStatusNotice] = useState<string>('독서·과외·49블록(7×7) 사투리 Edge TTS 준비 완료');
  const [bottomToast, setBottomToast] = useState<string | null>(null);
  const [copiedAllBlocks, setCopiedAllBlocks] = useState<boolean>(false);
  const [copiedCompact28, setCopiedCompact28] = useState<boolean>(false);
  const [showSpeedGapModal, setShowSpeedGapModal] = useState<boolean>(false);

  const [isExporting, setIsExporting] = useState<boolean>(false);
  const [exportProgressText, setExportProgressText] = useState<string>('');

  const [reviewHistory, setReviewHistory] = useState<ReviewHistoryEntry[]>(() =>
    safeReadJsonStorage<ReviewHistoryEntry[]>(HISTORY_KEY, [], isValidReviewHistoryArray),
  );
  const [favoriteWords, setFavoriteWords] = useState<FavoriteWordEntry[]>(() =>
    safeReadJsonStorage<FavoriteWordEntry[]>(FAVORITES_KEY, [], isValidFavoriteWordsArray),
  );
  const [studyNotes, setStudyNotes] = useState<StudyNoteEntry[]>(() =>
    safeReadJsonStorage<StudyNoteEntry[]>(STUDY_NOTES_KEY, [], isValidStudyNotesArray),
  );
  const [activeReadingContext, setActiveReadingContext] = useState<ActiveReadingContext | null>(
    null,
  );

  const audioCacheRef = useRef<A35ObjectUrlLruCache>(
    new A35ObjectUrlLruCache(A35_OBJECT_URL_LRU_MAX),
  );
  const [cacheVersion, setCacheVersion] = useState<number>(0);
  const playbackSeqRef = useRef<number>(0);

  useEffect(() => {
    document.documentElement.dataset.theme = isDarkTheme ? 'dark' : 'light';
    safeLocalStorageSetItem(THEME_KEY, isDarkTheme ? 'dark' : 'light');
  }, [isDarkTheme]);

  useEffect(() => {
    safeLocalStorageSetItem(LATIN_MODE_KEY, latinMode);
  }, [latinMode]);

  useEffect(() => {
    safeLocalStorageSetItem(HISTORY_KEY, JSON.stringify(reviewHistory.slice(0, 40)));
  }, [reviewHistory]);

  useEffect(() => {
    safeLocalStorageSetItem(FAVORITES_KEY, JSON.stringify(favoriteWords.slice(0, 80)));
  }, [favoriteWords]);

  useEffect(() => {
    safeLocalStorageSetItem(STUDY_NOTES_KEY, JSON.stringify(studyNotes.slice(0, 120)));
  }, [studyNotes]);

  const toastTimerRef = useRef<number | null>(null);

  const showBottomToast = useCallback((message: string) => {
    setBottomToast(message);
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setBottomToast(null);
      toastTimerRef.current = null;
    }, 5500);
  }, []);

  useEffect(() => {
    const onRecovery = (ev: Event) => {
      const detail = (ev as CustomEvent<{ message?: string }>).detail;
      showBottomToast(detail?.message || '🛡️ 일시적 오류를 자동 복구했습니다.');
    };
    window.addEventListener('gpdmedicine:runtime-recovery', onRecovery);
    return () => {
      window.removeEventListener('gpdmedicine:runtime-recovery', onRecovery);
    };
  }, [showBottomToast]);

  useEffect(() => {
    safeLocalStorageSetItem(SPB_ERA_KEY, spbEraMode);
  }, [spbEraMode]);

  useEffect(() => {
    safeLocalStorageSetItem(SPB_EKANYE_KEY, spbEkanyeEnabled ? 'on' : 'off');
  }, [spbEkanyeEnabled]);

  const copyTimerRef = useRef<number | null>(null);
  const compactCopyTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
      if (copyTimerRef.current) window.clearTimeout(copyTimerRef.current);
      if (compactCopyTimerRef.current) window.clearTimeout(compactCopyTimerRef.current);
      stopPolyglotTraining();
      audioCacheRef.current.clear();
    };
  }, []);

  const packets = useMemo(
    () =>
      buildAllPackets(
        currentBundle,
        genders,
        rateOffsetPercent,
        spbClassicShchEnabled,
        latinMode,
        spbEraMode,
        spbEkanyeEnabled,
        spbCompilerOptions,
        false,
        dutchCoachState,
      ),
    [
      currentBundle,
      genders,
      rateOffsetPercent,
      spbClassicShchEnabled,
      latinMode,
      spbEraMode,
      spbEkanyeEnabled,
      spbCompilerOptions,
      dutchCoachState,
    ],
  );

  const isBatchSecondary = useMemo(
    () =>
      MDS_BLOCKS.filter((b) => b.genderLocked !== 'female').every(
        (b) => genders[b.id] === 'secondary',
      ),
    [genders],
  );

  const cacheStats = useMemo(() => {
    let totalBytes = 0;
    const cachedBlocks = new Set<string>();
    for (const entry of audioCacheRef.current.values()) {
      totalBytes += entry.bytes.byteLength;
    }
    for (const b of MDS_BLOCKS) {
      const pkt = packets[b.id];
      if (pkt && audioCacheRef.current.has(cacheKeyForPacket(pkt))) {
        cachedBlocks.add(b.id);
      }
    }
    return {
      count: audioCacheRef.current.size,
      totalBytes,
      cachedBlocks,
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [packets, cacheVersion]);

  const stopPlayback = useCallback(() => {
    stopPolyglotTraining();
    playbackSeqRef.current = getCurrentPlaybackGeneration();
    setPlayingBlockId(null);
    setActivePlayingLabel(null);
    setTrainingProgress(IDLE_SHADOWING_PROGRESS);
  }, []);

  const handleCycleEchoSilence = useCallback(() => {
    setEchoSilenceMs((prev) => {
      const next: EchoSilenceMs = prev === 1000 ? 1500 : prev === 1500 ? 2000 : 1000;
      setStatusNotice(`따라 말하기 에코 무음: ${(next / 1000).toFixed(1)}s`);
      return next;
    });
  }, []);

  const handleChangeActiveTab = useCallback(
    (nextTab: MdsTabId) => {
      if (nextTab !== activeTab) {
        stopPlayback();
        setActiveTab(nextTab);
      }
    },
    [activeTab, stopPlayback],
  );

  const handleReadingContextChange = useCallback((ctx: ActiveReadingContext | null) => {
    setActiveReadingContext(ctx);
    if (ctx && ctx.activeTargetSlot !== 'ORIG') {
      setSelectedBlockId(ctx.activeTargetSlot);
    }
  }, []);

  const getOrFetchEdgeEntry = useCallback(
    async (
      text: string,
      voice: string,
      trackAbort = false,
      blockId?: string,
    ): Promise<CachedAudioEntry> => {
      const key = makeEdgeCacheKey(voice, text, blockId);
      const existing = audioCacheRef.current.get(key);
      if (existing) return existing;

      const signal = trackAbort ? beginTrackedFetchAbortController().signal : undefined;
      const bytes = await fetchEdgeTtsBytes(workerUrl, text, voice, signal);
      const blob = new Blob([bytes as BlobPart], { type: 'audio/mpeg' });
      const objectUrl = URL.createObjectURL(blob);
      const created: CachedAudioEntry = { key, voice, text, bytes, objectUrl };
      audioCacheRef.current.set(key, created);
      setCacheVersion((v) => v + 1);
      return created;
    },
    [workerUrl],
  );

  const playAudioUrl = useCallback(
    (
      objectUrl: string,
      rate: number,
      seqId: number,
      useSharpCrispEq = false,
      polishDialectBlockId?: string,
    ): Promise<void> =>
      playAudioUrlWithGeneration(
        objectUrl,
        rate,
        seqId,
        useSharpCrispEq,
        false,
        polishDialectBlockId,
      ),
    [],
  );

  const pushReviewHistory = useCallback(
    (bundle: MultilingualSentenceBundle, blockId: string, previewText: string) => {
      setReviewHistory((prev) => {
        const entry: ReviewHistoryEntry = {
          id: `hist_${Date.now()}_${blockId}`,
          timestampMs: Date.now(),
          bundle,
          selectedBlockId: blockId,
          previewText,
        };
        const deduped = prev.filter(
          (x) =>
            !(x.bundle.sourceInput === bundle.sourceInput && x.selectedBlockId === blockId),
        );
        return [entry, ...deduped].slice(0, 40);
      });
    },
    [],
  );

  /**
   * Galaxy A35 제2보호층 스트리밍 TTS + B07 무음 0% 3단계 2.5초 워치독 복구 체인:
   * - 85자 초과 장문(B06/B07 등): 문장 분할 후 1번 문장 ~1초 즉시 재생 + 2·3번 문장 백그라운드 프리페치
   * - B07: 1차 SPb P2G(강제 '—' 제거) → 2.5초 워치독/502 시 300ms 후 하이픈 제거 안전 P2G → 3차 원문 강제 발화 + 안전모드 토스트
   * - 모든 단계에서 세대 토큰(seqId) 검증 + 싱글톤 HTMLAudioElement + LRU-12 ObjectURL 캐시 보호
   */
  const speakPacketInternal = useCallback(
    async (packet: RenderedBlockPacket, seqId: number, recordHistory: boolean) => {
      if (playbackSeqRef.current !== seqId) return;

      // 문자계 불일치(Script Mismatch) 선제 차단: 외국어 블록에 한글이 남아있으면 Edge TTS(502) 및 시스템 TTS 발화 차단
      if (
        !packet.displayText.trim() ||
        isScriptMismatchForVoice(packet.voice, packet.edgeTtsInputText) ||
        isScriptMismatchForVoice(packet.voice, packet.displayText)
      ) {
        setStatusNotice(SCRIPT_MISMATCH_ERROR_MESSAGE);
        showBottomToast(SCRIPT_MISMATCH_ERROR_MESSAGE);
        return;
      }

      setPlayingBlockId(packet.spec.id);
      setActivePlayingLabel(`${packet.spec.gridSlot} ${packet.spec.nameKo}`);

      if (recordHistory) {
        pushReviewHistory(currentBundle, packet.spec.id, packet.displayText);
      }

      try {
        await playStreamingTtsWithA35Guard({
          blockId: packet.spec.id,
          blockNameKo: packet.spec.nameKo,
          voice: packet.voice,
          fallbackLang: packet.spec.fallbackLang,
          playbackRate: packet.playbackRate,
          useSharpCrispEq: Boolean(packet.spec.useSharpCrispEq),
          edgeEnabled,
          workerUrl,
          primaryText: packet.edgeTtsInputText,
          safeFallbackText: packet.safeFallbackP2gText,
          displayText: packet.displayText,
          seqId,
          getCurrentSeqId: () => playbackSeqRef.current,
          fetchEntry: getOrFetchEdgeEntry,
          playUrl: playAudioUrl,
          onStatusNotice: setStatusNotice,
          onToast: showBottomToast,
        });
      } catch (err) {
        if (
          playbackSeqRef.current !== seqId ||
          (err instanceof Error && err.name === 'AbortError')
        ) {
          return;
        }
        if (err instanceof Error && err.name === 'ScriptMismatchError') {
          setStatusNotice(SCRIPT_MISMATCH_ERROR_MESSAGE);
          showBottomToast(SCRIPT_MISMATCH_ERROR_MESSAGE);
          return;
        }
        const msg = err instanceof Error ? err.message : String(err);
        setStatusNotice(`[${packet.spec.id}] Edge TTS 일시 오류(${msg})`);
        showBottomToast(`[${packet.spec.id}] ${msg}`);
      }
    },
    [
      currentBundle,
      edgeEnabled,
      workerUrl,
      getOrFetchEdgeEntry,
      playAudioUrl,
      pushReviewHistory,
      showBottomToast,
    ],
  );

  const handlePlayPacket = useCallback(
    (blockId: string) => {
      const pkt = packets[blockId];
      if (!pkt) return;
      unlockMobileAudioContext();
      stopPlayback();
      const seqId = playbackSeqRef.current;
      void speakPacketInternal(pkt, seqId, true).finally(() => {
        if (playbackSeqRef.current === seqId) {
          setPlayingBlockId(null);
          setActivePlayingLabel(null);
        }
      });
    },
    [packets, speakPacketInternal, stopPlayback],
  );

  const handleSelectAndPlay = useCallback(
    (blockId: string) => {
      setSelectedBlockId(blockId);
      handlePlayPacket(blockId);
    },
    [handlePlayPacket],
  );

  const handleSpeakB07CustomText = useCallback(
    async (p2gText: string, displayText: string, explicitVoiceId?: string) => {
      const b07Pkt = packets.B07;
      if (!b07Pkt) return;
      const cleanP2g = p2gText.trim();
      const cleanDisplay = displayText.trim() || cleanP2g;
      if (!cleanP2g) return;
      const resolvedB07Voice = resolveB07EdgeVoice(
        explicitVoiceId
          ? explicitVoiceId.toLowerCase().includes('dmitr')
            ? 'male'
            : 'female'
          : genders.B07 === 'secondary'
            ? 'male'
            : 'female',
      ).voiceId;
      setSelectedBlockId('B07');
      stopPlayback();
      const seqId = playbackSeqRef.current;
      const customPacket: RenderedBlockPacket = {
        ...b07Pkt,
        voice: resolvedB07Voice,
        displayText: cleanDisplay,
        edgeTtsInputText: cleanP2g,
        safeFallbackP2gText: buildSpbSafeFallbackP2gText(cleanP2g),
      };
      await speakPacketInternal(customPacket, seqId, cleanDisplay === b07Pkt.displayText).finally(
        () => {
          if (playbackSeqRef.current === seqId) {
            setPlayingBlockId(null);
            setActivePlayingLabel(null);
          }
        },
      );
    },
    [genders.B07, packets, speakPacketInternal, stopPlayback],
  );

  const handleCompareMoscowVsSpb = useCallback(
    async (explicitSpbVoiceId?: string) => {
      const moscowPkt = packets.B06;
      const spbPkt = packets.B07;
      if (!moscowPkt || !spbPkt) return;
      const resolvedSpbVoice = resolveB07EdgeVoice(
        explicitSpbVoiceId
          ? explicitSpbVoiceId.toLowerCase().includes('dmitr')
            ? 'male'
            : 'female'
          : genders.B07 === 'secondary'
            ? 'male'
            : 'female',
      ).voiceId;
      const syncedSpbPkt: RenderedBlockPacket = {
        ...spbPkt,
        voice: resolvedSpbVoice,
      };
      setSelectedBlockId('B07');
      stopPlayback();
      const seqId = playbackSeqRef.current;
      try {
        setStatusNotice('⚖️ 귀비교 1/2: B06 모스크바 표준어 재생 중...');
        await speakPacketInternal(moscowPkt, seqId, false);
        if (playbackSeqRef.current !== seqId) return;
        await new Promise<void>((resolve) => window.setTimeout(resolve, 450));
        if (playbackSeqRef.current !== seqId) return;
        setStatusNotice(`⚖️ 귀비교 2/2: B07 상트페테르부르크 사투리 재생 중 (${resolvedSpbVoice})...`);
        await speakPacketInternal(syncedSpbPkt, seqId, true);
      } finally {
        if (playbackSeqRef.current === seqId) {
          setPlayingBlockId(null);
          setActivePlayingLabel(null);
        }
      }
    },
    [genders.B07, packets, speakPacketInternal, stopPlayback],
  );

  const handleSpeakB05CustomText = useCallback(
    async (p2gText: string, displayText: string) => {
      const b05Pkt = packets.B05;
      if (!b05Pkt) return;
      const cleanP2g = p2gText.trim();
      const cleanDisplay = assertPurePolishGoralUi(displayText.trim() || cleanP2g);
      if (!cleanP2g) return;
      setSelectedBlockId('B05');
      stopPlayback();
      const seqId = playbackSeqRef.current;
      const customPacket: RenderedBlockPacket = {
        ...b05Pkt,
        displayText: cleanDisplay,
        edgeTtsInputText: cleanP2g,
        safeFallbackP2gText: buildGoralAsciiSafeRetryText(cleanP2g),
      };
      await speakPacketInternal(customPacket, seqId, cleanDisplay === b05Pkt.displayText).finally(
        () => {
          if (playbackSeqRef.current === seqId) {
            setPlayingBlockId(null);
            setActivePlayingLabel(null);
          }
        },
      );
    },
    [packets, speakPacketInternal, stopPlayback],
  );

  const handleComparePolishVsGoral = useCallback(async () => {
    const standardPlPkt = packets.B03;
    const goralPkt = packets.B05;
    if (!standardPlPkt || !goralPkt) return;
    setSelectedBlockId('B05');
    stopPlayback();
    const seqId = playbackSeqRef.current;
    try {
      setStatusNotice('⚖️ 귀비교 1/2: B03 표준 폴란드어 재생 중...');
      await speakPacketInternal(standardPlPkt, seqId, false);
      if (playbackSeqRef.current !== seqId) return;
      await new Promise<void>((resolve) => window.setTimeout(resolve, 450));
      if (playbackSeqRef.current !== seqId) return;
      setStatusNotice('⚖️ 귀비교 2/2: B05 포드할레 구랄 사투리 재생 중...');
      await speakPacketInternal(goralPkt, seqId, true);
    } finally {
      if (playbackSeqRef.current === seqId) {
        setPlayingBlockId(null);
        setActivePlayingLabel(null);
      }
    }
  }, [packets, speakPacketInternal, stopPlayback]);

  const handleChangeDutchCoachState = useCallback((next: SharedDutchCoachState) => {
    setDutchCoachState(next);
    setGenders((prev) => {
      const nextN38Slot: GenderSlot = next.n38Gender === 'male' ? 'secondary' : 'primary';
      const nextN39Slot: GenderSlot = next.n39Gender === 'female' ? 'secondary' : 'primary';
      if (prev.N38 === nextN38Slot && prev.N39 === nextN39Slot) return prev;
      return {
        ...prev,
        N38: nextN38Slot,
        N39: nextN39Slot,
      };
    });
  }, []);

  const handleSpeakDutchCustomText = useCallback(
    async (blockId: 'N38' | 'N39', ttsText: string, displayText: string) => {
      const targetPkt = packets[blockId];
      if (!targetPkt) return;
      const cleanTts = ttsText.trim();
      const cleanDisplay = displayText.trim() || cleanTts;
      if (!cleanTts) return;
      unlockMobileAudioContext();
      setSelectedBlockId(blockId);
      stopPlayback();
      const seqId = playbackSeqRef.current;
      const customPacket: RenderedBlockPacket = {
        ...targetPkt,
        displayText: cleanDisplay,
        edgeTtsInputText: cleanTts,
        safeFallbackP2gText: cleanTts,
      };
      await speakPacketInternal(customPacket, seqId, cleanDisplay === targetPkt.displayText).finally(
        () => {
          if (playbackSeqRef.current === seqId) {
            setPlayingBlockId(null);
            setActivePlayingLabel(null);
          }
        },
      );
    },
    [packets, speakPacketInternal, stopPlayback],
  );

  const handleCompareDutchStandardVsDialect = useCallback(
    async (blockId: 'N38' | 'N39', standardText: string, dialectTtsText: string) => {
      const stdPkt = packets.N37;
      const dialectPkt = packets[blockId];
      if (!stdPkt || !dialectPkt) return;
      unlockMobileAudioContext();
      setSelectedBlockId(blockId);
      stopPlayback();
      const seqId = playbackSeqRef.current;
      const stdPlayPacket: RenderedBlockPacket = standardText.trim()
        ? {
            ...stdPkt,
            displayText: standardText.trim(),
            edgeTtsInputText: standardText.trim(),
            safeFallbackP2gText: standardText.trim(),
          }
        : stdPkt;
      const dialectPlayPacket: RenderedBlockPacket = dialectTtsText.trim()
        ? {
            ...dialectPkt,
            edgeTtsInputText: dialectTtsText.trim(),
            safeFallbackP2gText: dialectTtsText.trim(),
          }
        : dialectPkt;
      try {
        setStatusNotice('⚖️ 귀비교 1/2: N37 네덜란드 표준어(nl-NL) 재생 중...');
        await speakPacketInternal(stdPlayPacket, seqId, false);
        if (playbackSeqRef.current !== seqId) return;
        await new Promise<void>((resolve) => window.setTimeout(resolve, 450));
        if (playbackSeqRef.current !== seqId) return;
        setStatusNotice(
          `⚖️ 귀비교 2/2: ${blockId} ${
            blockId === 'N38' ? '림뷔르흐 방언 (nl-BE)' : '북홀란드 방언 (nl-NL)'
          } 재생 중...`,
        );
        await speakPacketInternal(dialectPlayPacket, seqId, true);
      } finally {
        if (playbackSeqRef.current === seqId) {
          setPlayingBlockId(null);
          setActivePlayingLabel(null);
        }
      }
    },
    [packets, speakPacketInternal, stopPlayback],
  );

  const handlePlayAllFiltered = useCallback(() => {
    stopPlayback();
    const seqId = playbackSeqRef.current;
    const queue = MDS_BLOCKS.filter((b) => filterMode === 'all' || b.group === filterMode);

    void (async () => {
      for (let i = 0; i < queue.length; i++) {
        if (playbackSeqRef.current !== seqId) break;
        const spec = queue[i];
        const pkt = packets[spec.id];
        if (!pkt) continue;
        setSelectedBlockId(spec.id);
        await speakPacketInternal(pkt, seqId, i === 0);
        if (i < queue.length - 1 && playbackSeqRef.current === seqId && interBlockSilenceMs > 0) {
          setStatusNotice(`블록 간 무음 대기 ${(interBlockSilenceMs / 1000).toFixed(3)}s...`);
          await new Promise((r) => setTimeout(r, interBlockSilenceMs));
        }
      }
      if (playbackSeqRef.current === seqId) {
        setPlayingBlockId(null);
        setActivePlayingLabel(null);
        setStatusNotice(`순차 재생 완료 (${queue.length}블록)`);
      }
    })();
  }, [filterMode, interBlockSilenceMs, packets, speakPacketInternal, stopPlayback]);

  const handlePlayAuxiliaryText = useCallback(
    (
      label: string,
      text: string,
      voice: string,
      _fallbackLang: string,
      rate: number,
      useSharpCrispEq = false,
      blockId?: string,
    ) => {
      unlockMobileAudioContext();
      stopPlayback();
      const seqId = playbackSeqRef.current;
      const spec = blockId ? getBlockSpec(blockId) : null;
      const preservesPitch = spec?.preservesPitch !== false;
      const adjustedRate = Math.min(
        1.0,
        Math.max(0.75, Number((rate * (1 + rateOffsetPercent / 100)).toFixed(2))),
      );
      setActivePlayingLabel(label);

      void (async () => {
        const abortCtrl = beginTrackedFetchAbortController();
        try {
          await playZeroFallbackEdgeTts({
            text,
            voice,
            workerUrl,
            playbackRate: adjustedRate,
            preservesPitch,
            blockId,
            signal: abortCtrl.signal,
            onChunkProgress: (cur, tot) => {
              if (playbackSeqRef.current !== seqId) {
                abortCtrl.abort();
                return;
              }
              setStatusNotice(
                tot > 1
                  ? `${label} Edge TTS (${cur}/${tot}청크 · ${adjustedRate.toFixed(2)}x${
                      useSharpCrispEq ? ' · ⚡ EQ' : ''
                    })`
                  : `${label} Edge TTS 재생 중 (${adjustedRate.toFixed(2)}x${
                      useSharpCrispEq ? ' · ⚡ EQ' : ''
                    })`,
              );
            },
            onStatusNotice: setStatusNotice,
            customPlayUrl: async (objectUrl) => {
              if (playbackSeqRef.current !== seqId) {
                abortCtrl.abort();
                return;
              }
              await playAudioUrl(objectUrl, adjustedRate, seqId, useSharpCrispEq, blockId);
            },
          });
        } catch (err) {
          if (
            playbackSeqRef.current !== seqId ||
            (err instanceof Error && err.name === 'AbortError')
          ) {
            return;
          }
          if (err instanceof Error && err.name === 'ScriptMismatchError') {
            setStatusNotice(SCRIPT_MISMATCH_ERROR_MESSAGE);
            showBottomToast(SCRIPT_MISMATCH_ERROR_MESSAGE);
            return;
          }
          const msg = err instanceof Error ? err.message : String(err);
          const failNote = `${label} Edge TTS 일시 오류(${msg})`;
          setStatusNotice(failNote);
          showBottomToast(failNote);
        }
      })().finally(() => {
        if (playbackSeqRef.current === seqId) {
          setPlayingBlockId(null);
          setActivePlayingLabel(null);
        }
      });
    },
    [
      workerUrl,
      playAudioUrl,
      rateOffsetPercent,
      showBottomToast,
      stopPlayback,
    ],
  );

  const handleTranslateSubmit = useCallback(async () => {
    const trimmed = inputText.trim();
    if (!trimmed) return;
    setIsTranslating(true);
    setStatusNotice('⚡ 27개 기준언어 3중 폴백 초고속 병렬 번역 시작 (49블록 7×7 완주)...');
    try {
      const result = await translateAll25Blocks(trimmed, {
        onPartialBundle: (partialBundle, completedCount, det) => {
          setCurrentBundle(partialBundle);
          setGtxConfirmedDetection({ text: trimmed, result: det });
          setStatusNotice(
            `⚡ 49블록 실시간 스트리밍 번역 중 (${completedCount}/49블록 완료 · 로컬 방언 P2G 즉시 반영)`,
          );
        },
      });
      setGtxConfirmedDetection({ text: trimmed, result: result.detectedLanguage });
      const translated = result.bundle;
      setCurrentBundle(translated);
      const newPackets = buildAllPackets(
        translated,
        genders,
        rateOffsetPercent,
        spbClassicShchEnabled,
        latinMode,
        spbEraMode,
        spbEkanyeEnabled,
        spbCompilerOptions,
        false,
        dutchCoachState,
      );
      const preview = newPackets[selectedBlockId]?.displayText ?? translated.englishUsText;
      pushReviewHistory(translated, selectedBlockId, preview);
      if (result.allNetworkFailed) {
        setStatusNotice('⚠️ 네트워크 일시 지연 — 안전 백업 텍스트로 49블록을 유지했습니다.');
        showBottomToast('⚠️ 네트워크 연결을 확인한 뒤 다시 번역해 주세요.');
      } else {
        setStatusNotice(
          `${result.detectedLanguage.flag} ${result.detectedLanguage.nameKo}(${result.detectedLanguage.code.toUpperCase()}) 확정 · 49블록 빈칸 0% 완주 완료`,
        );
      }
    } catch {
      setStatusNotice(SCRIPT_MISMATCH_ERROR_MESSAGE);
      showBottomToast(SCRIPT_MISMATCH_ERROR_MESSAGE);
    } finally {
      setIsTranslating(false);
    }
  }, [
    dutchCoachState,
    genders,
    inputText,
    latinMode,
    pushReviewHistory,
    rateOffsetPercent,
    selectedBlockId,
    showBottomToast,
    spbClassicShchEnabled,
    spbCompilerOptions,
    spbEkanyeEnabled,
    spbEraMode,
  ]);

  const handleAddStudyNote = useCallback(
    (payload: Omit<StudyNoteEntry, 'id' | 'createdAtMs'>) => {
      setStudyNotes((prev) => {
        const entry: StudyNoteEntry = {
          id: `note_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          createdAtMs: Date.now(),
          ...payload,
        };
        return [entry, ...prev].slice(0, 120);
      });
    },
    [],
  );

  const handleSpeakReadingLines = useCallback(
    (
      lines: CompiledReadingLine[],
      targetSlot: ReadingTargetSlot,
      onActiveLine: (lineNo: number | null) => void,
    ) => {
      stopPlayback();
      const seqId = playbackSeqRef.current;
      const spec = targetSlot === 'ORIG' ? null : getBlockSpec(targetSlot);
      const abortCtrl = beginTrackedFetchAbortController();

      void (async () => {
        try {
          const sourceLines = lines
            .map((line) => ({
              lineNo: line.lineNo,
              text: (line.edgeTtsInputText || line.displayText).trim(),
              voice: line.voice,
              blockId: targetSlot === 'ORIG' ? undefined : targetSlot,
              playbackRate: line.playbackRate,
              useSharpCrispEq: line.useSharpCrispEq,
            }))
            .filter((item) => item.text.length > 0);

          if (sourceLines.length === 0) return;

          if (spec) setPlayingBlockId(spec.id);
          setActivePlayingLabel(`준비중: L.${String(sourceLines[0].lineNo).padStart(4, '0')}`);

          await playReadingLinesWithPrefetchQueue({
            lines: sourceLines,
            seqId,
            getCurrentSeqId: () => playbackSeqRef.current,
            signal: abortCtrl.signal,
            polishDialectBlockId: targetSlot === 'ORIG' ? undefined : targetSlot,
            onActiveLine: (lineNo) => {
              if (playbackSeqRef.current !== seqId) return;
              onActiveLine(lineNo);
              if (lineNo !== null) {
                setActivePlayingLabel(`낭독중: L.${String(lineNo).padStart(4, '0')}`);
              }
            },
            onStatusNotice: (msg) => {
              if (playbackSeqRef.current === seqId) {
                setStatusNotice(msg);
              }
            },
          });
        } catch (err) {
          if (
            playbackSeqRef.current !== seqId ||
            (err instanceof Error && err.name === 'AbortError')
          ) {
            return;
          }
          const msg = err instanceof Error ? err.message : String(err);
          setStatusNotice(`📚 독서 Edge TTS 오류: ${msg}`);
          showBottomToast(`독서 Edge TTS 오류: ${msg}`);
        } finally {
          if (playbackSeqRef.current === seqId) {
            onActiveLine(null);
            setPlayingBlockId(null);
            setActivePlayingLabel(null);
          }
        }
      })();
    },
    [showBottomToast, stopPlayback],
  );

  const handlePlayShadowEchoCycle = useCallback(
    (
      label: string,
      utterance: {
        displayText: string;
        edgeTtsInputText: string;
        voice: string;
        fallbackLang: string;
        playbackRate: number;
        useSharpCrispEq: boolean;
      },
      echoMs: EchoSilenceMs,
      blockId?: string,
    ) => {
      stopPlayback();
      const seqId = playbackSeqRef.current;
      const ttsText = (utterance.edgeTtsInputText || utterance.displayText).trim();
      if (!ttsText) return;

      setActivePlayingLabel(`🔁 ${label}`);
      void (async () => {
        try {
          const entry = await getOrFetchEdgeEntry(ttsText, utterance.voice, true, blockId);
          if (playbackSeqRef.current !== seqId) return;

          setStatusNotice(`🔁 [1/3 느리게 0.85x] ${label}`);
          await playAudioUrl(
            entry.objectUrl,
            Math.max(0.75, Math.min(0.85, utterance.playbackRate * 0.85)),
            seqId,
            utterance.useSharpCrispEq,
            blockId,
          );
          if (playbackSeqRef.current !== seqId) return;

          setStatusNotice(`🤫 [2/3 따라 말하기 에코 ${(echoMs / 1000).toFixed(1)}s] 직접 소리 내어 말해 보세요!`);
          await new Promise((r) => window.setTimeout(r, echoMs));
          if (playbackSeqRef.current !== seqId) return;

          setStatusNotice(`⚡ [3/3 원속도 ${utterance.playbackRate.toFixed(2)}x] ${label}`);
          await playAudioUrl(
            entry.objectUrl,
            utterance.playbackRate,
            seqId,
            utterance.useSharpCrispEq,
            blockId,
          );
        } catch (err) {
          if (
            playbackSeqRef.current !== seqId ||
            (err instanceof Error && err.name === 'AbortError')
          ) {
            return;
          }
          showBottomToast(`따라 말하기 재생 오류: ${err instanceof Error ? err.message : String(err)}`);
        } finally {
          if (playbackSeqRef.current === seqId) {
            setActivePlayingLabel(null);
          }
        }
      })();
    },
    [getOrFetchEdgeEntry, playAudioUrl, showBottomToast, stopPlayback],
  );

  const handleExportReadingAudio = useCallback(
    async (
      title: string,
      lines: ReadingExportLinePayload[],
      _format: 'mp3' | 'wav',
      options?: {
        signal?: AbortSignal;
        onProgress?: (progress: FastMp3MergeProgress) => void;
      },
    ) => {
      if (lines.length === 0 || isExporting) return;
      unlockMobileAudioContext();
      setIsExporting(true);
      try {
        const result = await mergeReadingLinesToMp3Fast({
          lines,
          signal: options?.signal,
          onProgress: (p) => {
            setExportProgressText(
              `⚡ 고속 MP3 병합 ${p.done}/${p.total}청크 (${p.percent}%)`,
            );
            options?.onProgress?.(p);
          },
        });

        const safeName = title.replace(/[^\w가-힣-]+/g, '_').slice(0, 64);
        triggerBlobDownload(result.blob, `${safeName}.mp3`);

        if (result.failedChunks > 0) {
          showBottomToast(
            `✅ 고속 MP3 병합 완료 (${result.mergeDurationMs}ms · ${result.succeededChunks}/${result.totalChunks}청크 성공, ${result.failedChunks}청크 건너뜀)`,
          );
        } else {
          showBottomToast(
            `✅ 독서 오디오북 MP3 초고속 병합 완료! (${result.totalChunks}청크 · 결합 ${result.mergeDurationMs}ms)`,
          );
        }
      } catch (err) {
        if (err instanceof Error && err.name === 'AbortError') {
          showBottomToast('⏹ MP3 병합이 취소되었습니다.');
        } else {
          showBottomToast(
            `오디오북 병합 실패: ${err instanceof Error ? err.message : String(err)}`,
          );
        }
      } finally {
        setIsExporting(false);
        setExportProgressText('');
      }
    },
    [isExporting, showBottomToast],
  );

  const handleToggleGender = useCallback(
    (blockId: string) => {
      const spec = getBlockSpec(blockId);
      if (spec.genderLocked === 'female') {
        const lockMsg = '🇱🇻 N48 라트비아어는 여성 전담 화자(lv-LV-EveritaNeural ♀)로 고정되어 있습니다.';
        setStatusNotice(lockMsg);
        showBottomToast(lockMsg);
        return;
      }
      if (blockId === 'B07' || blockId === 'N38' || blockId === 'N39') {
        // 성별 전환 시 진행 중이던 오디오·AbortController를 즉시 중단해 전환 직후 남성/여성 재생 보장
        stopPlayback();
      }
      setGenders((prev) => {
        const nextSlot: GenderSlot = prev[blockId] === 'primary' ? 'secondary' : 'primary';
        if (blockId === 'B07') {
          const voiceMeta = resolveB07EdgeVoice(nextSlot === 'secondary' ? 'male' : 'female');
          setStatusNotice(`G09 상트 화자 전환: ${voiceMeta.badgeLabel} (${voiceMeta.voiceId})`);
        } else if (blockId === 'N38') {
          const nextGender = nextSlot === 'secondary' ? 'male' : 'female';
          setDutchCoachState((cs) => ({ ...cs, n38Gender: nextGender }));
          const v = resolveDutchVoiceConfig('N38', nextGender);
          setStatusNotice(`🇳🇱 N38 림뷔르흐 화자 전환: ${v.voice} (${nextGender === 'female' ? '♀' : '♂'})`);
        } else if (blockId === 'N39') {
          const nextGender = nextSlot === 'secondary' ? 'female' : 'male';
          setDutchCoachState((cs) => ({ ...cs, n39Gender: nextGender }));
          const v = resolveDutchVoiceConfig('N39', nextGender);
          setStatusNotice(`🇳🇱 N39 북홀란드 화자 전환: ${v.voice} (${nextGender === 'male' ? '♂' : '♀'})`);
        }
        return {
          ...prev,
          [blockId]: nextSlot,
        };
      });
    },
    [showBottomToast, stopPlayback],
  );

  const handleToggleBatchGender = useCallback(() => {
    stopPlayback();
    const nextSlot: GenderSlot = isBatchSecondary ? 'primary' : 'secondary';
    const nextMap: Record<string, GenderSlot> = {};
    for (const b of MDS_BLOCKS) {
      nextMap[b.id] = b.genderLocked === 'female' ? 'primary' : nextSlot;
    }
    setGenders(nextMap);
    setStatusNotice(
      nextSlot === 'primary'
        ? '전 49블록 1순위 화자로 일괄 전환 (N48 ♀ 고정 유지)'
        : '전 49블록 2순위 화자로 일괄 전환 (N48 ♀ 고정 유지)',
    );
  }, [isBatchSecondary, stopPlayback]);

  const handleToggleLatinMode = useCallback(() => {
    setLatinMode((prev) => {
      const next: LatinPronunciationMode = prev === 'classical' ? 'ecclesiastical' : 'classical';
      setStatusNotice(
        next === 'classical'
          ? 'B18 라틴어: 고전 라틴어(Classical Restored) P2G 모드'
          : 'B18 라틴어: 교회 라틴어(Ecclesiastical) P2G 모드',
      );
      return next;
    });
  }, []);

  const handleChangeSpbCompilerOptions = useCallback((next: SpbCompilerOptions) => {
    const era = next.eraMode ?? 'era_2026';
    const boost = next.ekanyeBoostLevel ?? 'enhanced';
    setActiveB07EraModeForCache(era);
    setActiveB07BoostLevelForCache(boost);
    setSpbCompilerOptions(next);
    setSpbEkanyeEnabled(next.enableEkanye);
    setSpbClassicShchEnabled(next.enableShchAffricate);
    setSpbEraMode(era === 'era_2026' ? 'modernSpb' : 'classic1920');
    const eraLabel = SPB_ERA_META[era].shortLabel;
    const boostLabel =
      boost === 'spb_alive_2_ice'
        ? '❄️ 살아숨쉰2 (발트 О 보존 · Е/Я 안전 · 80~110자 호흡 · 0.96x)'
        : boost === 'living_spb_hyper_max'
          ? '🔥 살아숨쉰1 초극강 (0.96x · 80~110자 귀족 호흡 병합)'
          : boost === 'aristocrat_soft_e'
            ? '모든 ьэ 귀족극강 👑 (0.96x)'
            : boost === 'ultra_classic'
              ? `극강 (1920s · 외래어 о ${next.enableForeignO ? 'ON' : 'OFF'} · 0.97x)`
              : boost === 'enhanced'
                ? '강화 ★ (0.97x)'
                : '표준 (0.98x)';
    setStatusNotice(
      `G09 상트페테르부르크 V1.00: ${eraLabel} · 에까니예 ${
        next.enableEkanye ? boostLabel : 'OFF'
      } · чн ${next.enableChnPreservation ? 'ON' : 'OFF'} · щ→шч ${
        next.enableShchAffricate ? 'ON' : 'OFF'
      } · 외래어 о ${next.enableForeignO ? 'ON' : 'OFF'}`,
    );
  }, []);

  const handleToggleSpbEraMode = useCallback(() => {
    setSpbEraMode((prev) => {
      const next: SpbEraMode = prev === 'classic1920' ? 'modernSpb' : 'classic1920';
      const isClassic = next === 'classic1920';
      const nextEra = isClassic ? 'era_1920' : 'era_2026';
      setActiveB07EraModeForCache(nextEra);
      setSpbCompilerOptions((opt) => ({
        ...opt,
        eraMode: nextEra,
        enableArchaicLexicon: false,
        enableClassicalChto: isClassic,
      }));
      setStatusNotice(
        isClassic
          ? 'B07 상트페테르부르크: 🕰️ 1920근대체 ON (페트로그라드 근대어 · что[ч\'то])'
          : 'B07 상트페테르부르크: 🏙️ 2026현대체 ON (23세 ♀ 원음 · 0.98x)',
      );
      return next;
    });
  }, []);

  const handleToggleSpbEkanye = useCallback(() => {
    setSpbEkanyeEnabled((prev) => {
      const next = !prev;
      setSpbCompilerOptions((opt) => ({ ...opt, enableEkanye: next }));
      setStatusNotice(
        next
          ? 'B07 상트페테르부르크: 정통 에까니예(제1강세전) ON · 23세 ♀ 원음'
          : 'B07 상트페테르부르크: 정통 에까니예 OFF (안전 ч-н/шч 유지)',
      );
      return next;
    });
  }, []);

  const handleCycleCatchphrase = useCallback(() => {
    const idx = CATCHPHRASE_BANK.findIndex((c) => c.id === currentBundle.id);
    const next = CATCHPHRASE_BANK[(idx + 1) % CATCHPHRASE_BANK.length];
    setCurrentBundle(next);
    setInputText(next.sourceInput);
    setStatusNotice(`예문 전환: ${next.titleKo}`);
  }, [currentBundle.id]);

  const handleSelectCatchphrase = useCallback((bundle: MultilingualSentenceBundle) => {
    setCurrentBundle(bundle);
    setInputText(bundle.sourceInput);
    setStatusNotice(`예문 선택: ${bundle.titleKo}`);
  }, []);

  const handleAddFavoriteWord = useCallback(
    (payload: {
      blockId: string;
      word: string;
      meaning: string;
      posLabel: string;
      posPastelHex: string;
      edgeTtsText: string;
      voice: string;
      playbackRate: number;
    }) => {
      setFavoriteWords((prev) => {
        const exists = prev.some(
          (f) => f.blockId === payload.blockId && f.word === payload.word,
        );
        if (exists) return prev;
        return [
          {
            id: `fav_${Date.now()}_${payload.blockId}`,
            createdAtMs: Date.now(),
            ...payload,
          },
          ...prev,
        ];
      });
      setStatusNotice(`★ "${payload.word}" 단어장 추가 완료`);
    },
    [],
  );

  const handleClearCache = useCallback(() => {
    audioCacheRef.current.clear();
    setCacheVersion((v) => v + 1);
    setStatusNotice('로컬 MP3 오디오 캐시 비움');
  }, []);

  const handleCopyAll25Blocks = useCallback(() => {
    const formatted = formatAll25BlocksForClipboard({
      sourceKo: currentBundle.koreanText,
      sourceEn: currentBundle.englishUsText,
      sourceZh: currentBundle.chineseSimplifiedText,
      blocks: MDS_BLOCKS.map((spec) => {
        const pkt = packets[spec.id];
        return {
          id: spec.gridSlot,
          titleKo: `${spec.nameKo} (${spec.nativeSubtitle})`,
          displayText: pkt?.displayText ?? currentBundle.rawBlockTexts[spec.id] ?? '',
          ipaText: pkt?.ipaText ?? '',
        };
      }),
    });

    void copyTextToClipboardSafe(formatted).then((ok) => {
      if (ok) {
        setCopiedAllBlocks(true);
        setStatusNotice('✅ 49블록 전체 번역본 및 IPA 클립보드 복사 완료!');
        showBottomToast('✅ 49블록 복사 완료!');
        if (copyTimerRef.current) window.clearTimeout(copyTimerRef.current);
        copyTimerRef.current = window.setTimeout(() => {
          setCopiedAllBlocks(false);
          copyTimerRef.current = null;
        }, 2200);
      } else {
        setStatusNotice('클립보드 복사 실패 — 브라우저 권한을 확인하세요.');
        showBottomToast('클립보드 복사에 실패했습니다.');
      }
    });
  }, [currentBundle, packets, showBottomToast]);

  const handleCopyCompact28Lines = useCallback(() => {
    const compact = formatCompact28LinesForClipboard({
      sourceKo: currentBundle.koreanText,
      sourceEn: currentBundle.englishUsText,
      sourceZh: currentBundle.chineseSimplifiedText,
      blocks: MDS_BLOCKS.map((spec) => {
        const pkt = packets[spec.id];
        return {
          displayText: pkt?.displayText ?? currentBundle.rawBlockTexts[spec.id] ?? '',
        };
      }),
    });

    void copyTextToClipboardSafe(compact).then((ok) => {
      if (ok) {
        setCopiedCompact28(true);
        setStatusNotice('✅ 간략 52줄 복사 완료! (한·영·중 3줄 + 49개 원문)');
        showBottomToast('✅ 간략 52줄 복사 완료!');
        if (compactCopyTimerRef.current) window.clearTimeout(compactCopyTimerRef.current);
        compactCopyTimerRef.current = window.setTimeout(() => {
          setCopiedCompact28(false);
          compactCopyTimerRef.current = null;
        }, 2200);
      } else {
        setStatusNotice('클립보드 복사 실패 — 브라우저 권한을 확인하세요.');
        showBottomToast('클립보드 복사에 실패했습니다.');
      }
    });
  }, [currentBundle, packets, showBottomToast]);

  const handleStart3StepCycle = useCallback(
    (
      blockId: string,
      b07Override?: { p2gText?: string; displayText?: string; voiceId?: string },
    ) => {
      const pkt = packets[blockId];
      if (!pkt) return;
      const resolvedVoiceId =
        blockId === 'B07'
          ? resolveB07EdgeVoice(
              b07Override?.voiceId
                ? b07Override.voiceId.toLowerCase().includes('dmitr')
                  ? 'male'
                  : 'female'
                : genders.B07 === 'secondary'
                  ? 'male'
                  : 'female',
            ).voiceId
          : pkt.voice;
      const resolvedP2gText = b07Override?.p2gText?.trim()
        ? b07Override.p2gText.trim()
        : pkt.edgeTtsInputText;
      const resolvedDisplayText = b07Override?.displayText?.trim()
        ? b07Override.displayText.trim()
        : pkt.displayText;

      setSelectedBlockId(blockId);
      setPlayingBlockId(blockId);
      setActivePlayingLabel(`🧠 ${blockId} 3단 체화`);

      void runPolyglot3StepCycle({
        koreanText: currentBundle.koreanText,
        block: pkt.spec,
        voiceId: resolvedVoiceId,
        normalPlaybackRate: pkt.playbackRate,
        displayText: resolvedDisplayText,
        p2gText: resolvedP2gText,
        safeFallbackP2gText:
          blockId === 'B07'
            ? buildSpbSafeFallbackP2gText(resolvedP2gText)
            : pkt.safeFallbackP2gText,
        echoSilenceMs,
        edgeEnabled,
        getOrFetchEdgeEntry: (text, voice, trackAbort) =>
          getOrFetchEdgeEntry(
            text,
            voice,
            trackAbort,
            voice === resolvedVoiceId ? blockId : undefined,
          ),
        onProgress: (p) => {
          setTrainingProgress(p);
          if (!p.active) {
            setPlayingBlockId(null);
            setActivePlayingLabel(null);
          }
        },
        onNotice: setStatusNotice,
        onErrorToast: showBottomToast,
      });
    },
    [
      currentBundle.koreanText,
      echoSilenceMs,
      edgeEnabled,
      genders.B07,
      getOrFetchEdgeEntry,
      packets,
      showBottomToast,
    ],
  );

  const handleExportMasterAudio = useCallback(
    async (blockIds: string[], format: 'mp3' | 'wav', cycle3StepFormat = false) => {
      const orderedIds = MDS_BLOCKS.map((b) => b.id).filter((id) => blockIds.includes(id));
      if (orderedIds.length === 0 || isExporting) return;

      unlockMobileAudioContext();
      setIsExporting(true);
      try {
        const failedIds: string[] = [];

        if (cycle3StepFormat) {
          setExportProgressText('한국어 의미 트랙 합성 중...');
          const koEntry = await getOrFetchEdgeEntry(
            currentBundle.koreanText,
            AUX_VOICES.koPrimary,
          );
          const pairs: PolyglotCycleAudioTrackPair[] = [];
          for (let i = 0; i < orderedIds.length; i++) {
            const id = orderedIds[i];
            const pkt = packets[id];
            if (!pkt) continue;
            const cleanTarget = sanitizeCleanTtsText(pkt.edgeTtsInputText);
            if (!cleanTarget) continue;
            setExportProgressText(`3단 체화 순차 합성 ${i + 1}/${orderedIds.length} (${id})...`);
            try {
              const targetEntry = await getOrFetchEdgeEntry(
                cleanTarget,
                pkt.voice,
                false,
                pkt.spec.id,
              );
              pairs.push({ koBytes: koEntry.bytes, targetBytes: targetEntry.bytes });
            } catch (blockErr) {
              console.warn(`[GPDMEDICINE Export] ${id} skipped:`, blockErr);
              failedIds.push(id);
            }
            if (i < orderedIds.length - 1) {
              await new Promise((r) => window.setTimeout(r, EDGE_TTS_SEQUENTIAL_COOLDOWN_MS));
            }
          }

          if (pairs.length === 0) throw new Error('병합할 오디오 트랙이 없습니다.');
          setExportProgressText(`3단 체화 ${format.toUpperCase()} 병합 중...`);

          const blob =
            format === 'mp3'
              ? build3StepCycleMasterMp3Blob(pairs, echoSilenceMs, interBlockSilenceMs)
              : await build3StepCycleMasterWavBlob(pairs, echoSilenceMs, interBlockSilenceMs);

          const filename = `GPDMEDICINE_${APP_VERSION}_3step_cycle_${pairs.length}blocks.${format}`;
          triggerBlobDownload(blob, filename);
          setStatusNotice(
            failedIds.length > 0
              ? `🧠 3단 체화 ${format.toUpperCase()} 완료 (${pairs.length}블록 성공 · 건너뜀: ${failedIds.join(', ')})`
              : `🧠 3단 체화 ${format.toUpperCase()} 내보내기 완료 (${(blob.size / 1024).toFixed(1)} KB)`,
          );
          return;
        }

        const tracks: Uint8Array[] = [];
        for (let i = 0; i < orderedIds.length; i++) {
          const id = orderedIds[i];
          const pkt = packets[id];
          if (!pkt) continue;
          const cleanTarget = sanitizeCleanTtsText(pkt.edgeTtsInputText);
          if (!cleanTarget) continue;
          setExportProgressText(`순차 합성 ${i + 1}/${orderedIds.length} (${id})...`);
          try {
            const entry = await getOrFetchEdgeEntry(
              cleanTarget,
              pkt.voice,
              false,
              pkt.spec.id,
            );
            tracks.push(entry.bytes);
          } catch (blockErr) {
            console.warn(`[GPDMEDICINE Export] ${id} skipped:`, blockErr);
            failedIds.push(id);
          }
          if (i < orderedIds.length - 1) {
            await new Promise((r) => window.setTimeout(r, EDGE_TTS_SEQUENTIAL_COOLDOWN_MS));
          }
        }

        if (tracks.length === 0) throw new Error('병합할 오디오 트랙이 없습니다.');
        setExportProgressText(`${format.toUpperCase()} 무음 병합 중...`);

        const blob =
          format === 'mp3'
            ? buildMergedMasterMp3Blob(tracks, interBlockSilenceMs)
            : await buildMergedMasterWavBlob(tracks, interBlockSilenceMs);

        const filename = `GPDMEDICINE_${APP_VERSION}_master_${tracks.length}blocks.${format}`;
        triggerBlobDownload(blob, filename);
        setStatusNotice(
          failedIds.length > 0
            ? `마스터 ${format.toUpperCase()} 완료 (${tracks.length}블록 성공 · 건너뜀: ${failedIds.join(', ')})`
            : `마스터 ${format.toUpperCase()} 내보내기 완료 (${(blob.size / 1024).toFixed(1)} KB)`,
        );
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        setStatusNotice(`마스터 내보내기 실패: ${msg}`);
      } finally {
        setIsExporting(false);
        setExportProgressText('');
      }
    },
    [
      currentBundle.koreanText,
      echoSilenceMs,
      getOrFetchEdgeEntry,
      interBlockSilenceMs,
      isExporting,
      packets,
    ],
  );

  const activeBlockCount =
    filterMode === 'all'
      ? MDS_BLOCKS.length
      : MDS_BLOCKS.filter((b) => b.group === filterMode).length;

  return (
    <div className="mds-app-shell" data-theme={isDarkTheme ? 'dark' : 'light'}>
      <GlobalHeaderBar
        edgeEnabled={edgeEnabled}
        isBatchSecondary={isBatchSecondary}
        interBlockSilenceMs={interBlockSilenceMs}
        isDarkTheme={isDarkTheme}
        onToggleEdge={() => setEdgeEnabled((v) => !v)}
        onToggleBatchGender={handleToggleBatchGender}
        onOpenSpeedGapModal={() => setShowSpeedGapModal(true)}
        onToggleTheme={() => setIsDarkTheme((v) => !v)}
      />

      <div className="mds-workspace-frame">
        {/* Adaptive Left NavigationRail (>= 680px) */}
        <nav className="mds-nav-rail" aria-label="7개 메인 탭 네비게이션 레일">
          {MDS_TABS.map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                className={`mds-rail-item ${active ? 'active' : ''}`}
                style={active ? { backgroundColor: tab.activePastelHex } : undefined}
                onClick={() => handleChangeActiveTab(tab.id)}
              >
                <span className="mds-nav-icon" aria-hidden="true">
                  {tab.icon}
                </span>
                <span className="mds-nav-label">{tab.labelKo}</span>
              </button>
            );
          })}
        </nav>

        {/* Main Scrollable Content (7 Tabs: reading, vocab, grammar_tutor, daily_conv, tts_test, review, export) */}
        <main className="mds-main-content">
          {/* 독서 탭은 마운트 상태를 유지해 다른 탭 전환 후에도 대용량 TXT 인덱스와 선택 행을 0ms 보존 */}
          <div style={{ display: activeTab === 'reading' ? 'block' : 'none' }}>
            <A35ErrorBoundary
              key="tab_reading"
              sectionTitle="독서 탭 (200만자+ TXT)"
              onReset={stopPlayback}
            >
              <HeroBanner
                activeBlockCount={activeBlockCount}
                edgeEnabled={edgeEnabled}
                cacheCount={cacheStats.count}
                activePlayingLabel={activePlayingLabel}
                statusNotice={statusNotice}
              />
              <ReadingTab
                genders={genders}
                rateOffsetPercent={rateOffsetPercent}
                spbEraMode={spbEraMode}
                spbClassicShchEnabled={spbClassicShchEnabled}
                spbEkanyeEnabled={spbEkanyeEnabled}
                spbCompilerOptions={spbCompilerOptions}
                dutchCoachState={dutchCoachState}
                latinMode={latinMode}
                onToggleGender={handleToggleGender}
                onChangeSpbCompilerOptions={handleChangeSpbCompilerOptions}
                onChangeDutchCoachState={handleChangeDutchCoachState}
                onToggleLatinMode={handleToggleLatinMode}
                onSpeakReadingLines={handleSpeakReadingLines}
                onStopPlayback={stopPlayback}
                onBookmarkLine={({ lineNo, fileName, targetSlot, sourceText, compiled }) => {
                  handleAddStudyNote({
                    sourceTab: 'reading',
                    badgeLabel: `📚 독서 · ${fileName.slice(0, 18)} L.${lineNo}`,
                    blockId: targetSlot,
                    sourceText,
                    targetDisplayText: compiled.displayText,
                    edgeTtsText: compiled.edgeTtsInputText || compiled.displayText,
                    voice: compiled.voice,
                    playbackRate: compiled.playbackRate,
                    noteKo: `독서 북마크 (${fileName} ${lineNo}행)`,
                  });
                  showBottomToast(`✅ [L.${lineNo}] 복습 탭 북마크 저장 완료!`);
                }}
                onSaveFavoriteWord={(payload) => {
                  handleAddFavoriteWord(payload);
                  showBottomToast(`✅ ★ "${payload.word.slice(0, 24)}" 단어장 저장!`);
                }}
                onExportReadingAudio={handleExportReadingAudio}
                onReadingContextChange={handleReadingContextChange}
                onJumpToLinkedTab={(tab) => handleChangeActiveTab(tab)}
                onNotify={(msg) => {
                  setStatusNotice(msg);
                  showBottomToast(msg);
                }}
              />
            </A35ErrorBoundary>
          </div>

          {activeTab === 'vocab' && (
            <A35ErrorBoundary
              key="tab_vocab"
              sectionTitle="단어 · 어휘·어원 탭"
              onReset={stopPlayback}
            >
              <VocabEtymologyScreen
                selectedBlockId={selectedBlockId}
                currentBundle={currentBundle}
                packets={packets}
                genders={genders}
                favoriteWords={favoriteWords}
                activeReadingContext={activeReadingContext}
                spbEraMode={spbEraMode}
                spbClassicShchEnabled={spbClassicShchEnabled}
                spbEkanyeEnabled={spbEkanyeEnabled}
                spbCompilerOptions={spbCompilerOptions}
                dutchCoachState={dutchCoachState}
                latinMode={latinMode}
                onSelectBlock={setSelectedBlockId}
                onChangeSpbCompilerOptions={handleChangeSpbCompilerOptions}
                onChangeDutchCoachState={handleChangeDutchCoachState}
                onPlayVocabWord={handlePlayAuxiliaryText}
                onAddFavoriteWord={handleAddFavoriteWord}
              />
            </A35ErrorBoundary>
          )}

          {activeTab === 'grammar_tutor' && (
            <A35ErrorBoundary
              key="tab_grammar_tutor"
              sectionTitle="문법교육 탭 (CEFR A1~C2)"
              onReset={stopPlayback}
            >
              <GrammarTutorTab
                selectedBlockId={selectedBlockId}
                genders={genders}
                rateOffsetPercent={rateOffsetPercent}
                activeReadingContext={activeReadingContext}
                spbEraMode={spbEraMode}
                spbClassicShchEnabled={spbClassicShchEnabled}
                spbEkanyeEnabled={spbEkanyeEnabled}
                spbCompilerOptions={spbCompilerOptions}
                dutchCoachState={dutchCoachState}
                latinMode={latinMode}
                onSelectBlock={setSelectedBlockId}
                onChangeSpbCompilerOptions={handleChangeSpbCompilerOptions}
                onChangeDutchCoachState={handleChangeDutchCoachState}
                onPlayText={handlePlayAuxiliaryText}
                onStopPlayback={stopPlayback}
                onSaveStudyNote={handleAddStudyNote}
                onSaveFavoriteWord={handleAddFavoriteWord}
                onNotify={(msg) => {
                  setStatusNotice(msg);
                  showBottomToast(msg);
                }}
              />
            </A35ErrorBoundary>
          )}

          {activeTab === 'daily_conv' && (
            <A35ErrorBoundary
              key="tab_daily_conv"
              sectionTitle="생활회화 탭 (CEFR A1~C2)"
              onReset={stopPlayback}
            >
              <DailyConvTab
                selectedBlockId={selectedBlockId}
                genders={genders}
                rateOffsetPercent={rateOffsetPercent}
                echoSilenceMs={echoSilenceMs}
                activeReadingContext={activeReadingContext}
                spbEraMode={spbEraMode}
                spbClassicShchEnabled={spbClassicShchEnabled}
                spbEkanyeEnabled={spbEkanyeEnabled}
                spbCompilerOptions={spbCompilerOptions}
                dutchCoachState={dutchCoachState}
                latinMode={latinMode}
                onSelectBlock={setSelectedBlockId}
                onChangeSpbCompilerOptions={handleChangeSpbCompilerOptions}
                onChangeDutchCoachState={handleChangeDutchCoachState}
                onPlayText={handlePlayAuxiliaryText}
                onPlayShadowEchoCycle={handlePlayShadowEchoCycle}
                onStopPlayback={stopPlayback}
                onSaveStudyNote={handleAddStudyNote}
                onSaveFavoriteWord={handleAddFavoriteWord}
                onNotify={(msg) => {
                  setStatusNotice(msg);
                  showBottomToast(msg);
                }}
              />
            </A35ErrorBoundary>
          )}

          {activeTab === 'tts_test' && (
            <A35ErrorBoundary
              key="tab_tts_test"
              sectionTitle="TTS테스트 탭 (49블록 7×7)"
              onReset={stopPlayback}
            >
              <LanguageEngineTab
                inputText={inputText}
                detectedLanguage={detectedInputLanguage}
                isTranslating={isTranslating}
                currentBundle={currentBundle}
                packets={packets}
                genders={genders}
                selectedBlockId={selectedBlockId}
                playingBlockId={playingBlockId}
                filterMode={filterMode}
                showP2gDebug={showP2gDebug}
                latinMode={latinMode}
                spbEraMode={spbEraMode}
                spbClassicShchEnabled={spbClassicShchEnabled}
                spbEkanyeEnabled={spbEkanyeEnabled}
                spbCompilerOptions={spbCompilerOptions}
                dutchCoachState={dutchCoachState}
                interBlockSilenceMs={interBlockSilenceMs}
                echoSilenceMs={echoSilenceMs}
                trainingProgress={trainingProgress}
                cachedBlockIds={cacheStats.cachedBlocks}
                onInputChange={setInputText}
                onTranslateSubmit={() => void handleTranslateSubmit()}
                onSelectCatchphrase={handleSelectCatchphrase}
                onCycleCatchphrase={handleCycleCatchphrase}
                onChangeFilter={setFilterMode}
                onToggleP2gDebug={() => setShowP2gDebug((v) => !v)}
                onToggleLatinMode={handleToggleLatinMode}
                onToggleSpbEraMode={handleToggleSpbEraMode}
                onToggleSpbClassicShch={() => {
                  setSpbClassicShchEnabled((v) => {
                    const next = !v;
                    setSpbCompilerOptions((opt) => ({ ...opt, enableShchAffricate: next }));
                    return next;
                  });
                }}
                onToggleSpbEkanye={handleToggleSpbEkanye}
                onChangeSpbCompilerOptions={handleChangeSpbCompilerOptions}
                onChangeDutchCoachState={handleChangeDutchCoachState}
                onSpeakB05CustomText={handleSpeakB05CustomText}
                onComparePolishVsGoral={handleComparePolishVsGoral}
                onSpeakB07CustomText={handleSpeakB07CustomText}
                onCompareMoscowVsSpb={handleCompareMoscowVsSpb}
                onSpeakDutchCustomText={handleSpeakDutchCustomText}
                onCompareDutchStandardVsDialect={handleCompareDutchStandardVsDialect}
                onSelectAndPlay={handleSelectAndPlay}
                onPlayPacket={handlePlayPacket}
                onStart3StepCycle={handleStart3StepCycle}
                onToggleGender={handleToggleGender}
                onPlayAllFiltered={handlePlayAllFiltered}
                onStopPlayback={stopPlayback}
                onOpenGrammarForBlock={(id) => {
                  stopPlayback();
                  setSelectedBlockId(id);
                  setActiveTab('grammar_tutor');
                }}
                copiedAllBlocks={copiedAllBlocks}
                onCopyAll25Blocks={handleCopyAll25Blocks}
                copiedCompact28={copiedCompact28}
                onCopyCompact28Lines={handleCopyCompact28Lines}
              />
            </A35ErrorBoundary>
          )}

          {activeTab === 'review' && (
            <A35ErrorBoundary
              key="tab_review"
              sectionTitle="복습·기록·단어장 탭"
              onReset={stopPlayback}
            >
              <ReviewHistoryTab
                reviewHistory={reviewHistory}
                favoriteWords={favoriteWords}
                studyNotes={studyNotes}
                cachedKeyCount={cacheStats.count}
                onRestoreHistory={(entry, openGrammar) => {
                  stopPlayback();
                  const resolvedId = normalizeLegacyBlockId(entry.selectedBlockId);
                  setCurrentBundle(entry.bundle);
                  setInputText(entry.bundle.sourceInput);
                  setSelectedBlockId(resolvedId);
                  setActiveTab(openGrammar ? 'grammar_tutor' : 'tts_test');
                }}
                onReplayHistory={(entry) => {
                  const resolvedId = normalizeLegacyBlockId(entry.selectedBlockId);
                  setCurrentBundle(entry.bundle);
                  setInputText(entry.bundle.sourceInput);
                  setSelectedBlockId(resolvedId);
                  const rebuilt = buildAllPackets(
                    entry.bundle,
                    genders,
                    rateOffsetPercent,
                    spbClassicShchEnabled,
                    latinMode,
                    spbEraMode,
                    spbEkanyeEnabled,
                    spbCompilerOptions,
                    false,
                    dutchCoachState,
                  );
                  const pkt = rebuilt[resolvedId];
                  if (pkt) {
                    stopPlayback();
                    const seqId = playbackSeqRef.current;
                    void speakPacketInternal(pkt, seqId, false).finally(() => {
                      if (playbackSeqRef.current === seqId) {
                        setPlayingBlockId(null);
                        setActivePlayingLabel(null);
                      }
                    });
                  }
                }}
                onDeleteHistory={(id) =>
                  setReviewHistory((prev) => prev.filter((item) => item.id !== id))
                }
                onPlayFavorite={(fav) => {
                  const resolvedFavId =
                    fav.blockId === 'KO' || fav.blockId === 'ORIG'
                      ? fav.blockId
                      : normalizeLegacyBlockId(fav.blockId);
                  const favSpec =
                    resolvedFavId === 'KO' || resolvedFavId === 'ORIG'
                      ? null
                      : getBlockSpec(resolvedFavId);
                  handlePlayAuxiliaryText(
                    `즐겨찾기: ${fav.word}`,
                    fav.edgeTtsText,
                    fav.voice,
                    favSpec ? favSpec.fallbackLang : 'ko-KR',
                    fav.playbackRate,
                    Boolean(favSpec?.useSharpCrispEq),
                    favSpec?.id,
                  );
                }}
                onDeleteFavorite={(id) =>
                  setFavoriteWords((prev) => prev.filter((f) => f.id !== id))
                }
                onPlayStudyNote={(note) => {
                  const isOrig = note.blockId === 'ORIG' || note.blockId === 'KO';
                  const noteSpec = isOrig ? null : getBlockSpec(note.blockId);
                  handlePlayAuxiliaryText(
                    note.badgeLabel,
                    note.edgeTtsText || note.targetDisplayText,
                    note.voice,
                    noteSpec ? noteSpec.fallbackLang : 'ko-KR',
                    note.playbackRate,
                    Boolean(noteSpec?.useSharpCrispEq),
                    noteSpec?.id,
                  );
                }}
                onDeleteStudyNote={(id) =>
                  setStudyNotes((prev) => prev.filter((n) => n.id !== id))
                }
              />
            </A35ErrorBoundary>
          )}

          {activeTab === 'export' && (
            <A35ErrorBoundary
              key="tab_export"
              sectionTitle="Edge TTS·마스터 내보내기 탭"
              onReset={stopPlayback}
            >
              <EdgeExportTab
                workerUrl={workerUrl}
                genders={genders}
                packets={packets}
                spbEraMode={spbEraMode}
                spbClassicShchEnabled={spbClassicShchEnabled}
                spbEkanyeEnabled={spbEkanyeEnabled}
                latinMode={latinMode}
                interBlockSilenceMs={interBlockSilenceMs}
                echoSilenceMs={echoSilenceMs}
                cacheCount={cacheStats.count}
                cacheTotalBytes={cacheStats.totalBytes}
                isExporting={isExporting}
                exportProgressText={exportProgressText}
                onSaveWorkerUrl={(url) => {
                  const normalized = saveWorkerUrl(url);
                  setWorkerUrl(normalized);
                  setStatusNotice(`워커 주소 저장됨: ${normalized}`);
                }}
                onToggleGender={handleToggleGender}
                onToggleSpbEraMode={handleToggleSpbEraMode}
                onToggleSpbClassicShch={() => setSpbClassicShchEnabled((v) => !v)}
                onToggleSpbEkanye={handleToggleSpbEkanye}
                onToggleLatinMode={handleToggleLatinMode}
                onCycleEchoSilence={handleCycleEchoSilence}
                onPlayPacket={handlePlayPacket}
                onClearCache={handleClearCache}
                onExportMasterAudio={handleExportMasterAudio}
              />
            </A35ErrorBoundary>
          )}
        </main>
      </div>

      {/* Adaptive Bottom NavigationBar (< 680px) */}
      <nav className="mds-nav-bar" aria-label="하단 7개 메인 탭 내비게이션">
        {MDS_TABS.map((tab) => {
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              className={`mds-bar-item ${active ? 'active' : ''}`}
              style={active ? { backgroundColor: tab.activePastelHex } : undefined}
              onClick={() => handleChangeActiveTab(tab.id)}
            >
              <span className="mds-nav-icon" aria-hidden="true">
                {tab.icon}
              </span>
              <span className="mds-nav-short">{tab.shortLabelKo}</span>
            </button>
          );
        })}
      </nav>

      {bottomToast && (
        <div
          className="mds-bottom-toast"
          style={
            bottomToast.startsWith('✅') || bottomToast.startsWith('📋')
              ? { backgroundColor: '#C4FAF8' }
              : undefined
          }
          role="status"
          aria-live="polite"
        >
          <span>
            {bottomToast.startsWith('✅') || bottomToast.startsWith('📋')
              ? bottomToast
              : `⚠️ ${bottomToast}`}
          </span>
          <button
            type="button"
            className="mds-toast-close"
            onClick={() => setBottomToast(null)}
            aria-label="알림 토스트 닫기"
          >
            ✕
          </button>
        </div>
      )}

      <SpeedGapModal
        open={showSpeedGapModal}
        interBlockSilenceMs={interBlockSilenceMs}
        rateOffsetPercent={rateOffsetPercent}
        onChangeSilenceMs={setInterBlockSilenceMs}
        onChangeRateOffset={setRateOffsetPercent}
        onClose={() => setShowSpeedGapModal(false)}
      />
    </div>
  );
}
