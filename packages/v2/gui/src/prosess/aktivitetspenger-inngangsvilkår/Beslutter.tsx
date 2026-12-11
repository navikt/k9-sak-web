import { AksjonspunktDefinisjon } from '@k9-sak-web/backend/ungsak/kodeverk/behandling/aksjonspunkt/AksjonspunktDefinisjon.js';
import { AksjonspunktStatus } from '@k9-sak-web/backend/ungsak/kodeverk/behandling/aksjonspunkt/AksjonspunktStatus.js';
import { SkjermlenkeType } from '@k9-sak-web/backend/ungsak/kodeverk/behandling/aksjonspunkt/SkjermlenkeType.js';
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
import type { AktivitetspengerApi } from '../aktivitetspenger-prosess/AktivitetspengerApi';
import styles from './beslutter.module.css';
import { InngangsvilkårTab } from './types';

const besluttersBegrunnelseMaxLength = $AksjonspunktGodkjenningDto.properties.begrunnelse.maxLength;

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

const skjermlenkeTypeToTab: Record<string, InngangsvilkårTab | undefined> = {
  [SkjermlenkeType.BOSTEDSVILKÅR]: InngangsvilkårTab.BOSATT_I_TRONDHEIM,
  [SkjermlenkeType.VURDER_ANDRE_LIVSOPPHOLDSYTELSER]: InngangsvilkårTab.ANDRE_LIVSOPPHOLDYTELSER,
  [SkjermlenkeType.BISTANDSVILKÅR]: InngangsvilkårTab.BEHOV_FOR_BISTAND,
  [SkjermlenkeType.AKTIVITETSVILKÅR]: InngangsvilkårTab.AKTIVITET,
  [SkjermlenkeType.SOEKNADSFRIST]: InngangsvilkårTab.SØKNADSFRIST,
};

const tabSortOrder: InngangsvilkårTab[] = [
  InngangsvilkårTab.SØKNADSFRIST,
  InngangsvilkårTab.ALDER,
  InngangsvilkårTab.BOSATT_I_TRONDHEIM,
  InngangsvilkårTab.ANDRE_LIVSOPPHOLDYTELSER,
  InngangsvilkårTab.BEHOV_FOR_BISTAND,
  InngangsvilkårTab.AKTIVITET,
];

const getTabOrderIndex = (skjermlenkeType: string): number => {
  const tab = skjermlenkeTypeToTab[skjermlenkeType];
  const index = tab ? tabSortOrder.indexOf(tab) : -1;
  return index === -1 ? Number.POSITIVE_INFINITY : index;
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

  return {
    aksjonspunktGodkjenning,
  };
};

interface Props {
  lokalkontorBeslutterAp: AksjonspunktDto | undefined;
  onTabChange: React.Dispatch<React.SetStateAction<InngangsvilkårTab>>;
  api: AktivitetspengerApi;
  behandling: BehandlingDto;
  onAksjonspunktBekreftet: () => Promise<void>;
  totrinnskontrollSkjermlenkeContext: TotrinnskontrollSkjermlenkeContextDto[];
  kanBeslutte: boolean;
  readOnly?: boolean;
  vilkårsperiodeFom?: string;
}

export const Beslutter = ({
  lokalkontorBeslutterAp,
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
  const { fields } = useFieldArray({ control, name: 'aksjonspunktGodkjenning' });
  const aksjonspunktGodkjenning = useWatch({ control, name: 'aksjonspunktGodkjenning' });
  const isAksjonspunktSolved = lokalkontorBeslutterAp?.status === AksjonspunktStatus.UTFØRT;

  const { mutateAsync: bekreftAksjonspunktMutation, isPending } = useMutation({
    mutationFn: async (data: FormValues) => {
      const aksjonspunkt = lokalkontorBeslutterAp;
      if (!aksjonspunkt?.definisjon) {
        return;
      }
      const payload = {
        '@type': AksjonspunktDefinisjon.NAV_KONTOR_BESLUTTER_VILKÅR,
        // begrunnelse: data.aksjonspunktGodkjenning.map(apGodkjenning => apGodkjenning.besluttersBegrunnelse).join('\n'),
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
    onSuccess: async () => {
      await onAksjonspunktBekreftet();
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
          {!isAksjonspunktSolved && kanBeslutte && (
            <Alert variant="warning" size="small">
              Kontroller vurderinger for inngangsvilkår.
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
                {kanBeslutte && (
                  <VStack gap="space-28">
                    {fields.map((field, index) => {
                      const item = aksjonspunktGodkjenning?.[index];
                      const visAvslagsårsakKryssbokser = item?.totrinnskontrollGodkjent === false;
                      const visBegrunnelseTekstfelt = item?.totrinnskontrollGodkjent === false;

                      const tab = skjermlenkeTypeToTab[item?.skjermlenkeType ?? ''];
                      const formaterSkjermlenkeType = (skjermlenkeType?: string) => {
                        switch (skjermlenkeType) {
                          case SkjermlenkeType.BOSTEDSVILKÅR:
                            return 'Bosatt i Trondheim kommune';
                          case SkjermlenkeType.VURDER_ANDRE_LIVSOPPHOLDSYTELSER:
                            return 'Andre livsoppholdsytelser';
                          case SkjermlenkeType.BISTANDSVILKÅR:
                            return 'Behov for bistand';
                          case SkjermlenkeType.SOEKNADSFRIST:
                            return 'Søknadsfrist';
                          case SkjermlenkeType.AKTIVITETSVILKÅR:
                            return 'Aktivitet';
                          default:
                            return skjermlenkeType;
                        }
                      };
                      return (
                        <Box key={field.id}>
                          <button type="button" onClick={() => tab && onTabChange(tab)} className={styles.buttonLink}>
                            <Link as={BodyShort} weight="semibold" size="small">
                              {formaterSkjermlenkeType(item?.skjermlenkeType)}
                            </Link>
                          </button>
                          <Fieldset legend="" hideLegend>
                            <RhfRadioGroup
                              control={control}
                              name={`aksjonspunktGodkjenning.${index}.totrinnskontrollGodkjent`}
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
                            {visBegrunnelseTekstfelt && (
                              <ArrowBox alignOffset={110}>
                                {visAvslagsårsakKryssbokser && (
                                  <RhfCheckboxGroup
                                    control={control}
                                    name={`aksjonspunktGodkjenning.${index}.arsaker`}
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
                                )}
                                <Box marginBlock="space-16 space-0" maxWidth="70ch" width="100%">
                                  <RhfTextarea
                                    control={control}
                                    name={`aksjonspunktGodkjenning.${index}.besluttersBegrunnelse`}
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
                )}
              </RhfForm>
            </VStack>
          </Box>
        </VStack>
      )}
    </>
  );
};
