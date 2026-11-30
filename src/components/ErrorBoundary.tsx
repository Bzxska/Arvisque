import React from 'react';

interface State {
  hasError: boolean;
  errorMessage: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  State
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, errorMessage: '' };
  }

  static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      errorMessage: error?.message || 'Тодорхойгүй алдаа гарлаа.',
    };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo): void {
    console.error('ErrorBoundary caught error:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#090A0E] text-[#F3F4F6] flex items-center justify-center p-6">
          <div className="max-w-lg w-full bg-[#111319] border border-[#272A34] p-8 space-y-5">
            <p className="text-xs font-mono tracking-widest text-[#38BDF8] uppercase">
              Системийн анхааруулга
            </p>
            <h1 className="text-2xl font-semibold tracking-tight">
              Хуудас ачаалахад алдаа гарлаа
            </h1>
            <p className="text-sm text-[#A1A6B3] leading-relaxed break-words">
              {this.state.errorMessage}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-5 py-2.5 bg-[#2E90FA] hover:bg-[#38BDF8] text-white text-sm font-medium transition-colors cursor-pointer"
            >
              Дахин ачаалах
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
