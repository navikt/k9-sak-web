import { $StoppUtsettelseRequest } from '@k9-sak-web/backend/k9sak/kontrakt/søknad/StoppUtsettelseDto.js';
import { NestedErrorModal } from '@k9-sak-web/gui/app/errorhandling/ui/NestedErrorModal.js';
import { useSaksbehandlerOppslag } from '@k9-sak-web/gui/shared/hooks/useSaksbehandlerOppslag.js';
import { LabelledContent } from '@k9-sak-web/gui/shared/labelled-content/LabelledContent.js';
import { hasValidTextLegacy } from '@k9-sak-web/gui/utils/validation/validators.js';
import { InformationSquareFillIcon } from '@navikt/aksel-icons';
import { BodyShort, Box, Button, HStack, InfoCard, List, Modal, Switch, VStack } from '@navikt/ds-react';
import { RhfForm, RhfTextarea } from '@navikt/ft-form-hooks';
import { maxLength, required } from '@navikt/ft-form-validators';
import { useController, useForm, useWatch } from 'react-hook-form';

const tittel = 'Utsettelse av søknader i denne behandlingen';
const begrunnelseMaxLength = $StoppUtsettelseRequest.properties.begrunnelse.maxLength;
const maxLengthBegrunnelse = maxLength(begrunnelseMaxLength);

interface FormValues {
  utsettSøknader: boolean;
  begrunnelse: string;
}

interface StoppUtsettelseModalProps {
  erUtsettelseStoppet: boolean;
  lagretBegrunnelse?: string;
  lagretSaksbehandler?: string;
  lagrer: boolean;
  lagringsfeil?: Error;
  lagre: (verdier: { stoppUtsettelse: boolean; begrunnelse?: string }) => void;
  lukkModal: () => void;
}

const konsekvenserVedStopp = [
  'Alle utsatte søknader tas med i behandlingen igjen.',
  'Behandlingen starter på nytt, og tidligere utsatte søknader kan føre til at nye aksjonspunkter åpnes.',
  'Utsettelse slås på igjen i neste behandling.',
];

const konsekvenserVedGjenopptak = [
  'Søknader som kan utsettes blir utsatt til en senere behandling.',
  'Behandlingen starter på nytt uten de utsatte søknadene, dette kan føre til at aksjonspunkter åpnes og må vurderes på nytt.',
];

export const StoppUtsettelseModal = ({
  erUtsettelseStoppet,
  lagretBegrunnelse,
  lagretSaksbehandler,
  lagrer,
  lagringsfeil,
  lagre,
  lukkModal,
}: StoppUtsettelseModalProps) => {
  const { hentSaksbehandlerNavn } = useSaksbehandlerOppslag();
  const formMethods = useForm<FormValues>({
    defaultValues: { utsettSøknader: !erUtsettelseStoppet, begrunnelse: '' },
  });
  const { field: utsettSøknaderFelt } = useController({ control: formMethods.control, name: 'utsettSøknader' });
  const utsettSøknader = useWatch({ control: formMethods.control, name: 'utsettSøknader' });
  // Konsekvenser og knapp for å bekrefte vises bare når bryteren er satt bort fra lagret tilstand.
  const erEndret = utsettSøknader === erUtsettelseStoppet;
  // Begrunnelse kreves bare når utsettelse slås av.
  const visBegrunnelse = erEndret && !utsettSøknader;
  const konsekvenser = utsettSøknader ? konsekvenserVedGjenopptak : konsekvenserVedStopp;
  const handling = utsettSøknader ? 'Slå på utsettelse' : 'Slå av utsettelse';
  const konsekvensSpørsmål = utsettSøknader
    ? 'Hva skjer når du slår på utsettelse igjen?'
    : 'Hva skjer når du slår av utsettelse?';
  const feiloverskrift = utsettSøknader ? 'Utsettelse ble ikke slått på' : 'Utsettelse ble ikke slått av';

  return (
    <RhfForm<FormValues>
      formMethods={formMethods}
      onSubmit={values =>
        lagre(
          values.utsettSøknader
            ? { stoppUtsettelse: false }
            : { stoppUtsettelse: true, begrunnelse: values.begrunnelse.trim() },
        )
      }
    >
      <Modal open onClose={lukkModal} aria-label={tittel} width="38.375rem" header={{ heading: tittel, size: 'small' }}>
        <Modal.Body>
          <VStack gap="space-24">
            <Switch
              size="small"
              checked={utsettSøknaderFelt.value}
              onChange={event => utsettSøknaderFelt.onChange(event.target.checked)}
              description="Søknader om nye perioder blir automatisk utsatt til en senere behandling når det kommer inn endringer i en allerede behandlet periode."
            >
              <BodyShort as="span" size="small" weight="semibold">
                Utsett søknader
              </BodyShort>{' '}
              (på som standard)
            </Switch>
            {erUtsettelseStoppet && !erEndret && (
              <Box background="neutral-soft" padding="space-16" borderRadius="8">
                <VStack gap="space-16">
                  <HStack gap="space-8" align="start" wrap={false}>
                    <InformationSquareFillIcon
                      aria-hidden
                      color="var(--ax-text-info-decoration)"
                      fontSize="1.25rem"
                      className="shrink-0"
                    />
                    <BodyShort size="small">
                      {lagretSaksbehandler ? hentSaksbehandlerNavn(lagretSaksbehandler) : 'En saksbehandler'} slo av
                      utsettelse av søknader.
                    </BodyShort>
                  </HStack>
                  {lagretBegrunnelse && <LabelledContent label="Begrunnelse" content={lagretBegrunnelse} />}
                </VStack>
              </Box>
            )}
            {erEndret && (
              <>
                <InfoCard data-color="info" size="small">
                  <InfoCard.Message
                    icon={<InformationSquareFillIcon aria-hidden color="var(--ax-text-info-decoration)" />}
                  >
                    <BodyShort size="small" weight="semibold">
                      {konsekvensSpørsmål}
                    </BodyShort>
                    <List as="ul" size="small">
                      {konsekvenser.map(konsekvens => (
                        <List.Item key={konsekvens}>{konsekvens}</List.Item>
                      ))}
                    </List>
                  </InfoCard.Message>
                </InfoCard>
                {visBegrunnelse && (
                  <RhfTextarea
                    control={formMethods.control}
                    name="begrunnelse"
                    label="Begrunnelse"
                    description="Begrunnelsen blir lagret i historikken."
                    validate={[required, maxLengthBegrunnelse, hasValidTextLegacy]}
                    maxLength={begrunnelseMaxLength}
                    size="small"
                  />
                )}
                <NestedErrorModal error={lagringsfeil} heading={feiloverskrift} />
              </>
            )}
          </VStack>
        </Modal.Body>
        <Modal.Footer>
          {erEndret ? (
            <>
              <Button size="small" type="submit" loading={lagrer} disabled={lagrer}>
                {handling}
              </Button>
              <Button size="small" variant="secondary" type="button" onClick={lukkModal}>
                Avbryt
              </Button>
            </>
          ) : (
            <Button size="small" variant="secondary" type="button" onClick={lukkModal}>
              Lukk
            </Button>
          )}
        </Modal.Footer>
      </Modal>
    </RhfForm>
  );
};
