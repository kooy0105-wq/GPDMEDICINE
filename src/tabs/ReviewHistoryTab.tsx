import { useState } from 'react';
import {
  getBlockSpec,
  type FavoriteWordEntry,
  type ReviewHistoryEntry,
  type StudyNoteEntry,
} from '../engine/mdsSpecs';

interface ReviewHistoryTabProps {
  reviewHistory: ReviewHistoryEntry[];
  favoriteWords: FavoriteWordEntry[];
  studyNotes?: StudyNoteEntry[];
  cachedKeyCount: number;
  onRestoreHistory: (entry: ReviewHistoryEntry, openGrammar?: boolean) => void;
  onReplayHistory: (entry: ReviewHistoryEntry) => void;
  onDeleteHistory: (id: string) => void;
  onPlayFavorite: (fav: FavoriteWordEntry) => void;
  onDeleteFavorite: (id: string) => void;
  onPlayStudyNote?: (note: StudyNoteEntry) => void;
  onDeleteStudyNote?: (id: string) => void;
}

export function ReviewHistoryTab({
  reviewHistory,
  favoriteWords,
  studyNotes = [],
  cachedKeyCount,
  onRestoreHistory,
  onReplayHistory,
  onDeleteHistory,
  onPlayFavorite,
  onDeleteFavorite,
  onPlayStudyNote,
  onDeleteStudyNote,
}: ReviewHistoryTabProps) {
  const [subTab, setSubTab] = useState<'notes' | 'history' | 'favorites'>(
    studyNotes.length > 0 ? 'notes' : 'history',
  );

  return (
    <div className="mds-tab-stack">
      <section className="mds-panel" style={{ ['--card-pastel' as string]: '#E3D5F9' }}>
        <div className="mds-row-between mds-wrap-gap">
          <div>
            <h2 className="mds-section-title">복습 기록 · 독서/과외 노트 · 즐겨찾기 단어장</h2>
            <p className="mds-helper-text">
              독서 북마크, 문법/회화 과외 오답·핵심 표현, TTS테스트 이력 및 단어장이 로컬 저장소에 영구 보관됩니다. (세션 오디오 캐시 {cachedKeyCount}건)
            </p>
          </div>
          <div className="mds-chip-row">
            <button
              type="button"
              className={`mds-filter-chip ${subTab === 'notes' ? 'active' : ''}`}
              style={subTab === 'notes' ? { backgroundColor: '#C1F0F6' } : undefined}
              onClick={() => setSubTab('notes')}
            >
              📌 독서·과외 노트 ({studyNotes.length})
            </button>
            <button
              type="button"
              className={`mds-filter-chip ${subTab === 'history' ? 'active' : ''}`}
              style={subTab === 'history' ? { backgroundColor: '#E3D5F9' } : undefined}
              onClick={() => setSubTab('history')}
            >
              🕒 번역·합성 이력 ({reviewHistory.length})
            </button>
            <button
              type="button"
              className={`mds-filter-chip ${subTab === 'favorites' ? 'active' : ''}`}
              style={subTab === 'favorites' ? { backgroundColor: '#FFF0C2' } : undefined}
              onClick={() => setSubTab('favorites')}
            >
              ★ 즐겨찾기 단어장 ({favoriteWords.length})
            </button>
          </div>
        </div>
      </section>

      {subTab === 'notes' ? (
        <section className="mds-panel" style={{ ['--card-pastel' as string]: '#C1F0F6' }}>
          {studyNotes.length === 0 ? (
            <p className="mds-helper-text">
              저장된 독서·과외 복습 노트가 없습니다. [독서] 탭 북마크, [문법교육] 마스터 저장, [생활회화] 요약 리포트에서 원클릭으로 추가하세요.
            </p>
          ) : (
            <div className="mds-history-list">
              {studyNotes.map((note) => {
                const isOrig = note.blockId === 'ORIG' || note.blockId === 'KO';
                const spec = isOrig ? null : getBlockSpec(note.blockId);
                return (
                  <article key={note.id} className="mds-history-item">
                    <div className="mds-row-between mds-wrap-gap">
                      <div className="mds-card-title-group">
                        <span
                          className="mds-pastel-badge"
                          style={{ backgroundColor: spec ? spec.pastelHex : '#DFD3FF' }}
                        >
                          {note.badgeLabel}
                        </span>
                        {spec && (
                          <span className="mds-pastel-badge" style={{ backgroundColor: '#D6E6F2' }}>
                            {spec.gridSlot} {spec.nameKo}
                          </span>
                        )}
                        <span className="mds-muted-tag">
                          {new Date(note.createdAtMs).toLocaleString('ko-KR')}
                        </span>
                      </div>
                      <div className="mds-card-actions">
                        <button
                          type="button"
                          className="mds-mini-btn"
                          style={{ backgroundColor: '#C7F2E3' }}
                          onClick={() => onPlayStudyNote?.(note)}
                        >
                          🔊 원어민 재생
                        </button>
                        <button
                          type="button"
                          className="mds-mini-btn"
                          style={{ backgroundColor: '#FFCBC1' }}
                          onClick={() => onDeleteStudyNote?.(note.id)}
                        >
                          삭제
                        </button>
                      </div>
                    </div>
                    <div className="mds-history-source">{note.sourceText}</div>
                    <div
                      className={`mds-history-target ${spec?.isRtl ? 'arabic-rtl' : ''}`}
                      dir={spec?.isRtl ? 'rtl' : 'ltr'}
                    >
                      {note.targetDisplayText}
                    </div>
                    <div className="mds-helper-text">📝 {note.noteKo}</div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      ) : subTab === 'history' ? (
        <section className="mds-panel" style={{ ['--card-pastel' as string]: '#E3D5F9' }}>
          {reviewHistory.length === 0 ? (
            <p className="mds-helper-text">
              아직 복습 이력이 없습니다. [TTS테스트] 탭에서 번역·재생하면 자동으로 기록됩니다.
            </p>
          ) : (
            <div className="mds-history-list">
              {reviewHistory.map((entry) => {
                const spec = getBlockSpec(entry.selectedBlockId);
                return (
                  <article key={entry.id} className="mds-history-item">
                    <div className="mds-row-between mds-wrap-gap">
                      <div className="mds-card-title-group">
                        <span className="mds-pastel-badge" style={{ backgroundColor: spec.pastelHex }}>
                          {spec.gridSlot}/{spec.id} {spec.nameKo}
                        </span>
                        <span className="mds-muted-tag">
                          {new Date(entry.timestampMs).toLocaleString('ko-KR')}
                        </span>
                      </div>
                      <div className="mds-card-actions">
                        <button
                          type="button"
                          className="mds-mini-btn"
                          style={{ backgroundColor: '#C7F2E3' }}
                          onClick={() => onReplayHistory(entry)}
                        >
                          ▶ 재생
                        </button>
                        <button
                          type="button"
                          className="mds-mini-btn"
                          style={{ backgroundColor: '#FFE4C4' }}
                          onClick={() => onRestoreHistory(entry, false)}
                        >
                          TTS 복원
                        </button>
                        <button
                          type="button"
                          className="mds-mini-btn"
                          style={{ backgroundColor: '#F9D5E5' }}
                          onClick={() => onRestoreHistory(entry, true)}
                        >
                          문법교육
                        </button>
                        <button
                          type="button"
                          className="mds-mini-btn"
                          style={{ backgroundColor: '#FFCBC1' }}
                          onClick={() => onDeleteHistory(entry.id)}
                        >
                          삭제
                        </button>
                      </div>
                    </div>
                    <div className="mds-history-source">{entry.bundle.koreanText}</div>
                    <div
                      className={`mds-history-target ${spec.isRtl ? 'arabic-rtl' : ''}`}
                      dir={spec.isRtl ? 'rtl' : 'ltr'}
                    >
                      {entry.previewText}
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      ) : (
        <section className="mds-panel" style={{ ['--card-pastel' as string]: '#FFF0C2' }}>
          {favoriteWords.length === 0 ? (
            <p className="mds-helper-text">
              저장된 즐겨찾기 단어가 없습니다. [독서], [단어], [문법교육], [생활회화] 탭에서 ★ 버튼을 눌러 추가하세요.
            </p>
          ) : (
            <div className="mds-fav-grid">
              {favoriteWords.map((fav) => {
                const isRtl = fav.blockId !== 'KO' && fav.blockId !== 'ORIG' && getBlockSpec(fav.blockId).isRtl;
                const blockColor =
                  fav.blockId === 'KO' || fav.blockId === 'ORIG'
                    ? '#FFE0EB'
                    : getBlockSpec(fav.blockId).pastelHex;
                return (
                  <article key={fav.id} className="mds-history-item">
                    <div className="mds-row-between">
                      <div className="mds-card-title-group">
                        <span className="mds-pastel-badge" style={{ backgroundColor: blockColor }}>
                          {fav.blockId}
                        </span>
                        <span
                          className="mds-pastel-badge"
                          style={{ backgroundColor: fav.posPastelHex }}
                        >
                          {fav.posLabel}
                        </span>
                      </div>
                      <div className="mds-card-actions">
                        <button
                          type="button"
                          className="mds-mini-btn"
                          style={{ backgroundColor: '#C7F2E3' }}
                          onClick={() => onPlayFavorite(fav)}
                        >
                          🔊 발음
                        </button>
                        <button
                          type="button"
                          className="mds-mini-btn"
                          style={{ backgroundColor: '#FFCBC1' }}
                          onClick={() => onDeleteFavorite(fav.id)}
                        >
                          삭제
                        </button>
                      </div>
                    </div>
                    <div
                      className={`mds-fav-word ${isRtl ? 'arabic-rtl' : ''}`}
                      dir={isRtl ? 'rtl' : 'ltr'}
                    >
                      {fav.word}
                    </div>
                    <div className="mds-helper-text">
                      뜻: {fav.meaning} · 화자: {fav.voice}
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      )}
    </div>
  );
}
