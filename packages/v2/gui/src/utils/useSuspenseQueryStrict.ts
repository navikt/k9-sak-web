import {
  type DefaultError,
  type QueryKey,
  useSuspenseQuery,
  type UseSuspenseQueryOptions,
  type UseSuspenseQueryResult,
} from '@tanstack/react-query';

/**
 * Som useSuspenseQuery, men kaster også feil fra en ny henting når queryen allerede har data.
 *
 * useSuspenseQuery kaster bare feil til nærmeste feilgrense når queryen mangler data. Feiler en ny henting, f.eks.
 * etter invalidering, vises gamle data uten feilvarsel. Bruk denne der utdaterte data er misvisende, og en feil er
 * bedre enn gamle data.
 *
 * Feilen kastes først når hentingen er ferdig (fetchStatus idle). Etter reset i feilgrensen hentes queryen på nytt,
 * og gamle data vises mens den nye hentingen pågår.
 */
export const useSuspenseQueryStrict = <
  TQueryFnData = unknown,
  TError extends Error = DefaultError,
  TData = TQueryFnData,
  TQueryKey extends QueryKey = QueryKey,
>(
  options: UseSuspenseQueryOptions<TQueryFnData, TError, TData, TQueryKey>,
): UseSuspenseQueryResult<TData, TError> => {
  const result = useSuspenseQuery(options);
  if (result.isError && result.fetchStatus === 'idle') {
    throw result.error;
  }
  return result;
};
