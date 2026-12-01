import { queryOptions } from '@tanstack/react-query';
import type { StoppUtsettelseBackendApiType } from './StoppUtsettelseBackendApiType.js';

export const stoppUtsettelseQueryOptions = (
  api: StoppUtsettelseBackendApiType,
  behandlingUuid: string,
  behandlingVersjon: number,
) =>
  queryOptions({
    queryKey: ['stoppUtsettelse', behandlingUuid, behandlingVersjon, api.backend],
    queryFn: () => api.hentStoppUtsettelse(behandlingUuid),
  });
