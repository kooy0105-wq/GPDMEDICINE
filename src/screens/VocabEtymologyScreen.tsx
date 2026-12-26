import { useMemo, useState } from 'react';
import {
  MDS_BLOCKS,
  getBlockSpec,
  type ActiveReadingContext,
  type FavoriteWordEntry,
  type GenderSlot,
  type MultilingualSentenceBundle,
  type RenderedBlockPacket,
} from '../engine/mdsSpecs';
import { convertTextForBlockP2g } from '../engine/p2gEngines';
import type { SpbEraMode } from '../engine/spbEkanyeP2gEngine';
import type { LatinPronunciationMode } from '../engine/latinItalianP2gEngine';
import type { SpbCompilerOptions } from '../engines/spb/spbStressDrivenP2gCompiler';
import {
  compileDutchBlockInteractive,
  isDutchBlockId,
  resolveDutchVoiceConfig,
  type SharedDutchCoachState,
} from '../engines/dutch/dutchDialectCompiler';
import { DutchCompactCoachStrip } from '../components/DutchDialectCoachCard';
import {
  BLOCK_ETYMOLOGY_DB,
  VOCAB_FAMILY_FILTERS,
  type EtymologyVocabItem,
  type VocabFamilyFilter,
} from '../data/vocabEtymologyDb';
import {
  analyzeTranslatedSentenceRoots,
  type DynamicRootResult,
} from '../engines/dynamicRootFinderEngine';

type VocabExplorerMode = 'dynamic_roots' | 'static_db';

interface VocabEtymologyScreenProps {
  selectedBlockId: string;
  currentBundle: MultilingualSentenceBundle;
  packets: Record<string, RenderedBlockPacket>;
  genders: Record<string, GenderSlot>;
  favoriteWords: FavoriteWordEntry[];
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
  onPlayVocabWord: (
    label: string,
    text: string,
    voice: string,
    fallbackLang: string,
    rate: number,
    useSharpCrispEq?: boolean,
    blockId?: string,
  ) => void;
  onAddFavoriteWord: (entry: {
    blockId: string;
    word: string;
    meaning: string;
    posLabel: string;
    posPastelHex: string;
    edgeTtsText: string;
    voice: string;
    playbackRate: number;
  }) => void;
}

interface ReadingExtractedToken {
  word: string;
  p2gText: string;
  rootHint: string;
  originTag: string;
  originHex: string;
  sourceContext: string;
}

