import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import { ErrorBoundary } from './components/ErrorBoundary.tsx';
import './index.css';

const rootEl = document.getElementById('root');

if (rootEl) {
  // Fallback diagnostic if an uncaught error prevents initial mount on a phone browser
  const showFallback = (reason: string) => {
    if (rootEl.childElementCount > 0) return;
    rootEl.innerHTML = '';
    const wrap = document.createElement('div');
    wrap.style.cssText =
      'min-height:100vh;display:flex;align-items:center;justify-content:center;padding:20px;background:#F4F4F2;color:#141416;font-family:system-ui,-apple-system,sans-serif;';
    const card = document.createElement('div');
    card.style.cssText =
      'max-width:420px;width:100%;background:#fff;border:1px solid #E2E2DC;border-radius:12px;padding:20px;';
    const title = document.createElement('h1');
    title.style.cssText = 'margin:0 0 8px;font-size:17px;font-weight:700;';
    title.textContent = 'NameLab could not start';
    const msg = document.createElement('p');
    msg.style.cssText = 'margin:0 0 12px;font-size:13px;color:#52525B;word-break:break-word;';
    msg.textContent = reason || 'Unexpected error while loading the app.';
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.textContent = 'Reload Page';
    btn.style.cssText =
      'padding:9px 14px;border:0;border-radius:8px;background:#141416;color:#fff;font-size:13px;font-weight:600;';
    btn.onclick = () => window.location.reload();
    card.append(title, msg, btn);
    wrap.append(card);
    rootEl.append(wrap);
  };

  window.addEventListener('error', (e) => {
    if (rootEl.childElementCount === 0) {
      showFallback(e.message || 'JavaScript error during startup.');
    }
  });
  window.addEventListener('unhandledrejection', (e) => {
    if (rootEl.childElementCount === 0) {
      const reason = e.reason instanceof Error ? e.reason.message : String(e.reason ?? '');
      showFallback(reason || 'Startup request failed.');
    }
  });

  try {
    createRoot(rootEl).render(
      <ErrorBoundary>
        <App />
      </ErrorBoundary>
    );
  } catch (err) {
    showFallback(err instanceof Error ? err.message : String(err));
  }
}
