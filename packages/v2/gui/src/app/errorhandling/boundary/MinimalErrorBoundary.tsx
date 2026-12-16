import { InlineMessage, Tooltip } from '@navikt/ds-react';
import { type ReactNode, useCallback, useState } from 'react';
import { reloadAction, retryAction } from '../ui/ErrorFixAction.js';
import { ErrorModal } from '../ui/ErrorModal.js';
import { resolveErrorViewProps } from '../ui/resolveErrorViewProps.js';
import { ErrorBoundary, type ErrorBoundaryFallbackProps } from './ErrorBoundary.js';
import styles from './minimalErrorBoundary.module.css';

interface MinimalErrorMessageProps extends ErrorBoundaryFallbackProps {
  title?: string;
  prependFixInfo?: string;
  className?: string;
}

const MinimalErrorMessage = ({ error, reset, title, prependFixInfo, className }: MinimalErrorMessageProps) => {
  const [visDetaljer, setVisDetaljer] = useState(false);
  const resolved = resolveErrorViewProps(error, reset);
  const errorViewProps = { ...resolved, title: title ?? resolved.title };
  // Feil uten en mer spesifikk løsning kan prøves på nytt lokalt, uten å laste hele siden på nytt.
  const resolvedFixAction = errorViewProps.fixAction === reloadAction ? retryAction(reset) : errorViewProps.fixAction;
  const fixAction =
    prependFixInfo != null
      ? { ...resolvedFixAction, info: [prependFixInfo, ...resolvedFixAction.info] }
      : resolvedFixAction;
  return (
    <>
      <Tooltip content="Vis detaljer om feilen" describesChild>
        <InlineMessage
          as="button"
          type="button"
          status="error"
          size="small"
          className={className ? `${styles.notbutton} ${className}` : styles.notbutton}
          onClick={() => setVisDetaljer(true)}
        >
          {errorViewProps.title}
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
  /**
   * Feilmeldingen som vises, f.eks. hva som ikke kunne hentes. Erstatter tittelen fra resolveErrorViewProps, også i
   * modalen med detaljer. Hvis ikke satt, brukes tittelen fra resolveErrorViewProps.
   */
  title?: string;
  /** Tekst som vises først under "Hva kan du gjøre?" i modalen, før tekstene fra resolveErrorViewProps. */
  prependFixInfo?: string;
  /** Settes på feilmeldingen, f.eks. for å justere plassering i forhold til elementene rundt. */
  className?: string;
}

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
