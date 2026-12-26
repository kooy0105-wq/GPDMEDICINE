// 금수봉황룡 · GPDMEDICINE V1.00 — 독서 탭 초고속 프리페치 즉시 재생 & 무재인코딩 바이너리 MP3 병합 엔진
// 1) 재생과 병합 완전 분리: 첫 청크(150~250자) 수신 즉시 재생(1~2초) + 다음 2청크 백그라운드 프리페치 큐
// 2) 무재인코딩 고속 바이너리 MP3 직결합 (< 0.1초): ID3v2('ID3') + ID3v1('TAG') 바이트 제거 후 Blob 즉시 결합
// 3) 문장 경계 청크 패킹(350~500자) + 최대 3병렬 풀(CONCURRENCY = 3, 갤럭시 A35 메모리 안전 상한)
// 4) 최대 5,000자 파트 분할 + 요청당 12초 AbortController 타임아웃 + 1회 재시도 + 실시간 진행률 & 즉시 취소

import {
  DEFAULT_EDGE_TTS_WORKER_URL,
  assertMonolingualEdgeVoice,
} from '../../engine/mdsSpecs';
import {
  concatRawMp3ChunksFast,
  getActiveB07BoostLevelForCache,
  isScriptMismatchForVoice,
  isValidMp3Buffer,
  playAudioUrlWithGeneration,
  revokeObjectUrlSafe,
  sanitizeCleanTtsText,
} from '../../engine/edgeAudioService';
import { buildUniversalSpbFlatChunks } from '../spb/spbUniversalLivingEngine';
import {
  SPB_ARISTOCRAT_PLAYBACK_RATE,
  SPB_INTER_CHUNK_POISE_MS,
} from '../spb/spbAristocratAudioShaper';

export const FAST_READING_TTS_TIMEOUT_MS = 10000;
export const FAST_READING_TTS_MAX_RETRIES = 1;
export const FAST_READING_MERGE_CONCURRENCY = 3; // 갤럭시 A35 메모리 보호 상한 (절대 3 초과 금지)
export const FAST_READING_MERGE_PACK_MIN = 350;
export const FAST_READING_MERGE_PACK_MAX = 500;
export const FAST_READING_MAX_CHARS_PER_PART = 5000;
export const FAST_READING_PLAYBACK_CHUNK_MAX = 220;
export const FAST_READING_PREFETCH_AHEAD = 1; // 모바일 웹뷰 OOM 차단: 바로 다음 1청크만 프리페치
export const FAST_READING_AUDIO_CACHE_MAX = 12; // FIFO 최대 12개 보관 상한
export const FAST_READING_INTER_CHUNK_PAUSE_MS = Math.min(120, SPB_INTER_CHUNK_POISE_MS); // 120ms 이하 고정

export interface ReadingAudioSourceLine {
  lineNo: number;
  text: string;
  voice: string;
  blockId?: string;
  playbackRate?: number;
  useSharpCrispEq?: boolean;
}

export interface PackedReadingAudioChunk {
  index: number;
  text: string;
  voice: string;
  blockId?: string;
  firstLineNo: number;
  lastLineNo: number;
  playbackRate: number;
  useSharpCrispEq: boolean;
}

export interface ReadingMergePart {
  partIndex: number; // 1-based
  totalParts: number;
  fromLineNo: number;
  toLineNo: number;
  charCount: number;
  lines: ReadingAudioSourceLine[];
}

export interface FastMp3MergeProgress {
  done: number;
  total: number;
  percent: number;
  succeeded: number;
  failed: number;
}

export interface FastMp3MergeResult {
  blob: Blob;
  totalChunks: number;
  succeededChunks: number;
  failedChunks: number;
  mergeDurationMs: number;
}

function createAbortError(message = 'Operation aborted'): Error {
  const err = new Error(message);
  err.name = 'AbortError';
  return err;
}

