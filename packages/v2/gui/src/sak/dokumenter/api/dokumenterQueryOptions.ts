import { Vurdering } from '@k9-sak-web/backend/k9sak/kontrakt/kompletthet/inntektsmelding/Vurdering.js';
import { captureException } from '@nais/apm';
import { queryOptions } from '@tanstack/react-query';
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
        // Feilen kastes ikke til en ErrorBoundary, så den rapporteres her. Avbrutte kall filtreres bort i beforeSend.
        captureException(error);
        throw error;
      }
    },
    enabled: enabled && !!behandlingUuid && !!api,
    // Feilen vises med ErrorInfoCard i DocumentList
    throwOnError: false,
    // Hvert feilet kall rapporteres, så nye forsøk ville gitt flere rapporter for samme feil
    retry: false,
  });
