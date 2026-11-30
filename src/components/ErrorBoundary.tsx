import React from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, State> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, message: error.message || 'Unexpected error occurred' };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-[#080C14] text-[#E2E8F0] p-6">
          <div className="max-w-md w-full rounded-lg border border-[#1E293B] bg-[#0F1624] p-6 space-y-4">
            <div className="flex items-center gap-3 text-[#F43F5E]">
              <AlertTriangle className="w-6 h-6 shrink-0" />
              <h2 className="text-lg font-semibold">Application Recovery</h2>
            </div>
            <p className="text-sm text-slate-500 dark:text-slate-400 break-words">{this.state.message}</p>
            <button
              onClick={() => window.location.reload()}
              className="inline-flex items-center gap-2 px-4 py-2 rounded bg-[#22D3EE] text-[#04131D] text-sm font-semibold hover:bg-[#06B6D4] transition-colors"
            >
              <RotateCcw className="w-4 h-4" />
              Reload CryptoX
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
