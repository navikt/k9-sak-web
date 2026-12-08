---
name: storybook
description: 'Storybook stories and tests for v2 components: test value, story placement, fake API decorators, kodeverk and feature toggle decorators, play tests vs React Testing Library vs Vitest. USE FOR: writing or reviewing tests and *.stories.tsx, deciding whether a test adds value, avoiding tests that duplicate implementation, withFake<Feature>Api decorators, mocking backend data in stories, replacing RTL tests when migrating. DO NOT USE FOR: the backend client itself (use backend-client) or queries in components (use data-fetching).'
---

# Storybook and tests

## Test value

- Do not add tests that nearly copy the implementation. Tests should protect observable behaviour or error-prone logic, not restate how the code is written.
- Do not add tests that merely read static option lists and compare their values and labels against an equivalent hardcoded list, such as checking that source options are `BRUKER`/"Bruker" and `ANNET`/"Andre". Test what selecting an option does instead: selecting "Andre" reveals a required free-text field, or the correct source and free text are submitted. Test available options when they depend on data or a concrete business rule, not when the test merely repeats a static list.
- Avoid wiring tests that only assert a component choice and a list of forwarded props, such as calling `getKomponent` and comparing `element.type` and `element.props` to the JSX in a `FaktaPanelDef`. A test of mapping or branching must cover a concrete rule or regression risk, not merely reproduce the mapping or branch.
- Removing a v1/v2 toggle does not by itself require a new test that v2 is rendered. Run the existing relevant tests and type-check instead.

## Where and what

- Put `<Feature>.stories.tsx` next to the component, e.g. in `packages/v2/gui/src/fakta/<feature>/`.
- Write at least one story per ytelsestype when behaviour differs, and one story for the empty state.
- For components that solve an aksjonspunkt, cover the states listed in the `aksjonspunkt` skill.
- For display components, test with `play` functions in stories rather than React Testing Library (RTL).
- Keep pure logic tests, such as grouping and data transformations, in Vitest.
- When migrating, replace an RTL test only after stories cover the same rendering states and interactions.

## Decorators

All decorators are in `packages/v2/gui/src/storybook/decorators/`.

| Need                   | Decorator                                                                                                             |
| ---------------------- | --------------------------------------------------------------------------------------------------------------------- |
| Component fetches data | A reusable `withFake<Feature>Api(data)` that provides the API context and `<Suspense>`. See `withFakeOmBarnetApi.tsx` |
| Kodeverk lookups       | `withK9Kodeverkoppslag()` or `withUngKodeverkoppslag()`                                                               |
| Feature toggles        | `withFeatureToggles({ ... })`                                                                                         |

`withQueryClientProvider()` is added globally. Never create a `QueryClient` or `QueryClientProvider` in a story.

## Mock data

Type mock data with the generated DTO types (flat string codes), never old kodeverk objects (`{ kode, kodeverk }`).

## Running

- Story tests: run `yarn test-storybook` (add a path or filter to limit it to the affected stories). The Vitest addon tests rendering and `play` functions in Chromium without building or starting Storybook.
- Install Chromium once with `yarn playwright install chromium`. CI uses the matching Playwright container image.
- Watch story tests: `yarn test-storybook --watch`. Run `yarn storybook` to use the test widget in Storybook.
- Unit tests: `yarn test`
