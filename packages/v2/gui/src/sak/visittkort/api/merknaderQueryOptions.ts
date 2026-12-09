import { queryOptions } from '@tanstack/react-query';
import type { MerknaderBackendApi } from '../../../shared/statusstriper/MerknaderBackendApi.js';

// Nøkkelen deles med MarkerBehandlingModal, som invaliderer ['merknader'] etter endring.
export const behandlingMerknaderQueryOptions = (api: MerknaderBackendApi, behandlingUuid: string | undefined) =>
  queryOptions({
    queryKey: ['merknader', behandlingUuid],
    queryFn: async () => (behandlingUuid ? ((await api.getMerknader(behandlingUuid)) ?? null) : null),
    enabled: behandlingUuid != null,
    throwOnError: false,
  });

export const fagsakMerknaderQueryOptions = (api: MerknaderBackendApi, saksnummer: string) =>
  queryOptions({
    queryKey: ['merknader', 'fagsak', saksnummer],
    queryFn: async () => (await api.getFagsakMerknader(saksnummer)) ?? null,
    throwOnError: false,
  });
