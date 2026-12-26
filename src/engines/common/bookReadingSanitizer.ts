/**
 * 금수봉황룡 · GPDMEDICINE
 * 37종 전 사투리 독서 탭 전용 '책읽기(문학 낭독체)' 정제기
 * - 구랄 사투리 맨 앞 'Hej' 및 전 사투리 강제 구어체 추임새 접두사 원천 차단
 * - 원문의 서사를 유지하면서 음운(P2G)·지역 어휘·억양만 살리는 문학 낭독체 통일
 */

const FORBIDDEN_BOOK_PREFIX_PATTERNS: RegExp[] = [
  // 구랄(Goral) / 폴란드 4대 방언 문두 강제 추임새 제거
  /^\s*(?:hej|heej|ej|hejka|no\s+hej|tej|słuchej|sluchej|łoj|loj)\s*[,!.:—-]*\s+/iu,
  // 기타 사투리에서 원문에 없는데 강제 주입되는 대화형 추임새·인사말 제거
  /^\s*(?:¡?oye|¡?che|ehi|servus|grüß\s+gott|gruess\s+gott|moin|eh\s+bien|слушай|эй|hey|yo|vea|no)\s*[,!.:—-]+\s+/iu,
];

export interface BookSanitizeOptions {
  /** 원본 텍스트(원문에 실제로 해당 감탄사가 있는 경우는 보존 가능) */
  originalSourceText?: string;
  /** 사투리 블록 ID (예: 'B05', 'B07', 'GORAL', 등) */
  dialectId?: string;
  /** 강제 책읽기 모드 여부 (독서 탭에서는 항상 true) */
  isBookReadingMode: boolean;
}

export function sanitizeForBookReading(
  translatedText: string,
  options: BookSanitizeOptions,
): string {
  if (!translatedText) return '';
  let result = translatedText.trim();

  if (!options.isBookReadingMode) {
    return result;
  }

  const origLower = (options.originalSourceText ?? '').trim().toLowerCase();
  const isGoral =
    options.dialectId === 'B05' ||
    options.dialectId === 'B05_podhale_goral' ||
    options.dialectId?.toUpperCase() === 'GORAL';

  // 반복 적용으로 중첩 추임새까지 안전 정제 (최대 3회)
  for (let pass = 0; pass < 3; pass++) {
    let strippedThisPass = false;
    for (const pattern of FORBIDDEN_BOOK_PREFIX_PATTERNS) {
      const match = result.match(pattern);
      if (match) {
        const matchedWord = match[0]
          .trim()
          .toLowerCase()
          .replace(/^[¡¿]+/g, '')
          .replace(/[,!.:—-]+$/g, '')
          .trim();
        const origNormalized = origLower.replace(/^[¡¿]+/g, '');
        // 구랄의 문두 Hej/Ej/Hejka 또는 원문에 없던 강제 추임새는 무조건 삭제
        const forceStripGoralHej = isGoral && /^(?:hej|heej|ej|hejka|no\s+hej)$/i.test(matchedWord);
        if (forceStripGoralHej || !origNormalized.startsWith(matchedWord)) {
          const next = result.replace(pattern, '').trim();
          if (next.length > 0) {
            result = next;
            strippedThisPass = true;
          }
        }
      }
    }
    if (!strippedThisPass) break;
  }

  // 접두사 제거 후 첫 글자가 소문자로 남았을 경우 문장 첫 글자 대문자 복원 (라틴/키릴/폴란드 문자)
  if (result.length > 0 && /^[a-zа-яёąćęłńóśźżäöüßéèêàáíóúñ]/u.test(result)) {
    result = result.charAt(0).toUpperCase() + result.slice(1);
  }

  return result;
}

export const sanitizeBookReadingText = sanitizeForBookReading;
