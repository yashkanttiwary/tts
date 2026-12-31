import React from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  state: ErrorBoundaryState;
  declare props: { children: React.ReactNode };
  declare setState: (nextState: Partial<ErrorBoundaryState>) => void;

  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error?.message || 'An unexpected interface error occurred.',
    };
  }

  componentDidCatch(error: Error): void {
    // Keep error reporting minimal without exposing internal stacks to users
    console.error('Studio interface error:', error);
  }

  private handleReload = () => {
    window.location.reload();
  };

  private handleReset = () => {
    this.setState({ hasError: false, message: '' });
  };

  render() {
    if (!this.state.hasError) {
      return this.props.children;
    }

    return (
      <div className="min-h-screen flex items-center justify-center p-6 booth-surface text-[var(--studio-ink)]">
        <div className="w-full max-w-md rounded-2xl studio-card p-6 space-y-4">
          <div className="flex items-start gap-3">
            <div className="p-2.5 rounded-xl border border-[var(--studio-tally)]/30 bg-[var(--studio-tally)]/10 text-[var(--studio-tally)] shrink-0">
              <AlertTriangle className="w-5 h-5" />
            </div>
            <div className="space-y-1 min-w-0">
              <h1 className="text-lg font-semibold tracking-tight text-[var(--studio-ink)]">
                Something went wrong
              </h1>
              <p className="text-xs text-[var(--studio-ink-muted)] leading-relaxed">
                Tiwary Voice Studio encountered an unexpected error. Your saved script draft, custom tags, and settings are kept locally in your browser.
              </p>
            </div>
          </div>

          {this.state.message && (
            <div className="rounded-xl border border-[var(--studio-tally)]/35 bg-[var(--studio-well)] px-3.5 py-2.5 text-xs font-mono text-[var(--studio-tally)] break-words">
              {this.state.message}
            </div>
          )}

          <div className="flex items-center justify-end gap-2.5 pt-1">
            <button
              type="button"
              onClick={this.handleReset}
              className="inline-flex items-center gap-1.5 px-4 py-2 min-h-[40px] rounded-xl bg-[var(--studio-btn)] hover:bg-[var(--studio-btn-hover)] border border-[var(--studio-btn-border)] shadow-xs text-xs font-semibold text-[var(--studio-ink)] transition-colors cursor-pointer"
            >
              <span>Try Again</span>
            </button>
            <button
              type="button"
              onClick={this.handleReload}
              className="inline-flex items-center gap-1.5 px-4 py-2 min-h-[40px] rounded-xl bg-[var(--studio-accent)] hover:bg-[var(--studio-accent-hover)] text-[var(--studio-accent-ink)] shadow-xs text-xs font-semibold transition-colors cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reload Studio</span>
            </button>
          </div>
        </div>
      </div>
    );
  }
}

export default ErrorBoundary;
