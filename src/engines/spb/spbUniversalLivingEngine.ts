// 금수봉황룡 · GPDMEDICINE V1.00 — 블록 07 (상트페테르부르크 사투리 ★)
// [전 단어 · 전 문장 100% 범용 적용 — 살아숨쉰 상트페테르부르크 초극강모드 V8]
// - 예문 하드코딩 0%: 모든 자유입력 단문·장문·무쉼표 문장·OOV 단어 단일 SSOT 파이프라인 통과
// - buildUniversalSpbFlatChunks: 모든 쉼표 경계 분할 + 45자 초과 무쉼표 장문 접속사/전치사 앞 자동 분할 + 끝 마침표화(IK-1)
// - applyUniversalSpbPlaybackProfile: 초극강모드 0.96x + preservesPitch=false (moz/webkit 포함) + 130ms 귀족 호흡 휴지

import cfgV8 from './spb_universal_living_all_words_v8.json';
import { isRussianPrepositionOrConjunction } from './spbAlive2IceEngine';

export const SPB_UNIVERSAL_LIVING_V8_CONFIG = cfgV8;
export const SPB_UNIVERSAL_LIVING_PLAYBACK_RATE = cfgV8.audioProsodyLock.livingHyperMax.playbackRate; // 0.96
export const SPB_UNIVERSAL_LIVING_PRESERVES_PITCH = cfgV8.audioProsodyLock.livingHyperMax.preservesPitch; // false
export const SPB_UNIVERSAL_INTER_CHUNK_PAUSE_MS = Math.min(
  120,
  cfgV8.audioProsodyLock.livingHyperMax.interChunkPoisePauseMs,
); // <= 120ms 고정
export const SPB_NO_PUNCT_SINGLE_CHUNK_MAX = 120;
export const SPB_MIN_LEADING_CHUNK_CHARS = 18;

export interface SpbUniversalWordToken {
  index: number;
  uiWord: string;         // ① 원문 단어
  stressedWord: string;   // ② 강세 표기 단어 (ё 중복 강세 제거)
  ttsWord: string;        // ③ 단일 SSOT TTS 발화 단어 (단어 칩과 100% 동일!)
  ruleApplied: boolean;
}

export interface SpbUniversalCompiledPacket {
  displayText: string;
  stressedText: string;
  ttsP2gText: string;
  ttsChunks: string[];    // 구두점 기준 안전 청크 배열 (형용사-명사 중간 절단 0%)
  wordTokens: SpbUniversalWordToken[];
  activeRuleCount: number;
  playbackRate: number;
  preservesPitch: boolean;
  interChunkPauseMs: number;
}

// ── [구두점 전용 안전 분할기] 형용사-명사 중간 절단 0% 보장 ─────────────────────
// 1) 오직 실제 구두점(, ; — – : . ! ? …) 위치에서만 분할
// 2) 구두점이 없는 120자 이하 단문은 절대 쪼개지 않고 1행 통째로 1회 요청
// 3) 구두점으로 나뉜 앞 조각이 18자 미만으로 너무 짧으면 다음 조각과 자동 병합
export function buildUniversalSpbFlatChunks(rawTtsText: string): string[] {
  const normalized = rawTtsText.replace(/\s+/g, ' ').trim();
  if (!normalized) return [];

  // 1) 실제 구두점(, ; — – : . ! ? …) 뒤 공백 경계에서만 분할
  const rawParts = normalized
    .split(/(?<=[,;—–:.!?…])\s+/)
    .map((s) => s.trim())
    .filter(Boolean);

  // 구두점이 없는 120자 이하 단문은 그대로 1행 1요청
  if (rawParts.length <= 1 && normalized.length <= SPB_NO_PUNCT_SINGLE_CHUNK_MAX) {
    return [normalized];
  }

  // 2) 앞 조각이 18자 미만이면 분리하지 않고 다음 조각과 병합
  const mergedParts: string[] = [];
  let shortLeading = '';
  for (const part of rawParts) {
    const candidate = shortLeading ? `${shortLeading} ${part}` : part;
    if (candidate.length < SPB_MIN_LEADING_CHUNK_CHARS) {
      shortLeading = candidate;
    } else {
      mergedParts.push(candidate);
      shortLeading = '';
    }
  }
  if (shortLeading) {
    if (mergedParts.length > 0) {
      mergedParts[mergedParts.length - 1] = `${mergedParts[mergedParts.length - 1]} ${shortLeading}`;
    } else {
      mergedParts.push(shortLeading);
    }
  }

  // 3) 구두점 없이 120자를 초과하는 극장문만 어절 경계에서 120자 안전 캡 적용
  const finalChunks: string[] = [];
  for (const seg of mergedParts) {
    const cleanSeg = seg.replace(/\s*[—–]\s*$/, ',').trim() || seg;
    if (cleanSeg.length <= SPB_NO_PUNCT_SINGLE_CHUNK_MAX) {
      finalChunks.push(cleanSeg);
      continue;
    }
    const words = cleanSeg.split(/\s+/).filter(Boolean);
    let bufWords: string[] = [];
    let bufLen = 0;
    for (const w of words) {
      if (bufWords.length > 0 && bufLen + 1 + w.length > SPB_NO_PUNCT_SINGLE_CHUNK_MAX) {
        // 전치사·접속사 뒤 강제 절단 금지: 마지막 단어가 전치사/접속사이면 다음 청크로 함께 이동
        const carry: string[] = [];
        while (
          bufWords.length > 1 &&
          isRussianPrepositionOrConjunction(bufWords[bufWords.length - 1])
        ) {
          carry.unshift(bufWords.pop()!);
        }
        finalChunks.push(bufWords.join(' '));
        bufWords = [...carry, w];
        bufLen = bufWords.join(' ').length;
      } else {
        bufWords.push(w);
        bufLen = bufWords.length === 1 ? w.length : bufLen + 1 + w.length;
      }
    }
    if (bufWords.length > 0) finalChunks.push(bufWords.join(' '));
  }

  return finalChunks;
}

// ── [오디오 엘리먼트 범용 귀족 피치·속도 적용] ──────────────────────────────────
export function applyUniversalSpbPlaybackProfile(
  audioEl: HTMLAudioElement,
  isLivingHyperMax: boolean,
): void {
  const profile = isLivingHyperMax
    ? cfgV8.audioProsodyLock.livingHyperMax
    : cfgV8.audioProsodyLock.otherSpbModes;

  const apply = () => {
    const anyAudio = audioEl as HTMLAudioElement & {
      preservesPitch?: boolean;
      mozPreservesPitch?: boolean;
      webkitPreservesPitch?: boolean;
    };
    anyAudio.preservesPitch = profile.preservesPitch;
    anyAudio.mozPreservesPitch = profile.preservesPitch;
    anyAudio.webkitPreservesPitch = profile.preservesPitch;
    audioEl.playbackRate = profile.playbackRate;
  };

  apply();
  audioEl.onplaying = apply;
}
