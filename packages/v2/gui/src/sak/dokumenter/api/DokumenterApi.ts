import type { VurderingPerPeriode } from '@k9-sak-web/backend/k9sak/kontrakt/kompletthet/inntektsmelding/VurderingPerPeriode.js';
import type { BackendTilhørighet } from '@k9-sak-web/gui/utils/BackendTilhørighet.js';

export interface DokumenterApi extends BackendTilhørighet {
  hentVurderingerAvMottatteInntektsmeldinger(
    behandlingUuid: string,
    signal?: AbortSignal,
  ): Promise<VurderingPerPeriode>;

  // Lenken inneholder en kortlevd kode som gir tilgang til fødselsnummeret. Ikke logg eller lagre den.
  hentModiaLenke(saksnummer: string): Promise<string>;
}
