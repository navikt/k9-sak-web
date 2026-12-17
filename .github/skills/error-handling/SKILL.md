---
name: error-handling
description: 'How v2 components show and report errors: choosing between an ErrorBoundary and handling the error locally in the query, stale data after a failed refetch, which of the three error views to use for the space available (MinimalErrorMessage, ErrorInfoCard, ErrorAlert), UserFriendlyError in the BackendClient, and reporting to apm. USE FOR: feilhåndtering, feilmelding, feilvisning, ErrorBoundary, MinimalErrorBoundary, throwOnError, "noe gikk galt", data som ikke kan hentes, Last på nytt/Prøv på nytt, Vis detaljer, error states, useSuspenseQueryStrict, gamle data etter feilet henting, keeping a form or list working when a fetch fails, captureException, rapportering til apm/Grafana. DO NOT USE FOR: queryOptions, query keys and mutations in general (use data-fetching), 404 handling in the client (use backend-client), or alerts that are not errors (use design-alerts).'
---

# Error handling

Applies to new code in `packages/v2/` and code you change anyway. The components are in `packages/v2/gui/src/app/errorhandling/`.

## ErrorBoundary or local error handling

Decide first whether the error should be thrown to an `ErrorBoundary` or handled locally in the query.

| Use | When | How |
| --- | --- | --- |
| `ErrorBoundary` | The component has nothing useful to show without the data, or the data is the content of a small, self-contained part that may be replaced by the error. Also for unexpected errors, so every panel has a boundary around it. | `useSuspenseQuery` (see the `data-fetching` skill) inside `<Suspense>` and a boundary. Everything under the boundary is unmounted and replaced by the error. |
| Local error handling | The rest of the component must keep working and keep its state when the fetch fails, e.g. a form with typed input, a list with selected filters or an open dialog. Typically data that only adds to content that is shown anyway. | `useQuery` with `throwOnError: false`, and show `error` with one of the error views below. Nothing is unmounted. |

A boundary always unmounts its children; React cannot keep them while showing the fallback. If the error must be shown higher up than where the data is used, without unmounting, do not throw it. Call `useQuery` with the same `queryOptions` where the error is shown; the cache shares the request.

Errors from mutations are not handled by the component. Let them propagate: `createQueryClient` in `shared/query/queryClient.ts` rethrows them as unhandled rejections, and `GlobalUnhandledErrorCatcher` shows them in `TopErrorPanel`.

In v1 shells, the boundary for a v2 panel goes in the behandling `*Fakta.tsx`; see the `v2-migration` skill.

### Examples

| Pattern | File |
| --- | --- |
| Boundary around a whole panel, default full error view | `packages/v2/gui/src/sak/visittkort/VisittkortPanel.tsx` |
| Small boundary that replaces only the failing part | `packages/v2/gui/src/sak/visittkort/MerknadTags.tsx` |
| Local error handling, list keeps working without the data | `packages/v2/gui/src/sak/dokumenter/components/DocumentList.tsx` with `api/dokumenterQueryOptions.ts` |

## Error views: three levels of space

All three show the same information from `resolveErrorViewProps`: title, what went wrong, what the saksbehandler can do, a fix button and a button to report the error in Porten. They differ only in how much is shown in place.

| Space | View | Shows in place | Details |
| --- | --- | --- | --- |
| Little, e.g. next to tags or in a line of text | `MinimalErrorMessage` | Only the title, as `InlineMessage` | The whole message opens `ErrorModal` |
| Some, e.g. above a table or in a panel that should keep working | `ErrorInfoCard` | The title in an `InfoCard` with `data-color="danger"` (see the `design-alerts` skill) | "Vis detaljer" opens `ErrorModal` |
| Enough for the details, e.g. instead of a whole panel | `ErrorAlert` | Everything that `ErrorModal` shows, as a `LocalAlert` | Shown in place |

`MinimalErrorMessage` and `ErrorInfoCard` both implement `FC<ErrorMessageProps>` from `ui/ErrorMessageProps.ts`, so they can replace each other without other changes. Keep it that way when you change one of them or add another view. `ErrorAlert` takes `ErrorViewProps`; get them with `resolveErrorMessageViewProps` from the same file.

