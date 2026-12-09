import { XMarkOctagonFillIcon } from '@navikt/aksel-icons';
import { Button } from '@navikt/ds-react';
import { QueryErrorResetBoundary, useQueryErrorResetBoundary } from '@tanstack/react-query';
import { type ReactNode, useCallback, useState } from 'react';
import { reloadAction, retryAction } from '../ui/ErrorFixAction.js';
import { ErrorModal } from '../ui/ErrorModal.js';
import { resolveErrorViewProps } from '../ui/resolveErrorViewProps.js';
import { ErrorBoundary, type ErrorBoundaryFallbackProps } from './ErrorBoundary.js';

interface ErrorDetailsButtonProps extends ErrorBoundaryFallbackProps {
  label: string;
  className?: string;
}

const ErrorDetailsButton = ({ error, reset, label, className }: ErrorDetailsButtonProps) => {
  const [visDetaljer, setVisDetaljer] = useState(false);
  const { reset: resetQueries } = useQueryErrorResetBoundary();
  const prøvPåNytt = () => {
    resetQueries();
    reset();
  };
  const errorViewProps = resolveErrorViewProps(error);
  // Feil uten en mer spesifikk løsning kan prøves på nytt lokalt, uten å laste hele siden på nytt.
  const fixAction = errorViewProps.fixAction === reloadAction ? retryAction(prøvPåNytt) : errorViewProps.fixAction;
  return (
    <>
      <Button
        type="button"
        size="xsmall"
        variant="secondary"
        data-color="danger"
        className={className}
        icon={<XMarkOctagonFillIcon aria-hidden />}
        onClick={() => setVisDetaljer(true)}
      >
        {label}
      </Button>
      <ErrorModal
        errorProps={visDetaljer ? { ...errorViewProps, fixAction } : undefined}
        onClose={() => setVisDetaljer(false)}
      />
    </>
  );
};

// Ved ny mount skal feilede queries hentes på nytt, slik useQuery gjør som standard. Uten dette kaster
// useSuspenseQuery feilen som ligger i cache rett til feilknappen igjen, uten å prøve på nytt.
const RetryFailedQueriesOnMount = ({ children }: { children: ReactNode }) => {
  const { reset } = useQueryErrorResetBoundary();
  useState(reset);
  return children;
};

export interface ErrorButtonBoundaryProps {
  children: ReactNode;
  /** Tekst på feilknappen, f.eks. hva som ikke kunne hentes. */
  label: string;
  /** Blir sendt til apm som handledBy, slik at feilen kan skilles fra uhåndterte feil i Grafana. */
  handledBy: string;
  /** Klasse på feilknappen, f.eks. for å plassere den likt med elementene rundt. */
  className?: string;
}

/**
 * Fanger feil i children (f.eks. fra useSuspenseQuery) og viser en liten feilknapp i stedet for innholdet.
 * Klikk på knappen åpner ErrorModal med detaljer, mulighet for å melde feil og prøve på nytt.
 * Brukes for data som ikke skal stoppe saksbehandlingen når den ikke kan hentes.
 */
export const ErrorButtonBoundary = ({ children, label, handledBy, className }: ErrorButtonBoundaryProps) => {
  // Stabil komponenttype, ellers blir knappen (og åpen modal) remountet hver gang forelderen rendres.
  const errorFallback = useCallback(
    ({ error, reset }: ErrorBoundaryFallbackProps) => (
      <ErrorDetailsButton error={error} reset={reset} label={label} className={className} />
    ),
    [label, className],
  );
  return (
    <QueryErrorResetBoundary>
      <RetryFailedQueriesOnMount>
        <ErrorBoundary handledBy={handledBy} errorFallback={errorFallback}>
          {children}
        </ErrorBoundary>
      </RetryFailedQueriesOnMount>
    </QueryErrorResetBoundary>
  );
};
