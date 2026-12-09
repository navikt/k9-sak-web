import { Vurdering } from '@k9-sak-web/backend/k9sak/kontrakt/kompletthet/inntektsmelding/Vurdering.js';
import { queryOptions } from '@tanstack/react-query';
import type { DokumenterApi } from './DokumenterApi.js';

export const inntektsmeldingerIBrukQueryOptions = (
  api: DokumenterApi | null,
  behandlingUuid: string | undefined,
  enabled: boolean,
) =>
  queryOptions({
    queryKey: ['kompletthet', behandlingUuid],
    queryFn: ({ signal }) => {
      if (!api) {
        throw new Error('DokumenterApiContext not provided');
      }
      if (!behandlingUuid) {
        throw new Error('behandlingUuid mangler');
      }
      return api
        .hentVurderingerAvMottatteInntektsmeldinger(behandlingUuid, signal)
        .then(({ vurderinger }) =>
          vurderinger.flatMap(vurderingPåPeriode =>
            vurderingPåPeriode.vurderinger.filter(vurdering => vurdering.vurdering === Vurdering.I_BRUK),
          ),
        );
    },
    enabled: enabled && !!behandlingUuid && !!api,
    // Feilen vises og rapporteres i DocumentList, så dokumentlista ikke forsvinner
    throwOnError: false,
  });
