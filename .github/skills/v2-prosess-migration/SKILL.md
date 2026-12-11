---
name: v2-prosess-migration
description: 'Migrate an entire ytelse-specific prosessrigg to ProsessMeny, a prosessmotor and init panels while retaining the old rig behind a toggle. USE FOR: ny prosessmeny, migrere prosessrigg, prosessmotor, stegrekkefølge, init-paneler, ProsessPanelContext, useProsessMenyToggle, PROSESS_MENY_V2_OMS/PSB, preserving navigation and save side effects during migration. DO NOT USE FOR: migrating a single fakta or prosess panel (use v2-migration), implementing a new v2 component (use v2-architecture), or removing the toggle and old rig (use v1-cleanup).'
---

# Migrate a prosessrigg to v2

Migrate the menu and orchestration for one ytelse, not necessarily every component inside it. Use the existing `ProsessMeny`, shared prosessmotor helpers and init panels where their behaviour matches the ytelse. Keep the old rig available during rollout.

Use this workflow for a new rig or one being migrated. Do not rewrite working rigs to match every example.

## 1. Map the old rig

- [ ] Read the ytelse's `*Prosess.tsx`, panel definitions and status derivation before building the replacement
- [ ] Record step order, panel IDs, delpaneler, vilkår and relevant aksjonspunkter, including alternative aksjonspunkter such as opptjening's assessment vs overstyring
- [ ] Record missing-data behaviour, periods from previous behandlinger, partial status, stop rules and exceptions
- [ ] Map navigation and save side effects: URL updates, behandling updates, document saving, previews and vedtak modals
- [ ] Separate behaviour to preserve from intentional changes, and agree on changes before implementing them

Read `packages/behandling-pleiepenger/README.md` for the existing rig's explanation and known deviations. Use the omsorgspenger motor and its tests for that ytelse's rules; do not treat pleiepenger as the specification for every ytelse.

## 2. Build the ytelse's motor

Reference: `packages/behandling-omsorgspenger/src/prosess/ProsessmotorOmsorgspenger.ts`.

Include the ytelse in motor and test filenames, e.g. `ProsessmotorOmsorgspenger.ts` and `ProsessmotorOmsorgspenger.spec.tsx`. Keep shared helpers ytelse-neutral.

- [ ] Configure the ytelse's steps and delpaneler, and match their vilkår and aksjonspunkt definitions to the init panels
- [ ] Reuse `byggVilkårSteg`, `byggStegMedOverstyrtStatus`, `byggMenysteg` and the vedtak helpers from `packages/v2/gui/src/behandling/prosess/prosessmotor/prosessmotorUtils.ts` where their rules match
- [ ] Check step order against the old rig: `byggMenysteg` uses preceding steps and stop state, so moving a step changes later statuses
- [ ] Keep ytelse-specific status derivation in the ytelse's motor, rather than changing shared helpers to fit one rig
- [ ] Derive partial status separately for steps without vilkår: [`byggMenysteg`](../../../packages/v2/gui/src/behandling/prosess/prosessmotor/prosessmotorUtils.ts) only checks vilkår. [`useOmsorgspengerProsessmotor`](../../../packages/behandling-omsorgspenger/src/prosess/ProsessmotorOmsorgspenger.ts) derives Uttak's indicator from uttaksperioder across activities and sets `usePartialStatus` only when the final menu type is `success`
- [ ] Use the same queryOptions in the motor and init panels so they share cached data

Data fetching, query keys and Suspense/error handling belong to the `data-fetching` skill. API methods and expected empty responses belong to `backend-client`; generated DTOs and kodeverk re-exports belong to `generated-types`.

### Do not generalise these omsorgspenger examples

| Example                                                                                 | What to check for another ytelse                                |
| --------------------------------------------------------------------------------------- | --------------------------------------------------------------- |
| Uttak precedes Beregning                                                                | Preserve the ytelse's order and resulting stop behaviour        |
| `finnÅrskvantumUttakStatus` uses forbrukte dager                                        | Choose the actual data source and outcomes for the ytelse       |
| Missing uttaksperioder gives `IKKE_VURDERT`                                             | This is an intentional deviation from the old omsorgspenger rig |
| `finnTilkjentYtelseStatus` gives `IKKE_VURDERT` for an empty period list                | Pleiepenger instead gives `IKKE_OPPFYLT` for that case          |
| Opptjening uses its overstyringsaksjonspunkt when the assessment aksjonspunkt is absent | Match both the motor's mapping and the panel that handles it    |

