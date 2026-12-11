import { AksjonspunktDefinisjon } from '@k9-sak-web/backend/ungsak/kodeverk/behandling/aksjonspunkt/AksjonspunktDefinisjon.js';
import { AksjonspunktStatus } from '@k9-sak-web/backend/ungsak/kodeverk/behandling/aksjonspunkt/AksjonspunktStatus.js';
import { VurderÅrsak } from '@k9-sak-web/backend/ungsak/kodeverk/behandling/aksjonspunkt/VurderÅrsak.js';
import type { AksjonspunktDto } from '@k9-sak-web/backend/ungsak/kontrakt/aksjonspunkt/AksjonspunktDto.js';
import type { BehandlingDto } from '@k9-sak-web/backend/ungsak/kontrakt/behandling/BehandlingDto.js';
import { $AksjonspunktGodkjenningDto } from '@k9-sak-web/backend/ungsak/kontrakt/vedtak/AksjonspunktGodkjenningDto.js';
import type { TotrinnskontrollSkjermlenkeContextDto } from '@k9-sak-web/backend/ungsak/kontrakt/vedtak/TotrinnskontrollSkjermlenkeContextDto.js';
import { formatDate } from '@k9-sak-web/gui/utils/formatters.js';
import { CalendarIcon } from '@navikt/aksel-icons';
import {
  Alert,
  BodyShort,
  Box,
  Button,
  Checkbox,
  Fieldset,
  Heading,
  HStack,
  Link,
  Radio,
  VStack,
} from '@navikt/ds-react';
import { RhfCheckboxGroup, RhfForm, RhfRadioGroup, RhfTextarea } from '@navikt/ft-form-hooks';
import { maxLength, minLength, required } from '@navikt/ft-form-validators';
import { ArrowBox } from '@navikt/ft-ui-komponenter';
import { useMutation } from '@tanstack/react-query';
import { useFieldArray, useForm, useWatch, type SubmitHandler } from 'react-hook-form';
import type { AktivitetspengerApi } from '../../aktivitetspenger-prosess/AktivitetspengerApi.js';
import { OpphørTab } from '../types.js';
import styles from './beslutterOpphør.module.css';

type AksjonspunktGodkjenningItem = {
  aksjonspunktKode: string;
  skjermlenkeType: string;
  totrinnskontrollGodkjent?: boolean;
  besluttersBegrunnelse?: string;
  arsaker: VurderÅrsak[];
};

interface FormValues {
  aksjonspunktGodkjenning: AksjonspunktGodkjenningItem[];
}

const AKSJONSPUNKT_GODKJENNING_FIELD = 'aksjonspunktGodkjenning' as const;
const besluttersBegrunnelseMaxLength = $AksjonspunktGodkjenningDto.properties.begrunnelse.maxLength;

const aksjonspunktKodeToTab: Record<string, OpphørTab | undefined> = {
  [AksjonspunktDefinisjon.VURDER_FAKTA_OM_BOSTED]: OpphørTab.ÅRSAK_OG_VARSEL,
  [AksjonspunktDefinisjon.VURDER_FAKTA_OM_ANDRE_LIVSOPPHOLDSYTELSER]: OpphørTab.ÅRSAK_OG_VARSEL,
  [AksjonspunktDefinisjon.VURDER_FAKTA_OM_BISTAND]: OpphørTab.ÅRSAK_OG_VARSEL,
  [AksjonspunktDefinisjon.VURDER_FAKTA_OM_AKTIVITET]: OpphørTab.ÅRSAK_OG_VARSEL,
  [AksjonspunktDefinisjon.VURDER_BOSTEDSVILKÅR_OPPHØR]: OpphørTab.VILKÅRSVURDERING,
  [AksjonspunktDefinisjon.VURDER_ANDRE_LIVSOPPHOLDSYTELSER_OPPHØR]: OpphørTab.VILKÅRSVURDERING,
  [AksjonspunktDefinisjon.VURDER_BISTANDSVILKÅR_OPPHØR]: OpphørTab.VILKÅRSVURDERING,
  [AksjonspunktDefinisjon.VURDER_AKTIVITETSVILKÅR_OPPHØR]: OpphørTab.VILKÅRSVURDERING,
};

const tabSortOrder: OpphørTab[] = [OpphørTab.ÅRSAK_OG_VARSEL, OpphørTab.VILKÅRSVURDERING];

const getTabOrderIndex = (aksjonspunktKode: string): number => {
  const tab = aksjonspunktKodeToTab[aksjonspunktKode];
  const index = tab ? tabSortOrder.indexOf(tab) : -1;
  return index === -1 ? Number.POSITIVE_INFINITY : index;
};

