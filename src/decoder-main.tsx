import { createRoot } from 'react-dom/client';
import DecoderApp from './DecoderApp.tsx';
import { ErrorBoundary } from './components/ErrorBoundary.tsx';
import './index.css';

const rootEl = document.getElementById('root');
if (rootEl) {
  createRoot(rootEl).render(
    <ErrorBoundary>
      <DecoderApp />
    </ErrorBoundary>
  );
}
