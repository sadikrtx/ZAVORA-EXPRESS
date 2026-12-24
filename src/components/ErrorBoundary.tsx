import React from 'react';
import { AlertTriangle, RefreshCw, Home } from 'lucide-react';

interface ErrorBoundaryProps {
  children: React.ReactNode;
  titleBn?: string;
  descriptionBn?: string;
  onGoHome?: () => void;
}

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error?.message || '',
    };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo) {
    console.error('UI ErrorBoundary caught an error:', error, info?.componentStack);
  }

  handleRetry = () => {
    this.setState({ hasError: false, message: '' });
  };

  render() {
    if (!this.state.hasError) {
      return this.props.children;
    }

    const title = this.props.titleBn || 'ড্যাশবোর্ড লোড করতে সমস্যা হয়েছে';
    const description =
      this.props.descriptionBn ||
      'একটি অপ্রত্যাশিত ত্রুটির কারণে পেজটি দেখানো যায়নি। অনুগ্রহ করে আবার চেষ্টা করুন।';

    return (
      <div
        role="alert"
        data-testid="error-boundary-fallback"
        className="min-h-screen bg-[#F8FAFC] text-[#0F172A] flex items-center justify-center p-6"
      >
        <div className="w-full max-w-md bg-white border border-[#E2E8F0] rounded-2xl shadow-sm p-6 sm:p-8 text-center space-y-5">
          <div className="w-12 h-12 rounded-2xl bg-red-50 border border-red-200 text-[#990000] flex items-center justify-center mx-auto">
            <AlertTriangle className="w-6 h-6" />
          </div>
          <div className="space-y-2">
            <h1 className="text-lg font-bold text-[#0F172A]">{title}</h1>
            <p className="text-sm text-[#64748B] leading-relaxed">{description}</p>
          </div>
          <div className="flex flex-col sm:flex-row gap-2.5 justify-center pt-1">
            <button
              type="button"
              onClick={this.handleRetry}
              data-testid="error-boundary-retry-btn"
              className="px-5 py-2.5 rounded-xl bg-[#990000] hover:bg-[#7A0000] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer transition-colors"
            >
              <RefreshCw className="w-4 h-4" />
              <span>আবার চেষ্টা করুন</span>
            </button>
            <button
              type="button"
              onClick={() => {
                if (this.props.onGoHome) {
                  this.setState({ hasError: false, message: '' });
                  this.props.onGoHome();
                } else {
                  window.location.href = '/';
                }
              }}
              className="px-5 py-2.5 rounded-xl border border-[#CBD5E1] bg-white hover:bg-slate-50 text-[#334155] text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer transition-colors"
            >
              <Home className="w-4 h-4" />
              <span>হোমে ফিরুন</span>
            </button>
          </div>
        </div>
      </div>
    );
  }
}
