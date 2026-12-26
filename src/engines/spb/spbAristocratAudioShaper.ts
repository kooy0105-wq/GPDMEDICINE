// 금수봉황룡 · GPDMEDICINE V1.00 — B07 '살아숨쉰 상트페테르부르크' 귀족 오디오 셰이퍼
// - 전 문장·전 단어 칩 범용 귀족 피치·속도: playbackRate = 0.96, preservesPitch = false (moz/webkit 포함)
// - 청크 간 130ms 귀족 호흡 휴지 (SPB_INTER_CHUNK_POISE_MS)

import {
  applyUniversalSpbPlaybackProfile,
  SPB_UNIVERSAL_INTER_CHUNK_PAUSE_MS,
  SPB_UNIVERSAL_LIVING_PLAYBACK_RATE,
} from './spbUniversalLivingEngine';

export const SPB_ARISTOCRAT_PLAYBACK_RATE = SPB_UNIVERSAL_LIVING_PLAYBACK_RATE; // 0.96
export const SPB_INTER_CHUNK_POISE_MS = SPB_UNIVERSAL_INTER_CHUNK_PAUSE_MS; // 130

// B07 'salon_aristocrat / living_spb_hyper_max' 재생 시 0.96x + preservesPitch=false 적용 (단일 Audio 엘리먼트 안전 유지)
export function applySpbAristocratAudioShaping(
  audioEl: HTMLAudioElement,
  isLivingHyperMax: boolean,
): void {
  applyUniversalSpbPlaybackProfile(audioEl, isLivingHyperMax);
}
