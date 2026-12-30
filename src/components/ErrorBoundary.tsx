import React from 'react';
import { AlertTriangle, RefreshCw, Home, Trash2 } from 'lucide-react';

interface ErrorBoundaryProps {
  children: React.ReactNode;
  variant?: 'fullscreen' | 'section';
  label?: string;
  resetKey?: string;
}

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

async function clearServiceWorkersAndCaches(): Promise<void> {
  try {
    if ('serviceWorker' in navigator) {
      const regs = await navigator.serviceWorker.getRegistrations();
      await Promise.all(regs.map((r) => r.unregister().catch(() => false)));
    }
  } catch {
    // Ignore SW cleanup errors in restricted webviews
  }
  try {
    if ('caches' in window) {
      const keys = await caches.keys();
      await Promise.all(keys.map((k) => caches.delete(k).catch(() => false)));
    }
  } catch {
    // Ignore cache cleanup errors in restricted webviews
  }
}

type ComponentBase<P, S> = {
  new (props: P): {
    props: P;
    state: S;
    setState: (nextState: Partial<S>) => void;
    render(): React.ReactNode;
  };
};

const BaseComponent = React.Component as unknown as ComponentBase<
  ErrorBoundaryProps,
  ErrorBoundaryState
>;

class ErrorBoundary extends BaseComponent {
  state: ErrorBoundaryState = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error?.message || 'Something went wrong.',
    };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo) {
    console.error('App ErrorBoundary caught:', error, info?.componentStack);
  }

  componentDidUpdate(prevProps: ErrorBoundaryProps) {
    if (
      this.state.hasError &&
      this.props.resetKey !== undefined &&
      prevProps.resetKey !== this.props.resetKey
    ) {
      this.setState({ hasError: false, message: '' });
    }
  }

  private handleReset = () => {
    this.setState({ hasError: false, message: '' });
  };

  private handleHardReload = () => {
    void clearServiceWorkersAndCaches().finally(() => {
      window.location.reload();
    });
  };

  render() {
    if (this.state.hasError) {
      const isSection = this.props.variant === 'section';
      let friendly =
        'कुछ तकनीकी समस्या आई है। कृपया दोबारा प्रयास करें या कैश साफ़ करके रीलोड करें।';
      if (this.state.message.includes('Missing or insufficient permissions')) {
        friendly =
          'Access permission nahi hai ya yeh business profile abhi active nahi hai.';
      } else if (this.state.message.includes('Quota exceeded')) {
        friendly =
          'Daily database limit poori ho chuki hai. Kal fir koshish karein.';
      }

      if (isSection) {
        return (
          <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 my-3 w-full">
            <div className="bg-amber-50/50 rounded-2xl border border-amber-300 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-sm">
              <div className="flex items-start gap-2.5 min-w-0">
                <AlertTriangle className="h-5 w-5 text-amber-600 flex-shrink-0 mt-0.5" />
                <div className="min-w-0">
                  <p className="text-xs font-black text-brand-navy">
                    {this.props.label || 'यह सेक्शन अभी लोड नहीं हो सका'}
                  </p>
                  <p className="text-[11px] font-medium text-slate-600">
                    बाकी वेबसाइट सही चल रही है। कृपया Retry दबाएँ।
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2 flex-shrink-0">
                <button
                  type="button"
                  onClick={this.handleReset}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-brand-green hover:bg-emerald-700 text-white text-[11px] font-black uppercase tracking-wider transition-colors"
                >
                  <RefreshCw className="h-3.5 w-3.5" /> Retry
                </button>
                <button
                  type="button"
                  onClick={this.handleHardReload}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-brand-navy hover:bg-slate-800 text-white text-[11px] font-black uppercase tracking-wider transition-colors"
                >
                  <Trash2 className="h-3.5 w-3.5" /> Reload
                </button>
              </div>
            </div>
          </div>
        );
      }

      return (
        <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-white rounded-3xl p-8 shadow-2xl border border-slate-200 text-center">
            <div className="w-16 h-16 bg-amber-50 text-amber-500 rounded-2xl flex items-center justify-center mx-auto mb-5">
              <AlertTriangle className="h-8 w-8" />
            </div>
            <h2 className="text-xl font-black text-brand-navy uppercase tracking-tight mb-2">
              Unable to Load View
            </h2>
            <p className="text-sm text-slate-600 font-medium mb-6 leading-relaxed">
              {friendly}
            </p>
            <div className="flex flex-col sm:flex-row gap-2.5">
              <button
                type="button"
                onClick={this.handleHardReload}
                className="flex-1 py-3 px-4 bg-brand-navy text-white rounded-xl font-black text-xs uppercase tracking-widest flex items-center justify-center gap-2 hover:bg-brand-navy/90 transition-all"
              >
                <RefreshCw className="h-4 w-4" /> Clear Cache & Reload
              </button>
              <button
                type="button"
                onClick={() => {
                  this.setState({ hasError: false, message: '' });
                  window.location.href = '/';
                }}
                className="flex-1 py-3 px-4 bg-brand-green text-white rounded-xl font-black text-xs uppercase tracking-widest flex items-center justify-center gap-2 hover:bg-emerald-600 transition-all"
              >
                <Home className="h-4 w-4" /> Home
              </button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

export default ErrorBoundary;
