import { $StoppUtsettelseRequest } from '@k9-sak-web/backend/k9sak/kontrakt/søknad/StoppUtsettelseDto.js';
import { NestedErrorModal } from '@k9-sak-web/gui/app/errorhandling/ui/NestedErrorModal.js';
import { hasValidTextLegacy } from '@k9-sak-web/gui/utils/validation/validators.js';
import { InformationSquareFillIcon } from '@navikt/aksel-icons';
import { BodyLong, BodyShort, Button, InfoCard, List, Modal, VStack } from '@navikt/ds-react';
import { RhfForm, RhfTextarea } from '@navikt/ft-form-hooks';
import { maxLength, required } from '@navikt/ft-form-validators';
import { useForm } from 'react-hook-form';

const begrunnelseMaxLength = $StoppUtsettelseRequest.properties.begrunnelse.maxLength;
const maxLengthBegrunnelse = maxLength(begrunnelseMaxLength);

interface FormValues {
  begrunnelse: string;
}

interface StoppUtsettelseModalProps {
  erUtsettelseStoppet: boolean;
  lagretBegrunnelse?: string;
  lagrer: boolean;
  lagringsfeil?: Error;
  lagre: (begrunnelse: string) => void;
  lukkModal: () => void;
}

const konsekvenserVedStopp = [
  'Ingen søknader blir utsatt i denne behandlingen. Alle søknadene blir behandlet nå.',
  'Hvis behandlingen har søknader som er utsatt, blir behandlingen kjørt på nytt fra starten med alle søknadene. Aksjonspunkter kan bli åpnet igjen og må da vurderes på nytt.',
  'Endringen og begrunnelsen blir lagret i historikken.',
];

const konsekvenserVedGjenopptak = [
  'Søknader som kan utsettes, blir igjen utsatt til en senere behandling.',
  'Hvis behandlingen har søknader som kan utsettes, blir behandlingen kjørt på nytt fra starten uten disse søknadene. Aksjonspunkter kan bli åpnet igjen og må da vurderes på nytt.',
  'Endringen og begrunnelsen blir lagret i historikken.',
];

export const StoppUtsettelseModal = ({
  erUtsettelseStoppet,
  lagretBegrunnelse,
  lagrer,
  lagringsfeil,
  lagre,
  lukkModal,
}: StoppUtsettelseModalProps) => {
  const formMethods = useForm<FormValues>({ defaultValues: { begrunnelse: '' } });

  const tittel = erUtsettelseStoppet ? 'Slå på utsettelse av søknader igjen' : 'Stopp utsettelse av søknader';
  const konsekvenser = erUtsettelseStoppet ? konsekvenserVedGjenopptak : konsekvenserVedStopp;

  return (
    <RhfForm<FormValues> formMethods={formMethods} onSubmit={values => lagre(values.begrunnelse.trim())}>
      <Modal open onClose={lukkModal} aria-label={tittel} width="38.375rem" header={{ heading: tittel, size: 'small' }}>
        <Modal.Body>
          <VStack gap="space-16">
            <BodyLong size="small">
              Søknader kan bli utsatt til en senere behandling, for eksempel når de gjelder perioder langt fram i tid
              eller er sendt inn for tidlig.
            </BodyLong>
            <BodyLong size="small">
              Utsettelse av søknader er <strong>{erUtsettelseStoppet ? 'stoppet' : 'slått på'}</strong> for denne
              behandlingen.
            </BodyLong>
            {erUtsettelseStoppet && lagretBegrunnelse && (
              <BodyLong size="small">
                <strong>Begrunnelse for stopp:</strong> {lagretBegrunnelse}
              </BodyLong>
            )}
            <InfoCard data-color="info" size="small">
              <InfoCard.Message icon={<InformationSquareFillIcon aria-hidden color="var(--ax-text-info-decoration)" />}>
                <BodyShort size="small" weight="semibold">
                  Hva skjer hvis du går videre?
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
            <NestedErrorModal error={lagringsfeil} heading="Endringen ble ikke lagret" />
          </VStack>
        </Modal.Body>
        <Modal.Footer>
          <Button size="small" type="submit" loading={lagrer} disabled={lagrer}>
            {erUtsettelseStoppet ? 'Slå på utsettelse igjen' : 'Stopp utsettelse'}
          </Button>
          <Button size="small" variant="secondary" type="button" onClick={lukkModal}>
            Avbryt
          </Button>
        </Modal.Footer>
      </Modal>
    </RhfForm>
  );
};
