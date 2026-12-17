import { XMarkOctagonFillIcon } from '@navikt/aksel-icons';
import { Button, HStack, InfoCard, Modal, type ModalProps } from '@navikt/ds-react';
import { useState } from 'react';
import { ErrorAlert } from './ErrorAlert.js';
import { resolveErrorViewProps } from './resolveErrorViewProps.js';

export type NestedErrorModalProps = Readonly<{
  // Feilen som skal vises. Når den er satt, åpnes feilmodalen. En ny feil (nytt objekt) åpner modalen igjen.
  error?: Error;
  // Overskrift i feilmodalen og tekst i indikatoren, for eksempel «Endringen ble ikke lagret».
  heading: string;
  width?: ModalProps['width'];
}>;

/**
 * Viser en feil i en egen Modal over en åpen Modal, for eksempel når lagring fra et skjema i en modal feiler.
 * Skjemaet under blir stående, så det saksbehandler har fylt ut ikke går tapt.
 *
 * Plasser komponenten der feilen oppstod. Når feilmodalen er lukket, vises en indikator der med knapp for å åpne
 * feilen igjen.
 *
 * Må være Modal (native dialog i top layer). ErrorModal (Aksel Dialog) havner bak en åpen Modal.
 */
export const NestedErrorModal = ({ error, heading, width = '38.375rem' }: NestedErrorModalProps) => {
  const [lukketFeil, setLukketFeil] = useState<Error | undefined>(undefined);

  if (error == null) {
    return null;
  }

  const visFeilmodal = error !== lukketFeil;
  const lukkFeilmodal = () => setLukketFeil(error);

  if (!visFeilmodal) {
    return (
      <InfoCard data-color="danger" size="small">
        <InfoCard.Message icon={<XMarkOctagonFillIcon aria-hidden color="var(--ax-text-danger-decoration)" />}>
          <HStack gap="space-8" align="center" justify="space-between">
            <strong>{heading}.</strong>
            <Button size="xsmall" variant="secondary" type="button" onClick={() => setLukketFeil(undefined)}>
              Vis feilen
            </Button>
          </HStack>
        </InfoCard.Message>
      </InfoCard>
    );
  }

  return (
    <Modal
      open
      onClose={lukkFeilmodal}
      aria-label={heading}
      width={width}
      header={{ heading, size: 'small', closeButton: false }}
    >
      <Modal.Body>
        <ErrorAlert {...resolveErrorViewProps(error, null)} />
      </Modal.Body>
      <Modal.Footer>
        <Button size="small" variant="secondary" type="button" onClick={lukkFeilmodal}>
          Lukk
        </Button>
      </Modal.Footer>
    </Modal>
  );
};