const formaterSkjermlenkeType = (aksjonspunktKode?: string): string => {
  switch (aksjonspunktKode) {
    case AksjonspunktDefinisjon.VURDER_FAKTA_OM_BOSTED:
    case AksjonspunktDefinisjon.VURDER_FAKTA_OM_ANDRE_LIVSOPPHOLDSYTELSER:
    case AksjonspunktDefinisjon.VURDER_FAKTA_OM_BISTAND:
    case AksjonspunktDefinisjon.VURDER_FAKTA_OM_AKTIVITET:
      return 'Årsak og varsel';
    case AksjonspunktDefinisjon.VURDER_BOSTEDSVILKÅR_OPPHØR:
    case AksjonspunktDefinisjon.VURDER_ANDRE_LIVSOPPHOLDSYTELSER_OPPHØR:
    case AksjonspunktDefinisjon.VURDER_BISTANDSVILKÅR_OPPHØR:
    case AksjonspunktDefinisjon.VURDER_AKTIVITETSVILKÅR_OPPHØR:
      return 'Vilkårsvurdering';
    default:
      return aksjonspunktKode ?? '';
  }
};

const buildDefaultValues = (
  totrinnskontrollSkjermlenkeContext: TotrinnskontrollSkjermlenkeContextDto[],
): FormValues => {
  const aksjonspunktGodkjenning = totrinnskontrollSkjermlenkeContext
    .flatMap(ctx =>
      (ctx.totrinnskontrollAksjonspunkter ?? []).map(ap => ({
        aksjonspunktKode: ap.aksjonspunktKode ?? '',
        skjermlenkeType: ctx.skjermlenkeType,
        totrinnskontrollGodkjent: ap.totrinnskontrollGodkjent,
        besluttersBegrunnelse: ap.besluttersBegrunnelse,
        arsaker: ap.vurderPaNyttArsaker ?? [],
      })),
    )
    .toSorted((a, b) => getTabOrderIndex(a.skjermlenkeType) - getTabOrderIndex(b.skjermlenkeType));

  return { aksjonspunktGodkjenning };
};

interface Props {
  lokalkontorBeslutterAP: AksjonspunktDto | undefined;
  onTabChange: React.Dispatch<React.SetStateAction<OpphørTab>>;
  api: AktivitetspengerApi;
  behandling: BehandlingDto;
  onAksjonspunktBekreftet: () => void;
  totrinnskontrollSkjermlenkeContext: TotrinnskontrollSkjermlenkeContextDto[];
  kanBeslutte: boolean;
  readOnly?: boolean;
  vilkårsperiodeFom?: string;
}

