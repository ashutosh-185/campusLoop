import { Component, type ErrorInfo, type ReactNode } from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

function extractReadableError(raw: string): string {
  try {
    const parsed = JSON.parse(raw) as { error?: string; operationType?: string; path?: string };
    if (parsed && typeof parsed.error === 'string') {
      if (parsed.error.toLowerCase().includes('quota exceeded')) {
        return 'Daily database quota exceeded. Please try again after midnight Pacific or upgrade your Firebase plan.';
      }
      if (parsed.error.toLowerCase().includes('permission')) {
        return `Database permission denied (${parsed.operationType || 'access'} on ${parsed.path || 'record'}). Please verify you are signed in with the right account.`;
      }
      return parsed.error;
    }
  } catch {
    // plain string error
  }
  return raw || 'An unexpected error occurred while communicating with the database.';
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  public state: ErrorBoundaryState = {
    hasError: false,
    message: '',
  };

  public static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: extractReadableError(error.message),
    };
  }

  public componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error('Application ErrorBoundary caught:', error, info);
  }

  private handleReset = () => {
    this.setState({ hasError: false, message: '' });
    window.location.href = '/';
  };

  public render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#F8F5ED] sketchbook-grid text-[#202020] flex items-center justify-center px-4">
          <div className="max-w-md w-full glass-modal liquid-iridescent-edge rounded-3xl p-6 sm:p-8 space-y-5 text-center">
            <div className="w-12 h-12 rounded-2xl glass-tint-pink border border-white/85 text-[#202020] flex items-center justify-center mx-auto paper-shadow-sm">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <div className="space-y-2">
              <span className="font-hand text-xl font-bold text-[#555555] block">Studio Note</span>
              <h1 className="font-display text-2xl font-extrabold text-[#202020]">
                Something went wrong
              </h1>
              <p className="text-sm text-[#555555] leading-relaxed">
                {this.state.message}
              </p>
            </div>
            <button
              type="button"
              onClick={this.handleReset}
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl glass-button-ink text-sm font-bold hover:bg-[#FFD83D] hover:text-[#202020] transition-colors classic-btn-sheen"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Return to CampusLoop</span>
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
