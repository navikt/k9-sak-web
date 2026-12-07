import { aksjonspunktCodes } from '@k9-sak-web/backend/ungsak/kodeverk/AksjonspunktCodes.js';
import { AksjonspunktDefinisjon } from '@k9-sak-web/backend/ungsak/kodeverk/behandling/aksjonspunkt/AksjonspunktDefinisjon.js';
import { BistandsvilkårIkkeOppfyltÅrsak } from '@k9-sak-web/backend/ungsak/kodeverk/vilkår/BistandsvilkårIkkeOppfyltÅrsak.js';
import { Utfall } from '@k9-sak-web/backend/ungsak/kodeverk/vilkår/Utfall.js';
import { vilkarType } from '@k9-sak-web/backend/ungsak/kodeverk/vilkår/VilkårType.js';
import type { AksjonspunktDto } from '@k9-sak-web/backend/ungsak/kontrakt/aksjonspunkt/AksjonspunktDto.js';
import type { BehandlingDto } from '@k9-sak-web/backend/ungsak/kontrakt/behandling/BehandlingDto.js';
import type { VilkårBistandPeriodeVurderingDto } from '@k9-sak-web/backend/ungsak/kontrakt/vilkår/bistand/VilkårBistandPeriodeVurderingDto.js';
import type { VilkårMedPerioderDto } from '@k9-sak-web/backend/ungsak/kontrakt/vilkår/VilkårMedPerioderDto.js';
import { Lovreferanse } from '@k9-sak-web/gui/shared/lovreferanse/Lovreferanse.js';
import { formatDate } from '@k9-sak-web/gui/utils/formatters.js';
import { Alert, Box, Button, HStack, VStack } from '@navikt/ds-react';
import { ISO_DATE_FORMAT } from '@navikt/ft-utils';
import { useMutation, useQuery } from '@tanstack/react-query';
import dayjs from 'dayjs';
import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { ProsessStegIkkeBehandlet } from '../../../behandling/prosess/ProsessStegIkkeBehandlet';
import { IkkeVurdert } from '../../../shared/vilkårSplittPanel/IkkeVurdert.js';
import {
  getDefaultSelectedPeriodId,
  getPeriodStatus,
  VilkårSplittPanel,
  type VilkårSplittPanelPeriod,
} from '../../../shared/vilkårSplittPanel/VilkårSplittPanel.js';
import { VurdertAv } from '../../../shared/vurdert-av/VurdertAv';
import { ForhåndsvisVedtaksbrev } from '../../aktivitetspenger-felles/ForhåndsvisVedtaksbrev.js';
import { sendTilBeslutter } from '../../aktivitetspenger-felles/utils/sendTilBeslutter';
import {
  aksjonspunktErLøst,
  aksjonspunktErÅpent,
  erVurderingReadOnly,
} from '../../aktivitetspenger-felles/utils/utils';
import { byggVisningsperioder } from '../../aktivitetspenger-felles/utils/visningsperioder.js';
import type { AktivitetspengerApi } from '../../aktivitetspenger-prosess/AktivitetspengerApi';
import { perioderSomKanAvkortesQueryOptions } from '../../aktivitetspenger-prosess/aktivitetspengerQueryOptions';
import { buildInitialValues, type BehovForBistandFormData } from './behovForBistandFormData.js';
import { BehovForBistandLesevisning } from './BehovForBistandLesevisning';
import { BehovForBistandSkjema } from './BehovForBistandSkjema';

interface Props {
  vurderBistandsvilkårVilkår: VilkårMedPerioderDto;
  vurderBistandsvilkårAp: AksjonspunktDto | undefined;
  lokalkontorForeslårVilkårAp: AksjonspunktDto | undefined;
  lokalkontorBeslutterAp?: AksjonspunktDto;
  api: AktivitetspengerApi;
  behandling: BehandlingDto;
  onAksjonspunktBekreftet: () => Promise<void>;
  readOnly: boolean;
}

interface SendTilBeslutterProps {
  kanSendeTilBeslutter: boolean;
  visForBeslutter: boolean;
  harAvslag: boolean | undefined;
  isSendingTilBeslutter: boolean;
  onSendTilBeslutter: () => void;
  api: AktivitetspengerApi;
  behandling: BehandlingDto;
}

