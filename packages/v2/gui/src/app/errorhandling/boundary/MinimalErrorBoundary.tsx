import { type ReactNode, useCallback } from 'react';
import type { ErrorMessageProps } from '../ui/ErrorMessageProps.js';
import { MinimalErrorMessage } from '../ui/MinimalErrorMessage.js';
import { ErrorBoundary, type ErrorBoundaryFallbackProps } from './ErrorBoundary.js';

export type MinimalErrorBoundaryProps = Pick<ErrorMessageProps, 'title' | 'prependFixInfo' | 'className'> & {
  children: ReactNode;
};

/**
 * Fanger feil i children (f.eks. fra useSuspenseQuery) og viser en kort feilmelding i stedet for innholdet.
 * Hele meldingen er en knapp som åpner ErrorModal med detaljer, mulighet for å melde feil og prøve på nytt.
 * Brukes for data som ikke skal stoppe saksbehandlingen når den ikke kan hentes.
 */
export const MinimalErrorBoundary = ({ children, title, prependFixInfo, className }: MinimalErrorBoundaryProps) => {
  // Stabil komponenttype, ellers blir meldingen (og åpen modal) remountet hver gang forelderen rendres.
  const errorFallback = useCallback(
    ({ error, reset }: ErrorBoundaryFallbackProps) => (
      <MinimalErrorMessage
        error={error}
        reset={reset}
        title={title}
        prependFixInfo={prependFixInfo}
        className={className}
      />
    ),
    [title, prependFixInfo, className],
  );
  return <ErrorBoundary errorFallback={errorFallback}>{children}</ErrorBoundary>;
};
