import { yupResolver } from '@hookform/resolvers/yup';

import { AksjonspunktDefinisjon } from '@k9-sak-web/backend/combined/kodeverk/behandling/aksjonspunkt/AksjonspunktDefinisjon.js';
import type { AksjonspunktDto } from '@k9-sak-web/backend/k9sak/kontrakt/aksjonspunkt/AksjonspunktDto.js';
import type { BehandlingDto } from '@k9-sak-web/backend/k9sak/kontrakt/behandling/BehandlingDto.js';
import { useBehandlingContext } from '@k9-sak-web/gui/context/BehandlingContext.js';
import { kanAksjonspunktRedigeres, skalAksjonspunktUtredes } from '@k9-sak-web/gui/utils/aksjonspunkt.js';
import { legacyInvalidTextRegex } from '@k9-sak-web/gui/utils/validation/regexes.js';
import '@k9-sak-web/gui/utils/validation/yupSchemas.js';
import { Button, HStack, ReadMore, Textarea, VStack } from '@navikt/ds-react';
import { useMutation } from '@tanstack/react-query';
import { useEffect, useState, type FC } from 'react';
import { useForm } from 'react-hook-form';
import * as yup from 'yup';
import AksjonspunktBox from '../../../shared/aksjonspunktBox/AksjonspunktBox';
import { useAvregningBackendClient } from '../AvregningBackendClientContext';
import { useAvregningFormState } from '../AvregningContext';

interface Props {
  aksjonspunkt: AksjonspunktDto;
  behandling: BehandlingDto;
  readOnly?: boolean;
}

export interface KontrollerEtterbetalingFormData {
  begrunnelse: string;
}

const KontrollerEtterbetaling: FC<Props> = ({ behandling, aksjonspunkt, readOnly }) => {
  const api = useAvregningBackendClient();
  const { onAksjonspunktBekreftet } = useBehandlingContext();
  const { getHøyEtterbetalingState, setHøyEtterbetaling } = useAvregningFormState();
  const erÅpent = skalAksjonspunktUtredes(aksjonspunkt, behandling.status);
  const [rediger, setRediger] = useState(erÅpent && !readOnly);
  const kanRedigeres = !readOnly && kanAksjonspunktRedigeres(aksjonspunkt, behandling.status);

  const initialValues = {
    begrunnelse: aksjonspunkt.begrunnelse || '',
  };

  const kontrollerEtterbetalingFormSchema: yup.ObjectSchema<KontrollerEtterbetalingFormData> = yup.object({
    begrunnelse: yup
      .string()
      .validChars(legacyInvalidTextRegex)
      .min(3, 'Du må skrive minst tre tegn')
      .max(1500, 'Maks 1500 tegn tillatt.')
      .required('Begrunnelse må fylles ut')
      .isChangedComparedTo(initialValues.begrunnelse),
  });

  const formMethods = useForm<KontrollerEtterbetalingFormData>({
    resolver: yupResolver(kontrollerEtterbetalingFormSchema),
    defaultValues: getHøyEtterbetalingState() || initialValues,
  });

  useEffect(() => {
    return () => {
      setHøyEtterbetaling(formMethods.getValues());
    };
  }, []);

  const mutation = useMutation({
    mutationFn: async (data: KontrollerEtterbetalingFormData) => {
      if (aksjonspunkt.definisjon != AksjonspunktDefinisjon.SJEKK_HØY_ETTERBETALING) {
        throw new Error(
          `Forventet aksjonspunkt kode ${AksjonspunktDefinisjon.SJEKK_HØY_ETTERBETALING}, fikk ${aksjonspunkt.definisjon}.`,
        );
      }
      if (behandling.id == null) {
        throw new Error(`behandling.id null. Kan ikke bekrefte aksjonspunkt`);
      }
      if (!api.bekreftAksjonspunktSjekkHøyEtterbetaling) {
        throw new Error('bekreftAksjonspunktSjekkHøyEtterbetaling er ikke tilgjengelig for denne backend-klienten');
      }
      await api.bekreftAksjonspunktSjekkHøyEtterbetaling(behandling.id, behandling.versjon, data.begrunnelse);
    },
    onSuccess: onAksjonspunktBekreftet,
  });

  const onSubmit = async (data: KontrollerEtterbetalingFormData) => {
    await mutation.mutateAsync(data);
  };

  const {
    handleSubmit,
    register,
    reset,
    formState: { errors },
  } = formMethods;

  const toggleRediger = () => {
    if (rediger) reset();
    setRediger(!rediger);
  };

  if (erÅpent && readOnly) {
    return null;
  }

  return (
    <AksjonspunktBox erAksjonspunktApent={rediger} maxWidth={true}>
      <ReadMore header="Dette bør du undersøke rundt etterbetalingen" size="small">
        Saken stopper i simulering fordi det har kommet nye opplysninger i saken som gjør at en tidligere innvilget
        periode/utbetaling nå går helt eller delvis til bruker. Dette kan skyldes en ny inntektsmelding hvor det er
        endret refusjonsbeløp, eller at arbeidsgiver har endret fra refusjon til direkte utbetaling i en periode som
        allerede var utbetalt. Det kan også skyldes endrede søknadsopplysninger, enten fra bruker eller via punsj. Denne
        listen er ikke uttømmende, og det kan skyldes andre opplysninger/endringer i saken. Du må derfor undersøke om
        det er riktig at en høy etterbetaling skal utbetales til bruker, og eventuelt gjøre nødvendige endringer eller
        vurderinger for å få saken riktig.
      </ReadMore>
      <form onSubmit={handleSubmit(onSubmit)}>
        <VStack gap="space-16">
          <Textarea
            size="small"
            label="Begrunn hvorfor du går videre med denne behandlingen."
            maxLength={1500}
            minLength={3}
            readOnly={!rediger}
            {...register('begrunnelse')}
            error={errors.begrunnelse?.message}
          />
          <HStack gap={'space-8'}>
            {rediger && (
              <Button loading={mutation.isPending} size="small">
                Bekreft og fortsett
              </Button>
            )}
            {kanRedigeres && (
              <Button
                type="button"
                variant="secondary"
                size="small"
                loading={mutation.isPending}
                onClick={() => toggleRediger()}
              >
                {rediger ? 'Avbryt' : 'Rediger vurdering'}
              </Button>
            )}
          </HStack>
        </VStack>
      </form>
    </AksjonspunktBox>
  );
};

export default KontrollerEtterbetaling;
