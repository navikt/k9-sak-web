import type { VurderingPerPeriode } from '@k9-sak-web/backend/k9sak/kontrakt/kompletthet/inntektsmelding/VurderingPerPeriode.js';
import { modia_lagModiaLenke } from '@k9-sak-web/backend/ungsak/sdk/ModiaSdk.js';
import { backendNavn } from '@k9-sak-web/gui/utils/BackendTilhørighet.js';
import type { DokumenterApi } from './DokumenterApi.js';

export class UngSakDokumenterBackendClient implements DokumenterApi {
  readonly backend = backendNavn.ungsak;

  // ung-sak vurderer ikke inntektsmeldinger
  hentVurderingerAvMottatteInntektsmeldinger(): Promise<VurderingPerPeriode> {
    return Promise.resolve({ vurderinger: [] });
  }

  async hentModiaLenke(saksnummer: string): Promise<string> {
    return (await modia_lagModiaLenke({ body: { saksnummer } })).data.url;
  }
}