const SendTilBeslutter = ({
  kanSendeTilBeslutter,
  visForBeslutter,
  harAvslag,
  isSendingTilBeslutter,
  onSendTilBeslutter,
  api,
  behandling,
}: SendTilBeslutterProps) => {
  if (kanSendeTilBeslutter) {
    return (
      <VStack gap="space-20">
        <Alert variant="success" size="small">
          Alle inngangsvilkår for Nav-kontor er ferdig vurdert.
        </Alert>
        <HStack gap="space-8" align="start">
          <Button
            variant="primary"
            data-color="accent"
            size="small"
            type="button"
            loading={isSendingTilBeslutter}
            onClick={onSendTilBeslutter}
          >
            Send til beslutter
          </Button>
          {harAvslag && <ForhåndsvisVedtaksbrev api={api} behandling={behandling} />}
        </HStack>
      </VStack>
    );
  }

  if (visForBeslutter && harAvslag) {
    return <ForhåndsvisVedtaksbrev api={api} behandling={behandling} />;
  }

  return null;
};

export const BehovForBistand = ({
  vurderBistandsvilkårVilkår,
  vurderBistandsvilkårAp,
  lokalkontorForeslårVilkårAp,
  lokalkontorBeslutterAp,
  api,
  behandling,
  onAksjonspunktBekreftet,
  readOnly,
}: Props) => {
  const { data: avkortingsperioder } = useQuery(perioderSomKanAvkortesQueryOptions(api, behandling));
  const avkortingsperiodeBistand = avkortingsperioder?.resultat.find(v => v.vilkårType === vilkarType.BISTANDSVILKÅR);
  const søknadsperioder = byggVisningsperioder(vurderBistandsvilkårVilkår, avkortingsperiodeBistand?.perioder ?? []);
  const perioder: VilkårSplittPanelPeriod[] = søknadsperioder.map(periode => ({
    id: periode.periode.fom,
    status: getPeriodStatus(periode.vilkarStatus),
    label: `${formatDate(periode.periode.fom)}${periode.visTom ? ` - ${formatDate(periode.periode.tom)}` : ''}`,
    periode: periode.periode,
    vurderesIBehandlingen: periode.vurderesIBehandlingen,
  }));
  const [selectedId, setSelectedId] = useState(() => getDefaultSelectedPeriodId(perioder));
  const selectedPeriode = perioder.find(period => period.id === selectedId);
  useEffect(() => {
    if (!perioder.some(period => period.id === selectedId)) {
      setSelectedId('');
    }
  }, [perioder, selectedId]);
  const formHook = useForm<BehovForBistandFormData>({
    defaultValues: buildInitialValues(søknadsperioder),
  });

  const { mutateAsync: bekreftAksjonspunktMutation, isPending } = useMutation({
    mutationFn: async (data: BehovForBistandFormData) => {
      const vurdering = data.vurderinger[selectedId];
      if (!vurdering) {
        throw new Error('Kunne ikke finne valgt periode for bistandsvilkår');
      }
      const muligAvkorting = vurdering.muligAvkortingPeriode;
      const redigerMaksdatoAktiv =
        vurdering.behovForBistand === 'oppfylt' &&
        vurdering.redigerMaksdato &&
        muligAvkorting !== undefined &&
        vurdering.tom !== muligAvkorting.tom;
      const begrunnelseInnvilget = vurdering.begrunnelse ?? '';
      const begrunnelseAvkortet = vurdering.begrunnelseKortereMaksdato ?? '';
      const vurdertePerioder: VilkårBistandPeriodeVurderingDto[] = [
        {
          avslagsårsak:
            vurdering.behovForBistand === 'ikkeOppfylt' && vurdering.avslagsårsak ? vurdering.avslagsårsak : undefined,
          begrunnelse: begrunnelseInnvilget,
          erVilkårOppfylt: vurdering.behovForBistand === 'oppfylt',
          periode: {
            fom: vurdering.fom,
            tom: redigerMaksdatoAktiv ? vurdering.tom : (muligAvkorting?.tom ?? vurdering.tom),
          },
          fritekstVurderingBrev:
            vurdering.behovForBistand === 'ikkeOppfylt' &&
            vurdering.avslagsårsak === BistandsvilkårIkkeOppfyltÅrsak.ANNET
              ? vurdering.fritekst
              : undefined,
        },
      ];
      if (redigerMaksdatoAktiv && muligAvkorting) {
        vurdertePerioder.push({
          avslagsårsak: BistandsvilkårIkkeOppfyltÅrsak.AVKORTET,
          begrunnelse: begrunnelseAvkortet,
          erVilkårOppfylt: false,
          periode: {
            fom: dayjs(vurdering.tom).add(1, 'day').format(ISO_DATE_FORMAT),
            tom: muligAvkorting.tom,
          },
          fritekstVurderingBrev: undefined,
        });
      }

      const payload = {
        '@type': AksjonspunktDefinisjon.VURDER_BISTANDSVILKÅR,
        begrunnelse: `Aksjonspunkt ${aksjonspunktCodes.VURDER_BISTANDSVILKÅR} VURDER_BISTANDSVILKÅR bekreftet`, // begrunnelsesfeltet er påkrevd i kontrakten men brukes ikke i backend. Det er begrunnelsen som ligger lagret på periodenivå i vurdertePerioder som faktisk brukes.
        vurdertePerioder,
      };

      await api.bekreftAksjonspunkt(behandling.uuid, behandling.versjon, [payload]);
    },
    onSuccess: async () => {
      await onAksjonspunktBekreftet();
    },
  });

  const { mutateAsync: sendTilBeslutterMutation, isPending: isSendingTilBeslutter } = useMutation({
    mutationFn: async () => sendTilBeslutter(api, behandling),
    onSuccess: async () => {
      await onAksjonspunktBekreftet();
    },
  });

  const vurdering = formHook.watch(`vurderinger.${selectedId}`);
  const isVurderBistandsvilkårApSolved = aksjonspunktErLøst(vurderBistandsvilkårAp);
  const isReadOnly = erVurderingReadOnly({
    readOnly,
    aksjonspunkt: vurderBistandsvilkårAp,
    periodeErReadOnly: selectedPeriode?.vurderesIBehandlingen === false,
  });
  const begrunnelseLabel = (
    <span>
      Vurder om søker har behov for bistand, jf.{' '}
      <Lovreferanse isAktivitetspenger includeFullTextInLink>
        § 6 Behov for bistand
      </Lovreferanse>
    </span>
  );
  const lokalkontorKanSendeTilBeslutter =
    !readOnly && !!lokalkontorForeslårVilkårAp && aksjonspunktErÅpent(lokalkontorForeslårVilkårAp);
  const harAvslagIBehovForBistand = vurderBistandsvilkårVilkår.perioder?.some(
    p => p.vurderesIBehandlingen !== false && p.vilkarStatus === Utfall.IKKE_OPPFYLT,
  );

  if (!vurderBistandsvilkårVilkår) {
    return null;
  }

  if (
    !vurderBistandsvilkårAp &&
    !vurderBistandsvilkårVilkår.perioder?.some(p => p.vilkarStatus !== Utfall.IKKE_VURDERT)
  ) {
    return <ProsessStegIkkeBehandlet />;
  }

  if (vurderBistandsvilkårVilkår.perioder?.every(p => p.vilkarStatus === Utfall.IKKE_RELEVANT)) {
    return (
      <Box width="fit-content">
        <Alert variant="info" size="small">
          Ingen perioder å vurdere.
        </Alert>
      </Box>
    );
  }

  return (
    <VStack gap="space-20">
      {!isVurderBistandsvilkårApSolved && (
        <Alert variant="warning" size="small">
          Vurder behov for bistand på virkningstidspunktet.
        </Alert>
      )}
      <VilkårSplittPanel
        isAktivitetspenger
        periods={perioder}
        selectedItemId={selectedId}
        onItemSelect={setSelectedId}
        detailHeading="Vurdering av behov for bistand"
        lovreferanse="§ 6"
        defaultIsLocked={!aksjonspunktErÅpent(vurderBistandsvilkårAp)}
        readOnly={isReadOnly}
        afterEditButton={
          <SendTilBeslutter
            kanSendeTilBeslutter={lokalkontorKanSendeTilBeslutter}
            visForBeslutter={!!lokalkontorBeslutterAp}
            harAvslag={harAvslagIBehovForBistand}
            isSendingTilBeslutter={isSendingTilBeslutter}
            onSendTilBeslutter={() => void sendTilBeslutterMutation()}
            api={api}
            behandling={behandling}
          />
        }
        lockedContent={
          isVurderBistandsvilkårApSolved ? (
            <VurdertAv size="medium" ident={vurderBistandsvilkårAp?.ansvarligSaksbehandler} />
          ) : undefined
        }
      >
        {(isFormLocked, setIsFormLocked, isDefaultLocked) =>
          isFormLocked ? (
            vurdering?.behovForBistand ? (
              <BehovForBistandLesevisning begrunnelseLabel={begrunnelseLabel} vurdering={vurdering} />
            ) : (
              <IkkeVurdert />
            )
          ) : (
            <BehovForBistandSkjema
              formHook={formHook}
              selectedId={selectedId}
              begrunnelseLabel={begrunnelseLabel}
              isPending={isPending}
              visAvbryt={isDefaultLocked}
              onSubmit={async data => {
                await bekreftAksjonspunktMutation(data);
                setIsFormLocked(true);
              }}
              onAvbryt={() => {
                formHook.reset(buildInitialValues(søknadsperioder));
                setIsFormLocked(true);
              }}
            />
          )
        }
      </VilkårSplittPanel>
    </VStack>
  );
};