export function VocabEtymologyScreen({
  selectedBlockId,
  currentBundle,
  packets,
  genders,
  favoriteWords,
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
  onPlayVocabWord,
  onAddFavoriteWord,
}: VocabEtymologyScreenProps) {
  const [vocabMode, setVocabMode] = useState<VocabExplorerMode>('dynamic_roots');
  const [familyFilter, setFamilyFilter] = useState<VocabFamilyFilter>('all');

  const filteredBlocks = useMemo(() => {
    if (familyFilter === 'all') return MDS_BLOCKS;
    return MDS_BLOCKS.filter((b) => b.regionFamily === familyFilter);
  }, [familyFilter]);

  const activeSpec = useMemo(() => {
    const inFiltered = filteredBlocks.find((b) => b.id === selectedBlockId);
    return inFiltered ?? filteredBlocks[0] ?? getBlockSpec(selectedBlockId);
  }, [filteredBlocks, selectedBlockId]);

  const activePacket = packets[activeSpec.id];
  const profile = BLOCK_ETYMOLOGY_DB[activeSpec.id] ?? BLOCK_ETYMOLOGY_DB.B01;
  const activeSlot = activeSpec.genderLocked === 'female' ? 'primary' : (genders[activeSpec.id] ?? 'primary');
  const activeVoice =
    activeSlot === 'primary' ? activeSpec.primaryVoice : activeSpec.secondaryVoice;
  const activeRate = activePacket?.playbackRate ?? activeSpec.defaultRate;

  const dynamicRoots = useMemo(() => {
    if (!activePacket) return [];
    return analyzeTranslatedSentenceRoots(activeSpec.id, currentBundle, activePacket);
  }, [activeSpec.id, currentBundle, activePacket]);

  const savedWordSet = useMemo(() => {
    const set = new Set<string>();
    for (const fav of favoriteWords) {
      if (fav.blockId === activeSpec.id) set.add(fav.word);
    }
    return set;
  }, [activeSpec.id, favoriteWords]);

  const familyCounts = useMemo(() => {
    const counts: Record<VocabFamilyFilter, number> = {
      all: MDS_BLOCKS.length,
      uralic: 0,
      slavic: 0,
      germanic: 0,
      semitic: 0,
      indic: 0,
      sino_tibetan: 0,
      kra_dai: 0,
      austroasiatic: 0,
      romance: 0,
      turkic: 0,
      iranic: 0,
      hellenic: 0,
      baltic: 0,
    };
    for (const b of MDS_BLOCKS) {
      counts[b.regionFamily] += 1;
    }
    return counts;
  }, []);

  const getP2gTextForSurface = (rawText: string): string => {
    return convertTextForBlockP2g(activeSpec.id, rawText, {
      spbEraMode,
      spbClassicShchEnabled,
      spbEkanyeEnabled,
      spbCompilerOptions,
      dutchCoachState,
      latinMode,
      isSnippet: true,
    }).primary;
  };

  const handleSpeakSurface = (surface: string, ttsOverride?: string) => {
    const ttsText = getP2gTextForSurface(ttsOverride ?? surface);
    onPlayVocabWord(
      `${activeSpec.gridSlot} 어휘 · ${surface}`,
      ttsText,
      activeVoice,
      activeSpec.fallbackLang,
      activeRate,
      Boolean(activeSpec.useSharpCrispEq),
      activeSpec.id,
    );
  };

  const handleFavoriteStaticItem = (item: EtymologyVocabItem) => {
    const ttsText = getP2gTextForSurface(item.ttsWord ?? item.word);
    onAddFavoriteWord({
      blockId: activeSpec.id,
      word: item.word,
      meaning: `${item.meaningKo} (${item.meaningEn})`,
      posLabel: item.originTag,
      posPastelHex: item.originHex,
      edgeTtsText: ttsText,
      voice: activeVoice,
      playbackRate: activeRate,
    });
  };

  const handleFavoriteDynamicRoot = (root: DynamicRootResult) => {
    const ttsText = getP2gTextForSurface(root.surface);
    onAddFavoriteWord({
      blockId: activeSpec.id,
      word: root.surface,
      meaning: `${root.meaningLabel} · ${root.rootForm}`,
      posLabel: root.rootFamily,
      posPastelHex: root.originHex,
      edgeTtsText: ttsText,
      voice: activeVoice,
      playbackRate: activeRate,
    });
  };

  const readingExtractedTokens = useMemo<ReadingExtractedToken[]>(() => {
    if (!activeReadingContext) return [];
    const targetSentence = (activeReadingContext.translatedLineText || activeReadingContext.selectedLineText || '').trim();
    if (!targetSentence) return [];

    const readingBlockId = activeReadingContext.activeDialectProfile.blockId;
    const readingSpec = getBlockSpec(readingBlockId);

    // 1) 기존 어근 분석 엔진에 독서 문장 합성 패킷 전달하여 동원어/어원 즉시 추출
    const syntheticPacket: RenderedBlockPacket = {
      spec: readingSpec,
      displayText: targetSentence,
      edgeTtsInputText: activeReadingContext.edgeTtsInputText || targetSentence,
      ipaText: '',
      voice: activeReadingContext.voice,
      playbackRate: activeReadingContext.playbackRate,
    };
    const syntheticBundle: MultilingualSentenceBundle = {
      ...currentBundle,
      sourceInput: activeReadingContext.selectedLineText,
      koreanText: activeReadingContext.selectedLineText,
      rawBlockTexts: {
        ...currentBundle.rawBlockTexts,
        [readingBlockId]: targetSentence,
      },
    };
    const rootMatches = analyzeTranslatedSentenceRoots(
      readingBlockId,
      syntheticBundle,
      syntheticPacket,
    );
    const rootBySurface = new Map<string, DynamicRootResult>();
    for (const r of rootMatches) {
      rootBySurface.set(r.surface.toLowerCase(), r);
    }

    // 2) 독서 문장(짧으면 주변 슬라이스 포함)에서 핵심 어휘 토큰 추출
    const rawTokens = targetSentence
      .replace(/[.,!?;:"'()[\]{}«»„“”—–…]/g, ' ')
      .split(/\s+/)
      .map((t) => t.trim())
      .filter((t) => t.length >= 2);

    const dedup = new Set<string>();
    const results: ReadingExtractedToken[] = [];
    for (const tok of rawTokens) {
      const key = tok.toLowerCase();
      if (dedup.has(key)) continue;
      dedup.add(key);

      const matched = rootBySurface.get(key);
      const p2gText =
        activeReadingContext.activeTargetSlot === 'ORIG'
          ? tok
          : convertTextForBlockP2g(readingBlockId, tok, {
              spbEraMode,
              spbClassicShchEnabled,
              spbEkanyeEnabled,
              spbCompilerOptions,
              dutchCoachState,
              latinMode,
              isSnippet: true,
            }).primary;

      results.push({
        word: tok,
        p2gText: p2gText || tok,
        rootHint: matched
          ? `${matched.rootForm} · ${matched.meaningLabel}`
          : `${activeReadingContext.activeDialectProfile.labelKo} 문맥 핵심어`,
        originTag: matched ? matched.rootFamily : activeReadingContext.activeDialectProfile.slotCode,
        originHex: matched ? matched.originHex : activeReadingContext.activeDialectProfile.pastelHex,
        sourceContext: activeReadingContext.selectedLineText.slice(0, 64),
      });
      if (results.length >= 12) break;
    }
    return results;
  }, [
    activeReadingContext,
    currentBundle,
    dutchCoachState,
    latinMode,
    spbClassicShchEnabled,
    spbCompilerOptions,
    spbEkanyeEnabled,
    spbEraMode,
  ]);

  const dutchVocabCompiled = useMemo(() => {
    if (activeSpec.id !== 'N38' && activeSpec.id !== 'N39') return null;
    const stdDutch =
      (activeReadingContext && isDutchBlockId(activeReadingContext.activeDialectProfile.blockId)
        ? activeReadingContext.translatedLineText
        : currentBundle.rawBlockTexts.N37 ?? currentBundle.rawBlockTexts[activeSpec.id]) ||
      'Vandaag smaken het warme brood en de verse broodjes van deze bakkerij echt goed.';
    return compileDutchBlockInteractive(activeSpec.id, stdDutch, dutchCoachState);
  }, [activeReadingContext, activeSpec.id, currentBundle.rawBlockTexts, dutchCoachState]);

  return (
    <div className="mds-tab-stack">
      {/* 📚 독서 탭 실시간 연동 핵심 어휘 · 어원 · 발음 패널 */}
      {activeReadingContext && (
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
                onPlayVocabWord(
                  `독서 연동 L.${activeReadingContext.selectedLineNo}`,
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
              🔊 문장 전체 듣기
            </button>
          </div>

          <div className="mds-reading-linked-quote">
            <div className="mds-reading-linked-src">원문: {activeReadingContext.selectedLineText}</div>
            <div
              className={`mds-reading-linked-target ${activeReadingContext.isRtl ? 'arabic-rtl' : ''}`}
              dir={activeReadingContext.isRtl ? 'rtl' : 'ltr'}
            >
              {activeReadingContext.translatedLineText}
            </div>
          </div>

          {readingExtractedTokens.length > 0 && (
            <div className="mds-reading-vocab-grid">
              {readingExtractedTokens.map((tok, idx) => {
                const targetBlockKey =
                  activeReadingContext.activeTargetSlot === 'ORIG'
                    ? 'ORIG'
                    : activeReadingContext.activeDialectProfile.blockId;
                const isSaved = favoriteWords.some(
                  (f) => f.blockId === targetBlockKey && f.word === tok.word,
                );
                return (
                  <div key={`${tok.word}_${idx}`} className="mds-reading-vocab-chip-card">
                    <div className="mds-row-between">
                      <strong className="mds-reading-vocab-word">{tok.word}</strong>
                      <span
                        className="mds-pastel-badge"
                        style={{ backgroundColor: tok.originHex, fontSize: 10 }}
                      >
                        {tok.originTag}
                      </span>
                    </div>
                    <div className="mds-helper-text">{tok.rootHint}</div>
                    {tok.p2gText !== tok.word && (
                      <div className="mds-mono-preview">P2G: {tok.p2gText}</div>
                    )}
                    <div className="mds-chip-row">
                      <button
                        type="button"
                        className="mds-mini-btn"
                        style={{ backgroundColor: '#C7F2E3' }}
                        onClick={() =>
                          onPlayVocabWord(
                            `독서 어휘 · ${tok.word}`,
                            tok.p2gText,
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
                        🔊 발음
                      </button>
                      <button
                        type="button"
                        className="mds-mini-btn"
                        style={{ backgroundColor: isSaved ? '#FFF0C2' : '#F3F4F6' }}
                        onClick={() =>
                          onAddFavoriteWord({
                            blockId: targetBlockKey,
                            word: tok.word,
                            meaning: `${tok.rootHint} (${tok.sourceContext})`,
                            posLabel: `독서 L.${activeReadingContext.selectedLineNo}`,
                            posPastelHex: tok.originHex,
                            edgeTtsText: tok.p2gText,
                            voice: activeReadingContext.voice,
                            playbackRate: activeReadingContext.playbackRate,
                          })
                        }
                      >
                        {isSaved ? '★ 저장됨' : '☆ 단어장'}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* Top Panel: Dynamic Root Finder Toggle + Language Family Filters + G01~N49 Selector */}
      <section className="mds-panel" style={{ ['--card-pastel' as string]: '#FFF3B0' }}>
        <div className="mds-row-between mds-wrap-gap">
          <div>
            <h2 className="mds-section-title">📖 49블록 어휘 · 뿌리찾기 · 어원 탐색기</h2>
            <p className="mds-helper-text">
              독서 탭에서 선택한 문장과 현재 번역 문장의 단어별 어근·유래·49블록 동원어를 실시간 분석하고 즉시 Edge TTS로 발화합니다.
            </p>
          </div>
          <span className="mds-pastel-badge" style={{ backgroundColor: '#FFF3B0' }}>
            {vocabMode === 'dynamic_roots'
              ? `실시간 뿌리찾기 · ${dynamicRoots.length}어절`
              : '49블록 대표 어원 DB'}
          </span>
        </div>

        {/* Mode Toggle: Dynamic Translated Sentence Root Finder (Default ON) vs Static DB */}
        <div className="mds-root-mode-row" role="group" aria-label="어휘 어원 탐색 모드 전환">
          <button
            type="button"
            className={`mds-filter-chip ${vocabMode === 'dynamic_roots' ? 'active' : ''}`}
            style={vocabMode === 'dynamic_roots' ? { backgroundColor: '#C4FAF8' } : undefined}
            onClick={() => setVocabMode('dynamic_roots')}
          >
            🌱 현재 번역 문장 뿌리찾기 (기본 ON)
          </button>
          <button
            type="button"
            className={`mds-filter-chip ${vocabMode === 'static_db' ? 'active' : ''}`}
            style={vocabMode === 'static_db' ? { backgroundColor: '#FFE4C4' } : undefined}
            onClick={() => setVocabMode('static_db')}
          >
            📚 블록 대표 어원 사전
          </button>
        </div>

        {/* 어족 필터 */}
        <div className="mds-filter-row" role="group" aria-label="어족 필터">
          {VOCAB_FAMILY_FILTERS.map((fam) => {
            const active = familyFilter === fam.id;
            const label =
              fam.id === 'all'
                ? `${fam.labelKo} ${familyCounts.all}`
                : `${fam.labelKo} ${familyCounts[fam.id]}`;
            return (
              <button
                key={fam.id}
                type="button"
                className={`mds-filter-chip ${active ? 'active' : ''}`}
                style={active ? { backgroundColor: fam.pastelHex } : undefined}
                onClick={() => {
                  setFamilyFilter(fam.id);
                  if (fam.id !== 'all') {
                    const firstInFam = MDS_BLOCKS.find((b) => b.regionFamily === fam.id);
                    if (firstInFam) onSelectBlock(firstInFam.id);
                  }
                }}
              >
                {label}
              </button>
            );
          })}
        </div>

        {/* G01~N49 가로 스크롤 선택 바 */}
        <div className="mds-block-scroll-row" role="group" aria-label="G01~N49 어휘 블록 선택">
          {filteredBlocks.map((b) => {
            const isSelected = b.id === activeSpec.id;
            return (
              <button
                key={b.id}
                type="button"
                className={`mds-block-pill ${isSelected ? 'active' : ''}`}
                style={{ backgroundColor: b.pastelHex }}
                onClick={() => onSelectBlock(b.id)}
              >
                <strong>{b.gridSlot}</strong> {b.deckTitle}
              </button>
            );
          })}
        </div>
      </section>

      {/* Lineage & Current Sentence Summary Card */}
      <section
        className="mds-panel"
        style={{ ['--card-pastel' as string]: activeSpec.pastelHex }}
      >
        <div className="mds-row-between mds-wrap-gap">
          <div className="mds-row-gap">
            <span
              className="mds-pastel-badge"
              style={{ backgroundColor: activeSpec.pastelHex }}
            >
              {activeSpec.gridSlot} {activeSpec.flag ?? ''} · {activeSpec.nameKo}
              {activeSpec.isCrownSanctuary ? ' 👑' : ''}
            </span>
            <span className="mds-helper-text">{activeSpec.nativeSubtitle}</span>
          </div>
          <div className="mds-chip-row">
            {activeSpec.id === 'B07' && (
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
                  ? '❄️ 살아숨쉰2 활성'
                  : '❄️ 살아숨쉰2'}
              </button>
            )}
            <span className="mds-pastel-badge" style={{ backgroundColor: '#FFF3B0' }}>
              {activeVoice} · {activeRate.toFixed(2)}x
              {activeSpec.genderLocked === 'female' ? ' · ♀ 고정' : ''}
              {activeSpec.useSharpCrispEq ? ' · ⚡ EQ' : ''}
            </span>
          </div>
        </div>

        {/* 네덜란드 3대 블록 (N37~N39) 단어 탭 실시간 코치 & 클릭 발음 1:1 변환 칩 */}
        {isDutchBlockId(activeSpec.id) && (
          <>
            <DutchCompactCoachStrip
              blockId={activeSpec.id}
              coachState={dutchCoachState}
              onChangeCoachState={onChangeDutchCoachState}
              onJumpToDutchBlock={(id) => onSelectBlock(id)}
              contextLabel="단어 탭 1:1 방언 단어 칩 실시간 연동"
            />
            {dutchVocabCompiled && (activeSpec.id === 'N38' || activeSpec.id === 'N39') && (
              <div className="mds-dutch-chips-section">
                <div className="mds-dutch-chips-header">
                  🇳🇱 {activeSpec.id} 방언 변환 단어 칩 (탭하면{' '}
                  {resolveDutchVoiceConfig(activeSpec.id, undefined, dutchCoachState).voice} 즉시 발음)
                </div>
                <div className="mds-dutch-chips-wrap">
                  {dutchVocabCompiled.chips.map((chip, idx) => (
                    <button
                      key={`v_nl_${idx}_${chip.original}`}
                      type="button"
                      className={`mds-dutch-word-chip ${chip.changed ? 'changed' : 'unchanged'}`}
                      onClick={() => {
                        const v = resolveDutchVoiceConfig(
                          activeSpec.id as 'N38' | 'N39',
                          undefined,
                          dutchCoachState,
                        );
                        onPlayVocabWord(
                          `${activeSpec.id} 방언 단어 · ${chip.compiled}`,
                          chip.compiled,
                          v.voice,
                          activeSpec.fallbackLang,
                          v.rate,
                          false,
                          activeSpec.id,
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

        <div className="mds-etym-lineage-box">
          <div className="mds-etym-lineage-row">
            <span className="mds-etym-lineage-label">🌳 언어군 계보</span>
            <strong className="mds-etym-lineage-value">{profile.familyTree}</strong>
          </div>
          <div className="mds-etym-lineage-row">
            <span className="mds-etym-lineage-label">🧬 기층·차용어</span>
            <span className="mds-etym-lineage-sub">{profile.substrates}</span>
          </div>
        </div>

        {vocabMode === 'dynamic_roots' && activePacket && (
          <div className="mds-root-sentence-box">
            <div className="mds-row-between mds-wrap-gap">
              <span className="mds-etym-lineage-label">
                🌱 현재 분석 중인 번역 문장 ({currentBundle.titleKo})
              </span>
              <button
                type="button"
                className="mds-mini-btn"
                style={{ backgroundColor: activeSpec.pastelHex }}
                onClick={() =>
                  onPlayVocabWord(
                    `${activeSpec.gridSlot} 전체 문장`,
                    activePacket.edgeTtsInputText,
                    activeVoice,
                    activeSpec.fallbackLang,
                    activeRate,
                    Boolean(activeSpec.useSharpCrispEq),
                    activeSpec.id,
                  )
                }
              >
                ▶ 전체 문장 듣기
              </button>
            </div>
            <div
              className={`mds-root-sentence-text ${activeSpec.isRtl ? 'arabic-rtl' : ''}`}
              dir={activeSpec.isRtl ? 'rtl' : 'ltr'}
            >
              {activePacket.displayText}
            </div>
            <span className="mds-helper-text">원문(KO): {currentBundle.koreanText}</span>
          </div>
        )}
      </section>

      {/* Dynamic Translated Sentence Root Finder Cards */}
      {vocabMode === 'dynamic_roots' ? (
        <section
          className="mds-etym-grid"
          aria-label={`${activeSpec.id} 현재 번역 문장 단어 뿌리찾기 카드`}
        >
          {dynamicRoots.map((root) => {
            const isSaved = savedWordSet.has(root.surface);
            const p2gPreview = getP2gTextForSurface(root.surface);
            return (
              <article
                key={`${activeSpec.id}_dyn_${root.normalized}`}
                className="mds-panel mds-etym-card"
                style={{ ['--card-pastel' as string]: root.originHex }}
              >
                <div className="mds-row-between mds-wrap-gap">
                  <div className="mds-etym-head">
                    <button
                      type="button"
                      className={`mds-etym-word-btn ${activeSpec.isRtl ? 'arabic-rtl' : ''}`}
                      dir={activeSpec.isRtl ? 'rtl' : 'ltr'}
                      onClick={() => handleSpeakSurface(root.surface)}
                      title="터치하여 Edge TTS 발음 듣기"
                    >
                      {root.surface}
                    </button>
                    <div className="mds-etym-meaning">
                      <strong>{root.meaningLabel}</strong>
                    </div>
                  </div>

                  <span
                    className="mds-pastel-badge mds-etym-origin-badge"
                    style={{ backgroundColor: root.originHex }}
                  >
                    {root.rootFamily}
                  </span>
                </div>

                <div className="mds-root-form-pill">🌱 어근: {root.rootForm}</div>

                {root.cognateLinks.length > 0 && (
                  <div className="mds-root-cognate-row" aria-label="49블록 동원어 연결">
                    {root.cognateLinks.map((link) => (
                      <span key={link} className="mds-root-cognate-chip">
                        ↔ {link}
                      </span>
                    ))}
                  </div>
                )}

                <p className="mds-etym-note">{root.explanation}</p>

                <div className="mds-row-between mds-wrap-gap">
                  <span className="mds-helper-text">
                    P2G: <code>{p2gPreview}</code>
                  </span>
                  <div className="mds-row-gap">
                    <button
                      type="button"
                      className="mds-mini-btn"
                      style={{ backgroundColor: activeSpec.pastelHex }}
                      onClick={() => handleSpeakSurface(root.surface)}
                    >
                      ▶ 발음
                    </button>
                    <button
                      type="button"
                      className="mds-mini-btn"
                      style={{ backgroundColor: isSaved ? '#D8F3DC' : '#FFF3B0' }}
                      onClick={() => handleFavoriteDynamicRoot(root)}
                    >
                      {isSaved ? '★ 저장됨' : '★ 즐겨찾기'}
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </section>
      ) : (
        /* Static 25-Block Representative Etymology Dictionary */
        <section className="mds-etym-grid" aria-label={`${activeSpec.id} 핵심 어휘 어원 카드`}>
          {profile.items.map((item) => {
            const isSaved = savedWordSet.has(item.word);
            const p2gPreview = getP2gTextForSurface(item.ttsWord ?? item.word);
            return (
              <article
                key={`${activeSpec.id}_${item.word}`}
                className="mds-panel mds-etym-card"
                style={{ ['--card-pastel' as string]: item.originHex }}
              >
                <div className="mds-row-between mds-wrap-gap">
                  <div className="mds-etym-head">
                    <button
                      type="button"
                      className={`mds-etym-word-btn ${activeSpec.isRtl ? 'arabic-rtl' : ''}`}
                      dir={activeSpec.isRtl ? 'rtl' : 'ltr'}
                      onClick={() => handleSpeakSurface(item.word, item.ttsWord)}
                      title="터치하여 Edge TTS 발음 듣기"
                    >
                      {item.word}
                    </button>
                    <div className="mds-etym-meaning">
                      <strong>{item.meaningKo}</strong>
                      <span className="mds-etym-en">· {item.meaningEn}</span>
                    </div>
                  </div>

                  <span
                    className="mds-pastel-badge mds-etym-origin-badge"
                    style={{ backgroundColor: item.originHex }}
                  >
                    {item.originTag}
                  </span>
                </div>

                <p className="mds-etym-note">{item.etymologyNote}</p>

                <div className="mds-row-between mds-wrap-gap">
                  <span className="mds-helper-text">
                    P2G: <code>{p2gPreview}</code>
                  </span>
                  <div className="mds-row-gap">
                    <button
                      type="button"
                      className="mds-mini-btn"
                      style={{ backgroundColor: activeSpec.pastelHex }}
                      onClick={() => handleSpeakSurface(item.word, item.ttsWord)}
                    >
                      ▶ 발음
                    </button>
                    <button
                      type="button"
                      className="mds-mini-btn"
                      style={{ backgroundColor: isSaved ? '#D8F3DC' : '#FFF3B0' }}
                      onClick={() => handleFavoriteStaticItem(item)}
                    >
                      {isSaved ? '★ 저장됨' : '★ 즐겨찾기'}
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </section>
      )}
    </div>
  );
}
