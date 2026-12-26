// 금수봉황룡 · GPDMEDICINE V1.00 — ① 독서 탭 (200만자+ TXT 무오류 뷰어 + 큰 제목 전광판 + 행 범위 슬라이싱 + 50종 드롭다운 + 49블록 사투리 Edge TTS)

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  getBlockSpec,
  type ActiveReadingContext,
  type BlockId,
  type GenderSlot,
} from '../engine/mdsSpecs';
import {
  sanitizeCleanTtsText,
  unlockMobileAudioContext,
} from '../engine/edgeAudioService';
import type { LatinPronunciationMode } from '../engine/latinItalianP2gEngine';
import type { SpbEraMode } from '../engine/spbEkanyeP2gEngine';
import {
  SPB_ERA_META,
  type EkanyeBoostLevel,
  type SpbCompilerOptions,
  type SpbDialectEra,
} from '../engines/spb/spbStressDrivenP2gCompiler';
import { resolveB07EdgeVoice } from '../engines/spb/spbVoiceGenderResolver';
import {
  isDutchBlockId,
  type SharedDutchCoachState,
} from '../engines/dutch/dutchDialectCompiler';
import { DutchCompactCoachStrip } from '../components/DutchDialectCoachCard';
import {
  MAX_SAFE_DISPLAY_LINES,
  createSampleLiteraryTxtFile,
  indexLargeTxtFile,
  readLineRange,
  type HeadingEntry,
  type LargeTxtIndex,
  type ReadingLineItem,
} from '../engines/reading/largeTxtIndexer';
import {
  READING_37_DROPDOWN_OPTIONS,
  clearReadingTranslationCache,
  compileSingleTextWithBlockEngine,
  translateAndCompileReadingLines,
  type CompiledReadingLine,
  type ReadingTargetSlot,
} from '../engines/reading/readingLineTranslator';

import {
  FAST_READING_MAX_CHARS_PER_PART,
  splitReadingLinesInto5kParts,
  type FastMp3MergeProgress,
} from '../engines/reading/fastReadingMp3Engine';

export interface ReadingExportLinePayload {
  lineNo: number;
  text: string;
  voice: string;
  blockId?: string;
}

interface ReadingTabProps {
  genders: Record<string, GenderSlot>;
  rateOffsetPercent: number;
  spbEraMode: SpbEraMode;
  spbClassicShchEnabled: boolean;
  spbEkanyeEnabled: boolean;
  spbCompilerOptions: SpbCompilerOptions;
  dutchCoachState: SharedDutchCoachState;
  latinMode: LatinPronunciationMode;
  onToggleGender: (blockId: string) => void;
  onChangeSpbCompilerOptions: (next: SpbCompilerOptions) => void;
  onChangeDutchCoachState: (next: SharedDutchCoachState) => void;
  onToggleLatinMode: () => void;
  onSpeakReadingLines: (lines: CompiledReadingLine[], targetSlot: ReadingTargetSlot, onActiveLine: (lineNo: number | null) => void) => void;
  onStopPlayback: () => void;
  onBookmarkLine: (payload: {
    lineNo: number;
    fileName: string;
    targetSlot: ReadingTargetSlot;
    sourceText: string;
    compiled: CompiledReadingLine;
  }) => void;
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
  onExportReadingAudio: (
    title: string,
    lines: ReadingExportLinePayload[],
    format: 'mp3' | 'wav',
    options?: {
      signal?: AbortSignal;
      onProgress?: (progress: FastMp3MergeProgress) => void;
    },
  ) => Promise<void>;
  onReadingContextChange: (ctx: ActiveReadingContext | null) => void;
  onJumpToLinkedTab: (tab: 'vocab' | 'grammar_tutor' | 'daily_conv') => void;
  onNotify: (msg: string) => void;
}

const DEFAULT_WINDOW_SIZE = 30;

const B07_BOOST_CHIPS: Array<{ id: EkanyeBoostLevel; label: string; isIce?: boolean }> = [
  { id: 'standard', label: '표준' },
  { id: 'enhanced', label: '강화★' },
  { id: 'ultra_classic', label: '극강' },
  { id: 'aristocrat_soft_e', label: '귀족극강' },
  { id: 'living_spb_hyper_max', label: '🔥살아숨쉰1' },
  { id: 'spb_alive_2_ice', label: '❄️ 살아숨쉰2', isIce: true },
];