The omsorgspenger examples are covered in `packages/behandling-omsorgspenger/src/prosess/ProsessmotorOmsorgspenger.spec.tsx`.

## 3. Connect the shell, menu and init panels

Reference: `packages/behandling-omsorgspenger/src/components/OmsorgspengerProsessV2.tsx`.

- [ ] Call the motor in the ytelse's v2 shell, pass its steps to `ProsessMeny` and render the corresponding init panels
- [ ] Match each init panel's `PANEL_ID` to the motor's step ID
- [ ] In each init panel, read `ProsessPanelContext`: a panel that is not selected renders nothing; a selected step that is not til behandling eller behandlet shows `ProsessStegIkkeBehandlet`
- [ ] Keep motor and panel filtering consistent: an aksjonspunkt for a missing delpanel must not make another delpanel actionable
- [ ] Preserve treatment-level editing locks by combining them with OR: missing write access, `behandlingPåVent` or `taskStatus.readOnly` each independently locks editing. There is no priority or exception between these signals; write access cannot override a treatment lock.
  [OmsorgspengerProsessV2](../../../packages/behandling-omsorgspenger/src/components/OmsorgspengerProsessV2.tsx) uses `isReadOnly = !rettigheter.writeAccess.isEnabled || behandling.behandlingPåVent || readOnlyUtils.harBehandlingReadOnlyStatus(behandling)`. The helper checks `taskStatus.readOnly`. Apply the combined lock to all editing controls, including `kanEndrePåSøknadsopplysninger`; that flag also retains its existing restriction for avsluttet behandling.
- [ ] Reuse shared init panels and add ytelse-specific adapters only where needed

`packages/behandling-omsorgspenger/src/prosess/InngangsvilkarProsessStegInitPanel.tsx` shows the context checks and composition of vilkår panels. `packages/v2/gui/src/behandling/prosess/ProsessMeny.tsx` provides the context and handles selection through the URL parameter `punkt`; do not build another navigation mechanism in the ytelse's shell.

Follow `v2-migration` for explicit props and legacy kodeverk conversion. Follow `aksjonspunkt` for form vs read-only states and `overstyring` for overstyring UI. New v2 components follow `v2-architecture`.

## 4. Preserve navigation and saving

- [ ] Set `erKlar` from the relevant fetching and outdated-behandling state, so the menu does not select a step from stale data
- [ ] Check explicit URL selection, `punkt=default`, browser navigation and navigation after saving
- [ ] Clear rig-owned overstyring selections when the behandling version changes, also while another step is selected. Check existing keys before adding a reset effect: [OmsorgspengerProsessV2](../../../packages/behandling-omsorgspenger/src/components/OmsorgspengerProsessV2.tsx) keys the inngangsvilkår init panel with `${steg.id}-${behandling.uuid}-${behandling.versjon}`, so remounting already clears its local state
  Remounting clears React-local state in the keyed component and its remounted descendants, including `overstyrteAksjonspunktKoder`; it does not clear state held by a parent, an external shared store or the URL. Explicitly reset overstyring selections on version changes when stored outside that subtree, or when the component is not remounted. Reset only the editing selection, not unrelated shared state or navigation.
- [ ] Decide whether the ytelse needs `defaultPanelId` for completed behandlinger. Omsorgspenger uses Vedtak when the behandling is avsluttet; a valid explicit URL selection still takes precedence
- [ ] Reuse `packages/behandling-felles/src/prosessV2/useBekreftAksjonspunkt.ts` where its save contract fits. Pass the panel's relevant aksjonspunkter so the callback can choose the correct save operation
- [ ] Preserve document saving before vedtak submission, preview callbacks and modal behaviour. Verify the sequence and keep save errors visible
- [ ] Keep the callbacks' option to suppress the default URL update when a vedtak modal should remain visible

