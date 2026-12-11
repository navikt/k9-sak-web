import { Component, type FC, type ReactNode } from 'react';
import { ensureError } from '../ensureError.js';
import { DefaultErrorView } from './DefaultErrorView.js';
import { CrashErrorView } from './CrashErrorView.js';
import { captureException, markErrorCaptured } from '@nais/apm';
import { captureHandledException } from '../apm.js';

export interface ErrorBoundaryFallbackProps {
  readonly error: Error;
  readonly reset: () => void;
}

export interface ErrorBoundaryProps {
  children: ReactNode;
  maxErrorCount?: number;
  // If set, the ErrorBoundary will only report error and call this callback, not display error itself. May be combined with errorFallback.
  // Only meant to be used in top level GlobalUnhandledErrorCatcher.
  errorCallback?: (error: Error) => void;
  // If set the component given will be rendered instead of children
  errorFallback?: FC<ErrorBoundaryFallbackProps>;
  // If set, this ErrorBoundary will only catch errors for which the function returns true. Others will propagate to the next boundary.
  filter?: (error: Error) => boolean;
  // Hvis satt, rapporteres feilen til apm som håndtert lokalt (handled=true), med denne verdien som handledBy.
  // Ønsket er at vi skal kunne se hvilken komponent som håndterte feilen i alertene våre.
  handledBy?: string;
}

interface State {
  error: Error | null;
}

const initialState: State = { error: null };

export class ErrorBoundary extends Component<ErrorBoundaryProps, State> {
  private errorCount = 0;

  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = initialState;
  }

  static getDerivedStateFromError(anyError: unknown): State {
    const error = ensureError(anyError);
    markErrorCaptured(error); // Avoid duplicate reporting in apm (keep originalError).
    return { error };
  }

  override componentDidCatch(): void {
    const { errorCallback, filter, handledBy } = this.props;
    const { error } = this.state;
    if (error != null) {
      // Viss filter er sett og returnerer false, ikkje kall callback — feilen blir kasta vidare i render()
      if (filter != null && !filter(error)) {
        return;
      }
      this.errorCount++;
      // Send feil til nais apm, så den blir prosessert i beforeSend med originalError satt
      if (handledBy != null) {
        captureHandledException(error, { handledBy });
      } else {
        captureException(error);
      }
      if (errorCallback != null) {
        errorCallback(error);
      }
    }
  }

  override render(): ReactNode {
    const { errorFallback: ErrorFallback, children, errorCallback, maxErrorCount = 16, filter } = this.props;
    const { error } = this.state;
    if (error != null) {
      // Viss filter er sett og returnerer false for denne feilen, kast den vidare til neste ErrorBoundary
      if (filter != null && !filter(error)) {
        throw error;
      }
      const reset = () => {
        this.errorCount = 0;
        // Vurder å legge til tanstack query reset her
        this.setState(initialState);
      };
      // Viss errorCount har gått over grense vis separat feilside utan å rendre children eller errorFallback, sidan det tyder på rekursiv/evig feilsituasjon
      if (this.errorCount > maxErrorCount) {
        return <CrashErrorView error={error} reset={reset} />;
      } else if (ErrorFallback != null) {
        // Viss errorFallback er angitt, vis den istadenfor standard feilside
        return <ErrorFallback error={error} reset={reset} />;
      } else if (errorCallback == null || children == null) {
        return <DefaultErrorView error={error} reset={reset} />;
      }
    }

    return children;
  }
}

export default ErrorBoundary;
