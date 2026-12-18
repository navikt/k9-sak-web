import { XMarkOctagonFillIcon } from '@navikt/aksel-icons';
import { Button, HStack, InfoCard } from '@navikt/ds-react';
import { type FC, useState } from 'react';
import { ErrorModal } from './ErrorModal.js';
import { type ErrorMessageProps, resolveErrorMessageViewProps } from './ErrorMessageProps.js';

/**
 * Feilmelding som InfoCard, for steder med mer plass enn MinimalErrorMessage. Brukes for feil som ikke kastes til en
 * ErrorBoundary, f.eks. fra useQuery med throwOnError: false. "Vis detaljer" åpner ErrorModal med detaljer, mulighet
 * for å melde feil og prøve på nytt.
 *
 * Rapporterer ikke feilen til apm. Det gjør ErrorBoundary for kastede feil, ellers må queryen gjøre det.
 */
export const ErrorInfoCard: FC<ErrorMessageProps> = props => {
  const [visDetaljer, setVisDetaljer] = useState(false);
  const { className } = props;
  const errorViewProps = resolveErrorMessageViewProps(props);
  return (
    <>
      <InfoCard data-color="danger" size="small" className={className}>
        <InfoCard.Message icon={<XMarkOctagonFillIcon aria-hidden color="var(--ax-text-danger-decoration)" />}>
          {/* Knappen brytes til ny linje før tittelen, slik at tittelen holdes på én linje så langt det er plass */}
          <HStack gap="space-4 space-8" align="center" justify="space-between" wrap>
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
