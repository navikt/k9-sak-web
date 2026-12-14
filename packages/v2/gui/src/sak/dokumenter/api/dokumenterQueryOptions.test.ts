import { backendNavn } from '@k9-sak-web/gui/utils/BackendTilhørighet.js';
import { QueryClient } from '@tanstack/react-query';
import { expect, it, vi } from 'vitest';
import type { DokumenterApi } from './DokumenterApi.js';
import { inntektsmeldingerIBrukQueryOptions } from './dokumenterQueryOptions.js';

it('henter nye vurderinger når behandlingsversjonen endres', async () => {
  const hentVurderingerAvMottatteInntektsmeldinger = vi.fn().mockResolvedValue({ vurderinger: [] });
  const api: DokumenterApi = {
    backend: backendNavn.k9sak,
    hentVurderingerAvMottatteInntektsmeldinger,
    hentModiaLenke: () => Promise.resolve(''),
  };
  const client = new QueryClient({ defaultOptions: { queries: { staleTime: Infinity } } });

  await client.fetchQuery(inntektsmeldingerIBrukQueryOptions(api, '1', 1, true));
  await client.fetchQuery(inntektsmeldingerIBrukQueryOptions(api, '1', 1, true));
  await client.fetchQuery(inntektsmeldingerIBrukQueryOptions(api, '1', 2, true));

  expect(hentVurderingerAvMottatteInntektsmeldinger).toHaveBeenCalledTimes(2);
});
