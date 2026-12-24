import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import { OfflineBanner } from './components/OfflineBanner.tsx';
import './index.css';

createRoot(document.getElementById('root')!).render(
  <>
    <OfflineBanner />
    <App />
  </>
);