function waitAbortable(ms: number, signal?: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) {
      reject(createAbortError());
      return;
    }
    const timer = setTimeout(() => {
      signal?.removeEventListener('abort', onAbort);
      resolve();
    }, ms);
    const onAbort = () => {
      clearTimeout(timer);
      reject(createAbortError());
    };
    signal?.addEventListener('abort', onAbort, { once: true });
  });
}

/**
 * 긴 단일 문장을 문장부호/어절 경계 기준으로 maxChars 이내로 분할한다.
 */
function splitLongSentenceByBoundary(cleanText: string, maxChars: number): string[] {
  if (cleanText.length <= maxChars) return [cleanText];

  const sentences = cleanText.split(/(?<=[.!?।།。！？])\s+/).filter(Boolean);
  const out: string[] = [];

  for (const s of sentences) {
    if (s.length <= maxChars) {
      out.push(s);
      continue;
    }
    const words = s.split(/\s+/).filter(Boolean);
    let buf = '';
    for (const w of words) {
      if (w.length > maxChars) {
        if (buf) {
          out.push(buf);
          buf = '';
        }
        for (let i = 0; i < w.length; i += maxChars) {
          const piece = w.slice(i, i + maxChars).trim();
          if (piece) out.push(piece);
        }
      } else if (buf && buf.length + 1 + w.length > maxChars) {
        out.push(buf);
        buf = w;
      } else {
        buf = buf ? `${buf} ${w}` : w;
      }
    }
    if (buf) out.push(buf);
  }

  return out.map((c) => sanitizeCleanTtsText(c)).filter(Boolean);
}

/**
 * 현재 보고 있는 구간/선택 구간을 최대 5,000자 단위 파트로 분할한다.
 * 초장문 전체를 한 번에 병합하려다 멈추는 무한 대기를 원천 차단.
 */
export function splitReadingLinesInto5kParts(
  lines: ReadingAudioSourceLine[],
  maxCharsPerPart = FAST_READING_MAX_CHARS_PER_PART,
): ReadingMergePart[] {
  const cleanedLines = lines
    .map((line) => ({
      ...line,
      text: sanitizeCleanTtsText(line.text),
    }))
    .filter((line) => line.text.length > 0);

  if (cleanedLines.length === 0) return [];

  const buckets: Array<{ lines: ReadingAudioSourceLine[]; charCount: number }> = [];
  let currentLines: ReadingAudioSourceLine[] = [];
  let currentChars = 0;

  for (const line of cleanedLines) {
    const lineLen = line.text.length;
    if (currentLines.length > 0 && currentChars + lineLen + 1 > maxCharsPerPart) {
      buckets.push({ lines: currentLines, charCount: currentChars });
      currentLines = [];
      currentChars = 0;
    }

    if (lineLen > maxCharsPerPart) {
      // 극단적으로 긴 단일 줄도 maxCharsPerPart로 안전 분할
      const slices = splitLongSentenceByBoundary(line.text, maxCharsPerPart);
      for (const sliceText of slices) {
        buckets.push({
          lines: [{ ...line, text: sliceText }],
          charCount: sliceText.length,
        });
      }
      continue;
    }

    currentLines.push(line);
    currentChars += (currentLines.length > 1 ? 1 : 0) + lineLen;
  }

  if (currentLines.length > 0) {
    buckets.push({ lines: currentLines, charCount: currentChars });
  }

  const totalParts = buckets.length;
  return buckets.map((bucket, idx) => ({
    partIndex: idx + 1,
    totalParts,
    fromLineNo: bucket.lines[0].lineNo,
    toLineNo: bucket.lines[bucket.lines.length - 1].lineNo,
    charCount: bucket.charCount,
    lines: bucket.lines,
  }));
}

/**
 * 문장 경계를 지키며 지정 크기 범위(병합용 350~500자 / 즉시재생용 150~250자)로 청크 패킹한다.
 * 한 줄씩 수십 번 호출하는 대신 요청 횟수를 5배 이상 단축한다.
 */