export function ReadingTab({
  genders,
  rateOffsetPercent,
  spbEraMode,
  spbClassicShchEnabled,
  spbEkanyeEnabled,
  spbCompilerOptions,
  dutchCoachState,
  latinMode,
  onToggleGender,
  onChangeSpbCompilerOptions,
  onChangeDutchCoachState,
  onToggleLatinMode,
  onSpeakReadingLines,
  onStopPlayback,
  onBookmarkLine,
  onSaveFavoriteWord,
  onExportReadingAudio,
  onReadingContextChange,
  onJumpToLinkedTab,
  onNotify,
}: ReadingTabProps) {
  const fileRef = useRef<Blob | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const indexAbortRef = useRef<AbortController | null>(null);
  const transAbortRef = useRef<AbortController | null>(null);
  const output2LineRefs = useRef<Map<number, HTMLDivElement>>(new Map());

  const [txtIndex, setTxtIndex] = useState<LargeTxtIndex | null>(null);
  const [isIndexing, setIsIndexing] = useState<boolean>(false);
  const [indexProgress, setIndexProgress] = useState<number>(0);

  const [fromLine, setFromLine] = useState<number>(1);
  const [toLine, setToLine] = useState<number>(DEFAULT_WINDOW_SIZE);
  const [fromDraft, setFromDraft] = useState<string>('1');
  const [toDraft, setToDraft] = useState<string>(String(DEFAULT_WINDOW_SIZE));
  const [windowSize, setWindowSize] = useState<number>(DEFAULT_WINDOW_SIZE);
  const [safetyClamped, setSafetyClamped] = useState<boolean>(false);

  const [sourceLines, setSourceLines] = useState<ReadingLineItem[]>([]);
  const [compiledLines, setCompiledLines] = useState<CompiledReadingLine[]>([]);
  const [isTranslatingRange, setIsTranslatingRange] = useState<boolean>(false);
  const [transProgress, setTransProgress] = useState<{ done: number; total: number }>({
    done: 0,
    total: 0,
  });

  const [targetSlot, setTargetSlot] = useState<ReadingTargetSlot>('B07');
  const [origGender, setOrigGender] = useState<GenderSlot>('primary');
  const [dropdownOpen, setDropdownOpen] = useState<boolean>(false);
  const [dropdownQuery, setDropdownQuery] = useState<string>('');

  const [selectedLineNo, setSelectedLineNo] = useState<number | null>(null);
  const [speakingLineNo, setSpeakingLineNo] = useState<number | null>(null);
  const [marqueeMode, setMarqueeMode] = useState<'chips' | 'ticker'>('chips');
  const [isMerging, setIsMerging] = useState<boolean>(false);
  const [mergeProgress, setMergeProgress] = useState<FastMp3MergeProgress | null>(null);
  const [selectedMergePartIndex, setSelectedMergePartIndex] = useState<number>(0);
  const mergeAbortRef = useRef<AbortController | null>(null);
  const tapLockRef = useRef<number>(0);

  const runtimeOptions = useMemo(
    () => ({
      genders,
      origGender,
      rateOffsetPercent,
      spbEraMode,
      spbClassicShchEnabled,
      spbEkanyeEnabled,
      spbCompilerOptions,
      dutchCoachState,
      latinMode,
    }),
    [
      genders,
      origGender,
      rateOffsetPercent,
      spbEraMode,
      spbClassicShchEnabled,
      spbEkanyeEnabled,
      spbCompilerOptions,
      dutchCoachState,
      latinMode,
    ],
  );

  const activeDropdownOption = useMemo(
    () =>
      READING_37_DROPDOWN_OPTIONS.find((opt) => opt.slotKey === targetSlot) ??
      READING_37_DROPDOWN_OPTIONS[0],
    [targetSlot],
  );

  const activeGenderBadge = useMemo(() => {
    if (targetSlot === 'ORIG') {
      return origGender === 'secondary' ? '♂ 2순위' : '♀ 1순위';
    }
    if (targetSlot === 'B07') {
      return resolveB07EdgeVoice(genders.B07 === 'secondary' ? 'male' : 'female').badgeLabel;
    }
    const spec = getBlockSpec(targetSlot);
    if (spec.genderLocked === 'female') {
      return '♀ 고정 (Everita)';
    }
    const slot = genders[targetSlot] ?? 'primary';
    return slot === 'secondary' ? `${spec.secondarySymbol} 2순위` : `${spec.primarySymbol} 1순위`;
  }, [genders, origGender, targetSlot]);

  const loadSliceAndTranslate = useCallback(
    async (
      blob: Blob,
      idx: LargeTxtIndex,
      reqFrom: number,
      reqTo: number,
      slot: ReadingTargetSlot,
    ) => {
      transAbortRef.current?.abort();
      const ctrl = new AbortController();
      transAbortRef.current = ctrl;

      const sliced = await readLineRange(blob, idx, reqFrom, reqTo);
      if (ctrl.signal.aborted) return;

      setFromLine(sliced.startLine);
      setToLine(sliced.endLine);
      setFromDraft(String(sliced.startLine));
      setToDraft(String(sliced.endLine));
      setSafetyClamped(sliced.wasClampedForSafety);
      setSourceLines(sliced.lines);
      setSelectedLineNo(sliced.lines[0]?.lineNo ?? null);

      setIsTranslatingRange(true);
      setTransProgress({ done: 0, total: sliced.lines.length });

      let progressRafId: number | null = null;
      try {
        const compiled = await translateAndCompileReadingLines({
          lines: sliced.lines,
          targetSlot: slot,
          runtime: runtimeOptions,
          signal: ctrl.signal,
          onProgress: (done, total, partial) => {
            if (ctrl.signal.aborted) return;
            if (progressRafId !== null) {
              window.cancelAnimationFrame(progressRafId);
            }
            progressRafId = window.requestAnimationFrame(() => {
              progressRafId = null;
              if (ctrl.signal.aborted) return;
              setTransProgress({ done, total });
              setCompiledLines(partial);
            });
          },
        });
        if (progressRafId !== null) {
          window.cancelAnimationFrame(progressRafId);
          progressRafId = null;
        }
        if (!ctrl.signal.aborted) {
          setCompiledLines(compiled);
        }
      } finally {
        if (progressRafId !== null) {
          window.cancelAnimationFrame(progressRafId);
        }
        if (!ctrl.signal.aborted) {
          setIsTranslatingRange(false);
        }
      }
    },
    [runtimeOptions],
  );

  // 대상 언어 / B07 옵션 / 성별 / 라틴어 모드 변경 시 현재 슬라이스를 재번역/재컴파일
  useEffect(() => {
    const blob = fileRef.current;
    if (!blob || !txtIndex || sourceLines.length === 0) return;

    // 이미 같은 대상 언어로 번역된 문장이 있으면 P2G/화자 옵션만 즉시 재컴파일할 수 있으나
    // targetSlot 변경을 포함해 안전하게 캐시 히트(0ms) + 재컴파일 수행
    void loadSliceAndTranslate(blob, txtIndex, fromLine, toLine, targetSlot);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    targetSlot,
    genders,
    origGender,
    rateOffsetPercent,
    spbEraMode,
    spbClassicShchEnabled,
    spbEkanyeEnabled,
    spbCompilerOptions,
    dutchCoachState,
    latinMode,
  ]);

  // 언마운트 시 진행 중인 인덱싱/번역/MP3 병합 정리
  useEffect(() => {
    return () => {
      indexAbortRef.current?.abort();
      transAbortRef.current?.abort();
      mergeAbortRef.current?.abort();
    };
  }, []);

  // 낭독 중인 행 자동 스크롤 (requestAnimationFrame 스로틀링으로 메인 스레드 과부하 방지)
  useEffect(() => {
    if (speakingLineNo === null) return;
    const rafId = window.requestAnimationFrame(() => {
      const el = output2LineRefs.current.get(speakingLineNo);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }
    });
    return () => window.cancelAnimationFrame(rafId);
  }, [speakingLineNo]);

  // 전역 activeReadingContext 실시간 동기화 (독서 ↔ 단어 / 문법교육 / 생활회화 4대 탭 완벽 연동)
  useEffect(() => {
    if (!txtIndex || sourceLines.length === 0) {
      onReadingContextChange(null);
      return;
    }
    const nonEmptyIdx = sourceLines.findIndex((l) => l.text.trim().length > 0);
    const chosenIdx =
      selectedLineNo !== null
        ? sourceLines.findIndex((l) => l.lineNo === selectedLineNo)
        : nonEmptyIdx >= 0
          ? nonEmptyIdx
          : 0;
    const safeIdx = chosenIdx >= 0 ? chosenIdx : 0;
    const srcItem = sourceLines[safeIdx];
    const compItem = compiledLines[safeIdx] ?? compiledLines.find((c) => c.lineNo === srcItem?.lineNo);
    if (!srcItem) return;

    const effectiveBlockId: BlockId = targetSlot === 'ORIG' ? 'B07' : targetSlot;
    const opt = activeDropdownOption;

    const rawTranslated = compItem?.displayText ?? srcItem.text;
    const cleanTranslated =
      rawTranslated && rawTranslated !== '… 번역 중' ? rawTranslated : srcItem.text;

    onReadingContextChange({
      currentDocumentTitle: txtIndex.fileName,
      rawLines: sourceLines,
      selectedLineIndex: safeIdx,
      selectedLineNo: srcItem.lineNo,
      selectedLineText: srcItem.text,
      translatedLineText: cleanTranslated,
      edgeTtsInputText: compItem?.edgeTtsInputText || cleanTranslated,
      voice: compItem?.voice || getBlockSpec(effectiveBlockId).primaryVoice,
      fallbackLang: compItem?.fallbackLang || getBlockSpec(effectiveBlockId).fallbackLang,
      playbackRate: compItem?.playbackRate ?? getBlockSpec(effectiveBlockId).defaultRate,
      useSharpCrispEq: Boolean(compItem?.useSharpCrispEq),
      isRtl: Boolean(compItem?.isRtl),
      activeTargetSlot: targetSlot,
      activeDialectProfile: {
        blockId: effectiveBlockId,
        slotCode: opt.slotCode,
        labelKo: opt.labelKo,
        subtitle: opt.subtitle,
        pastelHex: opt.pastelHex,
      },
      updatedAtMs: Date.now(),
    });
  }, [
    activeDropdownOption,
    compiledLines,
    onReadingContextChange,
    selectedLineNo,
    sourceLines,
    targetSlot,
    txtIndex,
  ]);

  const handleOpenBlob = useCallback(
    async (blob: Blob, fileName: string) => {
      onStopPlayback();
      indexAbortRef.current?.abort();
      transAbortRef.current?.abort();

      const ctrl = new AbortController();
      indexAbortRef.current = ctrl;
      fileRef.current = blob;
      setIsIndexing(true);
      setIndexProgress(0);
      setSpeakingLineNo(null);

      try {
        const idx = await indexLargeTxtFile(blob, fileName, {
          signal: ctrl.signal,
          onProgress: (pct) => setIndexProgress(pct),
        });
        if (ctrl.signal.aborted) return;

        setTxtIndex(idx);
        setIsIndexing(false);
        setIndexProgress(100);
        const initEnd = Math.min(idx.totalLines || 1, windowSize);
        onNotify(
          `📚 "${fileName}" 인덱싱 완료 — ${idx.totalLines.toLocaleString()}행 · ${idx.totalChars.toLocaleString()}자 (${idx.encoding.toUpperCase()})`,
        );
        await loadSliceAndTranslate(blob, idx, 1, initEnd, targetSlot);
      } catch (err) {
        if (err instanceof DOMException && err.name === 'AbortError') return;
        setIsIndexing(false);
        onNotify(`⚠️ 파일 로드 오류: ${err instanceof Error ? err.message : String(err)}`);
      }
    },
    [loadSliceAndTranslate, onNotify, onStopPlayback, targetSlot, windowSize],
  );

  const handleFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    void handleOpenBlob(file, file.name);
    e.target.value = '';
  };

  const handleLoadSampleBook = () => {
    const { blob, fileName } = createSampleLiteraryTxtFile();
    void handleOpenBlob(blob, fileName);
  };

  /**
   * 🗑️ 지우기 버튼 (Clear All):
   * - File 참조, lineByteOffsets, 제목 전광판, 출력창 1/2, 행별 번역 캐시 완전 해제
   * - 시작/끝 행 기본값(1~30) 복귀 + 진행 중 TTS & 번역 AbortController 즉시 중단
   */
  const handleClearAll = () => {
    onStopPlayback();
    indexAbortRef.current?.abort();
    transAbortRef.current?.abort();
    mergeAbortRef.current?.abort();
    mergeAbortRef.current = null;
    setIsMerging(false);
    setMergeProgress(null);
    setSelectedMergePartIndex(0);
    fileRef.current = null;
    clearReadingTranslationCache();
    setTxtIndex(null);
    setIsIndexing(false);
    setIndexProgress(0);
    setFromLine(1);
    setToLine(DEFAULT_WINDOW_SIZE);
    setFromDraft('1');
    setToDraft(String(DEFAULT_WINDOW_SIZE));
    setWindowSize(DEFAULT_WINDOW_SIZE);
    setSafetyClamped(false);
    setSourceLines([]);
    setCompiledLines([]);
    setIsTranslatingRange(false);
    setTransProgress({ done: 0, total: 0 });
    setSelectedLineNo(null);
    setSpeakingLineNo(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
    onReadingContextChange(null);
    onNotify('🗑️ 독서 뷰어 · 인덱스 · 출력창 · 번역 캐시를 모두 초기화했습니다.');
  };

  const handleApplyRange = () => {
    const blob = fileRef.current;
    if (!blob || !txtIndex) return;
    const parsedFrom = Math.max(1, Math.min(txtIndex.totalLines, Number.parseInt(fromDraft, 10) || 1));
    let parsedTo = Math.max(
      parsedFrom,
      Math.min(txtIndex.totalLines, Number.parseInt(toDraft, 10) || parsedFrom + windowSize - 1),
    );
    if (parsedTo < parsedFrom) parsedTo = parsedFrom;
    const nextSize = Math.max(1, Math.min(MAX_SAFE_DISPLAY_LINES, parsedTo - parsedFrom + 1));
    setWindowSize(nextSize);
    onStopPlayback();
    setSpeakingLineNo(null);
    void loadSliceAndTranslate(blob, txtIndex, parsedFrom, parsedTo, targetSlot);
  };

  const handleShiftRange = (direction: -1 | 1) => {
    const blob = fileRef.current;
    if (!blob || !txtIndex) return;
    const span = Math.max(1, toLine - fromLine + 1);
    const nextFrom =
      direction > 0
        ? Math.min(txtIndex.totalLines, toLine + 1)
        : Math.max(1, fromLine - span);
    const nextTo = Math.min(txtIndex.totalLines, nextFrom + span - 1);
    onStopPlayback();
    setSpeakingLineNo(null);
    void loadSliceAndTranslate(blob, txtIndex, nextFrom, nextTo, targetSlot);
  };

  const handleJumpToHeading = (heading: HeadingEntry) => {
    const blob = fileRef.current;
    if (!blob || !txtIndex) return;
    const nextFrom = heading.lineNo;
    const nextTo = Math.min(txtIndex.totalLines, nextFrom + windowSize - 1);
    onStopPlayback();
    setSpeakingLineNo(null);
    void loadSliceAndTranslate(blob, txtIndex, nextFrom, nextTo, targetSlot);
    onNotify(`📌 [${heading.lineNo}행] ${heading.title} 구간으로 이동`);
  };

  const activeHeadingLineNo = useMemo(() => {
    if (!txtIndex || txtIndex.headings.length === 0) return null;
    let matched: number | null = null;
    for (const h of txtIndex.headings) {
      if (h.lineNo <= toLine) {
        matched = h.lineNo;
      } else {
        break;
      }
    }
    return matched;
  }, [toLine, txtIndex]);

  const handleToggleTargetGender = () => {
    if (targetSlot === 'ORIG') {
      onStopPlayback();
      setOrigGender((prev) => (prev === 'primary' ? 'secondary' : 'primary'));
      return;
    }
    const spec = getBlockSpec(targetSlot);
    if (spec.genderLocked === 'female') {
      onNotify('🇱🇻 N48 라트비아어는 여성 전담 화자(lv-LV-EveritaNeural ♀)로 고정되어 있습니다.');
      return;
    }
    onStopPlayback();
    onToggleGender(targetSlot);
  };

  const isTapLocked = (): boolean => {
    const now = Date.now();
    if (now - tapLockRef.current < 280) return true;
    tapLockRef.current = now;
    return false;
  };

  const handleSpeakRangeAll = () => {
    if (isTapLocked()) return;
    unlockMobileAudioContext();

    // 빈 줄만 자동 스킵하고 글자가 있는 행을 원래 행 번호 순서대로 고정 playlist 생성
    const playableAll = compiledLines.filter(
      (l) => sanitizeCleanTtsText(l.edgeTtsInputText || l.displayText).length > 0,
    );
    if (playableAll.length === 0) {
      onNotify('⚠️ 낭독할 텍스트가 없습니다.');
      return;
    }

    // 선택된 행이 있으면 해당 행(없거나 비어있으면 그 다음 첫 비어있지 않은 행)부터 구간 끝까지 순차 낭독
    let startIdx = 0;
    if (selectedLineNo !== null) {
      const foundIdx = playableAll.findIndex((l) => l.lineNo >= selectedLineNo);
      if (foundIdx >= 0) {
        startIdx = foundIdx;
      }
    }

    const orderedPlaylist = playableAll.slice(startIdx).map((line) =>
      targetSlot === 'ORIG' || targetSlot === 'N38' || targetSlot === 'N39'
        ? line
        : {
            ...line,
            ...compileSingleTextWithBlockEngine(
              targetSlot,
              line.displayText,
              runtimeOptions,
            ),
          },
    );

    onSpeakReadingLines(orderedPlaylist, targetSlot, (activeLineNo) => {
      setSpeakingLineNo(activeLineNo);
      if (activeLineNo !== null) {
        setSelectedLineNo(activeLineNo);
      }
    });
  };

  const handleSpeakSingleLine = (line: CompiledReadingLine) => {
    setSelectedLineNo(line.lineNo);
    if (isTapLocked()) return;
    unlockMobileAudioContext();
    if (!line.edgeTtsInputText.trim()) return;
    // B07이나 기타 사투리 변경사항 즉시 반영 보장 (N38/N39는 이미 최신 dutchCoachState로 컴파일되어 이중 치환 방지)
    const fresh =
      targetSlot === 'ORIG' || targetSlot === 'N38' || targetSlot === 'N39'
        ? line
        : {
            ...line,
            ...compileSingleTextWithBlockEngine(
              targetSlot,
              line.displayText,
              runtimeOptions,
            ),
          };
    onSpeakReadingLines([fresh], targetSlot, setSpeakingLineNo);
  };

  // 현재 표시 구간을 최대 5,000자 단위 파트로 자동 분할 (무한 대기·메모리 초과 방지)
  const mergeParts = useMemo(() => {
    const playable = compiledLines
      .filter((l) => l.edgeTtsInputText.trim().length > 0)
      .map((l) => ({
        lineNo: l.lineNo,
        text: l.edgeTtsInputText,
        voice: l.voice,
        blockId: targetSlot === 'ORIG' ? undefined : targetSlot,
      }));
    return splitReadingLinesInto5kParts(playable, FAST_READING_MAX_CHARS_PER_PART);
  }, [compiledLines, targetSlot]);

  useEffect(() => {
    if (selectedMergePartIndex >= mergeParts.length) {
      setSelectedMergePartIndex(0);
    }
  }, [mergeParts.length, selectedMergePartIndex]);

  const handleCancelMerge = () => {
    if (mergeAbortRef.current) {
      mergeAbortRef.current.abort();
      mergeAbortRef.current = null;
    }
    setIsMerging(false);
    setMergeProgress(null);
  };

  const handleExportCurrentRangeAudio = async () => {
    if (isMerging || isTapLocked()) return;
    unlockMobileAudioContext();
    if (mergeParts.length === 0 || !txtIndex) {
      onNotify('⚠️ 내보낼 낭독 구간이 없습니다.');
      return;
    }

    const activePart = mergeParts[selectedMergePartIndex] ?? mergeParts[0];
    const partSuffix =
      activePart.totalParts > 1 ? `_P${activePart.partIndex}of${activePart.totalParts}` : '';

    const abortCtrl = new AbortController();
    mergeAbortRef.current = abortCtrl;
    setIsMerging(true);
    setMergeProgress({ done: 0, total: 1, percent: 0, succeeded: 0, failed: 0 });

    try {
      await onExportReadingAudio(
        `GPDMEDICINE_${txtIndex.fileName.replace(/\.txt$/i, '')}_L${activePart.fromLineNo}-${activePart.toLineNo}${partSuffix}_${activeDropdownOption.slotCode}`,
        activePart.lines,
        'mp3',
        {
          signal: abortCtrl.signal,
          onProgress: (p) => {
            if (!abortCtrl.signal.aborted) {
              setMergeProgress(p);
            }
          },
        },
      );
    } finally {
      if (mergeAbortRef.current === abortCtrl) {
        mergeAbortRef.current = null;
      }
      setIsMerging(false);
      setMergeProgress(null);
    }
  };

  const filteredDropdownGroups = useMemo(() => {
    const q = dropdownQuery.trim().toLowerCase();
    const match = (opt: (typeof READING_37_DROPDOWN_OPTIONS)[number]) => {
      if (!q) return true;
      return (
        opt.slotCode.toLowerCase().includes(q) ||
        opt.labelKo.toLowerCase().includes(q) ||
        opt.subtitle.toLowerCase().includes(q) ||
        opt.slotKey.toLowerCase().includes(q)
      );
    };
    return {
      original: READING_37_DROPDOWN_OPTIONS.filter((o) => o.group === 'original' && match(o)),
      standard: READING_37_DROPDOWN_OPTIONS.filter((o) => o.group === 'standard' && match(o)),
      dialect: READING_37_DROPDOWN_OPTIONS.filter((o) => o.group === 'dialect_regional' && match(o)),
      classical: READING_37_DROPDOWN_OPTIONS.filter((o) => o.group === 'classical_p2g' && match(o)),
    };
  }, [dropdownQuery]);

  const selectedCompiledLine = useMemo(
    () => compiledLines.find((l) => l.lineNo === selectedLineNo) ?? null,
    [compiledLines, selectedLineNo],
  );

  return (
    <div className="mds-tab-stack">
      {/* 1) 초장문 TXT 파일 로더 & 지우기(Clear All) & 행 범위 컨트롤 */}
      <section className="mds-panel" style={{ ['--card-pastel' as string]: '#FFE4C4' }}>
        <div className="mds-row-between mds-wrap-gap">
          <div>
            <h2 className="mds-section-title">📚 200만 자+ 초장문 TXT 독서 · 50종(49블록) 사투리 낭독실</h2>
            <p className="mds-helper-text">
              256KB 바이트 오프셋 스트리밍 인덱서로 200만~1,000만 자 TXT도 OOM·프리징 없이 0.3초 슬라이스 로드합니다.
            </p>
          </div>
          <div className="mds-action-row">
            <input
              ref={fileInputRef}
              type="file"
              accept=".txt,.md,.text,text/plain"
              onChange={handleFileInputChange}
              style={{ display: 'none' }}
            />
            <button
              type="button"
              className="mds-pastel-btn"
              style={{ backgroundColor: '#C7F2E3' }}
              onClick={() => fileInputRef.current?.click()}
              disabled={isIndexing}
            >
              📂 TXT 파일 열기
            </button>
            <button
              type="button"
              className="mds-pastel-btn"
              style={{ backgroundColor: '#FFF0C2' }}
              onClick={handleLoadSampleBook}
              disabled={isIndexing}
            >
              📖 샘플 도서 체험
            </button>
            <button
              type="button"
              className="mds-pastel-btn"
              style={{ backgroundColor: '#FFCBC1' }}
              onClick={handleClearAll}
            >
              🗑️ 지우기
            </button>
          </div>
        </div>

        {isIndexing && (
          <div className="mds-reading-progress-box">
            <div className="mds-row-between">
              <span className="mds-helper-text">⚡ 256KB 스트리밍 바이트 오프셋 인덱싱 중...</span>
              <strong style={{ fontSize: 12 }}>{indexProgress}%</strong>
            </div>
            <div className="mds-progress-track">
              <div className="mds-progress-fill" style={{ width: `${indexProgress}%` }} />
            </div>
          </div>
        )}

        {txtIndex && (
          <div className="mds-reading-range-bar">
            <div className="mds-row-between mds-wrap-gap">
              <div className="mds-chip-row">
                <span className="mds-pastel-badge" style={{ backgroundColor: '#DFD3FF' }}>
                  📄 {txtIndex.fileName}
                </span>
                <span className="mds-pastel-badge" style={{ backgroundColor: '#D6E6F2' }}>
                  {txtIndex.encoding.toUpperCase()} · {(txtIndex.fileSize / 1024).toFixed(1)}KB
                </span>
                <span className="mds-pastel-badge" style={{ backgroundColor: '#C7F2E3' }}>
                  총 {txtIndex.totalLines.toLocaleString()}행 · {txtIndex.totalChars.toLocaleString()}자 중 {fromLine}~{toLine}행 표시
                </span>
              </div>
              {safetyClamped && (
                <span className="mds-pastel-badge" style={{ backgroundColor: '#FFCBC1' }}>
                  ⚠️ 안전 상한 {MAX_SAFE_DISPLAY_LINES}행으로 자동 클램핑됨
                </span>
              )}
            </div>

            <div className="mds-reading-range-controls">
              <label className="mds-range-input-group">
                <span>시작 행</span>
                <input
                  type="number"
                  min={1}
                  max={Math.max(1, txtIndex.totalLines)}
                  className="mds-range-num"
                  value={fromDraft}
                  onChange={(e) => setFromDraft(e.target.value)}
                />
              </label>
              <span className="mds-range-tilde">~</span>
              <label className="mds-range-input-group">
                <span>끝 행</span>
                <input
                  type="number"
                  min={1}
                  max={Math.max(1, txtIndex.totalLines)}
                  className="mds-range-num"
                  value={toDraft}
                  onChange={(e) => setToDraft(e.target.value)}
                />
              </label>
              <button
                type="button"
                className="mds-mini-btn"
                style={{ backgroundColor: '#FFE4C4' }}
                onClick={handleApplyRange}
              >
                적용
              </button>
              <button
                type="button"
                className="mds-mini-btn"
                style={{ backgroundColor: '#D6E6F2' }}
                onClick={() => handleShiftRange(-1)}
                disabled={fromLine <= 1}
              >
                ◀ 이전 구간
              </button>
              <button
                type="button"
                className="mds-mini-btn"
                style={{ backgroundColor: '#D6E6F2' }}
                onClick={() => handleShiftRange(1)}
                disabled={toLine >= txtIndex.totalLines}
              >
                다음 구간 ▶
              </button>
              <div className="mds-chip-row">
                {[15, 30, 50, 100].map((sz) => (
                  <button
                    key={sz}
                    type="button"
                    className={`mds-filter-chip ${windowSize === sz ? 'active' : ''}`}
                    style={windowSize === sz ? { backgroundColor: '#FFF0C2' } : undefined}
                    onClick={() => {
                      setWindowSize(sz);
                      const nextTo = Math.min(txtIndex.totalLines, fromLine + sz - 1);
                      setToDraft(String(nextTo));
                      if (fileRef.current) {
                        void loadSliceAndTranslate(fileRef.current, txtIndex, fromLine, nextTo, targetSlot);
                      }
                    }}
                  >
                    {sz}행
                  </button>
                ))}
              </div>
            </div>

            {selectedCompiledLine && (
              <div className="mds-reading-sync-strip">
                <div className="mds-reading-sync-meta">
                  <span className="mds-pastel-badge" style={{ backgroundColor: '#C7F2E3' }}>
                    🔗 4대 탭 실시간 연동 중 · L.{selectedCompiledLine.lineNo}
                  </span>
                  <span className="mds-helper-text">
                    [{activeDropdownOption.slotCode}] {activeDropdownOption.labelKo} — 선택 줄이 단어·문법·회화 탭에 즉시 반영됩니다.
                  </span>
                </div>
                <div className="mds-chip-row">
                  <button
                    type="button"
                    className="mds-mini-btn"
                    style={{ backgroundColor: '#FFF3B0' }}
                    onClick={() => onJumpToLinkedTab('vocab')}
                  >
                    📖 단어 분석 →
                  </button>
                  <button
                    type="button"
                    className="mds-mini-btn"
                    style={{ backgroundColor: '#F9D5E5' }}
                    onClick={() => onJumpToLinkedTab('grammar_tutor')}
                  >
                    🎓 문법 과외 →
                  </button>
                  <button
                    type="button"
                    className="mds-mini-btn"
                    style={{ backgroundColor: '#C1F0F6' }}
                    onClick={() => onJumpToLinkedTab('daily_conv')}
                  >
                    💬 생활회화 →
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </section>

      {/* 2) 제1출력창 상단 — 큰 제목 전광판 (Chapter / Heading Marquee Board) */}
      <section className="mds-panel mds-marquee-panel" style={{ ['--card-pastel' as string]: '#FFF3B0' }}>
        <div className="mds-row-between mds-wrap-gap">
          <div className="mds-chip-row">
            <h3 className="mds-section-title">📢 큰 제목 전광판</h3>
            <span className="mds-pastel-badge" style={{ backgroundColor: '#FFF0C2' }}>
              감지된 장·제목 {txtIndex?.headings.length ?? 0}개
            </span>
          </div>
          <div className="mds-chip-row">
            <button
              type="button"
              className={`mds-filter-chip ${marqueeMode === 'chips' ? 'active' : ''}`}
              style={marqueeMode === 'chips' ? { backgroundColor: '#FFE4C4' } : undefined}
              onClick={() => setMarqueeMode('chips')}
            >
              📌 칩 목록
            </button>
            <button
              type="button"
              className={`mds-filter-chip ${marqueeMode === 'ticker' ? 'active' : ''}`}
              style={marqueeMode === 'ticker' ? { backgroundColor: '#FFE4C4' } : undefined}
              onClick={() => setMarqueeMode('ticker')}
            >
              🎞️ 전광판 티커
            </button>
          </div>
        </div>

        {!txtIndex || txtIndex.headings.length === 0 ? (
          <p className="mds-helper-text">
            TXT 파일을 열면 장·절·마크다운·독립 제목을 자동 추출해 `[행 번호] 큰 제목` 전광판으로 표시합니다. 클릭하면 해당 행으로 즉시 이동합니다.
          </p>
        ) : marqueeMode === 'ticker' ? (
          <div className="mds-heading-ticker-viewport">
            <div className="mds-heading-ticker-track">
              {txtIndex.headings.slice(0, 60).map((h) => {
                const isActive = h.lineNo === activeHeadingLineNo;
                return (
                  <button
                    key={`t_${h.lineNo}`}
                    type="button"
                    className={`mds-heading-chip ${isActive ? 'active' : ''}`}
                    onClick={() => handleJumpToHeading(h)}
                  >
                    <strong>[{h.lineNo.toLocaleString()}행]</strong> {h.title}
                  </button>
                );
              })}
            </div>
          </div>
        ) : (
          <div className="mds-heading-strip">
            {txtIndex.headings.map((h) => {
              const isActive = h.lineNo === activeHeadingLineNo;
              return (
                <button
                  key={`c_${h.lineNo}`}
                  type="button"
                  className={`mds-heading-chip ${isActive ? 'active' : ''}`}
                  onClick={() => handleJumpToHeading(h)}
                >
                  <strong>[{h.lineNo.toLocaleString()}행]</strong> {h.title}
                </button>
              );
            })}
          </div>
        )}
      </section>

      {/* 3) 제1출력창 (TXT 원문) & 제2출력창 (37종 드롭다운 번역 + 사투리 Edge TTS) */}
      <div className="mds-reading-dual-grid">
        {/* 제1출력창: 원문 지정 행 출력 */}
        <section className="mds-panel mds-reading-pane" style={{ ['--card-pastel' as string]: '#D6E6F2' }}>
          <div className="mds-row-between mds-wrap-gap">
            <div>
              <h3 className="mds-section-title">📄 제1출력창 · TXT 원문</h3>
              <p className="mds-helper-text">
                행을 탭하면 제2출력창의 동일 행 번호와 동기 하이라이트됩니다.
              </p>
            </div>
            {txtIndex && (
              <span className="mds-pastel-badge" style={{ backgroundColor: '#D6E6F2' }}>
                L.{fromLine} ~ L.{toLine}
              </span>
            )}
          </div>

          {sourceLines.length === 0 ? (
            <div className="mds-reading-empty">
              <p>상단의 <strong>[📂 TXT 파일 열기]</strong> 또는 <strong>[📖 샘플 도서 체험]</strong>을 눌러 독서를 시작하세요.</p>
              <p className="mds-helper-text">UTF-8 · UTF-16 · EUC-KR 자동 감지 · 200만 자 이상 무오류 슬라이싱</p>
            </div>
          ) : (
            <div className="mds-reading-lines-box">
              {sourceLines.map((line) => {
                const isSelected = selectedLineNo === line.lineNo;
                const isSpeaking = speakingLineNo === line.lineNo;
                return (
                  <div
                    key={`src_${line.lineNo}`}
                    className={`mds-reading-line-row ${isSelected ? 'selected' : ''} ${isSpeaking ? 'speaking' : ''}`}
                    onClick={() => setSelectedLineNo(line.lineNo)}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        setSelectedLineNo(line.lineNo);
                      }
                    }}
                  >
                    <span className="mds-line-no-badge">
                      L.{String(line.lineNo).padStart(4, '0')}
                    </span>
                    <span className="mds-line-text">{line.text || '\u00A0'}</span>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* 제2출력창: 50종 드롭다운 번역 + 49블록 사투리 Edge TTS */}
        <section
          className="mds-panel mds-reading-pane"
          style={{ ['--card-pastel' as string]: activeDropdownOption.pastelHex }}
        >
          <div className="mds-row-between mds-wrap-gap">
            <div>
              <h3 className="mds-section-title">🌍 제2출력창 · 50종(49블록) 번역 &amp; 사투리 Edge TTS</h3>
              <p className="mds-helper-text">
                원본언어(00) + 49블록(G01~G36 · N37~N49) 사투리·고전 P2G 전수 계승 · 시스템 TTS 폴백 0%
              </p>
            </div>
            {isTranslatingRange && (
              <span className="mds-pastel-badge" style={{ backgroundColor: '#FFF0C2' }}>
                ⚡ 번역 {transProgress.done}/{transProgress.total}행
              </span>
            )}
          </div>

          {/* 50버튼 드롭다운 화살표(▼) 선택창 */}
          <div className="mds-dropdown37-wrap">
            <button
              type="button"
              className="mds-dropdown37-trigger"
              style={{ backgroundColor: activeDropdownOption.pastelHex }}
              onClick={() => setDropdownOpen((v) => !v)}
              aria-expanded={dropdownOpen}
            >
              <span className="mds-dropdown37-label">
                <strong>[{activeDropdownOption.slotCode}]</strong> {activeDropdownOption.labelKo}
                <span className="mds-dropdown37-voice-pill">{activeGenderBadge}</span>
              </span>
              <span className="mds-dropdown37-arrow">{dropdownOpen ? '▲' : '▼'}</span>
            </button>

            {dropdownOpen && (
              <div className="mds-dropdown37-panel">
                <input
                  type="search"
                  className="mds-text-input"
                  placeholder="50개 언어·사투리 빠른 검색 (예: 상트, G09, N48, 라트비아, N49, 리투아니아, 그리스, 히브리, 포모르)..."
                  value={dropdownQuery}
                  onChange={(e) => setDropdownQuery(e.target.value)}
                />

                <div className="mds-dropdown37-scroll">
                  {filteredDropdownGroups.original.length > 0 && (
                    <div className="mds-dropdown37-group">
                      <div className="mds-dropdown37-group-title">원본 1</div>
                      <div className="mds-dropdown37-grid">
                        {filteredDropdownGroups.original.map((opt) => (
                          <button
                            key={opt.slotKey}
                            type="button"
                            className={`mds-dropdown37-item ${targetSlot === opt.slotKey ? 'active' : ''}`}
                            style={{ ['--item-pastel' as string]: opt.pastelHex }}
                            onClick={() => {
                              onStopPlayback();
                              setTargetSlot(opt.slotKey);
                              setDropdownOpen(false);
                            }}
                          >
                            <strong>[{opt.slotCode}] {opt.labelKo}</strong>
                            <span>{opt.subtitle}</span>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {filteredDropdownGroups.standard.length > 0 && (
                    <div className="mds-dropdown37-group">
                      <div className="mds-dropdown37-group-title">표준 {filteredDropdownGroups.standard.length}</div>
                      <div className="mds-dropdown37-grid">
                        {filteredDropdownGroups.standard.map((opt) => (
                          <button
                            key={opt.slotKey}
                            type="button"
                            className={`mds-dropdown37-item ${targetSlot === opt.slotKey ? 'active' : ''}`}
                            style={{ ['--item-pastel' as string]: opt.pastelHex }}
                            onClick={() => {
                              onStopPlayback();
                              setTargetSlot(opt.slotKey);
                              setDropdownOpen(false);
                            }}
                          >
                            <strong>[{opt.slotCode}] {opt.labelKo}</strong>
                            <span>{opt.subtitle}</span>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {filteredDropdownGroups.dialect.length > 0 && (
                    <div className="mds-dropdown37-group">
                      <div className="mds-dropdown37-group-title">사투리·지역 {filteredDropdownGroups.dialect.length}</div>
                      <div className="mds-dropdown37-grid">
                        {filteredDropdownGroups.dialect.map((opt) => (
                          <button
                            key={opt.slotKey}
                            type="button"
                            className={`mds-dropdown37-item ${targetSlot === opt.slotKey ? 'active' : ''}`}
                            style={{ ['--item-pastel' as string]: opt.pastelHex }}
                            onClick={() => {
                              onStopPlayback();
                              setTargetSlot(opt.slotKey);
                              setDropdownOpen(false);
                            }}
                          >
                            <strong>[{opt.slotCode}] {opt.labelKo}</strong>
                            <span>{opt.subtitle}</span>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {filteredDropdownGroups.classical.length > 0 && (
                    <div className="mds-dropdown37-group">
                      <div className="mds-dropdown37-group-title">고전·특수 P2G {filteredDropdownGroups.classical.length}</div>
                      <div className="mds-dropdown37-grid">
                        {filteredDropdownGroups.classical.map((opt) => (
                          <button
                            key={opt.slotKey}
                            type="button"
                            className={`mds-dropdown37-item ${targetSlot === opt.slotKey ? 'active' : ''}`}
                            style={{ ['--item-pastel' as string]: opt.pastelHex }}
                            onClick={() => {
                              onStopPlayback();
                              setTargetSlot(opt.slotKey);
                              setDropdownOpen(false);
                            }}
                          >
                            <strong>[{opt.slotCode}] {opt.labelKo}</strong>
                            <span>{opt.subtitle}</span>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* B07 전용 미니 컨트롤 (3대 시대 1841/1920/2026 + 5단계 에까니예) */}
          {targetSlot === 'B07' && (
            <div className="mds-b07-mini-bar">
              <div className="mds-chip-row">
                <span className="mds-pastel-badge" style={{ backgroundColor: '#FFD6A5' }}>
                  🔒 G09 상트 시대
                </span>
                {(['era_1841', 'era_1920', 'era_2026'] as SpbDialectEra[]).map((eraId) => {
                  const active = (spbCompilerOptions.eraMode ?? 'era_2026') === eraId;
                  return (
                    <button
                      key={eraId}
                      type="button"
                      className={`mds-filter-chip ${active ? 'active' : ''}`}
                      style={active ? { backgroundColor: '#FFD6A5' } : undefined}
                      onClick={() =>
                        onChangeSpbCompilerOptions({
                          ...spbCompilerOptions,
                          eraMode: eraId,
                          enableArchaicLexicon: eraId === 'era_1841',
                          enableClassicalChto: eraId !== 'era_2026',
                        })
                      }
                    >
                      {SPB_ERA_META[eraId].shortLabel}
                    </button>
                  );
                })}
              </div>
              <div className="mds-chip-row">
                <span className="mds-pastel-badge" style={{ backgroundColor: '#DFD3FF' }}>
                  에까니예 6단
                </span>
                {B07_BOOST_CHIPS.map((b) => {
                  const active = (spbCompilerOptions.ekanyeBoostLevel ?? 'enhanced') === b.id;
                  return (
                    <button
                      key={b.id}
                      type="button"
                      className={`mds-filter-chip ${b.isIce ? 'mds-spb-ice-chip' : ''} ${
                        active ? 'active' : ''
                      }`}
                      style={
                        !b.isIce && active
                          ? { backgroundColor: '#DFD3FF' }
                          : undefined
                      }
                      onClick={() =>
                        onChangeSpbCompilerOptions({
                          ...spbCompilerOptions,
                          enableEkanye: true,
                          ekanyeBoostLevel: b.id,
                        })
                      }
                    >
                      {b.label}
                    </button>
                  );
                })}
                <button
                  type="button"
                  className={`mds-filter-chip ${spbCompilerOptions.enableForeignO ? 'active' : ''}`}
                  style={
                    spbCompilerOptions.enableForeignO
                      ? { backgroundColor: '#BAE6FD', color: '#0C4A6E' }
                      : undefined
                  }
                  onClick={() =>
                    onChangeSpbCompilerOptions({
                      ...spbCompilerOptions,
                      enableForeignO: !spbCompilerOptions.enableForeignO,
                    })
                  }
                  title="극강 모드 외래어 о 보존 (по-эт · ради-о · со-нет)"
                  data-testid="reading_b07_toggle_foreign_o"
                >
                  외래어 о {spbCompilerOptions.enableForeignO ? 'ON' : 'OFF'}
                </button>
              </div>
            </div>
          )}

          {/* 네덜란드 3대 블록 (N37 표준 · N38 림뷔르흐★ · N39 북홀란드★) 실시간 컴팩트 코치 스트립 */}
          {isDutchBlockId(targetSlot) && (
            <DutchCompactCoachStrip
              blockId={targetSlot}
              coachState={dutchCoachState}
              onChangeCoachState={onChangeDutchCoachState}
              onJumpToDutchBlock={(id) => {
                onStopPlayback();
                setTargetSlot(id);
              }}
              contextLabel="독서 제2출력창 5탭 실시간 연동 · 160자 무끊김"
            />
          )}

          {/* B18 라틴어 고전/교회 미니 토글 */}
          {targetSlot === 'B18' && (
            <div className="mds-chip-row">
              <button
                type="button"
                className="mds-mini-btn"
                style={{ backgroundColor: '#F9D5E5' }}
                onClick={onToggleLatinMode}
              >
                🏛️ 라틴어 모드: {latinMode === 'classical' ? '고전 라틴어 (Classical)' : '교회 라틴어 (Ecclesiastical)'} 전환
              </button>
            </div>
          )}

          {/* Edge TTS 제어 바 */}
          <div className="mds-action-row">
            <button
              type="button"
              className="mds-pastel-btn"
              style={{ backgroundColor: '#C7F2E3' }}
              onClick={handleSpeakRangeAll}
              disabled={compiledLines.length === 0 || isTranslatingRange}
            >
              ▶ 지정 구간 연속 낭독
            </button>
            {speakingLineNo !== null && (
              <span
                className="mds-pastel-badge"
                style={{ backgroundColor: '#BAE6FD', color: '#0C4A6E', fontWeight: 900 }}
                aria-live="polite"
              >
                🔊 낭독중: L.{String(speakingLineNo).padStart(4, '0')} / {txtIndex?.totalLines ?? toLine}
              </span>
            )}
            <button
              type="button"
              className="mds-mini-btn"
              style={{ backgroundColor: '#FFE4C4' }}
              onClick={() => selectedCompiledLine && handleSpeakSingleLine(selectedCompiledLine)}
              disabled={!selectedCompiledLine}
            >
              ▶ 선택 행 1줄
            </button>
            <button
              type="button"
              className="mds-mini-btn"
              style={{
                backgroundColor:
                  targetSlot !== 'ORIG' && getBlockSpec(targetSlot).genderLocked === 'female'
                    ? '#F9D5E5'
                    : '#D6E6F2',
              }}
              onClick={handleToggleTargetGender}
            >
              {targetSlot !== 'ORIG' && getBlockSpec(targetSlot).genderLocked === 'female'
                ? '🔒 ♀ 고정'
                : `♀/♂ ${activeGenderBadge}`}
            </button>
            <button
              type="button"
              className="mds-mini-btn"
              style={{ backgroundColor: '#FFCBC1' }}
              onClick={() => {
                onStopPlayback();
                setSpeakingLineNo(null);
              }}
            >
              ⏹ 정지
            </button>
            <button
              type="button"
              className="mds-mini-btn"
              style={{ backgroundColor: '#E3D5F9' }}
              disabled={!selectedCompiledLine || !txtIndex}
              onClick={() => {
                if (!selectedCompiledLine || !txtIndex) return;
                onBookmarkLine({
                  lineNo: selectedCompiledLine.lineNo,
                  fileName: txtIndex.fileName,
                  targetSlot,
                  sourceText: selectedCompiledLine.sourceText,
                  compiled: selectedCompiledLine,
                });
              }}
            >
              🔖 복습 북마크
            </button>
            <button
              type="button"
              className="mds-mini-btn"
              style={{ backgroundColor: '#FFF0C2' }}
              disabled={compiledLines.length === 0 || isMerging || isTranslatingRange}
              onClick={() => void handleExportCurrentRangeAudio()}
            >
              {isMerging
                ? `⏳ 병합중 ${mergeProgress ? `${mergeProgress.done}/${mergeProgress.total} · ${mergeProgress.percent}%` : '...'}`
                : mergeParts.length > 1
                  ? `🎧 파트 ${selectedMergePartIndex + 1}/${mergeParts.length} MP3`
                  : '🎧 구간 오디오북 MP3'}
            </button>
            {isMerging && (
              <button
                type="button"
                className="mds-mini-btn"
                style={{ backgroundColor: '#FFCBC1', fontWeight: 900 }}
                onClick={handleCancelMerge}
              >
                ✖ 병합 취소
              </button>
            )}
          </div>

          {/* 5,000자 파트 분할 선택기 (구간이 5,000자 초과 시 자동 표시) */}
          {mergeParts.length > 1 && !isMerging && (
            <div className="mds-chip-row" style={{ marginTop: 8 }}>
              <span className="mds-pastel-badge" style={{ backgroundColor: '#FFF0C2' }}>
                📦 최대 5,000자 파트 분할 ({mergeParts.length}파트)
              </span>
              {mergeParts.map((part, idx) => (
                <button
                  key={`mpart_${part.partIndex}`}
                  type="button"
                  className={`mds-filter-chip ${selectedMergePartIndex === idx ? 'active' : ''}`}
                  style={selectedMergePartIndex === idx ? { backgroundColor: '#FFE4C4' } : undefined}
                  onClick={() => setSelectedMergePartIndex(idx)}
                >
                  파트 {part.partIndex} (L.{part.fromLineNo}~{part.toLineNo} · {part.charCount.toLocaleString()}자)
                </button>
              ))}
            </div>
          )}

          {/* 고속 MP3 병합 실시간 진행률 + 즉시 취소 패널 */}
          {isMerging && mergeProgress && (
            <div className="mds-merge-progress-box">
              <div className="mds-row-between mds-wrap-gap">
                <strong style={{ fontSize: 13 }}>
                  ⚡ 진행률: {mergeProgress.done}/{mergeProgress.total} 청크 ({mergeProgress.percent}%) · 3병렬 무재인코딩 결합
                </strong>
                <button
                  type="button"
                  className="mds-mini-btn"
                  style={{ backgroundColor: '#FFCBC1', fontWeight: 900 }}
                  onClick={handleCancelMerge}
                >
                  ✖ 병합 취소
                </button>
              </div>
              <div className="mds-progress-track">
                <div
                  className="mds-progress-fill"
                  style={{ width: `${mergeProgress.percent}%` }}
                />
              </div>
            </div>
          )}

          {/* 제2출력창 행 목록 */}
          {compiledLines.length === 0 ? (
            <div className="mds-reading-empty">
              <p>제1출력창에 TXT가 로드되면 선택한 언어·사투리로 1:1 행 번호를 보존하여 출력됩니다.</p>
            </div>
          ) : (
            <div className="mds-reading-lines-box">
              {compiledLines.map((line) => {
                const isSelected = selectedLineNo === line.lineNo;
                const isSpeaking = speakingLineNo === line.lineNo;
                return (
                  <div
                    key={`out_${line.lineNo}`}
                    ref={(el) => {
                      if (el) output2LineRefs.current.set(line.lineNo, el);
                      else output2LineRefs.current.delete(line.lineNo);
                    }}
                    className={`mds-reading-line-row ${isSelected ? 'selected' : ''} ${isSpeaking ? 'speaking' : ''}`}
                    onClick={() => handleSpeakSingleLine(line)}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        handleSpeakSingleLine(line);
                      }
                    }}
                  >
                    <span className="mds-line-no-badge">
                      {isSpeaking ? '🔊' : `L.${String(line.lineNo).padStart(4, '0')}`}
                    </span>
                    <div
                      className={`mds-line-text-wrap ${line.isRtl ? 'arabic-rtl' : ''}`}
                      dir={line.isRtl ? 'rtl' : 'ltr'}
                    >
                      <span className="mds-line-text">{line.displayText || '\u00A0'}</span>
                    </div>
                    {line.displayText.trim() && (
                      <button
                        type="button"
                        className="mds-line-star-btn"
                        title="단어장에 이 문장/핵심어 저장"
                        onClick={(e) => {
                          e.stopPropagation();
                          onSaveFavoriteWord({
                            blockId: targetSlot === 'ORIG' ? 'KO' : targetSlot,
                            word: line.displayText.slice(0, 48),
                            meaning: line.sourceText.slice(0, 60),
                            posLabel: `독서 L.${line.lineNo}`,
                            posPastelHex: activeDropdownOption.pastelHex,
                            edgeTtsText: line.edgeTtsInputText || line.displayText,
                            voice: line.voice,
                            playbackRate: line.playbackRate,
                          });
                        }}
                      >
                        ★
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
