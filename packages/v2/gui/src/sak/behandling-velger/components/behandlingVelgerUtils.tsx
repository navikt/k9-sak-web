import { behandlingResultatType as BehandlingDtoBehandlingResultatType } from '@k9-sak-web/backend/k9sak/kodeverk/behandling/BehandlingResultatType.js';
import { BehandlingStatus } from '@k9-sak-web/backend/k9sak/kodeverk/behandling/BehandlingStatus.js';
import { behandlingType as K9BehandlingType } from '@k9-sak-web/backend/k9sak/kodeverk/behandling/BehandlingType.js';
import { fagsakYtelsesType } from '@k9-sak-web/backend/k9sak/kodeverk/FagsakYtelsesType.js';
import { behandlingType as k9KlageBehandlingType } from '@k9-sak-web/backend/k9klage/kodeverk/behandling/BehandlingType.js';
import { fagsakYtelsesType as UngFagsakYtelsesType } from '@k9-sak-web/backend/ungsak/kodeverk/FagsakYtelsesType.js';
import { behandlingType as BehandlingDtoType } from '@k9-sak-web/backend/ungsak/kodeverk/behandling/BehandlingType.js';
import {
  ÅrsakTilVurdering as UngÅrsakTilVurdering,
  type ÅrsakTilVurderingType as UngÅrsakTilVurderingType,
} from '@k9-sak-web/backend/ungsak/kontrakt/krav/ÅrsakTilVurdering.js';
import { TIDENES_ENDE } from '@k9-sak-web/lib/dateUtils/dateUtils.js';
import { type KodeverkNavnFraKodeType, KodeverkType } from '@k9-sak-web/lib/kodeverk/types.js';
import { finnKodeverkTypeForBehandlingType } from '@k9-sak-web/gui/utils/behandlingUtils.js';
import { CheckmarkCircleFillIcon, ExclamationmarkTriangleFillIcon, XMarkOctagonFillIcon } from '@navikt/aksel-icons';
import React from 'react';
import DateLabel from '../../../shared/dateLabel/DateLabel';
import type { Behandling } from '../types/Behandling';
import type { K9UngPeriode, PerioderMedBehandlingsId } from '../types/PerioderMedBehandlingsId';

export const getBehandlingNavn = (
  behandling: Pick<Behandling, 'type' | 'sakstype' | 'førsteÅrsak'>,
  kodeverkNavnFraKode: KodeverkNavnFraKodeType,
  aleneomsorgRevurderingAktivert = false,
) => {
  if (
    aleneomsorgRevurderingAktivert &&
    behandling.sakstype === fagsakYtelsesType.OMSORGSPENGER_AO &&
    behandling.type === K9BehandlingType.REVURDERING &&
    behandling.førsteÅrsak?.manueltOpprettet === true
  ) {
    return 'Revurdering';
  }
  switch (behandling.type) {
    case K9BehandlingType.FØRSTEGANGSSØKNAD:
    case k9KlageBehandlingType.KLAGE:
    case k9KlageBehandlingType.TILBAKEKREVING:
    case k9KlageBehandlingType.REVURDERING_TILBAKEKREVING:
      return kodeverkNavnFraKode(
        behandling.type,
        KodeverkType.BEHANDLING_TYPE,
        finnKodeverkTypeForBehandlingType(behandling.type),
      );
    default:
      return 'Viderebehandling';
  }
};

const isValidPeriode = (periode: K9UngPeriode): periode is K9UngPeriode & { fom: string; tom: string } =>
  periode.fom !== null && periode.tom !== null;

export const getFormattedSøknadserioder = (søknadsperioder: K9UngPeriode[], visKunStartdato?: boolean) =>
  søknadsperioder?.filter(isValidPeriode).map((periode, index) => {
    if (visKunStartdato) {
      return <DateLabel dateString={periode.fom} key={periode.fom} />;
    }
    if (periode.fom === periode.tom) {
      return (
        <React.Fragment key={periode.fom}>
          {index > 0 && ', '}
          <DateLabel dateString={periode.fom} />
        </React.Fragment>
      );
    }
    return (
      <React.Fragment key={`${periode.fom}_${periode.tom}`}>
        {index > 0 && ', '}
        <DateLabel dateString={periode.fom} />
        {` - `}
        {periode.tom !== TIDENES_ENDE && <DateLabel dateString={periode.tom} />}
      </React.Fragment>
    );
  });