export function packReadingLinesIntoChunks(
  lines: ReadingAudioSourceLine[],
  minPackChars = FAST_READING_MERGE_PACK_MIN,
  maxPackChars = FAST_READING_MERGE_PACK_MAX,
): PackedReadingAudioChunk[] {
  const chunks: PackedReadingAudioChunk[] = [];

  let bufText = '';
  let bufVoice = '';
  let bufBlockId: string | undefined;
  let bufFirstLine = 0;
  let bufLastLine = 0;
  let bufRate = 1.0;
  let bufEq = false;

  const flush = () => {
    const clean = sanitizeCleanTtsText(bufText);
    if (clean && bufVoice) {
      chunks.push({
        index: chunks.length,
        text: clean,
        voice: bufVoice,
        blockId: bufBlockId,
        firstLineNo: bufFirstLine,
        lastLineNo: bufLastLine,
        playbackRate: bufRate,
        useSharpCrispEq: bufEq,
      });
    }
    bufText = '';
    bufVoice = '';
    bufBlockId = undefined;
    bufFirstLine = 0;
    bufLastLine = 0;
  };

  for (const line of lines) {
    const clean = sanitizeCleanTtsText(line.text);
    if (!clean) continue;
    const safeVoice = assertMonolingualEdgeVoice(line.voice);
    const rate = line.playbackRate ?? 1.0;
    const eq = Boolean(line.useSharpCrispEq);

    // 화자가 바뀌면 현재 버퍼 플러시
    if (bufText && bufVoice !== safeVoice) {
      flush();
    }

    const pieces = splitLongSentenceByBoundary(clean, maxPackChars);
    for (const piece of pieces) {
      const separator = bufText ? ' ' : '';
      const candidateLen = bufText.length + separator.length + piece.length;

      if (bufText && candidateLen > maxPackChars) {
        flush();
      }

      if (!bufText) {
        bufText = piece;
        bufVoice = safeVoice;
        bufBlockId = line.blockId;
        bufFirstLine = line.lineNo;
        bufLastLine = line.lineNo;
        bufRate = rate;
        bufEq = eq;
      } else {
        bufText = `${bufText} ${piece}`;
        bufLastLine = line.lineNo;
      }

      // minPackChars 이상 도달했고 문장 종결 부호로 끝나면 자연스럽게 패킹 종료
      if (bufText.length >= minPackChars && /[.!?।།。！？]$/.test(bufText)) {
        flush();
      }
    }
  }

  flush();
  return chunks;
}

/**
 * 엄격한 Cloudflare Edge TTS 워커 규격으로 단일 청크 합성:
 * - 고정 엔드포인트: DEFAULT_EDGE_TTS_WORKER_URL
 * - POST / mode:'cors' / credentials:'omit' / cache:'no-store' / {'Content-Type':'application/json'}
 * - 본문: { text: cleanText, voice: safeVoice } 외 추가 필드 절대 금지
 * - 12초 AbortController 타임아웃 + 실패 시 최대 1회 재시도
 */
