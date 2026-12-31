import { Component, type ErrorInfo, type ReactNode } from 'react';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = {
    hasError: false,
    message: '',
  };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error?.message || 'Unexpected rendering error.',
    };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    // Keep console detail available for remote debugging without crashing the page
    console.error('NameLab runtime error:', error, info.componentStack);
  }

  private handleReload = () => {
    window.location.reload();
  };

  private handleResetDraft = () => {
    try {
      localStorage.removeItem('namelab_keychain_design_v2');
      localStorage.removeItem('namelab_current_design_v1');
      localStorage.removeItem('plinth_current_design_v1');
    } catch {
      // ignore blocked storage
    }
    window.location.href = window.location.pathname;
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#F4F4F2] text-[#141416] flex items-center justify-center p-5">
          <div className="w-full max-w-md rounded-xl border border-[#E2E2DC] bg-white p-6 flex flex-col gap-4 shadow-sm">
            <h1 className="text-lg font-bold tracking-tight">Something went wrong loading NameLab</h1>
            <p className="text-sm text-[#52525B] leading-relaxed">
              We hit an unexpected issue on this device. Try reloading, or clear your saved draft if the problem repeats.
            </p>
            <div className="rounded-lg bg-[#F4F4F2] border border-[#E2E2DC] px-3 py-2 text-xs font-mono text-[#B91C1C] break-words">
              {this.state.message}
            </div>
            <div className="flex flex-wrap gap-2 pt-1">
              <button
                type="button"
                onClick={this.handleReload}
                className="px-4 py-2 text-xs font-semibold rounded-lg bg-[#141416] text-white"
              >
                Reload Page
              </button>
              <button
                type="button"
                onClick={this.handleResetDraft}
                className="px-4 py-2 text-xs font-semibold rounded-lg border border-[#DCDCD6] bg-white text-[#141416]"
              >
                Clear Saved Draft
              </button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
