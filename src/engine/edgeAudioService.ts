import {
  DEFAULT_EDGE_TTS_WORKER_URL,
  type RenderedBlockPacket,
  assertMonolingualEdgeVoice,
} from './mdsSpecs';
import { decodeHtmlEntities } from '../utils/htmlEntityDecoder';
import {
  B07_SSOT_MANIFEST,
  sanitizeForEdgeTtsFirewall5,
} from '../engines/spb/spbUniversalStressCompiler';
import {
  applySpbAristocratAudioShaping,
  SPB_ARISTOCRAT_PLAYBACK_RATE,
} from '../engines/spb/spbAristocratAudioShaper';
import {
  buildB07AudioCacheKey,
  resolveB07EdgeVoice,
} from '../engines/spb/spbVoiceGenderResolver';
import { buildSpbAlive2IceCacheKey } from '../engines/spb/spbAlive2IceEngine';
import {
  applyPolishDialectAudioProfile,
  buildPolishShield7CacheKey,
  getPolishDialectAudioProfile,
  getPolishDialectKeyForBlockId,
  POLISH_4DIALECTS_CACHE_PREFIX,
} from '../engines/polish/polishExtremeDialectCompiler';
import {
  applyTajikDushanbeAudioProfile,
  buildG34TajikCacheKey,
  G34_TAJIK_CACHE_PREFIX,
} from '../engines/tajik/tajikToUzbekIpaCompiler';

const WORKER_STORAGE_KEY = 'gpdmedicine_edge_worker_url_v100';
export const EDGE_TTS_CACHE_PREFIX = 'gpdmedicine_v103_49block::';
export const B05_AUDIO_CACHE_PREFIX = POLISH_4DIALECTS_CACHE_PREFIX;
export const B07_AUDIO_CACHE_PREFIX = 'gpd_v100_spb_pincette_v3::';
export const G34_AUDIO_CACHE_PREFIX = G34_TAJIK_CACHE_PREFIX;
export const EDGE_TTS_FETCH_TIMEOUT_MS = 10000;
export const EDGE_TTS_MAX_CHARS_PER_REQUEST = 220;
export const EDGE_TTS_SEQUENTIAL_COOLDOWN_MS = 300;
export const EDGE_TTS_RETRY_BACKOFF_MS = [600, 1200, 2400] as const;

let activeB07EraModeForCache = 'era_2026';
let activeB07BoostLevelForCache = 'enhanced';

export function setActiveB07EraModeForCache(eraMode: string): void {
  if (eraMode) {
    activeB07EraModeForCache = eraMode;
  }
}

export function getActiveB07EraModeForCache(): string {
  return activeB07EraModeForCache;
}

export function setActiveB07BoostLevelForCache(boostLevel: string): void {
  if (boostLevel) {
    activeB07BoostLevelForCache = boostLevel;
  }
}

export function getActiveB07BoostLevelForCache(): string {
  return activeB07BoostLevelForCache;
}

export interface CachedAudioEntry {
  key: string;
  voice: string;
  text: string;
  bytes: Uint8Array;
  objectUrl: string;
}

export interface WorkerPingResult {
  ok: boolean;
  status: number;
  latencyMs: number;
  bytes: number;
  message: string;
}

export function resolveWorkerUrl(): string {
  try {
    const saved = window.localStorage.getItem(WORKER_STORAGE_KEY)?.trim() ?? '';
    if (saved !== DEFAULT_EDGE_TTS_WORKER_URL) {
      window.localStorage.setItem(WORKER_STORAGE_KEY, DEFAULT_EDGE_TTS_WORKER_URL);
    }
  } catch {
    // ignore storage errors
  }
  return DEFAULT_EDGE_TTS_WORKER_URL;
}

export function saveWorkerUrl(_url: string): string {
  try {
    window.localStorage.setItem(WORKER_STORAGE_KEY, DEFAULT_EDGE_TTS_WORKER_URL);
  } catch {
    // ignore storage errors
  }
  return DEFAULT_EDGE_TTS_WORKER_URL;
}

/**
 * HTTP 502(TTS_UPSTREAM_ERROR) 방어용 텍스트 강력 정제:
 * - 제어문자, Zero-Width 문자, 장식 기호(★, ◆, ■, 이모지), 대괄호/꺾쇠, 과도한 공백·줄바꿈 제거
 * - HTML 엔티티 & 결합 강세부호(\u0301) & 구정서법 안전 정제
 * - 발화 가능한 글자/숫자가 없으면 빈 문자열('') 반환 (빈 요청 원천 차단)
 */