export async function fetchFastEdgeTtsChunkBytes(
  rawText: string,
  voice: string,
  externalSignal?: AbortSignal,
): Promise<Uint8Array> {
  const safeVoice = assertMonolingualEdgeVoice(voice);
  const cleanText = sanitizeCleanTtsText(rawText);
  if (!cleanText) {
    throw new Error('Empty TTS text');
  }
  if (isScriptMismatchForVoice(safeVoice, cleanText)) {
    throw new Error('번역이 완료되지 않은 문자계입니다.');
  }

  let lastErr: unknown;

  for (let attempt = 0; attempt <= FAST_READING_TTS_MAX_RETRIES; attempt++) {
    if (externalSignal?.aborted) {
      throw createAbortError();
    }

    const controller = new AbortController();
    let timedOut = false;
    const onExternalAbort = () => controller.abort();

    if (externalSignal) {
      externalSignal.addEventListener('abort', onExternalAbort, { once: true });
    }

    const timeoutId = setTimeout(() => {
      timedOut = true;
      controller.abort();
    }, FAST_READING_TTS_TIMEOUT_MS);

    try {
      const requestText =
        attempt === 0
          ? cleanText
          : cleanText.replace(/[«»„“”"()—–]/g, ' ').replace(/\s+/g, ' ').trim() || cleanText;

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
        throw new Error(`HTTP ${res.status}: ${errBody.slice(0, 60) || contentType}`);
      }

      const bytes = new Uint8Array(await res.arrayBuffer());
      if (!isValidMp3Buffer(bytes)) {
        throw new Error(`Invalid MP3 (${bytes.byteLength}B)`);
      }
      return bytes;
    } catch (err) {
      if (externalSignal?.aborted && !timedOut) {
        throw createAbortError();
      }
      lastErr = timedOut
        ? new Error(`TTS 12초 타임아웃 초과`)
        : err instanceof Error
          ? err
          : new Error(String(err));

      if (attempt < FAST_READING_TTS_MAX_RETRIES) {
        clearTimeout(timeoutId);
        externalSignal?.removeEventListener('abort', onExternalAbort);
        await waitAbortable(350, externalSignal);
        continue;
      }
      throw lastErr;
    } finally {
      clearTimeout(timeoutId);
      externalSignal?.removeEventListener('abort', onExternalAbort);
    }
  }

  throw lastErr instanceof Error ? lastErr : new Error('TTS request failed');
}

/**
 * 초고속 독서 구간 MP3 병합기:
 * - 문장 경계 350~500자 청크 패킹 (요청 수 5배+ 절감)
 * - 최대 3병렬 요청 풀(CONCURRENCY = 3, 갤럭시 A35 메모리 보호)
 * - 요청당 12초 타임아웃 + 1회 재시도, 실패 청크만 건너뛰고 정상 완료
 * - ID3v2/ID3v1 태그 바이트만 제거 후 new Blob(..., { type: 'audio/mpeg' }) 즉시 직결합 (< 0.1초)
 */
export async function mergeReadingLinesToMp3Fast(params: {
  lines: ReadingAudioSourceLine[];
  signal?: AbortSignal;
  onProgress?: (progress: FastMp3MergeProgress) => void;
}): Promise<FastMp3MergeResult> {
  const { lines, signal, onProgress } = params;
  const packedChunks = packReadingLinesIntoChunks(
    lines,
    FAST_READING_MERGE_PACK_MIN,
    FAST_READING_MERGE_PACK_MAX,
  );

  if (packedChunks.length === 0) {
    throw new Error('병합할 발화 텍스트가 없습니다.');
  }

  const total = packedChunks.length;
  const orderedBuffers: Array<Uint8Array | null> = new Array(total).fill(null);
  let cursor = 0;
  let done = 0;
  let succeeded = 0;
  let failed = 0;

  onProgress?.({ done: 0, total, percent: 0, succeeded: 0, failed: 0 });

  const workerCount = Math.min(FAST_READING_MERGE_CONCURRENCY, total);

  const runWorker = async () => {
    while (true) {
      if (signal?.aborted) {
        throw createAbortError('병합이 취소되었습니다.');
      }
      const myIdx = cursor++;
      if (myIdx >= total) return;

      const chunk = packedChunks[myIdx];
      try {
        const bytes = await fetchFastEdgeTtsChunkBytes(chunk.text, chunk.voice, signal);
        orderedBuffers[myIdx] = bytes;
        succeeded += 1;
      } catch (err) {
        if (signal?.aborted || (err instanceof Error && err.name === 'AbortError')) {
          throw createAbortError('병합이 취소되었습니다.');
        }
        console.warn(`[GPDMEDICINE FastMerge] Chunk ${myIdx + 1}/${total} skipped:`, err);
        orderedBuffers[myIdx] = null;
        failed += 1;
      } finally {
        done += 1;
        const percent = Math.min(100, Math.round((done / total) * 100));
        onProgress?.({ done, total, percent, succeeded, failed });
      }
    }
  };

  await Promise.all(Array.from({ length: workerCount }, () => runWorker()));

  if (signal?.aborted) {
    throw createAbortError('병합이 취소되었습니다.');
  }

  const validTracks = orderedBuffers.filter((b): b is Uint8Array => b !== null && b.byteLength > 0);
  if (validTracks.length === 0) {
    throw new Error('합성에 성공한 오디오 청크가 없습니다. 네트워크 상태를 확인해 주세요.');
  }

  // 무재인코딩 고속 바이너리 MP3 병합 (< 0.1초)
  const mergeStart = performance.now();
  const blob = concatRawMp3ChunksFast(validTracks);
  const mergeDurationMs = Math.max(1, Math.round(performance.now() - mergeStart));

  return {
    blob,
    totalChunks: total,
    succeededChunks: succeeded,
    failedChunks: failed,
    mergeDurationMs,
  };
}

const SINGLE_LINE_SPLIT_THRESHOLD_CHARS = 350;

// 모바일 웹뷰 OOM 차단용 FIFO 오디오 캐시 (최대 12개 상한 엄수)
const readingChunkBlobCache = new Map<string, Blob>();

function setReadingBlobFifoCache(key: string, blob: Blob): void {
  if (readingChunkBlobCache.has(key)) {
    readingChunkBlobCache.delete(key);
  }
  readingChunkBlobCache.set(key, blob);
  while (readingChunkBlobCache.size > FAST_READING_AUDIO_CACHE_MAX) {
    const oldestKey = readingChunkBlobCache.keys().next().value;
    if (oldestKey === undefined) break;
    readingChunkBlobCache.delete(oldestKey);
  }
}

export function clearReadingChunkBlobCache(): void {
  readingChunkBlobCache.clear();
}

/**
 * 단일 행(line)의 청크 배열을 생성한다:
 * - B07: 오직 실제 구두점(, ; — : . ! ?) 위치에서만 분할, 구두점 없는 120자 이하 단문은 1행 통째로 1청크,
 *   앞 조각 18자 미만이면 분리 금지하고 다음 조각과 병합.
 * - 기타 블록: 350자 이하 1행 1청크, 350자 초과 장문만 내부 문장 분할.
 */
export function buildLineChunks(lineText: string, blockId?: string): string[] {
  const cleanText = sanitizeCleanTtsText(lineText);
  if (!cleanText) return [];

  if (blockId === 'B07') {
    return buildUniversalSpbFlatChunks(cleanText);
  }

  return cleanText.length > SINGLE_LINE_SPLIT_THRESHOLD_CHARS
    ? splitLongSentenceByBoundary(cleanText, SINGLE_LINE_SPLIT_THRESHOLD_CHARS)
    : [cleanText];
}

async function fetchSingleChunkBlobStrict(
  chunkText: string,
  voice: string,
  signal: AbortSignal,
  lineNo: number,
): Promise<Blob | null> {
  const clean = sanitizeCleanTtsText(chunkText);
  if (!clean) return null;

  const cacheKey = `${voice}::${clean}`;
  const cached = readingChunkBlobCache.get(cacheKey);
  if (cached) return cached;

  let bytes: Uint8Array | null = null;
  for (let retry = 0; retry < 2; retry++) {
    if (signal.aborted) {
      throw createAbortError();
    }
    try {
      bytes = await fetchFastEdgeTtsChunkBytes(clean, voice, signal);
      break;
    } catch (err) {
      if (signal.aborted || (err instanceof Error && err.name === 'AbortError')) {
        throw createAbortError();
      }
      if (retry === 0) {
        await waitAbortable(350, signal);
      } else {
        console.warn(
          `[GPDMEDICINE StrictLineTTS] L.${lineNo} chunk failed after retry:`,
          err,
        );
      }
    }
  }

  if (!bytes || bytes.byteLength === 0) return null;
  const blob = new Blob([bytes as unknown as BlobPart], { type: 'audio/mpeg' });
  setReadingBlobFifoCache(cacheKey, blob);
  return blob;
}

/**
 * 단일 청크 엄격 재생기:
 * - 단일 전역 Audio 인스턴스만 재사용
 * - audio.play()가 resolve된 뒤 실제 ended 이벤트가 발생할 때만 완료
 * - 재생 종료 즉시 ObjectURL revoke + removeAttribute('src') + load()로 디코더 버퍼 완전 해제
 */
async function playSingleChunkStrictly(params: {
  blob: Blob;
  playbackRate: number;
  sessionId: number;
  useSharpCrispEq: boolean;
  isB07LivingHyperMax: boolean;
  polishDialectBlockId?: string;
  signal: AbortSignal;
}): Promise<void> {
  const {
    blob,
    playbackRate,
    sessionId,
    useSharpCrispEq,
    isB07LivingHyperMax,
    polishDialectBlockId,
    signal,
  } = params;

  const objectUrl = URL.createObjectURL(blob);
  const onAbortRevoke = () => revokeObjectUrlSafe(objectUrl);
  signal.addEventListener('abort', onAbortRevoke, { once: true });
  try {
    await playAudioUrlWithGeneration(
      objectUrl,
      playbackRate,
      sessionId,
      useSharpCrispEq,
      isB07LivingHyperMax,
      polishDialectBlockId,
    );
  } finally {
    signal.removeEventListener('abort', onAbortRevoke);
    revokeObjectUrlSafe(objectUrl);
  }
}

/**
 * 독서 탭 엄격 1줄 단위 순차 낭독 엔진 (하이라이트 ↔ 음성 100% 동기화 + OOM 원천 차단):
 * 1) const chunks = buildLineChunks(lineText) 로 현재 행 청크 배열 생성
 * 2) 첫 청크 오디오 fetch 완료 직후 onActiveLine(lineNo) 갱신 & 스크롤
 * 3) 현재 행의 모든 청크가 audio.onended로 완전히 끝날 때까지 절대 다음 행(i + 1)으로 넘어가지 않음
 * 4) 백그라운드 프리페치 큐 최대 크기 = 1 (바로 다음 청크 1개만)
 * 5) 청크 간 휴지 <= 120ms 고정 + 매 청크 종료 즉시 ObjectURL 해제 & 디코더 버퍼 비우기
 */
export async function playReadingLinesWithPrefetchQueue(params: {
  lines: ReadingAudioSourceLine[];
  seqId: number;
  getCurrentSeqId: () => number;
  signal: AbortSignal;
  polishDialectBlockId?: string;
  onActiveLine?: (lineNo: number | null) => void;
  onStatusNotice?: (msg: string) => void;
}): Promise<void> {
  const {
    lines,
    seqId,
    getCurrentSeqId,
    signal,
    polishDialectBlockId,
    onActiveLine,
    onStatusNotice,
  } = params;

  const isCurrent = () => !signal.aborted && getCurrentSeqId() === seqId;

  // 1) 빈 줄 스킵 후 행별 청크 배열 사전 구성 (원래 순서 100% 고정)
  const playlist: Array<{ line: ReadingAudioSourceLine; chunks: string[] }> = [];
  for (const line of lines) {
    const chunks = buildLineChunks(line.text, line.blockId);
    if (chunks.length === 0) continue;
    playlist.push({ line, chunks });
  }
  if (playlist.length === 0) return;

  // 백그라운드 프리페치 슬롯: 최대 1개(바로 다음 청크 1개만) 엄수!
  let singlePrefetch: { key: string; promise: Promise<Blob | null> } | null = null;

  const getOrFetchChunk = (
    chunkText: string,
    voice: string,
    lineNo: number,
  ): Promise<Blob | null> => {
    const key = `${lineNo}::${voice}::${chunkText}`;
    if (singlePrefetch && singlePrefetch.key === key) {
      const p = singlePrefetch.promise;
      singlePrefetch = null;
      return p;
    }
    return fetchSingleChunkBlobStrict(chunkText, voice, signal, lineNo).catch((err) => {
      if (signal.aborted || (err instanceof Error && err.name === 'AbortError')) {
        return null;
      }
      return null;
    });
  };

  const scheduleSingleNextPrefetch = (
    chunkText: string,
    voice: string,
    lineNo: number,
  ): void => {
    if (!isCurrent()) return;
    const key = `${lineNo}::${voice}::${chunkText}`;
    if (singlePrefetch && singlePrefetch.key === key) return;
    const p = fetchSingleChunkBlobStrict(chunkText, voice, signal, lineNo).catch(() => null);
    singlePrefetch = { key, promise: p };
  };

  try {
    // 2) 단일 순차 async for 루프: 현재 행의 모든 청크가 audio.onended로 끝날 때까지 다음 행 진입 절대 금지!
    for (let i = 0; i < playlist.length; i++) {
      if (!isCurrent()) break;

      const { line: currentLine, chunks } = playlist[i];
      const paddedNo = String(currentLine.lineNo).padStart(4, '0');
      const isB07LivingHyperMax =
        currentLine.blockId === 'B07' &&
        getActiveB07BoostLevelForCache() === 'living_spb_hyper_max';
      const effectiveRate = isB07LivingHyperMax
        ? SPB_ARISTOCRAT_PLAYBACK_RATE
        : (currentLine.playbackRate ?? 1.0);

      // 첫 청크 fetch 완료 대기
      const firstBlob = await getOrFetchChunk(chunks[0], currentLine.voice, currentLine.lineNo);
      if (!isCurrent()) break;

      // 첫 청크 오디오 fetch 완료 직후 활성 행 하이라이트 & 자동 스크롤 동기화
      onActiveLine?.(currentLine.lineNo);
      onStatusNotice?.(`🔊 낭독중: L.${paddedNo} (${i + 1}/${playlist.length})`);

      // 현재 행의 모든 청크를 순차 엄격 재생 (모든 청크 ended 전에는 i + 1 절대 진입 금지)
      for (let cIdx = 0; cIdx < chunks.length; cIdx++) {
        if (!isCurrent()) break;

        // 바로 다음 1개 청크만 백그라운드 프리페치 (최대 1개 슬롯 엄수)
        if (cIdx + 1 < chunks.length) {
          scheduleSingleNextPrefetch(chunks[cIdx + 1], currentLine.voice, currentLine.lineNo);
        } else if (i + 1 < playlist.length) {
          const nextItem = playlist[i + 1];
          scheduleSingleNextPrefetch(nextItem.chunks[0], nextItem.line.voice, nextItem.line.lineNo);
        }

        const chunkBlob =
          cIdx === 0
            ? firstBlob
            : await getOrFetchChunk(chunks[cIdx], currentLine.voice, currentLine.lineNo);

        if (!isCurrent()) break;

        if (chunkBlob) {
          await playSingleChunkStrictly({
            blob: chunkBlob,
            playbackRate: effectiveRate,
            sessionId: seqId,
            useSharpCrispEq: Boolean(currentLine.useSharpCrispEq),
            isB07LivingHyperMax,
            polishDialectBlockId,
            signal,
          });
        }

        if (!isCurrent()) break;

        // 청크 사이 휴지: 120ms 이하로 짧게 고정
        if (cIdx < chunks.length - 1) {
          await waitAbortable(FAST_READING_INTER_CHUNK_PAUSE_MS, signal).catch(() => undefined);
        }
      }
    }
  } finally {
    singlePrefetch = null;
  }
}
