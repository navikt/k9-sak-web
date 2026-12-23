import type { FagsakYtelsesType as FagsakYtelseTypeK9sak } from '@k9-sak-web/backend/k9sak/kodeverk/FagsakYtelsesType.js';
import { navAnsatt_innloggetBrukerV2 } from '@k9-sak-web/backend/ungsak/generated/sdk.js';
import {
  type FagsakYtelsesType as FagsakYtelsesTypeUngType,
  fagsakYtelsesType as FagsakYtelsesTypeUng,
} from '@k9-sak-web/backend/ungsak/kodeverk/FagsakYtelsesType.js';
import { useSuspenseQuery } from '@tanstack/react-query';

export type UngNavAnsattTilgang = {
  brukernavn: string;
  navn: string;
  funksjonellTid?: string;
  kanBehandleKode6: boolean;
  kanBehandleKode7: boolean;
  kanBehandleKodeEgenAnsatt: boolean;
  /** Beslutter for totrinnskontroll ved fatte vedtak. For aktivitetspenger gjelder dette del 2. */
  kanBeslutte: boolean;
  /** Beslutter av vilkår ved Nav-kontor (aktivitetspenger del 1). Alltid false for andre ytelser. */
  kanBeslutteVedNavKontor: boolean;
  kanOverstyre: boolean;
  kanSaksbehandle: boolean;
  kanVeilede: boolean;
  skalViseDetaljerteFeilmeldinger?: boolean;
};

export const innloggetAnsattUngV2QueryOptions = {
  queryKey: ['saksbehandler', 'innlogget-v2', 'ung-sak'] as const,
  queryFn: () => navAnsatt_innloggetBrukerV2().then(r => r.data),
  staleTime: Infinity,
};

export function useNavAnsattForYtelse(
  fagsakYtelsesType: FagsakYtelseTypeK9sak | FagsakYtelsesTypeUngType,
  { erTilbakekreving }: { erTilbakekreving: boolean },
): UngNavAnsattTilgang {
  const { data } = useSuspenseQuery(innloggetAnsattUngV2QueryOptions);
  const erAktivitetspenger = fagsakYtelsesType === FagsakYtelsesTypeUng.AKTIVITETSPENGER;
  const ungTilgang = data.ungdomsprogramytelseSaksbehandlerTilgang;
  const avpDel1 = data.aktivitetspengerDel1SaksbehandlerTilgang;
  const avpDel2 = data.aktivitetspengerDel2SaksbehandlerTilgang;

  return {
    brukernavn: data.brukernavn ?? '',
    navn: data.navn ?? '',
    funksjonellTid: data.funksjonellTid,
    kanBehandleKode6: data.kanBehandleKode6 ?? false,
    kanBehandleKode7: data.kanBehandleKode7 ?? false,
    kanBehandleKodeEgenAnsatt: data.kanBehandleKodeEgenAnsatt ?? false,
    kanBeslutte: erAktivitetspenger ? (avpDel2?.kanBeslutte ?? false) : (ungTilgang?.kanBeslutte ?? false),
    kanBeslutteVedNavKontor: erAktivitetspenger ? (avpDel1?.kanBeslutte ?? false) : false,
    kanOverstyre: erAktivitetspenger
      ? ((avpDel1?.kanOverstyre || avpDel2?.kanOverstyre) ?? false)
      : (ungTilgang?.kanOverstyre ?? false),
    // Tilbakekreving for aktivitetspenger skal kun saksbehandles av del 2.
    kanSaksbehandle: erAktivitetspenger
      ? erTilbakekreving
        ? (avpDel2?.kanSaksbehandle ?? false)
        : ((avpDel1?.kanSaksbehandle || avpDel2?.kanSaksbehandle) ?? false)
      : (ungTilgang?.kanSaksbehandle ?? false),
    kanVeilede: erAktivitetspenger ? !!data.kanVeiledeAktivitetspenger : !!data.kanVeiledeUngdomsprogramytelse,
    skalViseDetaljerteFeilmeldinger: data.skalViseDetaljerteFeilmeldinger,
  };
}

/** For display-only bruk der ytelsetypen ikke er kjent (f.eks. dekoratøren). */
export function useInnloggetBrukerNavn(): { brukernavn: string; navn: string } {
  const { data } = useSuspenseQuery(innloggetAnsattUngV2QueryOptions);
  return { brukernavn: data.brukernavn ?? '', navn: data.navn ?? '' };
}
