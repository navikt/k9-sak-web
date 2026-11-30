import { TilbakekrevingVidereBehandling } from '@k9-sak-web/backend/combined/kodeverk/økonomi/tilbakekreving/TilbakekrevingVidereBehandling.js';
import { BodyShort, Button, HelpText, HGrid, HStack, Radio, VStack } from '@navikt/ds-react';
import { RhfForm, RhfRadioGroup, RhfTextarea } from '@navikt/ft-form-hooks';
import { hasValidText, maxLength, minLength, required } from '@navikt/ft-form-validators';
import { useForm } from 'react-hook-form';

import type { FagsakYtelseType } from '@k9-sak-web/backend/combined/kodeverk/behandling/FagsakYtelseType.js';
import type { BehandlingDto } from '@k9-sak-web/backend/combined/kontrakt/behandling/BehandlingDto.js';
import type { TilbakekrevingValgDto } from '@k9-sak-web/backend/combined/kontrakt/økonomi/tilbakekreving/TilbakekrevingValgDto.js';
import { AksjonspunktDefinisjon } from '@k9-sak-web/backend/k9sak/kodeverk/behandling/aksjonspunkt/AksjonspunktDefinisjon.js';
import type { AksjonspunktDto as K9SakAksjonspunktDto } from '@k9-sak-web/backend/k9sak/kontrakt/aksjonspunkt/AksjonspunktDto.js';
import type { AksjonspunktDto as UngSakAksjonspunktDto } from '@k9-sak-web/backend/ungsak/kontrakt/aksjonspunkt/AksjonspunktDto.js';
import { useBehandlingContext } from '@k9-sak-web/gui/context/BehandlingContext.js';
import { kanAksjonspunktRedigeres, skalAksjonspunktUtredes } from '@k9-sak-web/gui/utils/aksjonspunkt.js';
import { useMutation } from '@tanstack/react-query';
import { useContext, useEffect, useState } from 'react';
import FeatureTogglesContext from '../../../featuretoggles/FeatureTogglesContext';
import ArrowBox from '../../../shared/arrowBox/ArrowBox';
import { isAktivitetspenger, isUngdomsprogramytelsen } from '../../../utils/urlUtils';
import { useAvregningBackendClient } from '../AvregningBackendClientContext.js';
import { useAvregningFormState } from '../AvregningContext.js';

const OPPRETT_TILBAKE_KREVING_IKKE_SEND_VARSEL =
  `${TilbakekrevingVidereBehandling.OPPRETT_TILBAKEKREVING}IKKE_SEND` as const;
export interface VurderFeilutbetalingFormValues {
  videreBehandling: TilbakekrevingVidereBehandling | typeof OPPRETT_TILBAKE_KREVING_IKKE_SEND_VARSEL;
  varseltekst: string;
  begrunnelse: string;
}

interface VurderFeilutbetalingProps {
  readOnly: boolean;
  aksjonspunkter: K9SakAksjonspunktDto[] | UngSakAksjonspunktDto[];
  tilbakekrevingvalg?: TilbakekrevingValgDto | null;
  behandling: BehandlingDto;
  fagsakYtelseType: FagsakYtelseType;
}

const buildInitialValues = (
  aksjonspunkter: K9SakAksjonspunktDto[] | UngSakAksjonspunktDto[],
  tilbakekrevingvalg: TilbakekrevingValgDto | null | undefined,
) => {
  if (!tilbakekrevingvalg || !aksjonspunkter) {
    return undefined;
  }
  const aksjonspunkt = aksjonspunkter.find(
    ap => ap.definisjon === AksjonspunktDefinisjon.VURDER_FEILUTBETALING,
  );

  const harTypeIkkeSendt =
    !tilbakekrevingvalg.varseltekst &&
    tilbakekrevingvalg.videreBehandling === TilbakekrevingVidereBehandling.OPPRETT_TILBAKEKREVING;

  const videreBehandling: TilbakekrevingVidereBehandling | typeof OPPRETT_TILBAKE_KREVING_IKKE_SEND_VARSEL =
    harTypeIkkeSendt
      ? OPPRETT_TILBAKE_KREVING_IKKE_SEND_VARSEL
      : (tilbakekrevingvalg.videreBehandling ?? TilbakekrevingVidereBehandling.OPPRETT_TILBAKEKREVING);

  return {
    videreBehandling,
    varseltekst: tilbakekrevingvalg.varseltekst ?? undefined,
    begrunnelse: aksjonspunkt?.begrunnelse ?? '',
  };
};

