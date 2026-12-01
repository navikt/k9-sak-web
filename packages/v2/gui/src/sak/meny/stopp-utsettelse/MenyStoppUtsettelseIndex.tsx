import type { StoppUtsettelseRequest } from '@k9-sak-web/backend/k9sak/kontrakt/søknad/StoppUtsettelseDto.js';
import { XMarkOctagonFillIcon } from '@navikt/aksel-icons';
import { Button, InfoCard, Loader, Modal } from '@navikt/ds-react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useStoppUtsettelseApi } from './api/StoppUtsettelseApiContext.js';
import { stoppUtsettelseQueryOptions } from './api/stoppUtsettelseQueryOptions.js';
import { StoppUtsettelseModal } from './components/StoppUtsettelseModal.js';

const tittel = 'Utsettelse av søknader';

interface MenyStoppUtsettelseIndexProps {
  behandlingUuid: string;
  behandlingVersjon: number;
  lukkModal: () => void;
  onLagret: () => void;
}

export const MenyStoppUtsettelseIndex = ({
  behandlingUuid,
  behandlingVersjon,
  lukkModal,
  onLagret,
}: MenyStoppUtsettelseIndexProps) => {
  const api = useStoppUtsettelseApi();
  const queryClient = useQueryClient();
  const statusQuery = stoppUtsettelseQueryOptions(api, behandlingUuid, behandlingVersjon);
  const { data, isPending, isError } = useQuery(statusQuery);

  const mutation = useMutation({
    mutationFn: (request: StoppUtsettelseRequest) => api.settStoppUtsettelse(request),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: statusQuery.queryKey });
      lukkModal();
      onLagret();
    },
  });

  if (isPending) {
    return (
      <Modal open onClose={lukkModal} aria-label={tittel} header={{ heading: tittel, size: 'small' }}>
        <Modal.Body>
          <Loader size="medium" title="Henter status for utsettelse av søknader" />
        </Modal.Body>
      </Modal>
    );
  }

  if (isError) {
    return (
      <Modal
        open
        onClose={lukkModal}
        aria-label={tittel}
        header={{ heading: tittel, size: 'small', closeButton: false }}
      >
        <Modal.Body>
          <InfoCard data-color="danger" size="small">
            <InfoCard.Message icon={<XMarkOctagonFillIcon aria-hidden color="var(--ax-text-danger-decoration)" />}>
              Kunne ikke hente status for utsettelse av søknader. Prøv igjen senere.
            </InfoCard.Message>
          </InfoCard>
        </Modal.Body>
        <Modal.Footer>
          <Button size="small" variant="secondary" type="button" onClick={lukkModal}>
            Lukk
          </Button>
        </Modal.Footer>
      </Modal>
    );
  }

  return (
    <StoppUtsettelseModal
      erUtsettelseStoppet={data.stoppUtsettelse}
      lagretBegrunnelse={data.begrunnelse}
      lagrer={mutation.isPending}
      lagre={begrunnelse => mutation.mutate({ behandlingUuid, stoppUtsettelse: !data.stoppUtsettelse, begrunnelse })}
      lukkModal={lukkModal}
    />
  );
};
