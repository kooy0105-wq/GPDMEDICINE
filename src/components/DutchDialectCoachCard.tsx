import React, { useMemo } from 'react';
import {
  compileN38LimburgInteractive,
  compileN39NorthHollandInteractive,
  getDutchPresetForLimburgFlags,
  getDutchPresetForNorthHollandFlags,
  LIMBURG_PRESETS,
  NORTH_HOLLAND_PRESETS,
  resolveDutchVoiceConfig,
  type DutchCompileOutput,
  type DutchWordChip,
  type LimburgFlags,
  type LimburgPresetId,
  type NorthHollandFlags,
  type NorthHollandPresetId,
  type SharedDutchCoachState,
} from '../engines/dutch/dutchDialectCompiler';
import type { GenderSlot, RenderedBlockPacket } from '../engine/mdsSpecs';

export interface DutchDialectCoachCardProps {
  blockId: 'N38' | 'N39';
  standardDutchText: string;
  packet: RenderedBlockPacket;
  genderSlot: GenderSlot;
  coachState: SharedDutchCoachState;
  isSelected: boolean;
  isPlaying: boolean;
  isLoadingAudio: boolean;
  isComparing: boolean;
  onSelect: () => void;
  onToggleGender: () => void;
  onChangeCoachState: (next: SharedDutchCoachState) => void;
  onSpeakText: (ttsText: string, displayText: string) => void;
  onPlay3StageInternalization: (standardText: string, dialectText: string, ttsText: string) => void;
  onCompareStandardVsDialect: (standardText: string, dialectTtsText: string) => void;
  onOpenGrammar: () => void;
}

const LIMBURG_TOGGLE_ITEMS: Array<{
  key: keyof LimburgFlags;
  label: string;
  example: string;
}> = [
  { key: 'sjPalatalization', label: 'st/sp/sm/sl → sj', example: 'smaken→sjmake' },
  { key: 'ichLexicon', label: 'ich/mich/ouch 어휘', example: 'brood→broed · bakkerij→bekkerie' },
  { key: 'highlandVowels', label: 'aa→ao / 고지대 모음', example: 'water→waoter · warme→wèrme' },
  { key: 'dropFinalEn', label: '어말 -en 탈락', example: 'smaken→sjmake · lopen→loupe' },
];

const NORTH_HOLLAND_TOGGLE_ITEMS: Array<{
  key: keyof NorthHollandFlags;
  label: string;
  example: string;
}> = [
  { key: 'devoiceFricatives', label: 'v→f / z→s 무성화', example: 'verse→ferse · deze→dese' },
  { key: 'schToSk', label: 'sch → sk 경음화', example: 'school→skool · schoon→skoon' },
  { key: 'westFrisianAe', label: 'aa→èè 전설화', example: 'smaken→smèke · water→wèter' },
  { key: 'svarabhaktiAndDropN', label: '삽입모음 & -en 탈락', example: 'warme→warreme · kijken→kijke' },
];

export function applyLimburgPreset(
  prev: SharedDutchCoachState,
  presetId: Exclude<LimburgPresetId, 'custom'>,
): SharedDutchCoachState {
  const meta = LIMBURG_PRESETS.find((p) => p.id === presetId) ?? LIMBURG_PRESETS[1];
  return {
    ...prev,
    n38Preset: meta.id,
    n38Flags: { ...meta.flags },
  };
}

export function applyNorthHollandPreset(
  prev: SharedDutchCoachState,
  presetId: Exclude<NorthHollandPresetId, 'custom'>,
): SharedDutchCoachState {
  const meta = NORTH_HOLLAND_PRESETS.find((p) => p.id === presetId) ?? NORTH_HOLLAND_PRESETS[1];
  return {
    ...prev,
    n39Preset: meta.id,
    n39Flags: { ...meta.flags },
  };
}

export function toggleLimburgFlag(
  prev: SharedDutchCoachState,
  key: keyof LimburgFlags,
): SharedDutchCoachState {
  const nextFlags: LimburgFlags = {
    ...prev.n38Flags,
    [key]: !prev.n38Flags[key],
  };
  return {
    ...prev,
    n38Flags: nextFlags,
    n38Preset: getDutchPresetForLimburgFlags(nextFlags),
  };
}

export function toggleNorthHollandFlag(
  prev: SharedDutchCoachState,
  key: keyof NorthHollandFlags,
): SharedDutchCoachState {
  const nextFlags: NorthHollandFlags = {
    ...prev.n39Flags,
    [key]: !prev.n39Flags[key],
  };
  return {
    ...prev,
    n39Flags: nextFlags,
    n39Preset: getDutchPresetForNorthHollandFlags(nextFlags),
  };
}

