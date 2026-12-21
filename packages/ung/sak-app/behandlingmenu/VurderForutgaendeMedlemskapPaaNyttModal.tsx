import { BodyShort, Button, Modal } from '@navikt/ds-react';
import { useState } from 'react';

const ENDRET_FORUTGAENDE_MEDLEMSKAP = 'ENDRET-FORUTGÅENDE-MEDLEMSKAP';

interface Props {
  behandlingUuid: string;
  leggTilAarsak: (params: { behandlingUuid: string; årsak: string }) => Promise<boolean>;
  oppfriskBehandlinger: () => void;
  lukkModal: () => void;
}

const VurderForutgaendeMedlemskapPaaNyttModal = ({
  behandlingUuid,
  leggTilAarsak,
  oppfriskBehandlinger,
  lukkModal,
}: Props) => {
  const [isSubmitting, setIsSubmitting] = useState(false);

  const bekreft = async () => {
    setIsSubmitting(true);
    try {
      await leggTilAarsak({
        behandlingUuid,
        årsak: ENDRET_FORUTGAENDE_MEDLEMSKAP,
      });
      oppfriskBehandlinger();
      lukkModal();
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Modal
      open
      onClose={lukkModal}
      aria-label="Vurder forutgående medlemskap på nytt"
      header={{ heading: 'Vurder forutgående medlemskap på nytt' }}
      size="small"
    >
      <Modal.Body>
        <BodyShort>
          Behandlingen går tilbake til vurdering av forutgående medlemskap. Etterlysninger som allerede er sendt,
          sendes ikke på nytt.
        </BodyShort>
      </Modal.Body>
      <Modal.Footer>
        <Button type="button" size="small" loading={isSubmitting} onClick={bekreft}>
          Bekreft
        </Button>
        <Button type="button" size="small" variant="secondary" onClick={lukkModal} disabled={isSubmitting}>
          Avbryt
        </Button>
      </Modal.Footer>
    </Modal>
  );
};

export default VurderForutgaendeMedlemskapPaaNyttModal;
