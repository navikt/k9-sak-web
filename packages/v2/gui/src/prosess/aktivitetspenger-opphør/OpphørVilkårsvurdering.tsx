import { AksjonspunktDefinisjon } from '@k9-sak-web/backend/ungsak/kodeverk/behandling/aksjonspunkt/AksjonspunktDefinisjon.js';
import { AksjonspunktStatus } from '@k9-sak-web/backend/ungsak/kodeverk/behandling/aksjonspunkt/AksjonspunktStatus.js';
import { Avklaringtype } from '@k9-sak-web/backend/ungsak/kodeverk/vilkår/Avklaringtype.js';
import { Utfall } from '@k9-sak-web/backend/ungsak/kodeverk/vilkår/Utfall.js';
import type { VilkårType } from '@k9-sak-web/backend/ungsak/kodeverk/vilkår/VilkårType.js';
import type { AksjonspunktDto } from '@k9-sak-web/backend/ungsak/kontrakt/aksjonspunkt/AksjonspunktDto.js';
import type { BekreftetAksjonspunktDto } from '@k9-sak-web/backend/ungsak/kontrakt/aksjonspunkt/BekreftetAksjonspunktDto.js';
import type { BehandlingDto } from '@k9-sak-web/backend/ungsak/kontrakt/behandling/BehandlingDto.js';
import type { VilkårsavklaringVurderingerDto } from '@k9-sak-web/backend/ungsak/kontrakt/vilkår/VilkårsavklaringerDto.js';
import { $VurderingAvVilkårPeriodeEtterAvklaringDto } from '@k9-sak-web/backend/ungsak/kontrakt/vilkår/VurderingAvVilkårPeriodeEtterAvklaringDto.js';
import { formatDate, formatPeriod } from '@k9-sak-web/gui/utils/formatters.js';
import { CogIcon, ExclamationmarkTriangleFillIcon } from '@navikt/aksel-icons';
import { BodyShort, Box, Button, HStack, InfoCard, Label, Radio, RadioGroup, VStack } from '@navikt/ds-react';
import { RhfCheckbox, RhfForm, RhfRadioGroup, RhfTextarea } from '@navikt/ft-form-hooks';
import { maxLength, minLength, required } from '@navikt/ft-form-validators';
import { useMutation, useQueryClient, useSuspenseQuery } from '@tanstack/react-query';
import { type ReactNode, useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { IkkeVurdert } from '../../shared/vilkårSplittPanel/IkkeVurdert.js';
import {
  getDefaultSelectedPeriodId,
  getPeriodStatus,
  VilkårSplittPanel,
  type VilkårSplittPanelPeriod,
} from '../../shared/vilkårSplittPanel/VilkårSplittPanel.js';
import { VurdertAv } from '../../shared/vurdert-av/VurdertAv.js';
import { sendTilBeslutter } from '../aktivitetspenger-felles/utils/sendTilBeslutter.js';
import { aksjonspunktErÅpent, erVurderingReadOnly } from '../aktivitetspenger-felles/utils/utils.js';
import type { AktivitetspengerApi } from '../aktivitetspenger-prosess/AktivitetspengerApi.js';
import { vilkårsavklaringVurderingerQueryOptions } from '../aktivitetspenger-prosess/aktivitetspengerQueryOptions.js';
import { OpphørUttalelse } from './formfields/OpphørUttalelse.js';
import { finnOpphørsårsak } from './opphørsårsaker.js';
import { SendTilBeslutter } from './SendTilBeslutter.js';

const fritekstVurderingBrevMaxLength =
  $VurderingAvVilkårPeriodeEtterAvklaringDto.properties.fritekstVurderingBrev.maxLength;

type OpphørAksjonspunktKode =
  | typeof AksjonspunktDefinisjon.VURDER_BOSTEDSVILKÅR_OPPHØR
  | typeof AksjonspunktDefinisjon.VURDER_BISTANDSVILKÅR_OPPHØR
  | typeof AksjonspunktDefinisjon.VURDER_ANDRE_LIVSOPPHOLDSYTELSER_OPPHØR
  | typeof AksjonspunktDefinisjon.VURDER_AKTIVITETSVILKÅR_OPPHØR;

type GenerertVurderingEtterAvklaring = Extract<BekreftetAksjonspunktDto, { '@type': OpphørAksjonspunktKode }>;

// TODO: Fjern når backend-klienten har VURDER_AKTIVITETSVILKÅR_OPPHØR i BekreftetAksjonspunktDto.
// Formen er antatt lik de andre *EtterAvklaringDto-ene for opphør (bosted, bistand, andre livsoppholdsytelser).
type VurderingAvAktivitetsvilkårEtterAvklaring = Omit<GenerertVurderingEtterAvklaring, '@type'> & {
  '@type': typeof AksjonspunktDefinisjon.VURDER_AKTIVITETSVILKÅR_OPPHØR;
};

type VurderingEtterAvklaring = GenerertVurderingEtterAvklaring | VurderingAvAktivitetsvilkårEtterAvklaring;

export interface OpphørVilkårsvurderingOppsett {
  vilkårType: VilkårType;
  aksjonspunktKode: OpphørAksjonspunktKode;
  årsakSomKreverFritekstIBrev?: string;
  begrunnelseMaxLength: number;
  tekster: {
    varsel: string;
    overskrift: string;
    lovreferanse: string;
    begrunnelseLedetekst: ReactNode;
    spørsmål: string;
    nei: string;
    automatiskVurdering: {
      oppfylt: string;
      ikkeOppfylt: string;
    };
  };
}

interface FormData {
  perioder: Record<
    string,
    {
      begrunnelse: string;
      skalOpphøre: 'ja' | 'nei' | '';
      fritekstVurderingBrev: string;
      harFritekstbrev: boolean;
      skalSendeVedtaksbrevUtenOpphør: 'ja' | 'nei' | '';
    }
  >;
}

const tilJaEllerNei = (erVilkårOppfylt: boolean | undefined): 'ja' | 'nei' | '' => {
  if (erVilkårOppfylt === false) return 'ja';
  if (erVilkårOppfylt === true) return 'nei';
  return '';
};

const buildInitialValues = (vilkårsavklaringVurderinger: VilkårsavklaringVurderingerDto): FormData => ({
  perioder: Object.fromEntries(
    vilkårsavklaringVurderinger.perioder.map(({ periode, avklaringOgVurdering }) => [
      periode.fom,
      {
        begrunnelse: avklaringOgVurdering?.vurdering?.begrunnelse ?? '',
        skalOpphøre: tilJaEllerNei(avklaringOgVurdering?.vurdering?.erVilkårOppfylt),
        fritekstVurderingBrev: avklaringOgVurdering?.vurdering?.fritekstVurderingBrev ?? '',
        harFritekstbrev: !!avklaringOgVurdering?.vurdering?.fritekstVurderingBrev,
        skalSendeVedtaksbrevUtenOpphør:
          avklaringOgVurdering?.vurdering?.skalSendeVarsel === true
            ? 'ja'
            : avklaringOgVurdering?.vurdering?.skalSendeVarsel === false
              ? 'nei'
              : '',
      },
    ]),
  ),
});

const buildPeriods = (vilkårsavklaringVurderinger: VilkårsavklaringVurderingerDto): VilkårSplittPanelPeriod[] =>
  vilkårsavklaringVurderinger.perioder
    .toSorted((firstPeriod, secondPeriod) => secondPeriod.periode.fom.localeCompare(firstPeriod.periode.fom))
    .map(({ periode, utfall, vurderesIBehandlingen, avklaringOgVurdering }) => {
      const avklaring = avklaringOgVurdering?.avklaring;
      const erAvslag = avklaring?.avklaringtype === Avklaringtype.AVSLAG;
      return {
        id: periode.fom,
        status: getPeriodStatus(utfall),
        label: erAvslag && periode.tom ? formatPeriod(periode.fom, periode.tom) : formatDate(periode.fom),
        periode,
        vurderesIBehandlingen,
        foreslåttIBehandlingen: avklaring?.foreslåttIBehandlingen,
      };
    });

interface SubmitArgs {
  formData: FormData;
  selectedId: string;
  periods: VilkårSplittPanelPeriod[];
  kreverFritekstIBrev: boolean;
  skalViseBrevfelt: boolean;
  aksjonspunktKode: OpphørAksjonspunktKode;
}

const buildPayload = ({
  formData,
  selectedId,
  periods,
  kreverFritekstIBrev,
  skalViseBrevfelt,
  aksjonspunktKode,
}: SubmitArgs): VurderingEtterAvklaring => {
  const selectedFormPeriod = formData.perioder[selectedId];
  if (!selectedFormPeriod) {
    throw new Error('Kunne ikke finne valgt periode for opphør');
  }
  const valgtPeriode = periods.find(period => period.id === selectedId);
  const erVilkårOppfylt = selectedFormPeriod.skalOpphøre === 'nei';
  return {
    '@type': aksjonspunktKode,
    begrunnelse: selectedFormPeriod.begrunnelse,
    vurdertePerioder: [
      {
        begrunnelse: selectedFormPeriod.begrunnelse,
        erVilkårOppfylt,
        periode: {
          fom: valgtPeriode?.periode?.fom ?? '',
          tom: valgtPeriode?.periode?.tom,
        },
        fritekstVurderingBrev:
          skalViseBrevfelt && (kreverFritekstIBrev || selectedFormPeriod.harFritekstbrev)
            ? selectedFormPeriod.fritekstVurderingBrev
            : undefined,
        skalSendeVarsel: selectedFormPeriod.skalSendeVedtaksbrevUtenOpphør !== 'nei',
      },
    ],
  };
};

interface Props {
  oppsett: OpphørVilkårsvurderingOppsett;
  vurderVilkårAP?: AksjonspunktDto;
  api: AktivitetspengerApi;
  behandling: BehandlingDto;
  onAksjonspunktBekreftet: () => void;
  readOnly: boolean;
  lokalkontorForeslårVilkårAP?: AksjonspunktDto;
  lokalkontorBeslutterAP?: AksjonspunktDto;
}

export const OpphørVilkårsvurdering = ({
  oppsett,
  vurderVilkårAP,
  lokalkontorForeslårVilkårAP,
  api,
  behandling,
  onAksjonspunktBekreftet,
  readOnly,
  lokalkontorBeslutterAP,
}: Props) => {
  const { vilkårType, aksjonspunktKode, årsakSomKreverFritekstIBrev, begrunnelseMaxLength, tekster } = oppsett;
  const queryClient = useQueryClient();
  const vurderingerQueryOptions = vilkårsavklaringVurderingerQueryOptions(api, behandling, vilkårType);
  const { data: vilkårsavklaringVurderinger } = useSuspenseQuery(vurderingerQueryOptions);
  const periods = buildPeriods(vilkårsavklaringVurderinger);
  const formHook = useForm<FormData>({
    defaultValues: buildInitialValues(vilkårsavklaringVurderinger),
  });
  const [selectedId, setSelectedId] = useState(() => getDefaultSelectedPeriodId(periods));
  const valgtVilkårsperiode = vilkårsavklaringVurderinger.perioder.find(p => p.periode.fom === selectedId);
  const valgtAvklaringOgVurdering = valgtVilkårsperiode?.avklaringOgVurdering;
  const valgtVurdering = valgtAvklaringOgVurdering?.vurdering;
  const harVurdertUtfall =
    valgtVilkårsperiode?.utfall === Utfall.OPPFYLT || valgtVilkårsperiode?.utfall === Utfall.IKKE_OPPFYLT;
  const kreverManuellVurdering =
    aksjonspunktErÅpent(vurderVilkårAP) && valgtVilkårsperiode?.vurderesIBehandlingen !== false;
  const erManuellVurdering = valgtVurdering?.erManuellVurdering ?? kreverManuellVurdering;
  const erAutomatiskVurdert = harVurdertUtfall && !erManuellVurdering;
  const valgtAvklaring = valgtAvklaringOgVurdering?.avklaring;
  const uttalelse = valgtAvklaring?.uttalelse;
  const selectedPeriod = periods.find(p => p.id === selectedId);
  const isReadOnly = erVurderingReadOnly({
    readOnly,
    aksjonspunkt: vurderVilkårAP,
    periodeErReadOnly: erAutomatiskVurdert || selectedPeriod?.vurderesIBehandlingen === false,
  });
  const kreverFritekstIBrev =
    årsakSomKreverFritekstIBrev !== undefined && valgtAvklaring?.ikkeOppfyltÅrsak === årsakSomKreverFritekstIBrev;
  const erAvslag = valgtAvklaring?.avklaringtype === Avklaringtype.AVSLAG;
  const harSendtVarsel = valgtAvklaring?.skalSendeVarsel === true;
  const { mutateAsync: bekreftAksjonspunktMutation, isPending } = useMutation({
    mutationFn: async (submitArgs: SubmitArgs) => {
      await api.bekreftAksjonspunkt(behandling.uuid, behandling.versjon, [buildPayload(submitArgs)]);
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: vurderingerQueryOptions.queryKey });
      onAksjonspunktBekreftet();
    },
  });

  const { mutateAsync: sendTilBeslutterMutation, isPending: isSendingTilBeslutter } = useMutation({
    mutationFn: async () => sendTilBeslutter(api, behandling),
    onSuccess: onAksjonspunktBekreftet,
  });

  const isSolved = vurderVilkårAP?.status === AksjonspunktStatus.UTFØRT;
  const erLokalkontorForeslårAPÅpent =
    !readOnly && !!lokalkontorForeslårVilkårAP && aksjonspunktErÅpent(lokalkontorForeslårVilkårAP);
  const skalOpphøre = useWatch({ control: formHook.control, name: `perioder.${selectedId}.skalOpphøre` });
  const harFritekstbrev = useWatch({ control: formHook.control, name: `perioder.${selectedId}.harFritekstbrev` });
  const skalSendeVedtaksbrevUtenOpphør = useWatch({
    control: formHook.control,
    name: `perioder.${selectedId}.skalSendeVedtaksbrevUtenOpphør`,
  });
  const erBrevAvklartUtenOpphør = skalOpphøre === 'nei' && skalSendeVedtaksbrevUtenOpphør === 'ja';
  const skalViseBrevfelt = skalOpphøre === 'ja' || erBrevAvklartUtenOpphør;

  const radioAlternativer = (
    <>
      <Radio value="ja">
        {erAvslag
          ? `Ja, fra ${selectedPeriod?.label ?? ''}`
          : `Ja, fra og med ${selectedPeriod?.periode?.fom ? formatDate(selectedPeriod.periode.fom) : ''}`}
      </Radio>
      <Radio value="nei">{tekster.nei}</Radio>
    </>
  );
  const automatiskSvar =
    valgtVilkårsperiode?.utfall === Utfall.OPPFYLT
      ? tekster.nei
      : erAvslag
        ? `Ja, fra ${selectedPeriod?.label ?? ''}`
        : `Ja, fra og med ${selectedPeriod?.periode?.fom ? formatDate(selectedPeriod.periode.fom) : ''}`;
  const automatiskVurdering = valgtVilkårsperiode
    ? valgtVilkårsperiode.utfall === Utfall.OPPFYLT
      ? `${tekster.automatiskVurdering.oppfylt}.`
      : `${tekster.automatiskVurdering.ikkeOppfylt} fra og med ${formatDate(valgtVilkårsperiode.periode.fom)}.`
    : undefined;
  const opphørsårsak =
    valgtVilkårsperiode?.utfall === Utfall.IKKE_OPPFYLT && valgtAvklaring?.avklaringtype === Avklaringtype.OPPHØR
      ? finnOpphørsårsak(valgtAvklaring.ikkeOppfyltÅrsak)
      : undefined;

  return (
    <VStack gap="space-20">
      {!isSolved && vurderVilkårAP && !erAutomatiskVurdert && (
        <InfoCard data-color="warning" size="small">
          <InfoCard.Message
            icon={<ExclamationmarkTriangleFillIcon aria-hidden color="var(--ax-text-warning-decoration)" />}
          >
            {tekster.varsel}
          </InfoCard.Message>
        </InfoCard>
      )}
      <VilkårSplittPanel
        isAktivitetspenger
        periods={periods}
        selectedItemId={selectedId}
        onItemSelect={setSelectedId}
        detailHeading={tekster.overskrift}
        periodListLabel="Alle perioder"
        periodColumnHeader="Dato/periode"
        lovreferanse={tekster.lovreferanse}
        defaultIsLocked={isSolved}
        readOnly={isReadOnly}
        afterEditButton={
          !erAutomatiskVurdert ? (
            <SendTilBeslutter
              kanSendeTilBeslutter={erLokalkontorForeslårAPÅpent}
              erSendtTilBeslutter={!!lokalkontorBeslutterAP}
              visForhåndsvisning
              isSendingTilBeslutter={isSendingTilBeslutter}
              onSendTilBeslutter={() => void sendTilBeslutterMutation()}
              api={api}
              behandling={behandling}
            />
          ) : undefined
        }
        lockedContent={
          isSolved && valgtVurdering?.erManuellVurdering ? (
            <VurdertAv size="medium" ident={vurderVilkårAP?.ansvarligSaksbehandler} />
          ) : undefined
        }
        selectedPeriodDescription={
          erAutomatiskVurdert
            ? undefined
            : erAvslag
              ? 'Dersom du skal avslå en annen periode, gå tilbake til “årsak og varsel” og endre datoene.'
              : 'Dersom du skal opphøre fra en annen dato, gå tilbake til “årsak og varsel” og endre datoen.'
        }
      >
        {(isFormLocked, setIsFormLocked) => (
          <RhfForm
            formMethods={formHook}
            onSubmit={async data => {
              await bekreftAksjonspunktMutation({
                formData: data,
                selectedId,
                periods,
                kreverFritekstIBrev,
                skalViseBrevfelt,
                aksjonspunktKode,
              });
              setIsFormLocked(true);
            }}
          >
            <VStack gap="space-24" maxWidth="70ch" width="100%">
              <OpphørUttalelse uttalelse={uttalelse} />
              {isFormLocked && (erAutomatiskVurdert || !valgtVurdering) ? (
                harVurdertUtfall ? (
                  erAutomatiskVurdert ? (
                    <VStack gap="space-24" padding="space-8">
                      {opphørsårsak && (
                        <VStack gap="space-8">
                          <Label size="small" as="p">
                            Opphørsårsak
                          </Label>
                          <BodyShort size="small">{opphørsårsak}</BodyShort>
                        </VStack>
                      )}
                      <VStack gap="space-8">
                        <Label size="small" as="p">
                          {tekster.spørsmål}
                        </Label>
                        <BodyShort size="small">{automatiskSvar}</BodyShort>
                      </VStack>
                      <HStack gap="space-8" align="start">
                        <CogIcon title="Automatisk vurdering" fontSize="1.5rem" />
                        <Box marginBlock="space-2 space-0">
                          <BodyShort size="small" weight="semibold" spacing>
                            Automatisk vurdert
                          </BodyShort>
                          <BodyShort size="small">{automatiskVurdering}</BodyShort>
                        </Box>
                      </HStack>
                    </VStack>
                  ) : (
                    <RadioGroup
                      legend={tekster.spørsmål}
                      value={valgtVilkårsperiode?.utfall === Utfall.OPPFYLT ? 'nei' : 'ja'}
                      readOnly
                      size="small"
                    >
                      {radioAlternativer}
                    </RadioGroup>
                  )
                ) : (
                  <IkkeVurdert />
                )
              ) : (
                <>
                  <RhfTextarea
                    control={formHook.control}
                    name={`perioder.${selectedId}.begrunnelse`}
                    label={<span>{tekster.begrunnelseLedetekst}</span>}
                    readOnly={isFormLocked || isPending}
                    validate={[required, minLength(3), maxLength(begrunnelseMaxLength)]}
                    resize
                    maxLength={begrunnelseMaxLength}
                  />
                  <RhfRadioGroup
                    control={formHook.control}
                    legend={tekster.spørsmål}
                    name={`perioder.${selectedId}.skalOpphøre`}
                    validate={[required]}
                    readOnly={isFormLocked || isPending}
                    onChange={value => {
                      if (value === 'ja') {
                        formHook.setValue(`perioder.${selectedId}.skalSendeVedtaksbrevUtenOpphør`, '');
                      }
                    }}
                  >
                    {radioAlternativer}
                  </RhfRadioGroup>
                  {skalOpphøre === 'nei' && harSendtVarsel === false && (
                    <RhfRadioGroup
                      control={formHook.control}
                      legend="Er brukeren kjent med at saken vurderes på nytt?"
                      name={`perioder.${selectedId}.skalSendeVedtaksbrevUtenOpphør`}
                      validate={[required]}
                      readOnly={isFormLocked || isPending}
                    >
                      <Radio value="ja">Ja (det sendes vedtaksbrev)</Radio>
                      <Radio value="nei">
                        Nei (det sendes <b>ikke</b> vedtaksbrev)
                      </Radio>
                    </RhfRadioGroup>
                  )}
                  {skalViseBrevfelt && !kreverFritekstIBrev && (
                    <RhfCheckbox
                      control={formHook.control}
                      name={`perioder.${selectedId}.harFritekstbrev`}
                      label={
                        skalOpphøre === 'nei'
                          ? 'Legg til fritekstbeskrivelse i brevet'
                          : 'Legg til fritekstbeskrivelse i avslagsbrev'
                      }
                      readOnly={isFormLocked || isPending}
                    />
                  )}
                  {skalViseBrevfelt && (kreverFritekstIBrev || harFritekstbrev) && (
                    <RhfTextarea
                      control={formHook.control}
                      name={`perioder.${selectedId}.fritekstVurderingBrev`}
                      label={
                        skalOpphøre === 'nei' ? 'Fritekst' : erAvslag ? 'Fritekst avslagsbrev' : 'Fritekst opphørsbrev'
                      }
                      description={
                        skalOpphøre === 'nei'
                          ? 'Forklar hvorfor det ikke ble en endring. Teksten vises i vedtaksbrevet.'
                          : `Forklar hvorfor vilkåret er ${erAvslag ? 'avslått' : 'opphørt'}. Teksten vises i vedtaksbrevet.`
                      }
                      readOnly={isFormLocked || isPending}
                      validate={[required, minLength(3), maxLength(fritekstVurderingBrevMaxLength)]}
                      resize
                      maxLength={fritekstVurderingBrevMaxLength}
                    />
                  )}
                  {!isFormLocked && (
                    <HStack gap="space-16">
                      <Button type="submit" size="small" loading={isPending}>
                        Bekreft og fortsett
                      </Button>
                      {isSolved && (
                        <Button
                          type="button"
                          size="small"
                          variant="secondary"
                          disabled={isPending}
                          onClick={() => {
                            formHook.reset(buildInitialValues(vilkårsavklaringVurderinger));
                            setIsFormLocked(true);
                          }}
                        >
                          Avbryt
                        </Button>
                      )}
                    </HStack>
                  )}
                </>
              )}
            </VStack>
          </RhfForm>
        )}
      </VilkårSplittPanel>
    </VStack>
  );
};
