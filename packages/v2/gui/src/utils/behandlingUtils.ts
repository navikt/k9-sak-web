import { BehandlingType } from '@k9-sak-web/backend/combined/kodeverk/behandling/BehandlingType.js';
import type { BehandlingDto } from '@k9-sak-web/backend/combined/kontrakt/behandling/BehandlingDto.js';
import { behandlingType as BehandlingTypeK9Klage } from '@k9-sak-web/backend/k9klage/kodeverk/behandling/BehandlingType.js';
import { behandlingType as BehandlingTypeK9Sak } from '@k9-sak-web/backend/k9sak/kodeverk/behandling/BehandlingType.js';
import { BehandlingÅrsakType } from '@k9-sak-web/backend/ungsak/kodeverk/behandling/BehandlingÅrsakType.js';
import { type KodeverkNavnFraKodeType, KodeverkType } from '@k9-sak-web/lib/kodeverk/types.js';

export const erTilbakekreving = (behandlingType?: string): boolean =>
  !!behandlingType &&
  (behandlingType === BehandlingTypeK9Klage.TILBAKEKREVING ||
    behandlingType === BehandlingTypeK9Klage.REVURDERING_TILBAKEKREVING);

export const erKlage = (behandlingType?: string): boolean =>
  !!behandlingType && behandlingType === BehandlingTypeK9Klage.KLAGE;

const k9SakBehandlingTyper: string[] = [
  BehandlingTypeK9Sak.FØRSTEGANGSSØKNAD,
  BehandlingTypeK9Sak.REVURDERING,
  BehandlingTypeK9Sak.UNNTAKSBEHANDLING,
];

// Klage- og tilbakekrevingsbehandlinger ligger i egne backends og finnes ikke i k9-sak
export const erK9SakBehandlingType = (behandlingType?: string): boolean =>
  !!behandlingType && k9SakBehandlingTyper.includes(behandlingType);

export const erAktivitetspengerOpphørsbehandling = (behandling: {
  type?: BehandlingDto['type'];
  behandlingÅrsaker?: BehandlingDto['behandlingÅrsaker'];
}): boolean => {
  if (behandling.type === BehandlingType.REVURDERING) {
    const opphørsårsaker = [
      BehandlingÅrsakType.ENDRET_BOSTED,
      BehandlingÅrsakType.ENDRET_LIVSOPPHOLDSYTELSE,
      BehandlingÅrsakType.ENDRET_BISTANDSBEHOV,
      BehandlingÅrsakType.ENDRET_AKTIVITET,
    ];
    return !!behandling.behandlingÅrsaker?.some(årsak => opphørsårsaker.some(å => å === årsak.behandlingArsakType));
  }
  return false;
};

export const finnKodeverkTypeForBehandlingType = (
  behandlingType?: string,
): 'kodeverkTilbake' | 'kodeverkKlage' | 'kodeverk' => {
  if (erTilbakekreving(behandlingType)) {
    return 'kodeverkTilbake';
  }
  if (erKlage(behandlingType)) {
    return 'kodeverkKlage';
  }
  return 'kodeverk';
};

// Behandlinger som ikke er førstegangsbehandling, klage eller tilbakekreving vises som viderebehandling
export const getBehandlingNavn = (behandlingType: string, kodeverkNavnFraKode: KodeverkNavnFraKodeType): string => {
  switch (behandlingType) {
    case BehandlingTypeK9Sak.FØRSTEGANGSSØKNAD:
    case BehandlingTypeK9Klage.KLAGE:
    case BehandlingTypeK9Klage.TILBAKEKREVING:
    case BehandlingTypeK9Klage.REVURDERING_TILBAKEKREVING:
      return kodeverkNavnFraKode(
        behandlingType,
        KodeverkType.BEHANDLING_TYPE,
        finnKodeverkTypeForBehandlingType(behandlingType),
      );
    default:
      return 'Viderebehandling';
  }
};
