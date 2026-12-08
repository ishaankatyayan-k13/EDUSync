import React from 'react';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    let displayMsg = error.message || 'An unexpected error occurred.';
    try {
      const parsed = JSON.parse(error.message);
      if (parsed && parsed.error) {
        displayMsg = `Cloud data error (${parsed.operationType} · ${parsed.path || 'database'}): ${parsed.error}`;
      }
    } catch {
      // Plain error message
    }
    return { hasError: true, message: displayMsg };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo): void {
    console.error('EduSync ErrorBoundary caught error:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#F8F6EE] text-[#2E3A2F] flex items-center justify-center p-6">
          <div className="max-w-lg w-full bg-[#FDFCF8] border border-[#D9C9B2] rounded-lg p-8 space-y-4">
            <h1 className="text-2xl font-semibold text-[#2E3A2F]">
              Unable to complete that action
            </h1>
            <p className="text-sm text-[#5C665B] leading-relaxed break-words">
              {this.state.message}
            </p>
            <div className="pt-2 flex items-center gap-3">
              <button
                type="button"
                onClick={() => window.location.reload()}
                className="px-4 py-2 text-sm font-medium bg-[#2E3A2F] text-[#F8F6EE] rounded-md hover:bg-[#243025] transition-colors cursor-pointer"
              >
                Reload EduSync
              </button>
              <button
                type="button"
                onClick={() => this.setState({ hasError: false, message: '' })}
                className="px-4 py-2 text-sm font-medium border border-[#D9C9B2] text-[#2E3A2F] rounded-md hover:bg-[#F1ECE0] transition-colors cursor-pointer"
              >
                Dismiss
              </button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