export const VurderFeilutbetaling = ({
  readOnly,
  behandling,
  fagsakYtelseType,
  aksjonspunkter,
  tilbakekrevingvalg,
}: VurderFeilutbetalingProps) => {
  const aksjonspunkt = aksjonspunkter.find(ap => ap.definisjon === AksjonspunktDefinisjon.VURDER_FEILUTBETALING);
  const erÅpent =
    aksjonspunkt && behandling.status ? skalAksjonspunktUtredes(aksjonspunkt, behandling.status) : true;
  const kanRedigeres =
    !readOnly && aksjonspunkt && behandling.status
      ? kanAksjonspunktRedigeres(aksjonspunkt, behandling.status)
      : false;
  const { getFeilutbetalingState, setFeilutbetaling } = useAvregningFormState();
  const formMethods = useForm<VurderFeilutbetalingFormValues>({
    defaultValues: getFeilutbetalingState() || buildInitialValues(aksjonspunkter, tilbakekrevingvalg),
  });
  const values = formMethods.watch();
  const featureToggles = useContext(FeatureTogglesContext);
  const avregningBackendClient = useAvregningBackendClient();
  const { onAksjonspunktBekreftet } = useBehandlingContext();
  const [rediger, setRediger] = useState(erÅpent);
  const utvidetVarseltekst = featureToggles?.UTVIDET_VARSELFELT;
  const maxLengthVarseltekst = utvidetVarseltekst ? 12000 : 1500;

  useEffect(() => {
    return () => {
      setFeilutbetaling(formMethods.getValues());
    };
  }, []);

  const forhåndsvisVarselbrev = async () => {
    if (!behandling.uuid) {
      throw new Error('Utviklerfeil: Behandling UUID er påkrevd for forhåndsvisning varselbrev. Meld fra i porten.');
    }

    const blob = await avregningBackendClient.hentForhåndsvisningVarselbrev(
      behandling.uuid,
      fagsakYtelseType,
      formMethods.getValues().varseltekst,
    );
    window.open(URL.createObjectURL(blob), '_blank');
  };

  const mutation = useMutation({
    mutationFn: async (values: VurderFeilutbetalingFormValues) => {
      if (!behandling.id || !behandling.versjon || !behandling.uuid) {
        throw new Error(
          'Utviklerfeil: Behandling ID, versjon og UUID er påkrevd for å løse aksjonspunkt. Meld fra i porten.',
        );
      }

      const videreBehandling =
        values.videreBehandling === OPPRETT_TILBAKE_KREVING_IKKE_SEND_VARSEL
          ? TilbakekrevingVidereBehandling.OPPRETT_TILBAKEKREVING
          : values.videreBehandling;

      await avregningBackendClient.bekreftAksjonspunktVurderFeilutbetaling(
        behandling.id,
        behandling.versjon,
        values.begrunnelse ?? null,
        videreBehandling,
        values.videreBehandling === TilbakekrevingVidereBehandling.OPPRETT_TILBAKEKREVING
          ? values.varseltekst ?? undefined
          : undefined,
      );
    },
    onSuccess: onAksjonspunktBekreftet,
  });

  const submit = formMethods.handleSubmit(async values => {
    if (readOnly) {
      return;
    }
    await mutation.mutateAsync(values);
  });

  if (!aksjonspunkt || (readOnly && erÅpent)) {
    return null;
  }

  if (!rediger) {
    return (
      <VStack gap="space-8">
        <div>
          <BodyShort size="small" className="font-bold">
            Begrunnelse
          </BodyShort>
          <BodyShort size="small">{values.begrunnelse}</BodyShort>
        </div>
        <div>
          <BodyShort size="small" className="font-bold">
            Videre behandling
          </BodyShort>
          <BodyShort size="small">
            {values.videreBehandling === TilbakekrevingVidereBehandling.OPPRETT_TILBAKEKREVING
              ? 'Opprett tilbakekreving, send varsel'
              : values.videreBehandling === OPPRETT_TILBAKE_KREVING_IKKE_SEND_VARSEL
                ? 'Opprett tilbakekreving, ikke send varsel'
                : 'Avvent samordning, ingen tilbakekreving'}
          </BodyShort>
        </div>
        {values.videreBehandling === TilbakekrevingVidereBehandling.OPPRETT_TILBAKEKREVING && (
          <div>
            <BodyShort size="small" className="font-bold">
              Fritekst i varselet
            </BodyShort>
            <BodyShort size="small">{values.varseltekst}</BodyShort>
          </div>
        )}
        {kanRedigeres && (
          <Button variant="secondary" size="small" type="button" onClick={() => setRediger(true)}>
            Rediger vurdering
          </Button>
        )}
      </VStack>
    );
  }

  return (
    <RhfForm formMethods={formMethods}>
      <VStack gap="space-8">
        <HGrid gap="space-32" columns={{ xs: '6fr 6fr' }}>
          <RhfTextarea
            control={formMethods.control}
            name="begrunnelse"
            label="Forklar hva feilutbetalingen skyldes og valget av videre behandling"
            validate={[required, minLength(3), maxLength(1500), hasValidText]}
            maxLength={1500}
            disabled={readOnly}
          />
          <VStack gap="space-8">
            <RhfRadioGroup
              control={formMethods.control}
              name="videreBehandling"
              validate={[required]}
              legend="Fastsett videre behandling"
              disabled={readOnly}
            >
              <Radio value={TilbakekrevingVidereBehandling.OPPRETT_TILBAKEKREVING}>
                Opprett tilbakekreving, send varsel
              </Radio>
              <>
                {formMethods.watch('videreBehandling') === TilbakekrevingVidereBehandling.OPPRETT_TILBAKEKREVING && (
                  <div className="min-w-[350px] top-[70px] mt-2">
                    <ArrowBox alignOffset={20}>
                      <VStack gap="space-8">
                        <HStack gap="space-4">
                          <BodyShort size="small" className="font-bold">
                            Send varsel om tilbakekreving
                          </BodyShort>
                          <HelpText placement="right-start">
                            <VStack gap="space-8">
                              <BodyShort size="small">
                                Her skal du oppgi hvorfor brukeren ikke skulle fått utbetalt ytelsen i perioden(e).
                              </BodyShort>
                              <BodyShort size="small">
                                Du må også oppgi hvordan feilutbetalingen ble oppdaget, hvem som oppdaget den og når den
                                ble oppdaget eller meldt til NAV.
                              </BodyShort>
                              <BodyShort size="small">
                                Eksempel på tekst: «Vi mottok melding fra deg [dato]om at du hadde jobbet heltid. Du kan
                                ikke jobbe og motta pleiepenger samtidig. Da vi mottok meldingen fra deg, var det
                                allerede utbetalt pleiepenger for perioden du har jobbet.
                              </BodyShort>
                            </VStack>
                          </HelpText>
                        </HStack>
                        <RhfTextarea
                          control={formMethods.control}
                          name="varseltekst"
                          label="Fritekst i varselet"
                          validate={[required, minLength(3), maxLength(maxLengthVarseltekst), hasValidText]}
                          maxLength={maxLengthVarseltekst}
                          readOnly={readOnly}
                        />
                        <div>
                          <Button variant="secondary" size="small" type="button" onClick={forhåndsvisVarselbrev}>
                            Forhåndsvis varselbrev
                          </Button>
                        </div>
                      </VStack>
                    </ArrowBox>
                  </div>
                )}
              </>
              <Radio value={OPPRETT_TILBAKE_KREVING_IKKE_SEND_VARSEL}>Opprett tilbakekreving, ikke send varsel</Radio>
              <>
                {!isUngdomsprogramytelsen() && !isAktivitetspenger() && (
                  <Radio value={TilbakekrevingVidereBehandling.IGNORER_TILBAKEKREVING}>
                    Avvent samordning, ingen tilbakekreving
                  </Radio>
                )}
              </>
            </RhfRadioGroup>
          </VStack>
        </HGrid>
        <HGrid className="mt-4" gap="space-4" columns={{ xs: '6fr 6fr' }}>
          <div>
            <Button
              variant="primary"
              size="small"
              onClick={submit}
              disabled={readOnly || formMethods.formState.isSubmitting}
              loading={formMethods.formState.isSubmitting}
            >
              Bekreft og fortsett
            </Button>
            {kanRedigeres && (
              <Button
                variant="secondary"
                size="small"
                type="button"
                onClick={() => {
                  formMethods.reset();
                  setRediger(false);
                }}
              >
                Avbryt
              </Button>
            )}
          </div>
        </HGrid>
      </VStack>
    </RhfForm>
  );
};
