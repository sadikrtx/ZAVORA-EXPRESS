import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import { ErrorBoundary } from './components/ErrorBoundary.tsx';
import { OfflineBanner } from './components/OfflineBanner.tsx';
import './index.css';

createRoot(document.getElementById('root')!).render(
  <ErrorBoundary
    titleBn="পেজটি লোড করতে সমস্যা হয়েছে"
    descriptionBn="একটি অপ্রত্যাশিত ত্রুটি ঘটেছে। অনুগ্রহ করে আবার চেষ্টা করুন বা হোমপেজে ফিরে যান।"
  >
    <OfflineBanner />
    <App />
  </ErrorBoundary>
);
