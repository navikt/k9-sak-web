import { InlineMessage, Tooltip } from '@navikt/ds-react';
import classNames from 'classnames';
import { type ReactNode, useCallback, useState } from 'react';
import { reloadAction, retryAction } from '../ui/ErrorFixAction.js';
import { ErrorModal } from '../ui/ErrorModal.js';
import { resolveErrorViewProps } from '../ui/resolveErrorViewProps.js';
import { ErrorBoundary, type ErrorBoundaryFallbackProps } from './ErrorBoundary.js';
import styles from './minimalErrorBoundary.module.css';

interface MinimalErrorMessageProps extends ErrorBoundaryFallbackProps {
  label: string;
  className?: string;
}

const MinimalErrorMessage = ({ error, reset, label, className }: MinimalErrorMessageProps) => {
  const [visDetaljer, setVisDetaljer] = useState(false);
  const errorViewProps = resolveErrorViewProps(error, reset);
  // Feil uten en mer spesifikk løsning kan prøves på nytt lokalt, uten å laste hele siden på nytt.
  const fixAction = errorViewProps.fixAction === reloadAction ? retryAction(reset) : errorViewProps.fixAction;
  return (
    <>
      <Tooltip content="Vis detaljer om feilen" describesChild>
        <InlineMessage
          as="button"
          type="button"
          status="error"
          size="small"
          className={classNames(styles.knapp, className)}
          onClick={() => setVisDetaljer(true)}
        >
          {label}
        </InlineMessage>
      </Tooltip>
      <ErrorModal
        errorProps={visDetaljer ? { ...errorViewProps, fixAction } : undefined}
        onClose={() => setVisDetaljer(false)}
      />
    </>
  );
};

export interface MinimalErrorBoundaryProps {
  children: ReactNode;
  /** Feilmeldingen som vises, f.eks. hva som ikke kunne hentes. */
  label: string;
  /** Blir sendt til apm som handledBy, slik at feilen kan skilles fra uhåndterte feil i Grafana. */
  handledBy: string;
  /** Settes på feilmeldingen, f.eks. for å justere plassering i forhold til elementene rundt. */
  className?: string;
}

/**
 * Fanger feil i children (f.eks. fra useSuspenseQuery) og viser en kort feilmelding i stedet for innholdet.
 * Hele meldingen er en knapp som åpner ErrorModal med detaljer, mulighet for å melde feil og prøve på nytt.
 * Brukes for data som ikke skal stoppe saksbehandlingen når den ikke kan hentes.
 */
export const MinimalErrorBoundary = ({ children, label, handledBy, className }: MinimalErrorBoundaryProps) => {
  // Stabil komponenttype, ellers blir meldingen (og åpen modal) remountet hver gang forelderen rendres.
  const errorFallback = useCallback(
    ({ error, reset }: ErrorBoundaryFallbackProps) => (
      <MinimalErrorMessage error={error} reset={reset} label={label} className={className} />
    ),
    [label, className],
  );
  return (
    <ErrorBoundary handledBy={handledBy} errorFallback={errorFallback}>
      {children}
    </ErrorBoundary>
  );
};
