import React from 'react';
import { AlertTriangle, RefreshCw, Home } from 'lucide-react';

interface ErrorBoundaryProps {
  children: React.ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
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
      message: error.message || 'Something went wrong.',
    };
  }

  componentDidCatch(error: Error) {
    console.error('App ErrorBoundary caught:', error);
  }

  render() {
    if (this.state.hasError) {
      let friendly =
        'Kuch technical samasya aayi hai. Kripya page reload karein.';
      if (this.state.message.includes('Missing or insufficient permissions')) {
        friendly =
          'Access permission nahi hai ya yeh business profile abhi active nahi hai.';
      } else if (this.state.message.includes('Quota exceeded')) {
        friendly =
          'Daily database limit poori ho chuki hai. Kal fir koshish karein.';
      }

      return (
        <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-white rounded-3xl p-8 shadow-2xl border border-slate-100 text-center">
            <div className="w-16 h-16 bg-amber-50 text-amber-500 rounded-2xl flex items-center justify-center mx-auto mb-5">
              <AlertTriangle className="h-8 w-8" />
            </div>
            <h2 className="text-xl font-black text-brand-navy uppercase tracking-tight mb-2">
              Unable to Load View
            </h2>
            <p className="text-sm text-slate-500 font-medium mb-6 leading-relaxed">
              {friendly}
            </p>
            <div className="flex gap-3">
              <button
                onClick={() => window.location.reload()}
                className="flex-1 py-3 bg-brand-navy text-white rounded-xl font-black text-xs uppercase tracking-widest flex items-center justify-center gap-2 hover:bg-brand-navy/90 transition-all"
              >
                <RefreshCw className="h-4 w-4" /> Reload
              </button>
              <button
                onClick={() => {
                  this.setState({ hasError: false, message: '' });
                  window.location.href = '/';
                }}
                className="flex-1 py-3 bg-brand-green text-white rounded-xl font-black text-xs uppercase tracking-widest flex items-center justify-center gap-2 hover:bg-emerald-600 transition-all"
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
