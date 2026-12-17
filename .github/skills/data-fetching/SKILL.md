---
name: data-fetching
description: 'Fetching and changing backend data in v2 components with TanStack Query: queryOptions, query keys, staleTime/enabled, useSuspenseQuery vs useQuery, mutations, cache invalidation and Suspense. USE FOR: adding or reviewing a query or mutation, confirming aksjonspunkter, navigation or full-page reload after saving, choosing query keys, data that is stale after saving, loading states, a component fetching its own data instead of receiving props. DO NOT USE FOR: creating or changing the BackendClient, BackendApiType or ApiContext (use backend-client), or showing, handling and reporting errors from queries and mutations, ErrorBoundary and throwOnError (use error-handling).'
---

# Data fetching

Components fetch backend data with TanStack Query through the client from the feature's API context (see the `backend-client` skill). Never use the old `rest-api` / `useRestApi` hooks or call a raw URL.

## queryOptions

Define each GET query as a named `queryOptions()` export in the feature's `api/` folder, e.g. `packages/v2/gui/src/fakta/om-pleietrengende/api/omPleietrengendeQueryOptions.ts`:

```typescript
import { queryOptions } from '@tanstack/react-query';
import type { OmPleietrengendeBackendApiType } from './OmPleietrengendeBackendApiType.js';

export const omPleietrengendeQueryOptions = (
  api: OmPleietrengendeBackendApiType,
  behandlingUuid: string,
  behandlingVersjon: number,
) =>
  queryOptions({
    queryKey: ['omPleietrengende', behandlingUuid, behandlingVersjon, api.backend],
    queryFn: () => api.hentPleietrengende(behandlingUuid),
  });
```

### Query keys

- Include every parameter that identifies the data, typically `behandlingUuid`, so data from different behandlinger is never mixed
- Always include `behandlingVersjon` in the query key for data tied to a behandling and its version. This also applies when the backend endpoint only accepts `behandlingUuid`; the version is still needed to keep cached data from an older treatment version out of the current UI.
- End with `api.backend`, so the same feature against different backends gets separate cache entries
- For a conditional query, take an `enabled` parameter, put it in the key and pass it to `queryOptions`

## In the component

When the component is the only consumer of an endpoint, it fetches the data itself instead of receiving it as a prop:

```typescript
const api = useOmPleietrengendeApi();
const { data } = useSuspenseQuery(
  omPleietrengendeQueryOptions(api, behandling.uuid, behandling.versjon),
);
```

- Prefer `useSuspenseQuery`. A `<Suspense>` boundary must wrap the component, otherwise React crashes. Errors are thrown to the nearest `<ErrorBoundary>`; when to use a boundary or handle the error locally is in the `error-handling` skill
- Use `useQuery` when the component must render `isLoading` itself, handle the error locally (see the `error-handling` skill) or when fetching must be conditional via `enabled`. The `enabled` guidance above applies only to `useQuery`; `useSuspenseQuery` does not support it. For conditional Suspense queries, mount the querying component conditionally or include the condition in the key and return `null` from `queryFn` without calling the backend when disabled

## Mutations

Use `useMutation` and call the client method. After a mutation that makes cached data stale, invalidate the affected query keys in `onSuccess`, and refetch the behandling when the save changes it.

### Confirming aksjonspunkter

- Never use `window.location.reload()` to refresh data or advance after saving an aksjonspunkt.
- Use `onAksjonspunktBekreftet` from `useBehandlingContext()` as the awaited `onSuccess` callback. The shared flow waits for the updated behandling through the existing polling, sets it and selects the next step. Do not duplicate the polling or navigate before the update completes.
- Keep the submit button loading until both saving and updating the behandling have completed. Let errors propagate (see the `error-handling` skill); do not navigate on failure.
- When saving should keep the user on the current step, await `refetchBehandling()` from the same context instead.

## Reference implementations

All paths are under `packages/v2/gui/src/`.

| Variant | Read |
| --- | --- |
| Simple query used with `useSuspenseQuery` | `fakta/om-pleietrengende/api/omPleietrengendeQueryOptions.ts` |
| `behandlingVersjon` in the query key | `fakta/om-barnet/api/omBarnetQueryOptions.ts` |
| Several queries, `staleTime`, `refetchOnMount` and `enabled` | `prosess/uttak/api/uttakQueryOptions.ts` |
| Mutation that invalidates a query and refetches the behandling | `useReaktiverAksjonspunktNyInntekt` in `fakta/ny-inntekt/api/NyInntektQueries.ts` |
| Confirming an aksjonspunkt and advancing without a page reload | `prosess/uttak/vurder-dato/VurderDatoAksjonspunkt.tsx` |