export const getStatusIcon = (behandlingsresultatTypeKode?: string, className?: string, erFerdigstilt?: boolean) => {
  if (behandlingsresultatTypeKode === BehandlingDtoBehandlingResultatType.IKKE_FASTSATT || !erFerdigstilt) {
    return (
      <ExclamationmarkTriangleFillIcon
        fontSize="1.25rem"
        className={className}
        style={{ color: 'var(--ax-text-warning-decoration)' }}
        title="Under behandling"
      />
    );
  }

  if (behandlingsresultatTypeKode === BehandlingDtoBehandlingResultatType.INNVILGET) {
    return <CheckmarkCircleFillIcon fontSize={24} style={{ color: 'var(--ax-bg-success-strong)' }} />;
  }

  if (behandlingsresultatTypeKode === BehandlingDtoBehandlingResultatType.AVSLÅTT) {
    return <XMarkOctagonFillIcon fontSize={24} style={{ color: 'var(--ax-bg-danger-strong)' }} />;
  }

  return null;
};

export const getStatusText = (
  behandlingsresultatTypeKode?: string,
  behandlingsresultatTypeNavn?: string,
  erFerdigstilt?: boolean,
  erAktivitetspengerOpphør?: boolean,
) => {
  if (!erFerdigstilt) {
    return 'Ikke fastsatt';
  }
  if (behandlingsresultatTypeKode) {
    return behandlingsresultatTypeNavn;
  }
  if (erAktivitetspengerOpphør) {
    return 'Opphør';
  }

  return '-';
};

export const sortBehandlinger = (behandlinger: Behandling[]): Behandling[] =>
  behandlinger.toSorted((b1, b2) => {
    if (b1.avsluttet && !b2.avsluttet) {
      return 1;
    }
    if (!b1.avsluttet && b2.avsluttet) {
      return -1;
    }
    if (b1.avsluttet && b2.avsluttet) {
      return new Date(b2.avsluttet).getTime() - new Date(b1.avsluttet).getTime();
    }
    return new Date(b2.opprettet).getTime() - new Date(b1.opprettet).getTime();
  });

export const erUngdomsytelse = (sakstype: string) => sakstype === UngFagsakYtelsesType.UNGDOMSYTELSE;

const erUngdomsytelseEllerAktivitetspenger = (sakstype: string) =>
  erUngdomsytelse(sakstype) || sakstype === UngFagsakYtelsesType.AKTIVITETSPENGER;

export const erAutomatiskBehandlet = (behandling: Behandling) => {
  if (behandling.status !== BehandlingStatus.AVSLUTTET || behandling.ansvarligSaksbehandler) {
    return false;
  }
  if (erUngdomsytelseEllerAktivitetspenger(behandling.sakstype)) {
    return !Object.values(behandling.behandlingAnsvarlige ?? {}).some(ansvarlig => ansvarlig.ansvarligSaksbehandler);
  }
  return true;
};

export const erFørstegangsbehandlingIUngdomsytelsen = (sakstype: string, behandlingType: string) =>
  erUngdomsytelse(sakstype) && behandlingType === BehandlingDtoType.FØRSTEGANGSSØKNAD;

export const filterPerioderByÅrsak = (
  søknadsperioderData: PerioderMedBehandlingsId | undefined,
  årsak: UngÅrsakTilVurderingType,
) => {
  return (
    søknadsperioderData?.perioderMedÅrsak
      ?.filter(periodeMedÅrsak => periodeMedÅrsak.årsaker?.some(å => å === årsak))
      .map(periode => periode.periode) ?? []
  );
};

export const filterPerioderForKontrollAvInntekt = (søknadsperioderData: PerioderMedBehandlingsId | undefined) =>
  filterPerioderByÅrsak(søknadsperioderData, UngÅrsakTilVurdering.KONTROLL_AV_INNTEKT);

export const filterPerioderForBarnetillegg = (søknadsperioderData: PerioderMedBehandlingsId | undefined) =>
  filterPerioderByÅrsak(søknadsperioderData, UngÅrsakTilVurdering.HENDELSE_FØDSEL_BARN);