- `title` replaces the title from the error, e.g. "Får ikke sjekket om behandlingen er hastesak". Prefer a title from `UserFriendlyError` in the client (below), and use the prop when the same error needs a different title in different places.
- `prependFixInfo` adds a first point under "Hva kan du gjøre?", e.g. that the saksbehandler can continue without the data.
- `reset` is `reset()` from the boundary or `refetch` from `useQuery`.

### With a boundary

| Space | Boundary |
| --- | --- |
| Little | `MinimalErrorBoundary` with `title`, `prependFixInfo` and `className` |
| Some | `<ErrorBoundary errorFallback={ErrorInfoCard}>`. To pass `title`, wrap it in a stable `useCallback` like `MinimalErrorBoundary` does |
| Enough | `ErrorBoundary` without `errorFallback`. The default view is `ErrorAlert` |

### Locally

From `packages/v2/gui/src/sak/dokumenter/components/DocumentList.tsx`:

```tsx
const {
  data: vurderinger,
  error: inntektsmeldingerIBrukFeil,
  refetch: hentInntektsmeldingerIBrukPåNytt,
} = useQuery(inntektsmeldingerIBrukQueryOptions(api, behandlingUuid, behandlingVersjon, erStøttetFagsakYtelseType));
const inntektsmeldingerIBruk = inntektsmeldingerIBrukFeil ? undefined : vurderinger;

{inntektsmeldingerIBrukFeil && (
  <ErrorInfoCard
    error={inntektsmeldingerIBrukFeil}
    reset={() => void hentInntektsmeldingerIBrukPåNytt()}
    className={styles.feilmelding}
  />
)}
```

## Stale data after a failed refetch

When a refetch fails, e.g. after invalidation, TanStack keeps the old data. Decide whether old data is misleading or may be shown together with the error.

- With a boundary: `useSuspenseQuery` only throws when the query has no data, so the old data is shown without an error. Where that is misleading, use `useSuspenseQueryStrict` from `utils/useSuspenseQueryStrict.ts`, which throws the refetch error to the nearest boundary. Example: `packages/v2/gui/src/sak/visittkort/MerknadTags.tsx`
- Locally: `useQuery` keeps the old `data` next to `error`. Where that is misleading, ignore `data` while there is an error, as `DocumentList` does above, where an outdated marking could be wrong

## Title and fix button: UserFriendlyError in the client

Wrap errors in the BackendClient in `UserFriendlyError`, so the error views get a title and an explanation the saksbehandler understands. From `packages/v2/gui/src/shared/statusstriper/K9StatusBackendClient.ts`:

```typescript
} catch (e) {
  throw UserFriendlyError.wrap(e)
    .withTitle('Henting av merknader på behandling feilet')
    .withInfo(
      'Henting av eventuelle merknader knyttet til behandlingen feilet. Det er derfor uvisst om denne sak feks er merket som hastesak.',
    )
    .build();
}
```

`resolveErrorViewProps` only calls `reset` from the "Last på nytt" button for a `UserFriendlyError`. For other errors the button reloads the whole page. Do not wrap aborted requests; rethrow them when `isAbortedFetchError` is true, as in `packages/v2/gui/src/sak/dokumenter/api/K9SakDokumenterBackendClient.ts`.

## Reporting to apm

The error views do not report. Whoever handles the error reports it:

| Error handled by | Reported by |
| --- | --- |
| `ErrorBoundary` or `MinimalErrorBoundary` | The boundary, with the React component stack. Do nothing |
| The query (`throwOnError: false`) | `queryFn`: catch, call `captureException(error)` from `@nais/apm` and rethrow. Set `retry: false`, otherwise each attempt is reported |
| Mutations | `GlobalUnhandledErrorCatcher`. Do nothing |

`captureException` passes through `beforeSend` in `app/errorhandling/apm.ts`, which skips expired sessions (401) and aborted requests and adds `loadedErrorId`, `status` and `navCallid`. Add new exceptions to `shouldNotReportToApm` there. Example: `packages/v2/gui/src/sak/dokumenter/api/dokumenterQueryOptions.ts`.

## Existing code that does not follow this

Do not copy these when writing new code:

- `packages/v2/gui/src/shared/statusstriper/gosysstripe/Gosysstripe.tsx` shows a fetch error in its own `InfoCard` without details, retry or reporting.
- `packages/v2/gui/src/sak/meldinger/MessagesErrorAlert.tsx` is a custom boundary fallback with `Alert` instead of one of the error views.
