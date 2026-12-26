import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import { AppErrorBoundary } from './components/AppErrorBoundary';
import './styles.css';

declare global {
  interface Window {
    __MDS_BOOT_MOUNTED__?: boolean;
    __MDS_SHOW_BOOT_DIAGNOSTIC__?: (title: string, message: string, stack?: string) => void;
  }
}

function showFatalDiagnosticOverlay(title: string, message: string, stack?: string): void {
  if (typeof window !== 'undefined' && typeof window.__MDS_SHOW_BOOT_DIAGNOSTIC__ === 'function') {
    window.__MDS_SHOW_BOOT_DIAGNOSTIC__(title, message, stack);
    return;
  }
  if (typeof document === 'undefined') return;
  const existing = document.getElementById('mds-fatal-boot-overlay');
  if (existing) existing.remove();

  const overlay = document.createElement('div');
  overlay.id = 'mds-fatal-boot-overlay';
  overlay.setAttribute('role', 'alert');
  overlay.style.cssText =
    'position:fixed;inset:0;z-index:2147483647;background:#0b1020;color:#f8fafc;padding:24px 16px;' +
    'font-family:system-ui,-apple-system,sans-serif;overflow-y:auto;display:flex;align-items:center;justify-content:center;';

  const card = document.createElement('div');
  card.style.cssText =
    'width:100%;max-width:560px;background:#131b31;border:1px solid #ef4444;border-radius:16px;padding:20px;';

  const heading = document.createElement('h2');
  heading.textContent = `🛡️ ${title}`;
  heading.style.cssText = 'margin:0 0 10px 0;font-size:18px;color:#ffffff;';

  const msgEl = document.createElement('pre');
  msgEl.textContent = `${message}${stack ? `\n\n${stack}` : ''}`;
  msgEl.style.cssText =
    'background:#0a0f1d;border:1px solid #334155;border-radius:10px;padding:12px;color:#fecaca;' +
    'font-size:12px;white-space:pre-wrap;word-break:break-word;max-height:240px;overflow-y:auto;margin:0 0 16px 0;';

  const resetBtn = document.createElement('button');
  resetBtn.type = 'button';
  resetBtn.textContent = '🔄 로컬 캐시 초기화 후 재부팅';
  resetBtn.style.cssText =
    'width:100%;min-height:48px;border:none;border-radius:12px;background:#ef4444;color:#ffffff;' +
    'font-size:14px;font-weight:800;cursor:pointer;';
  resetBtn.onclick = () => {
    try {
      window.localStorage.clear();
    } catch {
      // ignore
    }
    try {
      window.sessionStorage.clear();
    } catch {
      // ignore
    }
    window.location.reload();
  };

  card.appendChild(heading);
  card.appendChild(msgEl);
  card.appendChild(resetBtn);
  overlay.appendChild(card);
  document.body.appendChild(overlay);
}

if (typeof window !== 'undefined') {
  const dispatchRuntimeRecovery = (message: string) => {
    try {
      window.dispatchEvent(
        new CustomEvent('gpdmedicine:runtime-recovery', {
          detail: { message },
        }),
      );
    } catch {
      // ignore CustomEvent errors
    }
  };

  window.addEventListener('error', (event: ErrorEvent) => {
    const error = event.error;
    const errText =
      error instanceof Error
        ? `${error.name}: ${error.message}`
        : `${String(event.message || 'Runtime Error')} (${event.filename ?? ''}:${event.lineno ?? 0})`;
    const stack =
      error instanceof Error && error.stack ? error.stack.split('\n').slice(0, 8).join('\n') : '';
    console.error('[GPDMEDICINE global error guard]', errText, error);
    if (!window.__MDS_BOOT_MOUNTED__) {
      showFatalDiagnosticOverlay('부팅 스크립트 오류 감지', errText, stack);
      return;
    }
    // 크래시 전파 차단 + 자동 복구 토스트 트리거
    event.preventDefault();
    dispatchRuntimeRecovery('🛡️ 일시적 오류를 자동 복구했습니다.');
  });

  window.addEventListener('unhandledrejection', (event: PromiseRejectionEvent) => {
    const reason = event.reason;
    const errText =
      reason instanceof Error
        ? `${reason.name}: ${reason.message}`
        : String(reason ?? 'Unhandled Promise Rejection');
    const stack =
      reason instanceof Error && reason.stack ? reason.stack.split('\n').slice(0, 8).join('\n') : '';
    console.error('[GPDMEDICINE unhandledrejection guard]', errText, reason);
    if (!window.__MDS_BOOT_MOUNTED__) {
      showFatalDiagnosticOverlay('부팅 비동기 오류 감지', errText, stack);
      return;
    }
    event.preventDefault();
    if (reason instanceof Error && reason.name === 'AbortError') return;
    dispatchRuntimeRecovery('🛡️ 비동기 요청을 안전 복구했습니다.');
  });
}

try {
  const rootEl = document.getElementById('root');
  if (!rootEl) {
    throw new Error('#root 마운트 컨테이너를 찾을 수 없습니다.');
  }
  createRoot(rootEl).render(
    <StrictMode>
      <AppErrorBoundary>
        <App />
      </AppErrorBoundary>
    </StrictMode>,
  );
  if (typeof window !== 'undefined') {
    window.__MDS_BOOT_MOUNTED__ = true;
  }
} catch (bootErr) {
  const msg = bootErr instanceof Error ? `${bootErr.name}: ${bootErr.message}` : String(bootErr);
  const stack =
    bootErr instanceof Error && bootErr.stack ? bootErr.stack.split('\n').slice(0, 8).join('\n') : '';
  console.error('[GPDMEDICINE Root Mount Crash]', bootErr);
  showFatalDiagnosticOverlay('React 마운트 실패', msg, stack);
}
