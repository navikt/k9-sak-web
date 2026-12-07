import { $StoppUtsettelseRequest } from '@k9-sak-web/backend/k9sak/kontrakt/søknad/StoppUtsettelseDto.js';
import { NestedErrorModal } from '@k9-sak-web/gui/app/errorhandling/ui/NestedErrorModal.js';
import { LabelledContent } from '@k9-sak-web/gui/shared/labelled-content/LabelledContent.js';
import { hasValidTextLegacy } from '@k9-sak-web/gui/utils/validation/validators.js';
import { InformationSquareFillIcon } from '@navikt/aksel-icons';
import { BodyShort, Button, InfoCard, List, Modal, Switch, VStack } from '@navikt/ds-react';
import { RhfForm, RhfTextarea } from '@navikt/ft-form-hooks';
import { maxLength, required } from '@navikt/ft-form-validators';
import { useController, useForm, useWatch } from 'react-hook-form';

const tittel = 'Utsettelse av søknader';
const begrunnelseMaxLength = $StoppUtsettelseRequest.properties.begrunnelse.maxLength;
const maxLengthBegrunnelse = maxLength(begrunnelseMaxLength);

interface FormValues {
  utsettSøknader: boolean;
  begrunnelse: string;
}

interface StoppUtsettelseModalProps {
  erUtsettelseStoppet: boolean;
  lagretBegrunnelse?: string;
  lagrer: boolean;
  lagringsfeil?: Error;
  lagre: (verdier: { stoppUtsettelse: boolean; begrunnelse: string }) => void;
  lukkModal: () => void;
}

const konsekvenserVedStopp = [
  'Ingen søknader blir utsatt i denne behandlingen, verken de som er mottatt eller de som kommer inn mens behandlingen er åpen.',
  'Hvis behandlingen har søknader som er utsatt, blir den kjørt på nytt fra starten med alle søknadene. Aksjonspunkter kan bli åpnet igjen og må da vurderes på nytt.',
  'I senere behandlinger er utsettelse slått på igjen.',
  'Begrunnelsen blir lagret i historikken.',
];

const konsekvenserVedGjenopptak = [
  'Søknader som kan utsettes, blir igjen utsatt til en senere behandling. Det gjelder også søknader som kommer inn mens behandlingen er åpen.',
  'Hvis behandlingen har søknader som kan utsettes, blir behandlingen kjørt på nytt fra starten uten disse søknadene. Aksjonspunkter kan bli åpnet igjen og må da vurderes på nytt.',
  'Begrunnelsen blir lagret i historikken.',
];

export const StoppUtsettelseModal = ({
  erUtsettelseStoppet,
  lagretBegrunnelse,
  lagrer,
  lagringsfeil,
  lagre,
  lukkModal,
}: StoppUtsettelseModalProps) => {
  const formMethods = useForm<FormValues>({
    defaultValues: { utsettSøknader: !erUtsettelseStoppet, begrunnelse: '' },
  });
  const { field: utsettSøknaderFelt } = useController({ control: formMethods.control, name: 'utsettSøknader' });
  const utsettSøknader = useWatch({ control: formMethods.control, name: 'utsettSøknader' });
  // Begrunnelse og knapp for å bekrefte vises bare når bryteren er satt bort fra lagret tilstand.
  const erEndret = utsettSøknader === erUtsettelseStoppet;
  const konsekvenser = utsettSøknader ? konsekvenserVedGjenopptak : konsekvenserVedStopp;
  const handling = utsettSøknader ? 'Slå på utsettelse igjen' : 'Slå av utsettelse';
  const konsekvensSpørsmål = utsettSøknader
    ? 'Hva skjer hvis du slår på utsettelse igjen?'
    : 'Hva skjer hvis du slår av utsettelse?';
  const feiloverskrift = utsettSøknader ? 'Utsettelse ble ikke slått på igjen' : 'Utsettelse ble ikke slått av';

  return (
    <RhfForm<FormValues>
      formMethods={formMethods}
      onSubmit={values => lagre({ stoppUtsettelse: !values.utsettSøknader, begrunnelse: values.begrunnelse.trim() })}
    >
      <Modal open onClose={lukkModal} aria-label={tittel} width="38.375rem" header={{ heading: tittel, size: 'small' }}>
        <Modal.Body>
          <VStack gap="space-24">
            <Switch
              size="small"
              checked={utsettSøknaderFelt.value}
              onChange={event => utsettSøknaderFelt.onChange(event.target.checked)}
              description="Slått på som standard. Søknader som gjelder nye perioder, eller som er sendt inn for tidlig, blir behandlet i en senere behandling. Da kan det som er klart, behandles nå uten å vente på inntektsmelding for perioder som ligger lenger fram."
            >
              Utsett søknader i denne behandlingen
            </Switch>
            {erUtsettelseStoppet && (
              <VStack gap="space-8">
                <BodyShort size="small">
                  En saksbehandler har slått av utsettelse av søknader i denne behandlingen.
                </BodyShort>
                {lagretBegrunnelse && (
                  <LabelledContent label="Saksbehandlers begrunnelse" content={lagretBegrunnelse} />
                )}
              </VStack>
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
                <RhfTextarea
                  control={formMethods.control}
                  name="begrunnelse"
                  label="Begrunnelse"
                  description="Begrunnelsen blir lagret i historikken."
                  validate={[required, maxLengthBegrunnelse, hasValidTextLegacy]}
                  maxLength={begrunnelseMaxLength}
                  size="small"
                />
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
