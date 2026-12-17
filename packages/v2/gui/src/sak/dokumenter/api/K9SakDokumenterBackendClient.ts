import { kompletthet_utledVurderingerAvMottatteInntektsmeldinger } from '@k9-sak-web/backend/k9sak/tjenester/behandling/kompletthet/KompletthetInntektsmeldingApi.js';
import { modia_lagModiaLenke } from '@k9-sak-web/backend/k9sak/sdk/ModiaSdk.js';
import type { VurderingPerPeriode } from '@k9-sak-web/backend/k9sak/kontrakt/kompletthet/inntektsmelding/VurderingPerPeriode.js';
import { isAbortedFetchError } from '@k9-sak-web/backend/shared/isAbortedFetchError.js';
import { UserFriendlyError } from '../../../app/errorhandling/UserFriendlyError.js';
import type { DokumenterApi } from './DokumenterApi.js';
import { backendNavn } from '@k9-sak-web/gui/utils/BackendTilhørighet.js';

export class K9SakDokumenterBackendClient implements DokumenterApi {
  readonly backend = backendNavn.k9sak;

  async hentVurderingerAvMottatteInntektsmeldinger(
    behandlingUuid: string,
    signal?: AbortSignal,
  ): Promise<VurderingPerPeriode> {
    try {
      const response = await kompletthet_utledVurderingerAvMottatteInntektsmeldinger({
        query: { behandlingUuid },
        signal,
      });
      return response.data;
    } catch (e) {
      // Avbrutte kall skal ikke pakkes inn, slik at de fortsatt gjenkjennes med isAbortedFetchError.
      if (isAbortedFetchError(e)) {
        throw e;
      }
      throw UserFriendlyError.wrap(e)
        .withTitle('Får ikke markert hvilke inntektsmeldinger som brukes i behandlingen')
        .withInfo(
          'Det er derfor uvisst hvilke inntektsmeldinger som brukes i behandlingen. Dokumentlisten vises likevel, men uten markering.',
        )
        .build();
    }
  }

  async hentModiaLenke(saksnummer: string): Promise<string> {
    return (await modia_lagModiaLenke({ body: { saksnummer } })).data.url;
  }
}