`packages/behandling-omsorgspenger/src/prosess/VedtakProsessStegInitPanel.tsx` shows document saving, submission and the modal callback. Use it to understand the sequence, not as a type-safety template. Mutation and cache rules belong to `data-fetching`; form state belongs to `form-behavior`.

## 5. Keep rollout separate from panel migration

- [ ] Wire the old and new rig through `useProsessMenyToggle`, as in `packages/behandling-omsorgspenger/src/components/OmsorgspengerProsess.tsx`
- [ ] Use the ytelse's menu toggle and its corresponding skjul-velger toggle. Follow `feature-toggles` for environment definitions
- [ ] Verify both rigs while the menu toggle exists, including stored user preference and a hidden selector
- [ ] Do not mark underlying panels as fully migrated just because their menu is v2

The hook in `packages/v2/gui/src/behandling/prosess/hooks/useProsessMenyToggle.tsx` currently accepts `PROSESS_MENY_V2_OMS` and `PROSESS_MENY_V2_PSB`, with their respective `SKJUL_PROSESS_MENY_V2_*_VELGER` toggles. Both use the same localStorage key, `k9-prosess-meny-v2`; the preference is not ytelse-specific. For another ytelse, extend the supported mapping deliberately rather than assuming an arbitrary toggle is accepted.

Removal of the menu toggle and old rig is a later task owned by `v1-cleanup`.

## 6. Verify the complete migration

- [ ] Test the motor's observable output: step IDs and order, relevant aksjonspunkter, statuses, partial status and stop behaviour
- [ ] Cover missing and empty data, previous periods, open and solved aksjonspunkter and absent behandlingsresultat where relevant
- [ ] Check the mapping between the motor and rendered panels, including a missing vilkår with an otherwise open aksjonspunkt
- [ ] Verify legacy adapters' expected fields against the actual API contract before adding queries. For example, `MedlemV2Dto` has no top-level `fom`, whereas [VedtakProsessIndex](../../../packages/prosess-vedtak/src/VedtakProsessIndex.tsx) expects `medlemskap.fom` and forwards it as `medlemskapFom`. [VedtakOpphorRevurderingPanel](../../../packages/prosess-vedtak/src/components/revurdering/VedtakOpphorRevurderingPanel.tsx) derives `opphoersdato` from that value, or from `vedtakVarsel.skjæringstidspunkt.dato` when it is absent. Fetching `MedlemV2Dto` alone cannot supply the expected date, and a membership period must not be assumed to be that date
- [ ] Test missing optional data through the connected legacy component when selectors derive its props, not only its named presentation export. [VedtakOpphorRevurderingPanel.spec.tsx](../../../packages/prosess-vedtak/src/components/revurdering/VedtakOpphorRevurderingPanel.spec.tsx) covers missing medlemskapsdato and vedtakVarsel, the agreed text without a date, and precedence when dates exist
- [ ] Exercise the rendered workflow: selection, unavailable steps, read-only states, loading/errors, saving, navigation, previews and vedtak modals
- [ ] Compare old and new rigs, and record intentional differences separately from regressions
- [ ] Run `yarn ts-check` and the affected tests

Follow `storybook` for test placement and fake APIs. Motor tests alone do not prove the rendered workflow works. Use `packages/behandling-omsorgspenger/src/prosess/ProsessmotorOmsorgspenger.spec.tsx` and the shared tests in `packages/v2/gui/src/behandling/prosess/prosessmotor/prosessmotorUtils.spec.ts` as references, not as a requirement to duplicate tests of shared helpers.

## Appendix: Reference limitations

The omsorgspenger rig still uses legacy components and some legacy endpoints for uttak, simulering and vedtak. These are migration boundaries, not a pattern for new v2 data fetching.

- `packages/behandling-omsorgspenger/src/prosess/UttakProsessStegInitPanel.tsx` still asserts the legacy årskvantum type. Do not copy this assertion; follow `typescript`.
- Check `ProsessMeny`'s implementation instead of relying on comments about automatic registration or compile-time validation of children.
