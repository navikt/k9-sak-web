import type { StoppUtsettelseRequest } from '@k9-sak-web/backend/k9sak/kontrakt/søknad/StoppUtsettelseDto.js';
import { ErrorBoundary } from '@k9-sak-web/gui/app/errorhandling/boundary/ErrorBoundary.js';
import { ErrorAlert } from '@k9-sak-web/gui/app/errorhandling/ui/ErrorAlert.js';
import { resolveErrorViewProps } from '@k9-sak-web/gui/app/errorhandling/ui/resolveErrorViewProps.js';
import { captureException } from '@nais/apm';
import { Button, Loader, Modal } from '@navikt/ds-react';
import { useMutation, useQueryClient, useSuspenseQuery } from '@tanstack/react-query';
import { Suspense } from 'react';
import { useStoppUtsettelseApi } from './api/StoppUtsettelseApiContext.js';
import { stoppUtsettelseQueryOptions } from './api/stoppUtsettelseQueryOptions.js';
import { StoppUtsettelseModal } from './components/StoppUtsettelseModal.js';

const tittel = 'Utsettelse av søknader i denne behandlingen';

interface MenyStoppUtsettelseIndexProps {
  behandlingUuid: string;
  behandlingVersjon: number;
  lukkModal: () => void;
  onLagret: () => void;
}

const StoppUtsettelse = ({ behandlingUuid, behandlingVersjon, lukkModal, onLagret }: MenyStoppUtsettelseIndexProps) => {
  const api = useStoppUtsettelseApi();
  const queryClient = useQueryClient();
  const statusQuery = stoppUtsettelseQueryOptions(api, behandlingUuid, behandlingVersjon);
  const { data } = useSuspenseQuery(statusQuery);

  const mutation = useMutation({
    mutationFn: (request: StoppUtsettelseRequest) => api.settStoppUtsettelse(request),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: statusQuery.queryKey });
      lukkModal();
      onLagret();
    },
    // Feilen vises i en egen modal over skjemaet, så den skal ikke også kastes videre til global feilhåndtering. Rapporteres til APM her.
    onError: error => {
      captureException(error);
    },
  });

  return (
    <StoppUtsettelseModal
      erUtsettelseStoppet={data.stoppUtsettelse}
      lagretBegrunnelse={data.begrunnelse}
      lagretSaksbehandler={data.saksbehandler}
      lagrer={mutation.isPending}
      lagringsfeil={mutation.error ?? undefined}
      lagre={verdier => mutation.mutate({ behandlingUuid, ...verdier })}
      lukkModal={lukkModal}
    />
  );
};

export const MenyStoppUtsettelseIndex = (props: MenyStoppUtsettelseIndexProps) => {
  const { lukkModal } = props;
  return (
    <ErrorBoundary
      errorFallback={({ error, reset }) => (
        <Modal
          open
          onClose={lukkModal}
          aria-label={tittel}
          width="38.375rem"
          header={{ heading: tittel, size: 'small', closeButton: false }}
        >
          <Modal.Body>
            <ErrorAlert {...resolveErrorViewProps(error, reset)} />
          </Modal.Body>
          <Modal.Footer>
            <Button size="small" variant="secondary" type="button" onClick={lukkModal}>
              Lukk
            </Button>
          </Modal.Footer>
        </Modal>
      )}
    >
      <Suspense
        fallback={
          <Modal open onClose={lukkModal} aria-label={tittel} header={{ heading: tittel, size: 'small' }}>
            <Modal.Body>
              <Loader size="medium" title="Henter status for utsettelse av søknader" />
            </Modal.Body>
          </Modal>
        }
      >
        <StoppUtsettelse {...props} />
      </Suspense>
    </ErrorBoundary>
  );
};
