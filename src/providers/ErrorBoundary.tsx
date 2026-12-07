import { Component, type ErrorInfo, type ReactNode } from 'react';
import { withTranslation, type WithTranslation } from 'react-i18next';

interface ErrorBoundaryProps extends WithTranslation {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
}

class ErrorBoundaryInner extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  public state: ErrorBoundaryState = { hasError: false };

  public static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  public componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Uncaught application error:', error, info.componentStack);
  }

  public render() {
    const { hasError } = this.state;
    const { children, t } = this.props;

    if (hasError) {
      return (
        <div className="min-h-dvh flex items-center justify-center p-6 bg-[var(--cf-bg-canvas)] text-[var(--cf-text-primary)]">
          <div className="cf-surface-card max-w-md w-full p-6 space-y-4">
            <h1 className="text-xl font-semibold">{t('feedback.errorTitle')}</h1>
            <p className="text-sm text-[var(--cf-text-secondary)]">
              {t('feedback.errorDescription')}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="min-h-10 px-4 rounded-[var(--cf-radius-pill)] bg-[var(--cf-color-accent)] text-[var(--cf-color-on-accent)] text-sm font-medium cursor-pointer"
            >
              {t('feedback.reload')}
            </button>
          </div>
        </div>
      );
    }

    return children;
  }
}

export const ErrorBoundary = withTranslation()(ErrorBoundaryInner);