export function sanitizeCleanTtsText(rawText: string): string {
  if (!rawText) return '';
  let text = sanitizeForEdgeTtsFirewall5(decodeHtmlEntities(rawText));
  text = text
    // 제어문자 및 Zero-width 문자 제거
    .replace(/[\u0000-\u001F\u007F\u200B-\u200F\u202A-\u202E\uFEFF]/g, ' ')
    // 장식 기호, 도형, 별표, 이모지 제거
    .replace(/[★☆◆◇■□●○◎▲△▼▽▶▷◀◁※†‡§¶•·∙♠♣♥♦♪♫✓✔✕✖✗✘]/g, ' ')
    .replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/gu, ' ')
    // 괄호류·꺾쇠·중복 대시 정제
    .replace(/[[\]{}【】《》「」『』<>|*_~`^\\]/g, ' ')
    .replace(/[—–]{2,}/g, ', ')
    .replace(/\.{3,}|…+/g, '.')
    .replace(/\s+/g, ' ')
    .trim();

  // 발화할 실제 문자(유니코드 Letter 또는 Number)가 하나도 없으면 스킵
  if (!/[\p{L}\p{N}]/u.test(text)) {
    return '';
  }
  return text;
}

/**
 * 1회 /tts 요청 텍스트를 최대 220자 이내로 안전 분할한다.
 */
export function splitTextIntoSafe220Chunks(
  rawText: string,
  maxChars = EDGE_TTS_MAX_CHARS_PER_REQUEST,
): string[] {
  const clean = sanitizeCleanTtsText(rawText);
  if (!clean) return [];
  if (clean.length <= maxChars) return [clean];

  const sentences = clean.split(/(?<=[.!?।།。！？])\s+/).filter(Boolean);
  const chunks: string[] = [];

  for (const s of sentences) {
    if (s.length <= maxChars) {
      chunks.push(s);
      continue;
    }
    const words = s.split(/\s+/).filter(Boolean);
    let buf = '';
    for (const w of words) {
      if (w.length > maxChars) {
        if (buf) {
          chunks.push(buf);
          buf = '';
        }
        for (let i = 0; i < w.length; i += maxChars) {
          const piece = w.slice(i, i + maxChars).trim();
          if (piece) chunks.push(piece);
        }
      } else if (buf && buf.length + 1 + w.length > maxChars) {
        chunks.push(buf);
        buf = w;
      } else {
        buf = buf ? `${buf} ${w}` : w;
      }
    }
    if (buf) chunks.push(buf);
  }

  return chunks.map((c) => sanitizeCleanTtsText(c)).filter(Boolean);
}

/**
 * 갤럭시 A35 모바일 브라우저 오디오 잠금(Autoplay Policy) 해제:
 * 사용자 터치/클릭 이벤트 핸들러 내부에서 안전 호출.
 */
export function unlockMobileAudioContext(): void {
  if (typeof window === 'undefined') return;
  try {
    if (singletonEqCtx && singletonEqCtx.state === 'suspended') {
      void singletonEqCtx.resume().catch(() => undefined);
    }
    getOrCreateGlobalSingletonAudio();
  } catch {
    // ignore mobile audio unlock errors
  }
}

export function revokeObjectUrlSafe(url: string | null | undefined): void {
  if (!url) return;
  try {
    if (typeof URL !== 'undefined' && typeof URL.revokeObjectURL === 'function') {
      URL.revokeObjectURL(url);
    }
  } catch {
    // ignore
  }
}

export function isValidMp3Buffer(bytes: Uint8Array): boolean {
  if (bytes.byteLength < 512) return false;
  if (bytes[0] === 0x49 && bytes[1] === 0x44 && bytes[2] === 0x33) return true;
  const limit = Math.min(bytes.byteLength - 1, 64);
  for (let i = 0; i < limit; i++) {
    if (bytes[i] === 0xff && (bytes[i + 1] & 0xe0) === 0xe0) {
      return true;
    }
  }
  return false;
}

let playbackGenerationId = 0;
// [가드 2] 앱 전체에서 단 1개의 HTMLAudioElement만 영구 재사용 (안드로이드 MediaPlayer 디코더 풀 고갈 원천 차단)
let singletonAudioEl: HTMLAudioElement | null = null;
let singletonEqCtx: AudioContext | null = null;
let singletonEqNodes: {
  highpass: BiquadFilterNode;
  peaking: BiquadFilterNode;
  highshelf: BiquadFilterNode;
} | null = null;
let activeAudioEl: HTMLAudioElement | null = null;
let activeGuardTimer: ReturnType<typeof setTimeout> | null = null;
let activeCancelResolver: (() => void) | null = null;
let activeAbortController: AbortController | null = null;

function getOrCreateGlobalSingletonAudio(): HTMLAudioElement {
  if (!singletonAudioEl) {
    singletonAudioEl = new Audio();
    singletonAudioEl.preload = 'auto';
    singletonAudioEl.crossOrigin = 'anonymous';
  }
  return singletonAudioEl;
}

/**
 * 안드로이드 크롬/WebView MediaPlayer 하드웨어 디코더 슬롯을 즉시 반환한다.
 */
function releaseAudioDecoderSlot(audio: HTMLAudioElement): void {
  try {
    audio.onended = null;
    audio.onerror = null;
    audio.onpause = null;
    audio.onplaying = null;
    audio.pause();
    audio.currentTime = 0;
    audio.removeAttribute('src');
    audio.load();
  } catch {
    // ignore teardown errors on detached elements
  }
}

export function getCurrentPlaybackGeneration(): number {
  return playbackGenerationId;
}

/**
 * Global single-channel voice playback stop/cancellation guard:
 * - Increments playbackGenerationId so any in-flight fetch/playback immediately retires.
 * - Clears any pending 25s guard timer so rapid consecutive taps NEVER emit late timeout toasts.
 * - Resolves (NEVER rejects) the interrupted playback Promise cleanly.
 * - Reuses ONE global HTMLAudioElement and releases its Android MediaPlayer decoder via pause()/removeAttribute('src')/load().
 */
export function stopAllVoicePlayback(): number {
  playbackGenerationId += 1;

  if (activeGuardTimer !== null) {
    clearTimeout(activeGuardTimer);
    activeGuardTimer = null;
  }

  if (activeCancelResolver !== null) {
    const resolvePrev = activeCancelResolver;
    activeCancelResolver = null;
    resolvePrev();
  }

  if (activeAudioEl !== null) {
    const audio = activeAudioEl;
    activeAudioEl = null;
    releaseAudioDecoderSlot(audio);
  } else if (singletonAudioEl !== null) {
    releaseAudioDecoderSlot(singletonAudioEl);
  }

  if (activeAbortController !== null) {
    const ctrl = activeAbortController;
    activeAbortController = null;
    try {
      ctrl.abort();
    } catch {
      // ignore abort errors
    }
  }

  return playbackGenerationId;
}

export function beginTrackedFetchAbortController(): AbortController {
  if (activeAbortController !== null) {
    try {
      activeAbortController.abort();
    } catch {
      // ignore
    }
  }
  const ctrl = new AbortController();
  activeAbortController = ctrl;
  return ctrl;
}

export const SCRIPT_MISMATCH_ERROR_MESSAGE =
  '번역이 아직 완료되지 않았습니다. 네트워크 확인 후 다시 번역해 주세요.';

export function isScriptMismatchForVoice(voice: string, text: string): boolean {
  const safeVoice = voice.trim().toLowerCase();
  if (!safeVoice.startsWith('ko-') && /[가-힣]/.test(text)) {
    return true;
  }
  return false;
}

function waitAbortable(ms: number, signal?: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) {
      const abortErr = new Error('Playback fetch aborted');
      abortErr.name = 'AbortError';
      reject(abortErr);
      return;
    }
    const timer = setTimeout(() => {
      signal?.removeEventListener('abort', onAbort);
      resolve();
    }, ms);
    const onAbort = () => {
      clearTimeout(timer);
      const abortErr = new Error('Playback fetch aborted');
      abortErr.name = 'AbortError';
      reject(abortErr);
    };
    signal?.addEventListener('abort', onAbort, { once: true });
  });
}

/**
 * 단일 220자 이하 청크를 고정 Cloudflare Edge TTS 워커로 합성:
 * - 엔드포인트: DEFAULT_EDGE_TTS_WORKER_URL 고정
 * - 요청 규격 엄수: POST, mode:'cors', credentials:'omit', cache:'no-store',
 *   headers:{'Content-Type':'application/json'}, body:JSON.stringify({ text, voice }) ONLY
 * - 15초 AbortController 타임아웃 + HTTP 502/503/504/일시 네트워크 오류 시 최대 3회 지수 백오프(600→1200→2400ms) 재시도
 */
async function fetchSingleEdgeChunkBytes(
  cleanChunk: string,
  safeVoice: string,
  externalSignal?: AbortSignal,
): Promise<Uint8Array> {
  const maxRetries = EDGE_TTS_RETRY_BACKOFF_MS.length; // 최대 3회 자동 재시도 (총 4회 시도)
  let lastErr: unknown;

  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    const controller = new AbortController();
    let abortedByTimeout = false;
    const onExternalAbort = () => controller.abort();

    if (externalSignal) {
      if (externalSignal.aborted) {
        const abortErr = new Error('Playback fetch aborted');
        abortErr.name = 'AbortError';
        throw abortErr;
      }
      externalSignal.addEventListener('abort', onExternalAbort, { once: true });
    }

    const timeoutId = setTimeout(() => {
      abortedByTimeout = true;
      controller.abort();
    }, EDGE_TTS_FETCH_TIMEOUT_MS);

    try {
      const requestText =
        attempt === 0
          ? cleanChunk
          : attempt === 1
            ? cleanChunk.replace(/[«»„“”"()—–]/g, ' ').replace(/\s+/g, ' ').trim() || cleanChunk
            : cleanChunk.replace(/[«»„“”"()—–,;:+]/g, ' ').replace(/\s+/g, ' ').trim() || cleanChunk;

      const res = await fetch(DEFAULT_EDGE_TTS_WORKER_URL, {
        method: 'POST',
        mode: 'cors',
        credentials: 'omit',
        cache: 'no-store',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: requestText, voice: safeVoice }),
        signal: controller.signal,
      });

      const contentType = res.headers.get('content-type') ?? '';
      if (!res.ok || contentType.includes('application/json') || contentType.includes('text/')) {
        const errBody = await res.text().catch(() => '');
        const isRetryableStatus = res.status === 502 || res.status === 503 || res.status === 504 || res.status === 429;
        if (isRetryableStatus && attempt < maxRetries) {
          const backoffMs = EDGE_TTS_RETRY_BACKOFF_MS[attempt] ?? 1200;
          console.warn(
            `[GPDMEDICINE Edge TTS] Transient HTTP ${res.status} — retry ${attempt + 1}/${maxRetries} after ${backoffMs}ms`,
          );
          clearTimeout(timeoutId);
          if (externalSignal) {
            externalSignal.removeEventListener('abort', onExternalAbort);
          }
          await waitAbortable(backoffMs, externalSignal);
          continue;
        }
        console.error('[GPDMEDICINE Edge TTS Error]', res.status, contentType, errBody.slice(0, 240));
        throw new Error(`HTTP ${res.status}: ${errBody.slice(0, 80) || contentType}`);
      }

      const bytes = new Uint8Array(await res.arrayBuffer());
      if (!isValidMp3Buffer(bytes)) {
        if (attempt < maxRetries) {
          const backoffMs = EDGE_TTS_RETRY_BACKOFF_MS[attempt] ?? 1200;
          clearTimeout(timeoutId);
          if (externalSignal) {
            externalSignal.removeEventListener('abort', onExternalAbort);
          }
          await waitAbortable(backoffMs, externalSignal);
          continue;
        }
        console.error('[GPDMEDICINE Edge TTS] Invalid MP3 response length:', bytes.byteLength);
        throw new Error(`Invalid MP3 (${bytes.byteLength}B)`);
      }
      return bytes;
    } catch (err) {
      if (externalSignal?.aborted && !abortedByTimeout) {
        const abortErr = new Error('Playback fetch aborted');
        abortErr.name = 'AbortError';
        throw abortErr;
      }
      lastErr = abortedByTimeout ? new Error(`Edge TTS timeout (${EDGE_TTS_FETCH_TIMEOUT_MS}ms)`) : err;
      if (attempt < maxRetries) {
        const backoffMs = EDGE_TTS_RETRY_BACKOFF_MS[attempt] ?? 1200;
        console.warn(
          `[GPDMEDICINE Edge TTS] Network/timeout error — retry ${attempt + 1}/${maxRetries} after ${backoffMs}ms`,
        );
        clearTimeout(timeoutId);
        if (externalSignal) {
          externalSignal.removeEventListener('abort', onExternalAbort);
        }
        await waitAbortable(backoffMs, externalSignal);
        continue;
      }
      throw lastErr;
    } finally {
      clearTimeout(timeoutId);
      if (externalSignal) {
        externalSignal.removeEventListener('abort', onExternalAbort);
      }
    }
  }

  throw lastErr instanceof Error ? lastErr : new Error('Edge TTS retry exhausted');
}

/**
 * Strict Edge TTS Cloudflare Worker synthesis:
 * - Always uses DEFAULT_EDGE_TTS_WORKER_URL with { text, voice } ONLY.
 * - Sanitizes control chars / decorative symbols; rejects blank text without making a request.
 * - Splits text > 220 chars into sequential chunks with 300ms cooldown and merges MP3 frames seamlessly.
 * - 15s AbortController timeout + up to 3 exponential backoff retries (600 -> 1200 -> 2400ms) on 502/503/504.
 */
export async function fetchEdgeTtsBytes(
  _workerUrl: string,
  text: string,
  voice: string,
  externalSignal?: AbortSignal,
): Promise<Uint8Array> {
  const safeVoice = assertMonolingualEdgeVoice(voice);
  const cleanText = sanitizeCleanTtsText(text);
  if (!cleanText) throw new Error('Empty TTS text');

  // 문자계 불일치(Script Mismatch) 차단 가드: ko-KR 화자가 아닌데 한글([가-힣])이 들어있으면 즉시 차단 (HTTP 502 방지)
  if (isScriptMismatchForVoice(safeVoice, cleanText)) {
    const mismatchErr = new Error(SCRIPT_MISMATCH_ERROR_MESSAGE);
    mismatchErr.name = 'ScriptMismatchError';
    throw mismatchErr;
  }

  const chunks = splitTextIntoSafe220Chunks(cleanText, EDGE_TTS_MAX_CHARS_PER_REQUEST);
  if (chunks.length === 0) throw new Error('Empty TTS text');

  if (chunks.length === 1) {
    return fetchSingleEdgeChunkBytes(chunks[0], safeVoice, externalSignal);
  }

  // 220자 초과 시 1건씩 순차 요청 + 300ms 쿨다운 후 단일 MP3 바이트로 병합
  const chunkTracks: Uint8Array[] = [];
  for (let i = 0; i < chunks.length; i++) {
    if (externalSignal?.aborted) {
      const abortErr = new Error('Playback fetch aborted');
      abortErr.name = 'AbortError';
      throw abortErr;
    }
    const partBytes = await fetchSingleEdgeChunkBytes(chunks[i], safeVoice, externalSignal);
    chunkTracks.push(partBytes);
    if (i < chunks.length - 1) {
      await waitAbortable(EDGE_TTS_SEQUENTIAL_COOLDOWN_MS, externalSignal);
    }
  }

  const mergedBlob = buildMergedMasterMp3Blob(chunkTracks, 120);
  return new Uint8Array(await mergedBlob.arrayBuffer());
}

export async function pingEdgeWorker(_workerUrl?: string): Promise<WorkerPingResult> {
  const start = performance.now();
  try {
    const bytes = await fetchEdgeTtsBytes(DEFAULT_EDGE_TTS_WORKER_URL, 'Ping.', 'en-US-AndrewNeural');
    const latencyMs = Math.round(performance.now() - start);
    return {
      ok: true,
      status: 200,
      latencyMs,
      bytes: bytes.byteLength,
      message: `연결 성공 (${latencyMs}ms · ${(bytes.byteLength / 1024).toFixed(1)}KB MP3 검증 완료)`,
    };
  } catch (err) {
    const latencyMs = Math.round(performance.now() - start);
    const detail = err instanceof Error ? err.message : String(err);
    return {
      ok: false,
      status: 0,
      latencyMs,
      bytes: 0,
      message: `연결 실패 (${latencyMs}ms): ${detail}`,
    };
  }
}

export function applyPlaybackRateWithPitchPreservation(
  audio: HTMLAudioElement,
  rate: number,
): void {
  // Strictly <= 1.00x to prevent Android WebView mute bug; strictly preservesPitch=true (unmodulated native voice)
  const clamped = Math.min(1.0, Math.max(0.75, rate));
  const apply = () => {
    audio.playbackRate = clamped;
    const pitchAware = audio as HTMLAudioElement & {
      preservesPitch?: boolean;
      mozPreservesPitch?: boolean;
      webkitPreservesPitch?: boolean;
    };
    pitchAware.preservesPitch = true;
    pitchAware.mozPreservesPitch = true;
    pitchAware.webkitPreservesPitch = true;
  };
  apply();
  // Overwrite onplaying instead of stacking addEventListener on the reused singleton HTMLAudioElement
  audio.onplaying = apply;
}

/**
 * 단일 전역 Audio 엘리먼트에 경량 EQ 체인을 1회만 연결하고, 비활성 시 0dB 바이패스로 전환한다.
 * - 추가 new Audio() 생성 0개, InvalidStateError 0% 보장.
 */
function configureSingletonEqBypassOrSharp(
  audio: HTMLAudioElement,
  enableSharpEq: boolean,
): void {
  if (typeof window === 'undefined') return;
  try {
    if (!singletonEqCtx) {
      if (!enableSharpEq) return;
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      const source = ctx.createMediaElementSource(audio);

      const highpass = ctx.createBiquadFilter();
      highpass.type = 'highpass';
      highpass.frequency.value = 140;

      const peaking = ctx.createBiquadFilter();
      peaking.type = 'peaking';
      peaking.frequency.value = 2800;
      peaking.Q.value = 1.3;
      peaking.gain.value = 2.5;

      const highshelf = ctx.createBiquadFilter();
      highshelf.type = 'highshelf';
      highshelf.frequency.value = 5500;
      highshelf.gain.value = 1.5;

      source.connect(highpass);
      highpass.connect(peaking);
      peaking.connect(highshelf);
      highshelf.connect(ctx.destination);

      singletonEqCtx = ctx;
      singletonEqNodes = { highpass, peaking, highshelf };
    }

    if (singletonEqCtx.state === 'suspended') {
      void singletonEqCtx.resume().catch(() => undefined);
    }

    if (singletonEqNodes) {
      if (enableSharpEq) {
        singletonEqNodes.highpass.frequency.value = 140;
        singletonEqNodes.peaking.gain.value = 2.5;
        singletonEqNodes.highshelf.gain.value = 1.5;
      } else {
        singletonEqNodes.highpass.frequency.value = 20;
        singletonEqNodes.peaking.gain.value = 0;
        singletonEqNodes.highshelf.gain.value = 0;
      }
    }
  } catch {
    // WebAudio 제한 환경에서도 기본 Audio 재생 무중단 유지
  }
}

/**
 * Plays an audio object URL tied to a specific playbackGenerationId using ONE global HTMLAudioElement.
 * - Releases the Android MediaPlayer decoder slot before every playback transition via pause()/removeAttribute('src')/load().
 */
export function playAudioUrlWithGeneration(
  objectUrl: string,
  rate: number,
  myGen: number,
  useSharpCrispEq = false,
  useSpbAristocratShaper = false,
  polishDialectBlockId?: string,
): Promise<void> {
  return new Promise((resolve, reject) => {
    if (myGen !== playbackGenerationId) {
      resolve();
      return;
    }

    const polishProfile = getPolishDialectAudioProfile(polishDialectBlockId);
    const shouldApplySpbAristocrat =
      !polishProfile &&
      (useSpbAristocratShaper ||
        (!useSharpCrispEq &&
          (activeB07BoostLevelForCache === 'living_spb_hyper_max' ||
            activeB07BoostLevelForCache === 'spb_alive_2_ice' ||
            activeB07BoostLevelForCache === 'aristocrat_soft_e') &&
          (polishDialectBlockId === 'B07' ||
            (!polishDialectBlockId && Math.abs(rate - SPB_ARISTOCRAT_PLAYBACK_RATE) < 0.003))));

    const audio = getOrCreateGlobalSingletonAudio();
    releaseAudioDecoderSlot(audio);

    audio.src = objectUrl;
    if (polishProfile) {
      applyPolishDialectAudioProfile(audio, {
        playbackRate: rate,
        preservesPitch: polishProfile.preservesPitch,
      });
    } else if (polishDialectBlockId === 'N11') {
      applyTajikDushanbeAudioProfile(audio, rate);
    } else if (polishDialectBlockId === 'N41' || polishDialectBlockId === 'N47') {
      const clamped = Math.min(1.0, Math.max(0.75, rate));
      audio.playbackRate = clamped;
      audio.defaultPlaybackRate = clamped;
      const pitchedAudio = audio as HTMLAudioElement & {
        preservesPitch?: boolean;
        mozPreservesPitch?: boolean;
        webkitPreservesPitch?: boolean;
      };
      pitchedAudio.preservesPitch = false;
      pitchedAudio.mozPreservesPitch = false;
      pitchedAudio.webkitPreservesPitch = false;
    } else if (shouldApplySpbAristocrat) {
      applySpbAristocratAudioShaping(audio, true);
    } else {
      applyPlaybackRateWithPitchPreservation(audio, rate);
    }
    activeAudioEl = audio;

    configureSingletonEqBypassOrSharp(audio, useSharpCrispEq);

    let settled = false;
    let playPromiseResolved = false;
    let endedWhilePlayPending = false;

    const cleanup = () => {
      if (activeGuardTimer !== null) {
        clearTimeout(activeGuardTimer);
        activeGuardTimer = null;
      }
      if (activeCancelResolver === finishOk) {
        activeCancelResolver = null;
      }
      if (activeAudioEl === audio) {
        activeAudioEl = null;
      }
      // 매 청크 재생 종료 직후 안드로이드 MediaPlayer 디코더 버퍼 즉시 비우기
      releaseAudioDecoderSlot(audio);
    };

    const finishOk = () => {
      if (settled) return;
      settled = true;
      cleanup();
      resolve();
    };

    const finishErr = (err: Error) => {
      if (settled) return;
      settled = true;
      cleanup();
      if (myGen !== playbackGenerationId) {
        resolve();
        return;
      }
      reject(err);
    };

    activeCancelResolver = finishOk;

    activeGuardTimer = setTimeout(() => {
      if (myGen !== playbackGenerationId) {
        finishOk();
        return;
      }
      finishErr(new Error('Audio playback timeout (25s)'));
    }, 25000);

    // 실제 ended 이벤트는 audio.play()가 resolve된 뒤에만 완료 처리 (선행 넘김 원천 차단)
    audio.onended = () => {
      if (settled) return;
      if (myGen !== playbackGenerationId) {
        finishOk();
        return;
      }
      if (playPromiseResolved) {
        finishOk();
      } else if (audio.ended && audio.currentTime > 0) {
        endedWhilePlayPending = true;
      }
    };

    audio.onerror = () => {
      if (settled) return;
      if (myGen !== playbackGenerationId) {
        finishOk();
        return;
      }
      finishErr(new Error(`Audio error code=${audio.error?.code ?? 'unknown'}`));
    };

    audio
      .play()
      .then(() => {
        if (settled) return;
        if (myGen !== playbackGenerationId) {
          finishOk();
          return;
        }
        playPromiseResolved = true;
        if (endedWhilePlayPending || audio.ended) {
          finishOk();
        }
      })
      .catch((err) => {
        if (myGen !== playbackGenerationId) {
          finishOk();
          return;
        }
        finishErr(err instanceof Error ? err : new Error(String(err)));
      });
  });
}

/**
 * 갤럭시 A35 제1보호막: 단일 Audio 인스턴스 재사용 재생기 (new Audio() 누수 차단).
 */
export function playSingletonSimpleAudioUrl(
  url: string,
  playbackRate = 1.0,
  preservesPitch = true,
  signal?: AbortSignal,
): Promise<void> {
  return new Promise((resolve) => {
    if (signal?.aborted) {
      resolve();
      return;
    }
    const audio = getOrCreateGlobalSingletonAudio();
    releaseAudioDecoderSlot(audio);

    audio.src = url;
    const pitchAware = audio as HTMLAudioElement & {
      preservesPitch?: boolean;
      mozPreservesPitch?: boolean;
      webkitPreservesPitch?: boolean;
    };
    const applyProfile = () => {
      pitchAware.preservesPitch = preservesPitch;
      pitchAware.mozPreservesPitch = preservesPitch;
      pitchAware.webkitPreservesPitch = preservesPitch;
      audio.playbackRate = Math.min(1.0, Math.max(0.75, playbackRate));
    };
    applyProfile();
    audio.onplaying = applyProfile;
    configureSingletonEqBypassOrSharp(audio, false);
    activeAudioEl = audio;

    let done = false;
    let playPromiseResolved = false;
    let endedWhilePlayPending = false;
    const cleanup = () => {
      if (done) return;
      done = true;
      if (activeAudioEl === audio) {
        activeAudioEl = null;
      }
      if (signal) {
        signal.removeEventListener('abort', onAbort);
      }
      // 매 청크 재생 종료 직후 디코더 버퍼 즉시 비우기
      releaseAudioDecoderSlot(audio);
      resolve();
    };
    const onAbort = () => {
      cleanup();
    };
    audio.onended = () => {
      if (done) return;
      if (playPromiseResolved) {
        cleanup();
      } else if (audio.ended && audio.currentTime > 0) {
        endedWhilePlayPending = true;
      }
    };
    audio.onerror = cleanup;
    signal?.addEventListener('abort', onAbort, { once: true });
    audio
      .play()
      .then(() => {
        if (done) return;
        playPromiseResolved = true;
        if (endedWhilePlayPending || audio.ended) {
          cleanup();
        }
      })
      .catch(cleanup);
  });
}

// --- Master Audio Export (MP3 & WAV with exact inter-block silence gap) ---

/**
 * MP3 바이너리에서 앞쪽 ID3v2 헤더('ID3')와 뒤쪽 ID3v1 태그('TAG', 128B)를 모두 제거한다.
 * 무재인코딩 고속 바이너리 MP3 직결합(< 0.1초)용 순수 바이트 슬라이서.
 */
export function stripMp3Id3Tags(bytes: Uint8Array): Uint8Array {
  let start = 0;
  let end = bytes.byteLength;

  // 1) 앞쪽 ID3v2 헤더('ID3' = 0x49 0x44 0x33) 제거 (중첩 헤더 포함)
  while (
    end - start >= 10 &&
    bytes[start] === 0x49 &&
    bytes[start + 1] === 0x44 &&
    bytes[start + 2] === 0x33
  ) {
    const flags = bytes[start + 5];
    const hasFooter = (flags & 0x10) !== 0;
    const size =
      ((bytes[start + 6] & 0x7f) << 21) |
      ((bytes[start + 7] & 0x7f) << 14) |
      ((bytes[start + 8] & 0x7f) << 7) |
      (bytes[start + 9] & 0x7f);
    const nextStart = start + 10 + size + (hasFooter ? 10 : 0);
    if (nextStart <= start || nextStart >= end) break;
    start = nextStart;
  }

  // 2) 뒤쪽 ID3v1 태그('TAG' = 0x54 0x41 0x47, 마지막 128바이트) 제거
  if (
    end - start > 128 &&
    bytes[end - 128] === 0x54 &&
    bytes[end - 127] === 0x41 &&
    bytes[end - 126] === 0x47
  ) {
    end -= 128;
  }

  return start === 0 && end === bytes.byteLength ? bytes : bytes.subarray(start, end);
}

/**
 * 무재인코딩 초고속 바이너리 MP3 직결합 (< 0.1초):
 * AudioContext.decodeAudioData / PCM 변환 / lamejs 없이 ID3 태그만 잘라내고
 * new Blob(strippedChunks, { type: 'audio/mpeg' })로 즉시 결합한다.
 */
export function concatRawMp3ChunksFast(chunks: Uint8Array[]): Blob {
  const strippedChunks: BlobPart[] = [];
  for (const raw of chunks) {
    if (!raw || raw.byteLength === 0) continue;
    const stripped = stripMp3Id3Tags(raw);
    if (stripped.byteLength > 0) {
      strippedChunks.push(stripped as unknown as BlobPart);
    }
  }
  return new Blob(strippedChunks, { type: 'audio/mpeg' });
}

/**
 * Generates exact MPEG-2 Layer III (24kHz, 48kbps, Mono) silent frames (144 bytes = 24ms/frame),
 * matching Microsoft Edge TTS's native audio-24khz-48kbitrate-mono-mp3 stream seamlessly.
 */
function buildSilentMp3Bytes(durationMs: number): Uint8Array {
  const frameCount = Math.max(1, Math.round(durationMs / 24));
  const frameSize = 144;
  const out = new Uint8Array(frameCount * frameSize);
  for (let i = 0; i < frameCount; i++) {
    const base = i * frameSize;
    // MPEG-2 (version 10), Layer III (01), no CRC (1) -> 0xFF 0xF3
    // 48kbps (0110), 24kHz (01), padding=0, private=0 -> 0x64
    // Mono (11), mode ext (00), copyright=0, orig=1, emphasis=00 -> 0xC4
    out[base] = 0xff;
    out[base + 1] = 0xf3;
    out[base + 2] = 0x64;
    out[base + 3] = 0xc4;
  }
  return out;
}

export function buildMergedMasterMp3Blob(
  tracks: Uint8Array[],
  interBlockSilenceMs: number,
): Blob {
  const silence = buildSilentMp3Bytes(interBlockSilenceMs);
  const parts: BlobPart[] = [];

  tracks.forEach((raw, idx) => {
    const stripped = stripMp3Id3Tags(raw);
    if (stripped.byteLength > 0) {
      parts.push(stripped as unknown as BlobPart);
    }
    if (idx < tracks.length - 1 && interBlockSilenceMs > 0) {
      parts.push(silence as unknown as BlobPart);
    }
  });

  return new Blob(parts, { type: 'audio/mpeg' });
}

export interface PolyglotCycleAudioTrackPair {
  koBytes: Uint8Array;
  targetBytes: Uint8Array;
}

/**
 * Merges selected blocks into a single 3-Step Polyglot Internalization MP3:
 * Per block: [Korean] -> [0.45s pause] -> [Target] -> [echoSilenceMs (default 1.5s)] -> [Target repeat]
 * Separated by interBlockSilenceMs between blocks.
 */
export function build3StepCycleMasterMp3Blob(
  entries: PolyglotCycleAudioTrackPair[],
  echoSilenceMs: number,
  interBlockSilenceMs: number,
): Blob {
  const koGap = buildSilentMp3Bytes(450);
  const echoGap = buildSilentMp3Bytes(Math.max(500, echoSilenceMs));
  const blockGap = interBlockSilenceMs > 0 ? buildSilentMp3Bytes(interBlockSilenceMs) : null;

  const parts: BlobPart[] = [];

  entries.forEach((pair, idx) => {
    const ko = stripMp3Id3Tags(pair.koBytes);
    const target = stripMp3Id3Tags(pair.targetBytes);
    parts.push(ko as unknown as BlobPart);
    parts.push(koGap as unknown as BlobPart);
    parts.push(target as unknown as BlobPart);
    parts.push(echoGap as unknown as BlobPart);
    parts.push(target as unknown as BlobPart);
    if (idx < entries.length - 1 && blockGap) {
      parts.push(blockGap as unknown as BlobPart);
    }
  });

  return new Blob(parts, { type: 'audio/mpeg' });
}

function encodeMonoWav(samples: Float32Array, sampleRate: number): Blob {
  const dataLength = samples.length * 2;
  const buffer = new ArrayBuffer(44 + dataLength);
  const view = new DataView(buffer);

  const writeStr = (offset: number, str: string) => {
    for (let i = 0; i < str.length; i++) view.setUint8(offset + i, str.charCodeAt(i));
  };

  writeStr(0, 'RIFF');
  view.setUint32(4, 36 + dataLength, true);
  writeStr(8, 'WAVE');
  writeStr(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true); // PCM
  view.setUint16(22, 1, true); // Mono
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  writeStr(36, 'data');
  view.setUint32(40, dataLength, true);

  let offset = 44;
  for (let i = 0; i < samples.length; i++) {
    const clamped = Math.max(-1, Math.min(1, samples[i]));
    view.setInt16(offset, clamped < 0 ? clamped * 0x8000 : clamped * 0x7fff, true);
    offset += 2;
  }
  return new Blob([buffer], { type: 'audio/wav' });
}

export async function buildMergedMasterWavBlob(
  tracks: Uint8Array[],
  interBlockSilenceMs: number,
): Promise<Blob> {
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  const ctx = new AudioCtx();
  try {
    const decoded: AudioBuffer[] = [];
    for (const bytes of tracks) {
      const copy = bytes.slice().buffer;
      const buf = await ctx.decodeAudioData(copy);
      decoded.push(buf);
    }
    const sampleRate = decoded[0]?.sampleRate ?? 24000;
    const silenceSamples = Math.round((sampleRate * interBlockSilenceMs) / 1000);
    const totalSamples =
      decoded.reduce((acc, b) => acc + b.length, 0) +
      Math.max(0, decoded.length - 1) * silenceSamples;

    const merged = new Float32Array(totalSamples);
    let cursor = 0;
    decoded.forEach((buf, idx) => {
      merged.set(buf.getChannelData(0), cursor);
      cursor += buf.length;
      if (idx < decoded.length - 1) cursor += silenceSamples;
    });
    return encodeMonoWav(merged, sampleRate);
  } finally {
    await ctx.close().catch(() => undefined);
  }
}

export async function build3StepCycleMasterWavBlob(
  entries: PolyglotCycleAudioTrackPair[],
  echoSilenceMs: number,
  interBlockSilenceMs: number,
): Promise<Blob> {
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  const ctx = new AudioCtx();
  try {
    const decodedPairs: Array<{ ko: AudioBuffer; target: AudioBuffer }> = [];
    for (const pair of entries) {
      const ko = await ctx.decodeAudioData(pair.koBytes.slice().buffer);
      const target = await ctx.decodeAudioData(pair.targetBytes.slice().buffer);
      decodedPairs.push({ ko, target });
    }
    const sampleRate = decodedPairs[0]?.target.sampleRate ?? 24000;
    const koGapSamples = Math.round((sampleRate * 450) / 1000);
    const echoGapSamples = Math.round((sampleRate * Math.max(500, echoSilenceMs)) / 1000);
    const blockGapSamples = Math.round((sampleRate * Math.max(0, interBlockSilenceMs)) / 1000);

    let totalSamples = 0;
    decodedPairs.forEach((p, idx) => {
      totalSamples += p.ko.length + koGapSamples + p.target.length + echoGapSamples + p.target.length;
      if (idx < decodedPairs.length - 1) totalSamples += blockGapSamples;
    });

    const merged = new Float32Array(totalSamples);
    let cursor = 0;
    decodedPairs.forEach((p, idx) => {
      merged.set(p.ko.getChannelData(0), cursor);
      cursor += p.ko.length + koGapSamples;
      merged.set(p.target.getChannelData(0), cursor);
      cursor += p.target.length + echoGapSamples;
      merged.set(p.target.getChannelData(0), cursor);
      cursor += p.target.length;
      if (idx < decodedPairs.length - 1) cursor += blockGapSamples;
    });

    return encodeMonoWav(merged, sampleRate);
  } finally {
    await ctx.close().catch(() => undefined);
  }
}

export function triggerBlobDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => revokeObjectUrlSafe(url), 1500);
}

export function makeEdgeCacheKey(
  voice: string,
  text: string,
  blockId?: string,
  b07BoostLevel?: string,
  b07EraMode?: string,
): string {
  const cleanText = sanitizeForEdgeTtsFirewall5(decodeHtmlEntities(text));
  if (blockId === 'B07') {
    const eraTag = b07EraMode || activeB07EraModeForCache || 'era_2026';
    const levelTag = b07BoostLevel || activeB07BoostLevelForCache || 'enhanced';
    const resolvedB07Voice = resolveB07EdgeVoice(
      voice.toLowerCase().includes('dmitr') ? 'male' : 'female',
    ).voiceId;
    if (levelTag === 'spb_alive_2_ice') {
      return buildSpbAlive2IceCacheKey(resolvedB07Voice, eraTag, cleanText);
    }
    return buildB07AudioCacheKey(resolvedB07Voice, `${eraTag}::${levelTag}`, cleanText);
  }
  const polishDialectKey = getPolishDialectKeyForBlockId(blockId);
  if (polishDialectKey) {
    return buildPolishShield7CacheKey(polishDialectKey, cleanText, voice);
  }
  if (blockId === 'N11') {
    return buildG34TajikCacheKey(voice, cleanText);
  }
  return `${EDGE_TTS_CACHE_PREFIX}${voice}::${cleanText}`;
}

export function cacheKeyForPacket(packet: RenderedBlockPacket): string {
  return makeEdgeCacheKey(packet.voice, packet.edgeTtsInputText, packet.spec.id);
}
