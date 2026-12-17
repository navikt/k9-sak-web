import { XMarkOctagonFillIcon } from '@navikt/aksel-icons';
import { Button, HStack, InfoCard } from '@navikt/ds-react';
import { useState } from 'react';
import { ErrorModal } from './ErrorModal.js';
import { resolveErrorViewProps } from './resolveErrorViewProps.js';

export interface ErrorInfoCardProps {
  readonly error: Error;
  /** Kalles fra "Last på nytt" i modalen, f.eks. refetch() fra en query. */
  readonly reset: () => void;
  readonly className?: string;
}

/**
 * Feilmelding som InfoCard, for steder med mer plass enn MinimalErrorMessage. "Vis detaljer" åpner ErrorModal med
 * detaljer, mulighet for å melde feil og prøve på nytt.
 */
export const ErrorInfoCard = ({ error, reset, className }: ErrorInfoCardProps) => {
  const [visDetaljer, setVisDetaljer] = useState(false);
  const errorViewProps = resolveErrorViewProps(error, reset);
  return (
    <>
      <InfoCard data-color="danger" size="small" className={className}>
        <InfoCard.Message icon={<XMarkOctagonFillIcon aria-hidden color="var(--ax-text-danger-decoration)" />}>
          <HStack gap="space-8" align="center" justify="space-between" wrap={false}>
            <span>{errorViewProps.title}</span>
            <Button type="button" variant="tertiary" size="xsmall" onClick={() => setVisDetaljer(true)}>
              Vis detaljer
            </Button>
          </HStack>
        </InfoCard.Message>
      </InfoCard>
      <ErrorModal errorProps={visDetaljer ? errorViewProps : undefined} onClose={() => setVisDetaljer(false)} />
    </>
  );
};
