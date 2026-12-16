import { InlineMessage, Tooltip } from '@navikt/ds-react';
import { useState } from 'react';
import { reloadAction, retryAction } from './ErrorFixAction.js';
import { ErrorModal } from './ErrorModal.js';
import { resolveErrorViewProps } from './resolveErrorViewProps.js';
import styles from './minimalErrorMessage.module.css';

export interface MinimalErrorMessageProps {
  readonly error: Error;
  /** Kalles fra "Prøv på nytt" i modalen, f.eks. reset() fra ErrorBoundary eller refetch() fra en query. */
  readonly reset: () => void;
  /**
   * Feilmeldingen som vises, f.eks. hva som ikke kunne hentes. Erstatter tittelen fra resolveErrorViewProps, også i
   * modalen med detaljer. Hvis ikke satt, brukes tittelen fra resolveErrorViewProps.
   */
  readonly title?: string;
  /** Tekst som vises først under "Hva kan du gjøre?" i modalen, før tekstene fra resolveErrorViewProps. */
  readonly prependFixInfo?: string;
  /** Settes på feilmeldingen, f.eks. for å justere plassering i forhold til elementene rundt. */
  readonly className?: string;
}

/**
 * Kort feilmelding som tar lite plass. Hele meldingen er en knapp som åpner ErrorModal med detaljer, mulighet for å
 * melde feil og prøve på nytt.
 */
export const MinimalErrorMessage = ({ error, reset, title, prependFixInfo, className }: MinimalErrorMessageProps) => {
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