export const BeslutterOpphør = ({
  lokalkontorBeslutterAP,
  onTabChange,
  api,
  behandling,
  onAksjonspunktBekreftet,
  totrinnskontrollSkjermlenkeContext,
  kanBeslutte,
  readOnly = false,
  vilkårsperiodeFom,
}: Props) => {
  const formHook = useForm<FormValues>({
    defaultValues: buildDefaultValues(totrinnskontrollSkjermlenkeContext),
  });

  const { control } = formHook;
  const { fields } = useFieldArray({ control, name: AKSJONSPUNKT_GODKJENNING_FIELD });
  const aksjonspunktGodkjenning = useWatch({ control, name: AKSJONSPUNKT_GODKJENNING_FIELD });
  const isAksjonspunktSolved = lokalkontorBeslutterAP?.status === AksjonspunktStatus.UTFØRT;

  const { mutateAsync: bekreftAksjonspunktMutation, isPending } = useMutation({
    mutationFn: async (data: FormValues) => {
      if (!lokalkontorBeslutterAP?.definisjon) {
        throw new Error('Fant ikke aksjonspunkt for beslutter');
      }
      const payload = {
        '@type': AksjonspunktDefinisjon.NAV_KONTOR_BESLUTTER_VILKÅR,
        aksjonspunktGodkjenningDtos: data.aksjonspunktGodkjenning.map(apGodkjenning => {
          return {
            aksjonspunktKode: apGodkjenning.aksjonspunktKode,
            godkjent: apGodkjenning.totrinnskontrollGodkjent ?? false,
            begrunnelse:
              apGodkjenning.totrinnskontrollGodkjent === false ? apGodkjenning.besluttersBegrunnelse : undefined,
            arsaker: apGodkjenning.totrinnskontrollGodkjent === false ? apGodkjenning.arsaker : [],
          };
        }),
      };
      await api.bekreftAksjonspunkt(behandling.uuid, behandling.versjon, [payload]);
    },
    onSuccess: () => {
      onAksjonspunktBekreftet();
    },
  });

  const onSubmit: SubmitHandler<FormValues> = (data: FormValues) => bekreftAksjonspunktMutation(data);

  return (
    <>
      {!kanBeslutte && (
        <Box width="fit-content">
          <Alert size="small" variant="info">
            Saken er sendt til beslutter.
          </Alert>
        </Box>
      )}
      {kanBeslutte && (
        <VStack gap="space-20">
          {!isAksjonspunktSolved && (
            <Alert variant="warning" size="small">
              Kontroller vurderinger for opphør.
            </Alert>
          )}
          <Box
            borderColor="neutral-subtle"
            borderRadius="8"
            borderWidth="1"
            background="accent-soft"
            padding="space-20"
          >
            <Heading size="small" level="2">
              Besluttervurdering
            </Heading>
            <VStack gap="space-12" marginBlock="space-8 space-0">
              {vilkårsperiodeFom && (
                <>
                  <HStack gap="space-8" align="center">
                    <CalendarIcon fontSize="1.5rem" aria-hidden />
                    <BodyShort size="small" weight="semibold">
                      {formatDate(vilkårsperiodeFom)}
                    </BodyShort>
                  </HStack>
                  <Box borderWidth="1 0 0 0" borderColor="neutral-subtle" />
                </>
              )}
              <RhfForm formMethods={formHook} onSubmit={onSubmit}>
                <VStack gap="space-28">
                  {fields.map((field, index) => {
                    const item = aksjonspunktGodkjenning?.[index];
                    const isVurderPaNytt = item?.totrinnskontrollGodkjent === false;
                    const fieldPath = `${AKSJONSPUNKT_GODKJENNING_FIELD}.${index}` as const;

                    const tab = aksjonspunktKodeToTab[item?.aksjonspunktKode ?? ''];

                    return (
                      <Box key={field.id}>
                        <button type="button" onClick={() => tab && onTabChange(tab)} className={styles.buttonLink}>
                          <Link as={BodyShort} weight="semibold" size="small">
                            {formaterSkjermlenkeType(item?.aksjonspunktKode)}
                          </Link>
                        </button>
                        <Fieldset legend="" hideLegend>
                          <RhfRadioGroup
                            control={control}
                            name={`${fieldPath}.totrinnskontrollGodkjent`}
                            legend="Vurder om vilkåret er godkjent"
                            validate={[required]}
                            hideLegend
                            readOnly={readOnly}
                          >
                            <HStack gap="space-16">
                              <Radio value={true}>Godkjent</Radio>
                              <Radio value={false}>Vurder på nytt</Radio>
                            </HStack>
                          </RhfRadioGroup>
                          {isVurderPaNytt && (
                            <ArrowBox alignOffset={110}>
                              <VStack gap="space-8">
                                <RhfCheckboxGroup
                                  control={control}
                                  name={`${fieldPath}.arsaker`}
                                  legend="Årsak"
                                  readOnly={readOnly}
                                  validate={[value => (value.length > 0 ? undefined : 'Velg minst én årsak')]}
                                >
                                  {[
                                    <HStack key="arsaker" gap="space-80">
                                      <div>
                                        <Checkbox value={VurderÅrsak.FEIL_FAKTA}>Feil fakta</Checkbox>
                                        <Checkbox value={VurderÅrsak.FEIL_REGEL}>Feil regelforståelse</Checkbox>
                                      </div>
                                      <div>
                                        <Checkbox value={VurderÅrsak.FEIL_LOV}>Feil lovanvendelse</Checkbox>
                                        <Checkbox value={VurderÅrsak.ANNET}>Annet</Checkbox>
                                      </div>
                                    </HStack>,
                                  ]}
                                </RhfCheckboxGroup>
                              </VStack>
                              <Box marginBlock="space-16 space-0" maxWidth="70ch" width="100%">
                                <RhfTextarea
                                  control={control}
                                  name={`${fieldPath}.besluttersBegrunnelse`}
                                  label="Begrunnelse"
                                  validate={[required, minLength(3), maxLength(besluttersBegrunnelseMaxLength)]}
                                  maxLength={besluttersBegrunnelseMaxLength}
                                  readOnly={readOnly}
                                />
                              </Box>
                            </ArrowBox>
                          )}
                        </Fieldset>
                      </Box>
                    );
                  })}
                  {!readOnly && (
                    <Box>
                      <Button variant="primary" size="small" type="submit" loading={isPending}>
                        Bekreft
                      </Button>
                    </Box>
                  )}
                </VStack>
              </RhfForm>
            </VStack>
          </Box>
        </VStack>
      )}
    </>
  );
};
