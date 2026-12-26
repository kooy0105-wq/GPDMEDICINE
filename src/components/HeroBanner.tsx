import { useState } from 'react';
import phoenixDragonBannerWebp from '../assets/phoenix_dragon_banner.webp';
import { APP_VERSION } from '../engine/mdsSpecs';

interface HeroBannerProps {
  activeBlockCount: number;
  edgeEnabled: boolean;
  cacheCount: number;
  activePlayingLabel: string | null;
  statusNotice: string;
}

export function HeroBanner({
  activeBlockCount,
  edgeEnabled,
  cacheCount,
  activePlayingLabel,
  statusNotice,
}: HeroBannerProps) {
  const [bannerSrc, setBannerSrc] = useState<string>(phoenixDragonBannerWebp);
  const [imgFailed, setImgFailed] = useState<boolean>(false);

  const handleBannerImgError = () => {
    if (bannerSrc === phoenixDragonBannerWebp) {
      setBannerSrc('./phoenix_dragon_banner.webp');
    } else if (bannerSrc === './phoenix_dragon_banner.webp') {
      setBannerSrc('./assets/aistudio/phoenix-dragon-2d-ice-classic-loop-12.0s_04ff1e83.webp');
    } else {
      setImgFailed(true);
    }
  };

  return (
    <section className="mds-hero-section" aria-label="금수봉황룡 · GPDMEDICINE 메인 타이틀 배너">
      <div className="mds-phoenix-viewport">
        {!imgFailed ? (
          <img
            src={bannerSrc}
            alt="금수봉황룡 · GPDMEDICINE 메인 로고 배너"
            onError={handleBannerImgError}
            className="mds-phoenix-banner-img"
          />
        ) : (
          <div className="mds-phoenix-text-fallback" role="img" aria-label="금수봉황룡 · GPDMEDICINE">
            <span className="mds-phoenix-fallback-ko">금수봉황룡</span>
            <span className="mds-phoenix-fallback-en">GPDMEDICINE {APP_VERSION}</span>
          </div>
        )}
      </div>

      <div className="mds-status-strip mds-hero-title-stack">
        {/* 1줄: 메인 타이틀 '금수봉황룡' (대형 황금 그라데이션 + 드롭섀도우) */}
        <h1 className="mds-hero-main-title">금수봉황룡</h1>

        {/* 2줄: 영문 서브타이틀 'GPDMEDICINE V1.00' */}
        <p className="mds-hero-en-subtitle">GPDMEDICINE {APP_VERSION}</p>

        {/* 3줄: 상태 배지 (타이틀 영역 침범 금지, flex-wrap gap-2) */}
        <div className="mds-hero-badges-row">
          <span
            className="mds-pastel-badge"
            style={{ backgroundColor: edgeEnabled ? '#A8E6CF' : '#FFCBC1' }}
          >
            {edgeEnabled ? 'Worker Direct' : 'Fallback'}
          </span>
          <span className="mds-pastel-badge" style={{ backgroundColor: '#C7F2E3' }}>
            {activeBlockCount} / 49블록 활성
          </span>
          {activePlayingLabel && (
            <span className="mds-pastel-badge" style={{ backgroundColor: '#FFF0C2' }}>
              ▶ {activePlayingLabel}
            </span>
          )}
        </div>

        <div className="mds-hero-meta-row">
          <span className="mds-hero-meta-text">
            독서 중심 4대 탭 연동 · 49블록(7×7) 사투리·고전 P2G · 캐시 {cacheCount}건
          </span>
          {statusNotice && <span className="mds-hero-notice-text">{statusNotice}</span>}
        </div>
      </div>
    </section>
  );
}
