import { queryOptions } from '@tanstack/react-query';
import type { MerknaderBackendApi } from '../../../shared/statusstriper/MerknaderBackendApi.js';

// Nøkkelen deles med MarkerBehandlingModal, som invaliderer ['merknader'] etter endring.
export const behandlingMerknaderQueryOptions = (api: MerknaderBackendApi, behandlingUuid: string) =>
  queryOptions({
    queryKey: ['merknader', behandlingUuid],
    queryFn: async () => (await api.getMerknader(behandlingUuid)) ?? null,
  });

export const fagsakMerknaderQueryOptions = (api: MerknaderBackendApi, saksnummer: string) =>
  queryOptions({
    queryKey: ['merknader', 'fagsak', saksnummer],
    queryFn: async () => (await api.getFagsakMerknader(saksnummer)) ?? null,
  });
