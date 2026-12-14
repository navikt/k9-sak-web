import { Vurdering } from '@k9-sak-web/backend/k9sak/kontrakt/kompletthet/inntektsmelding/Vurdering.js';
import { queryOptions } from '@tanstack/react-query';
import { captureHandledException } from '../../../app/errorhandling/apm.js';
import { ensureError } from '../../../app/errorhandling/ensureError.js';
import type { DokumenterApi } from './DokumenterApi.js';

export const inntektsmeldingerIBrukQueryOptions = (
  api: DokumenterApi | null,
  behandlingUuid: string | undefined,
  behandlingVersjon: number | undefined,
  enabled: boolean,
) =>
  queryOptions({
    queryKey: ['kompletthet', behandlingUuid, behandlingVersjon, enabled, api?.backend],
    queryFn: async ({ signal }) => {
      if (!api || !behandlingUuid) {
        throw new Error('DokumenterApiContext eller behandlingUuid mangler');
      }
      try {
        const { vurderinger } = await api.hentVurderingerAvMottatteInntektsmeldinger(behandlingUuid, signal);
        return vurderinger.flatMap(vurderingPåPeriode =>
          vurderingPåPeriode.vurderinger.filter(vurdering => vurdering.vurdering === Vurdering.I_BRUK),
        );
      } catch (error) {
        // Avbrutte kall, f.eks. når saksbehandler bytter fane, er ikke feil
        if (!signal.aborted) {
          captureHandledException(ensureError(error), { handledBy: 'DocumentList' });
        }
        throw error;
      }
    },
    enabled: enabled && !!behandlingUuid && !!api,
    // Feilen vises i DocumentList
    throwOnError: false,
    // Hvert feilet kall rapporteres, så nye forsøk ville gitt flere rapporter for samme feil
    retry: false,
  });
