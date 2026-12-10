import { QueryClientContext, useQueryErrorResetBoundary } from '@tanstack/react-query';
import { Component, type ErrorInfo, type FC, type ReactNode, useContext } from 'react';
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

interface ErrorBoundaryClassProps extends ErrorBoundaryProps {
  resetQueries: () => void;
  isFailedQueryError: (error: Error) => boolean;
}

interface State {
  error: Error | null;
}

const initialState: State = { error: null };

// Komponentstakken kan bli lang i djupe tre. Innerste linjer (der feilen oppsto) kommer først og er mest nyttige.
const maxComponentStackLines = 30;

const componentStackLines = (errorInfo: ErrorInfo): string[] => {
  const lines = errorInfo.componentStack?.replace(/^\n+/, '').trimEnd().split('\n') ?? [];
  if (lines.length === 0 || lines[0] === '') {
    return [];
  }
  const kept = lines.slice(0, maxComponentStackLines);
  if (lines.length > maxComponentStackLines) {
    kept.push(`    at [... ${lines.length - maxComponentStackLines} komponenter til] (<anonymous>)`);
  }
  return kept;
};

/**
 * Lager feilen som rapporteres til apm, med React-komponentstakken lagt til etter JS-stakken. Linjene i
 * komponentstakken har samme format som JS-stakken, så faro tolker dem som stack frames, og nais apm kan da
 * oversette dem med sourcemaps. Opprinnelig feil legges som cause, slik at beforeSend fortsatt finner den.
 */
const errorForApm = (error: Error, errorInfo: ErrorInfo): { reported: Error; context: Record<string, string> } => {
  const lines = componentStackLines(errorInfo);
  if (lines.length === 0) {
    return { reported: error, context: {} };
  }
  const reported = new Error(error.message, { cause: error });
  reported.name = error.name;
  reported.stack = [
    error.stack ?? `${error.name}: ${error.message}`,
    '    at [React-komponentstakk] (<anonymous>)',
    ...lines,
  ].join('\n');
  // Faro legger cause i context. Behold cause fra opprinnelig feil der, i stedet for opprinnelig feil selv.
  const context: Record<string, string> = error.cause instanceof Error ? { cause: error.cause.toString() } : {};
  return { reported, context };
};

class ErrorBoundaryClass extends Component<ErrorBoundaryClassProps, State> {
  private errorCount = 0;
  private retryingOnMount = false;
  private hasRetriedOnMount = false;

  constructor(props: ErrorBoundaryClassProps) {
    super(props);
    this.state = initialState;
  }

  static getDerivedStateFromError(anyError: unknown): State {
    const error = ensureError(anyError);
    markErrorCaptured(error); // Avoid duplicate reporting in apm (keep originalError).
    return { error };
  }

  // Feil allerede ved første mount kan komme fra en feilet query i cache, som useSuspenseQuery kaster uten å
  // prøve på nytt. Da nullstilles queries og grensen, slik at queryen hentes på nytt slik useQuery gjør.
  // Dette gjøres etter commit og ikke under render, fordi React kaster et ikke-committet tre når en Suspense
  // utenfor grensen viser fallback. Reset under render ville da kjørt på nytt for hver ny mount, i en evig løkke.
  // React kaller også componentDidMount på nytt når en Suspense viser innholdet igjen, så nytt forsøk skjer bare én
  // gang per instans.
  override componentDidMount(): void {
    const { error } = this.state;
    if (error != null && !this.hasRetriedOnMount && this.props.isFailedQueryError(error)) {
      this.hasRetriedOnMount = true;
      this.retryingOnMount = true;
      this.props.resetQueries();
      this.setState(initialState);
    }
  }

  override componentDidCatch(_: unknown, errorInfo: ErrorInfo): void {
    // React kaller componentDidCatch etter componentDidMount i samme commit. Feilen som førte til nytt forsøk ved
    // mount rapporteres ikke. Feiler forsøket igjen, blir den nye feilen rapportert som vanlig.
    if (this.retryingOnMount) {
      this.retryingOnMount = false;
      return;
    }
    const { errorCallback, filter, handledBy } = this.props;
    const { error } = this.state;
    if (error != null) {
      // Viss filter er sett og returnerer false, ikkje kall callback — feilen blir kasta vidare i render()
      if (filter != null && !filter(error)) {
        return;
      }
      this.errorCount++;
      // Send feil til nais apm, så den blir prosessert i beforeSend med originalError satt
      const { reported, context } = errorForApm(error, errorInfo);
      if (handledBy != null) {
        captureHandledException(reported, { ...context, handledBy });
      } else {
        captureException(reported, { context });
      }
      if (errorCallback != null) {
        errorCallback(error);
      }
    }
  }

  override render(): ReactNode {
    const {
      errorFallback: ErrorFallback,
      children,
      errorCallback,
      maxErrorCount = 16,
      filter,
      resetQueries,
    } = this.props;
    const { error } = this.state;
    if (error != null) {
      // Viss filter er sett og returnerer false for denne feilen, kast den vidare til neste ErrorBoundary
      if (filter != null && !filter(error)) {
        throw error;
      }
      const reset = () => {
        this.errorCount = 0;
        // Feilede queries skal hentes på nytt når children rendres igjen, i stedet for å kaste feilen i cache.
        resetQueries();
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

/**
 * Fanger feil i children og viser feilvisning. Feilede TanStack-queries under grensen hentes på nytt når reset()
 * kalles fra feilvisningen, og én gang når grensen mountes med en feil fra en query i cache.
 *
 * Bruker felles QueryErrorResetBoundary-scope (TanStack sin standard) i stedet for et eget per grense. Da når
 * reset() i en ytre grense også queries under en indre grense som sender feilen videre med filter.
 */
export const ErrorBoundary = (props: ErrorBoundaryProps) => {
  const { reset } = useQueryErrorResetBoundary();
  // useContext i stedet for useQueryClient, siden ErrorBoundary også brukes uten QueryClientProvider.
  const queryClient = useContext(QueryClientContext);
  const isFailedQueryError = (error: Error): boolean =>
    queryClient
      ?.getQueryCache()
      .getAll()
      .some(query => query.state.status === 'error' && query.state.error === error) ?? false;
  return <ErrorBoundaryClass {...props} resetQueries={reset} isFailedQueryError={isFailedQueryError} />;
};

export default ErrorBoundary;