export const DutchDialectCoachCard: React.FC<DutchDialectCoachCardProps> = ({
  blockId,
  standardDutchText,
  packet,
  genderSlot,
  coachState,
  isSelected,
  isPlaying,
  isLoadingAudio,
  isComparing,
  onSelect,
  onToggleGender,
  onChangeCoachState,
  onSpeakText,
  onPlay3StageInternalization,
  onCompareStandardVsDialect,
  onOpenGrammar,
}) => {
  const isLimburg = blockId === 'N38';
  const cleanStandard = (standardDutchText || packet.displayText || '').trim();

  const compiled: DutchCompileOutput = useMemo(() => {
    if (isLimburg) {
      return compileN38LimburgInteractive(cleanStandard, coachState.n38Flags);
    }
    return compileN39NorthHollandInteractive(cleanStandard, coachState.n39Flags);
  }, [isLimburg, cleanStandard, coachState.n38Flags, coachState.n39Flags]);

  const gender: 'female' | 'male' = isLimburg
    ? genderSlot === 'secondary'
      ? 'male'
      : 'female'
    : genderSlot === 'secondary'
      ? 'female'
      : 'male';

  const voiceInfo = useMemo(
    () => resolveDutchVoiceConfig(blockId, gender, coachState),
    [blockId, gender, coachState],
  );

  const activePresetMeta = useMemo(() => {
    if (isLimburg) {
      return LIMBURG_PRESETS.find((p) => p.id === coachState.n38Preset) ?? null;
    }
    return NORTH_HOLLAND_PRESETS.find((p) => p.id === coachState.n39Preset) ?? null;
  }, [isLimburg, coachState.n38Preset, coachState.n39Preset]);

  const changedChips = useMemo(
    () => compiled.chips.filter((c) => c.changed),
    [compiled.chips],
  );

  return (
    <article
      className={`mds-b07-card mds-dutch-coach-card ${isLimburg ? 'limburg' : 'nholland'} ${
        isSelected ? 'selected' : ''
      } ${isPlaying ? 'playing' : ''}`}
      onClick={onSelect}
      data-testid={isLimburg ? 'dutch_n38_coach_card' : 'dutch_n39_coach_card'}
    >
      {/* 1. 상단 헤더 */}
      <div className="mds-b07-header">
        <div className="mds-b07-title-wrap">
          <span
            className="mds-b07-badge"
            style={{
              backgroundColor: isLimburg ? '#FFD8A8' : '#FFEC99',
              color: '#1E1B4B',
            }}
          >
            🇳🇱 {blockId}
          </span>
          <div>
            <div className="mds-b07-title">
              {isLimburg
                ? '네덜란드 림뷔르흐 방언 ★ (SPb급 코치)'
                : '네덜란드 북홀란드 방언 ★ (SPb급 코치)'}
            </div>
            <div className="mds-b07-subtitle">
              {isLimburg
                ? `Limburgs · ${voiceInfo.voice} (${gender === 'female' ? '♀' : '♂'} · ${packet.playbackRate.toFixed(2)}x · Zachte G · 160자 무끊김)`
                : `Noord-Hollands · ${voiceInfo.voice} (${gender === 'male' ? '♂' : '♀'} · ${packet.playbackRate.toFixed(2)}x · 해안 무성화 · 160자 무끊김)`}
            </div>
          </div>
        </div>
        <div className="mds-b07-header-actions" onClick={(e) => e.stopPropagation()}>
          <span className="mds-dutch-applied-pill">
            ⚡ 규칙 {compiled.appliedCount}건 활성
          </span>
          <button
            type="button"
            className="mds-gender-btn"
            onClick={onToggleGender}
            title="남/여 화자 전환"
          >
            {gender === 'female' ? '♀' : '♂'}
          </button>
        </div>
      </div>

      {/* 2. 프리셋 3종 바 */}
      <div className="mds-dutch-preset-row" onClick={(e) => e.stopPropagation()}>
        {isLimburg
          ? LIMBURG_PRESETS.map((preset) => {
              const active = coachState.n38Preset === preset.id;
              return (
                <button
                  key={preset.id}
                  type="button"
                  className={`mds-dutch-preset-btn ${active ? 'active' : ''}`}
                  onClick={() => onChangeCoachState(applyLimburgPreset(coachState, preset.id))}
                  title={preset.description}
                >
                  {preset.label}
                </button>
              );
            })
          : NORTH_HOLLAND_PRESETS.map((preset) => {
              const active = coachState.n39Preset === preset.id;
              return (
                <button
                  key={preset.id}
                  type="button"
                  className={`mds-dutch-preset-btn ${active ? 'active' : ''}`}
                  onClick={() => onChangeCoachState(applyNorthHollandPreset(coachState, preset.id))}
                  title={preset.description}
                >
                  {preset.label}
                </button>
              );
            })}
      </div>

      {/* 3. 개별 매핑 토글 4종 */}
      <div className="mds-b07-toggle-row mds-dutch-toggle-row" onClick={(e) => e.stopPropagation()}>
        {isLimburg
          ? LIMBURG_TOGGLE_ITEMS.map((item) => {
              const on = coachState.n38Flags[item.key];
              return (
                <button
                  key={item.key}
                  type="button"
                  className={`mds-b07-toggle-chip ${on ? 'on' : ''}`}
                  onClick={() => onChangeCoachState(toggleLimburgFlag(coachState, item.key))}
                  title={item.example}
                >
                  <span>{on ? '●' : '○'} {item.label}</span>
                  <small>{on ? 'ON' : 'OFF'}</small>
                </button>
              );
            })
          : NORTH_HOLLAND_TOGGLE_ITEMS.map((item) => {
              const on = coachState.n39Flags[item.key];
              return (
                <button
                  key={item.key}
                  type="button"
                  className={`mds-b07-toggle-chip ${on ? 'on' : ''}`}
                  onClick={() => onChangeCoachState(toggleNorthHollandFlag(coachState, item.key))}
                  title={item.example}
                >
                  <span>{on ? '●' : '○'} {item.label}</span>
                  <small>{on ? 'ON' : 'OFF'}</small>
                </button>
              );
            })}
      </div>

      {/* 4. 3단 LED 전광판 (① 표준 원문 → ② 방언 변환문 → ③ TTS 최종 발화문) */}
      <div className="mds-dutch-led-board">
        <div className="mds-dutch-led-stage stage-std">
          <span className="mds-dutch-led-label">① 표준 원문 (N37 NL-STD)</span>
          <p className="mds-dutch-led-text">{compiled.standardText}</p>
        </div>
        <div className="mds-dutch-led-stage stage-dialect">
          <span className="mds-dutch-led-label">
            ② 방언 변환문 ({blockId} · {activePresetMeta ? activePresetMeta.label : '사용자 조합'})
          </span>
          <p className="mds-dutch-led-text main">{compiled.dialectText}</p>
        </div>
        <div className="mds-dutch-led-stage stage-tts">
          <span className="mds-dutch-led-label">
            ③ TTS 최종 발화문 ({voiceInfo.voice} · {packet.playbackRate.toFixed(2)}x · 160자 무끊김)
          </span>
          <p className="mds-dutch-led-text mono">{compiled.ttsText}</p>
        </div>
      </div>

      {/* 5. 액션 바 */}
      <div className="mds-b07-actions mds-dutch-actions" onClick={(e) => e.stopPropagation()}>
        <button
          type="button"
          className="mds-card-btn primary"
          onClick={() => onSpeakText(compiled.ttsText, compiled.dialectText)}
          disabled={isLoadingAudio}
        >
          {isLoadingAudio ? '⏳ 합성 중' : isPlaying ? '⏹ 정지' : '▶ 현지인 듣기'}
        </button>
        <button
          type="button"
          className="mds-card-btn"
          onClick={() =>
            onPlay3StageInternalization(
              compiled.standardText,
              compiled.dialectText,
              compiled.ttsText,
            )
          }
          disabled={isLoadingAudio}
        >
          🧠 3단 체화
        </button>
        <button
          type="button"
          className="mds-card-btn"
          onClick={() => onCompareStandardVsDialect(compiled.standardText, compiled.ttsText)}
          disabled={isComparing || isLoadingAudio}
        >
          {isComparing ? '🔊 비교 중...' : '⚖️ 표준→방언 귀비교'}
        </button>
        <button type="button" className="mds-card-btn" onClick={onOpenGrammar}>
          🎓 문법
        </button>
      </div>

      {/* 6. 하단 1:1 클릭 발음 단어 칩 */}
      <div className="mds-dutch-chips-section" onClick={(e) => e.stopPropagation()}>
        <div className="mds-dutch-chips-header">
          <span>
            🧩 1:1 방언 변환 단어 칩 ({changedChips.length}/{compiled.chips.length}단어 변환 · 탭하면 즉시 현지인 발음)
          </span>
        </div>
        <div className="mds-dutch-chips-wrap">
          {compiled.chips.map((chip: DutchWordChip, idx: number) => (
            <button
              key={`${chip.original}_${idx}`}
              type="button"
              className={`mds-dutch-word-chip ${chip.changed ? 'changed' : 'unchanged'}`}
              onClick={() => onSpeakText(chip.compiled, `${chip.original} → ${chip.compiled}`)}
              title={
                chip.changed
                  ? `${chip.original} → ${chip.compiled} (${chip.ruleTag || '방언 변환'}) · 클릭하여 발음 듣기`
                  : `${chip.original} (원형 유지) · 클릭하여 발음 듣기`
              }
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
    </article>
  );
};

export interface DutchCompactCoachStripProps {
  blockId: 'N37' | 'N38' | 'N39';
  coachState: SharedDutchCoachState;
  onChangeCoachState: (next: SharedDutchCoachState) => void;
  onJumpToDutchBlock?: (target: 'N37' | 'N38' | 'N39') => void;
  contextLabel?: string;
}

export const DutchCompactCoachStrip: React.FC<DutchCompactCoachStripProps> = ({
  blockId,
  coachState,
  onChangeCoachState,
  onJumpToDutchBlock,
  contextLabel = '전 탭 실시간 연동',
}) => {
  const voiceInfo = resolveDutchVoiceConfig(blockId, undefined, coachState);

  if (blockId === 'N37') {
    return (
      <div className="mds-dutch-compact-strip std" data-testid="dutch_compact_strip_n37">
        <div className="mds-dutch-compact-top">
          <span className="mds-dutch-compact-badge">
            🇳🇱 N37 네덜란드 표준 · {voiceInfo.voice} ({voiceInfo.rate.toFixed(2)}x · 160자 무끊김)
          </span>
          <span className="mds-dutch-compact-note">{contextLabel}</span>
        </div>
        {onJumpToDutchBlock ? (
          <div className="mds-dutch-compact-presets">
            <button
              type="button"
              className="mds-dutch-preset-btn"
              onClick={() => onJumpToDutchBlock('N38')}
            >
              🇳🇱 N38 림뷔르흐★ (nl-BE) 전환
            </button>
            <button
              type="button"
              className="mds-dutch-preset-btn"
              onClick={() => onJumpToDutchBlock('N39')}
            >
              🇳🇱 N39 북홀란드★ (nl-NL) 전환
            </button>
          </div>
        ) : null}
      </div>
    );
  }

  const isLimburg = blockId === 'N38';

  return (
    <div
      className={`mds-dutch-compact-strip ${isLimburg ? 'limburg' : 'nholland'}`}
      data-testid={isLimburg ? 'dutch_compact_strip_n38' : 'dutch_compact_strip_n39'}
    >
      <div className="mds-dutch-compact-top">
        <span className="mds-dutch-compact-badge">
          🇳🇱 {blockId} {isLimburg ? '림뷔르흐★ (nl-BE)' : '북홀란드★ (nl-NL)'} · {voiceInfo.voice} ({voiceInfo.rate.toFixed(2)}x · 160자)
        </span>
        <span className="mds-dutch-compact-note">{contextLabel}</span>
      </div>

      <div className="mds-dutch-compact-presets">
        {isLimburg
          ? LIMBURG_PRESETS.map((preset) => (
              <button
                key={preset.id}
                type="button"
                className={`mds-dutch-preset-btn compact ${
                  coachState.n38Preset === preset.id ? 'active' : ''
                }`}
                onClick={() => onChangeCoachState(applyLimburgPreset(coachState, preset.id))}
              >
                {preset.label}
              </button>
            ))
          : NORTH_HOLLAND_PRESETS.map((preset) => (
              <button
                key={preset.id}
                type="button"
                className={`mds-dutch-preset-btn compact ${
                  coachState.n39Preset === preset.id ? 'active' : ''
                }`}
                onClick={() => onChangeCoachState(applyNorthHollandPreset(coachState, preset.id))}
              >
                {preset.label}
              </button>
            ))}
      </div>

      <div className="mds-dutch-compact-toggles">
        {isLimburg
          ? LIMBURG_TOGGLE_ITEMS.map((item) => {
              const on = coachState.n38Flags[item.key];
              return (
                <button
                  key={item.key}
                  type="button"
                  className={`mds-b07-toggle-chip compact ${on ? 'on' : ''}`}
                  onClick={() => onChangeCoachState(toggleLimburgFlag(coachState, item.key))}
                  title={item.example}
                >
                  {on ? '●' : '○'} {item.label}
                </button>
              );
            })
          : NORTH_HOLLAND_TOGGLE_ITEMS.map((item) => {
              const on = coachState.n39Flags[item.key];
              return (
                <button
                  key={item.key}
                  type="button"
                  className={`mds-b07-toggle-chip compact ${on ? 'on' : ''}`}
                  onClick={() => onChangeCoachState(toggleNorthHollandFlag(coachState, item.key))}
                  title={item.example}
                >
                  {on ? '●' : '○'} {item.label}
                </button>
              );
            })}
      </div>
    </div>
  );
};
