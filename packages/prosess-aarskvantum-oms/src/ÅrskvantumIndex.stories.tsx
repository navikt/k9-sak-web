import aksjonspunktStatus from '@fpsak-frontend/kodeverk/src/aksjonspunktStatus';
import { FormState } from '@fpsak-frontend/form/index';
import aksjonspunktCodes from '@fpsak-frontend/kodeverk/src/aksjonspunktCodes';
import behandlingStatus from '@fpsak-frontend/kodeverk/src/behandlingStatus';
import type { StoryObj } from '@storybook/react-vite';
import type { ComponentProps } from 'react';
import alleKodeverk from '@k9-sak-web/gui/storybook/mocks/alleKodeverk.json';
import {
  Aksjonspunkt,
  ArbeidsforholdV2,
  Behandling,
  UtfallEnum,
  Vilkår,
  VilkårEnum,
  VurderteVilkår,
} from '@k9-sak-web/types';
import { Rammevedtak, RammevedtakEnum } from '@k9-sak-web/types/src/omsorgspenger/Rammevedtak';
import { FraværÅrsakEnum } from '@k9-sak-web/types/src/omsorgspenger/Uttaksperiode';
import { action } from 'storybook/actions';
import { expect, fn, userEvent, waitFor, within } from 'storybook/test';
import type { Aktivitet, Uttaksperiode } from './dto/Aktivitet';
import ÅrskvantumForbrukteDager from './dto/ÅrskvantumForbrukteDager';
import ÅrskvantumIndex from './ÅrskvantumIndex';

export default {
  title: 'omsorgspenger/prosess/Årskvantum',
  component: ÅrskvantumIndex,
};

const vilkårInnvilget: VurderteVilkår = {
  [VilkårEnum.ARBEIDSFORHOLD]: UtfallEnum.INNVILGET,
  [VilkårEnum.NOK_DAGER]: UtfallEnum.INNVILGET,
  [VilkårEnum.ALDERSVILKÅR_BARN]: UtfallEnum.INNVILGET,
};

const uavklartPeriode = (vilkår: Vilkår): Uttaksperiode => ({
  utfall: UtfallEnum.UAVKLART,
  fraværÅrsak: FraværÅrsakEnum.ORDINÆRT_FRAVÆR,
  vurderteVilkår: {
    vilkår: {
      ...vilkårInnvilget,
      [vilkår]: UtfallEnum.UAVKLART,
    },
  },
  periode: '2020-05-01/2020-05-10',
  utbetalingsgrad: 50,
  hjemler: ['FTRL_9_5__1', 'FTRL_9_5__3', 'FTRL_9_3__1', 'FTRL_9_6__1'],
});

const innvilgetPeriode: Uttaksperiode = {
  utfall: UtfallEnum.INNVILGET,
  fraværÅrsak: FraværÅrsakEnum.ORDINÆRT_FRAVÆR,
  vurderteVilkår: {
    vilkår: vilkårInnvilget,
  },
  delvisFravær: 'P2DT4H30M',
  periode: '2020-04-01/2020-04-19',
  utbetalingsgrad: 100,
  hjemler: ['FTRL_9_5__1', 'FTRL_9_5__3', 'FTRL_9_3__1', 'FTRL_9_6__1'],
};

const nullFravær: Uttaksperiode = {
  utfall: UtfallEnum.INNVILGET,
  fraværÅrsak: FraværÅrsakEnum.ORDINÆRT_FRAVÆR,
  vurderteVilkår: {
    vilkår: vilkårInnvilget,
  },
  delvisFravær: 'PT0H',
  periode: '2020-04-19/2020-04-19',
  utbetalingsgrad: 100,
  hjemler: ['FTRL_9_5__1', 'FTRL_9_5__3', 'FTRL_9_3__1', 'FTRL_9_6__1'],
};

const avslåttPeriode: Uttaksperiode = {
  utfall: UtfallEnum.AVSLÅTT,
  fraværÅrsak: FraværÅrsakEnum.ORDINÆRT_FRAVÆR,
  vurderteVilkår: {
    vilkår: {
      [VilkårEnum.ARBEIDSFORHOLD]: UtfallEnum.AVSLÅTT,
      [VilkårEnum.ALDERSVILKÅR_BARN]: UtfallEnum.INNVILGET,
      [VilkårEnum.NOK_DAGER]: UtfallEnum.AVSLÅTT,
    },
  },
  periode: '2020-03-01/2020-03-31',
  utbetalingsgrad: 0,
  hjemler: [
    'FTRL_9_5__1',
    'FTRL_9_5__3',
    'FTRL_9_3__1',
    'FTRL_9_6__1',
    'COVID19_4_3',
    'COVID19_4_1__2',
    'FTRL_9_6__2_OG_4',
  ],
};

const uidentifisertRammevedtak: Rammevedtak = {
  type: RammevedtakEnum.UIDENTIFISERT,
  fritekst: 'utolkbart blabla',
};

const orgNr1 = '456';

const arbForhId1 = '123456789';
const arbForhId2 = '987654321';

const aktivitet: Aktivitet = {
  arbeidsforhold: {
    arbeidsforholdId: arbForhId1,
    organisasjonsnummer: orgNr1,
    type: 'SN',
  },
  uttaksperioder: [innvilgetPeriode],
};

const årskvantumMedPerioder = (perioder: Uttaksperiode[]): ÅrskvantumForbrukteDager => ({
  totaltAntallDager: 17,
  antallKoronadager: 0,
  antallDagerArbeidsgiverDekker: 3,
  antallDagerFraværRapportertSomNyoppstartet: 0,
  forbrukteDager: 7.4,
  restdager: 9.6,
  restTid: 'PT802H30M',
  antallDagerInfotrygd: 2,
  sisteUttaksplan: {
    aktiviteter: [
      {
        arbeidsforhold: {
          arbeidsforholdId: arbForhId2,
          organisasjonsnummer: orgNr1,
          type: 'AT',
        },
        uttaksperioder: perioder,
      },
      aktivitet,
    ],
    aktiv: true,
    behandlingUUID: '1',
    saksnummer: '2',
    innsendingstidspunkt: '123',
    benyttetRammemelding: true,
  },
  rammevedtak: [],
  barna: [],
});

const behandling = {
  id: 1,
  versjon: 1,
} as Behandling;

const lagAksjonspunkt = (status: string, overrides: Partial<Aksjonspunkt> = {}): Aksjonspunkt => ({
  status: { kode: status, kodeverk: 'AKSJONSPUNKT_STATUS' },
  definisjon: { kode: aksjonspunktCodes.VURDER_ÅRSKVANTUM_KVOTE, kodeverk: 'AKSJONSPUNKT_DEF' },
  kanLoses: true,
  erAktivt: true,
  ...overrides,
});

const aksjonspunkterForSteg = [lagAksjonspunkt(aksjonspunktStatus.OPPRETTET)];

const arbeidsforhold = [
  {
    id: arbForhId1,
    arbeidsgiver: {
      arbeidsgiverOrgnr: '12345678',
    },
    arbeidsforhold: {
      eksternArbeidsforholdId: arbForhId1,
    },
  },
  {
    id: arbForhId2,
    arbeidsgiver: {
      arbeidsgiverOrgnr: '12345678',
    },
    arbeidsforhold: {
      eksternArbeidsforholdId: arbForhId2,
    },
  },
] as ArbeidsforholdV2[];

const arbeidsgivere = {
  12345678: {
    erPrivatPerson: false,
    referanse: '12345678',
    identifikator: orgNr1,
    navn: 'Bedrift AS',
    arbeidsforholdreferanser: [
      { internArbeidsforholdId: arbForhId1, eksternArbeidsforholdId: arbForhId1 },
      { internArbeidsforholdId: arbForhId2, eksternArbeidsforholdId: arbForhId2 },
    ],
  },
};

export const aksjonspunktUidentifiserteRammevedtak = () => (
  <ÅrskvantumIndex
    årskvantum={{
      ...årskvantumMedPerioder([innvilgetPeriode, uavklartPeriode(VilkårEnum.UIDENTIFISERT_RAMMEVEDTAK)]),
      rammevedtak: [uidentifisertRammevedtak],
    }}
    alleKodeverk={alleKodeverk as any}
    behandling={behandling}
    submitCallback={action('bekreft')}
    aksjonspunkterForSteg={aksjonspunkterForSteg}
    arbeidsforhold={arbeidsforhold}
    fullUttaksplan={{ aktiviteter: [] }}
    arbeidsgiverOpplysningerPerId={arbeidsgivere}
    fosterbarn={[]}
  />
);

export const behandletAksjonspunkt = () => (
  <ÅrskvantumIndex
    årskvantum={årskvantumMedPerioder([innvilgetPeriode, innvilgetPeriode, nullFravær])}
    alleKodeverk={alleKodeverk as any}
    behandling={behandling}
    submitCallback={action('bekreft')}
    aksjonspunkterForSteg={[lagAksjonspunkt(aksjonspunktStatus.UTFORT, { begrunnelse: 'fordi' })]}
    arbeidsforhold={arbeidsforhold}
    fullUttaksplan={{ aktiviteter: [] }}
    arbeidsgiverOpplysningerPerId={arbeidsgivere}
    fosterbarn={[]}
  />
);

export const aksjonspunktAvslåttePerioder = () => (
  <ÅrskvantumIndex
    årskvantum={årskvantumMedPerioder([avslåttPeriode, avslåttPeriode])}
    alleKodeverk={alleKodeverk as any}
    behandling={behandling}
    submitCallback={action('bekreft')}
    aksjonspunkterForSteg={aksjonspunkterForSteg}
    arbeidsforhold={arbeidsforhold}
    fullUttaksplan={{ aktiviteter: [] }}
    arbeidsgiverOpplysningerPerId={arbeidsgivere}
    fosterbarn={[]}
  />
);

export const aksjonspunktFosterbarnUten = () => (
  <ÅrskvantumIndex
    årskvantum={årskvantumMedPerioder([avslåttPeriode, avslåttPeriode])}
    alleKodeverk={alleKodeverk as any}
    behandling={behandling}
    submitCallback={action('bekreft')}
    aksjonspunkterForSteg={aksjonspunkterForSteg}
    arbeidsforhold={arbeidsforhold}
    fullUttaksplan={{ aktiviteter: [] }}
    arbeidsgiverOpplysningerPerId={arbeidsgivere}
    fosterbarn={[]}
  />
);

export const aksjonspunktFosterbarnMed = () => (
  <ÅrskvantumIndex
    årskvantum={årskvantumMedPerioder([avslåttPeriode, avslåttPeriode])}
    alleKodeverk={alleKodeverk as any}
    behandling={behandling}
    submitCallback={action('bekreft')}
    aksjonspunkterForSteg={aksjonspunkterForSteg}
    arbeidsforhold={arbeidsforhold}
    fullUttaksplan={{ aktiviteter: [] }}
    arbeidsgiverOpplysningerPerId={arbeidsgivere}
    fosterbarn={[
      { fnr: '12345678910', navn: 'Dole Duck', fødselsdato: '12.34.5678' },
      { fnr: '10987654321', navn: 'Doffen Duck', fødselsdato: '10.98.7654' },
    ]}
  />
);

export const aksjonspunktOverlappendePerioderIInfotrygd = () => (
  <ÅrskvantumIndex
    årskvantum={årskvantumMedPerioder([uavklartPeriode(VilkårEnum.NOK_DAGER), avslåttPeriode])}
    alleKodeverk={alleKodeverk as any}
    behandling={behandling}
    submitCallback={action('bekreft')}
    aksjonspunkterForSteg={aksjonspunkterForSteg}
    arbeidsforhold={arbeidsforhold}
    fullUttaksplan={{ aktiviteter: [] }}
    arbeidsgiverOpplysningerPerId={arbeidsgivere}
    fosterbarn={[]}
  />
);

type Story = StoryObj<typeof ÅrskvantumIndex>;

const lagTilgangsArgs = (aksjonspunkt: Aksjonspunkt, isReadOnly = false, behandlingId = 100) =>
  ({
    årskvantum: årskvantumMedPerioder([innvilgetPeriode]),
    alleKodeverk: {},
    behandling: {
      ...behandling,
      id: behandlingId,
      status: { kode: behandlingStatus.BEHANDLING_UTREDES, kodeverk: 'BEHANDLING_STATUS' },
    },
    isReadOnly,
    submitCallback: fn(),
    aksjonspunkterForSteg: [aksjonspunkt],
    arbeidsforhold,
    fullUttaksplan: { aktiviteter: [] },
    arbeidsgiverOpplysningerPerId: arbeidsgivere,
    fosterbarn: [],
  }) satisfies ComponentProps<typeof ÅrskvantumIndex>;

const kontrollerKunVarsel: Story['play'] = async ({ canvasElement, args }) => {
  const canvas = within(canvasElement);
  await expect(canvas.queryByRole('button', { name: /^Bekreft/ })).not.toBeInTheDocument();
  await expect(canvas.queryByText('Rediger vurdering')).not.toBeInTheDocument();
  await expect(canvas.queryByRole('textbox')).not.toBeInTheDocument();
  await expect(canvas.queryByRole('radio')).not.toBeInTheDocument();
  await expect(canvas.queryByRole('button', { name: 'Legg til fosterbarn' })).not.toBeInTheDocument();
  await expect(args.submitCallback).not.toHaveBeenCalled();
};

export const ApentAksjonspunkt: Story = {
  name: 'Åpent aksjonspunkt',
  args: lagTilgangsArgs(lagAksjonspunkt(aksjonspunktStatus.OPPRETTET)),
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByRole('button', { name: 'Bekreft' })).toBeVisible();
    await expect(canvas.queryByRole('button', { name: 'Avbryt' })).not.toBeInTheDocument();
    await userEvent.click(canvas.getByRole('radio', { name: 'Fortsett uten endring' }));
    await userEvent.type(canvas.getByRole('textbox', { name: /Begrunnelse/ }), 'Dager er kontrollert');
    await userEvent.click(canvas.getByRole('button', { name: 'Bekreft' }));
    await waitFor(() =>
      expect(args.submitCallback).toHaveBeenCalledWith([
        {
          kode: aksjonspunktCodes.VURDER_ÅRSKVANTUM_KVOTE,
          begrunnelse: 'Dager er kontrollert',
          fortsettBehandling: true,
          fosterbarn: [],
        },
      ]),
    );
  },
};

export const ApentAksjonspunktMedLagretBegrunnelse: Story = {
  name: 'Åpent aksjonspunkt med lagret begrunnelse',
  args: lagTilgangsArgs(lagAksjonspunkt(aksjonspunktStatus.OPPRETTET, { begrunnelse: 'Tidligere vurdering' })),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByRole('textbox', { name: /Begrunnelse/ })).toHaveValue('Tidligere vurdering');
    await expect(canvas.getByRole('button', { name: 'Bekreft' })).toBeVisible();
    await expect(canvas.queryByText('Rediger vurdering')).not.toBeInTheDocument();
  },
};

export const ApentAksjonspunktForVeileder: Story = {
  name: 'Åpent aksjonspunkt for veileder',
  args: lagTilgangsArgs(
    lagAksjonspunkt(aksjonspunktStatus.OPPRETTET, {
      definisjon: { kode: aksjonspunktCodes.ÅRSKVANTUM_FOSTERBARN, kodeverk: 'AKSJONSPUNKT_DEF' },
      begrunnelse: 'Tidligere vurdering',
    }),
    true,
  ),
  play: async context => {
    await expect(
      within(context.canvasElement).getByText('Sjekk om det finnes rammemelding eller fosterbarn.'),
    ).toBeVisible();
    await kontrollerKunVarsel(context);
  },
};

export const ApentAksjonspunktSomIkkeKanLøses: Story = {
  name: 'Åpent aksjonspunkt som ikke kan løses',
  args: lagTilgangsArgs(lagAksjonspunkt(aksjonspunktStatus.OPPRETTET, { kanLoses: false })),
  play: kontrollerKunVarsel,
};

export const InaktivtÅpentAksjonspunkt: Story = {
  args: lagTilgangsArgs(lagAksjonspunkt(aksjonspunktStatus.OPPRETTET, { erAktivt: false })),
  play: kontrollerKunVarsel,
};

export const LøstAksjonspunkt: Story = {
  args: lagTilgangsArgs(lagAksjonspunkt(aksjonspunktStatus.UTFORT, { begrunnelse: 'Lagret vurdering' })),
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    await expect(canvas.queryByRole('button', { name: /^Bekreft/ })).not.toBeInTheDocument();
    await expect(canvas.getByText('Lagret vurdering')).toBeVisible();
    await userEvent.click(canvas.getByRole('button', { name: 'Rediger vurdering' }));
    await expect(canvas.getByRole('button', { name: 'Bekreft' })).toBeVisible();
    const begrunnelse = canvas.getByRole('textbox', { name: /Begrunnelse/ });
    await userEvent.clear(begrunnelse);
    await userEvent.type(begrunnelse, 'Endret vurdering');
    await userEvent.click(canvas.getByRole('button', { name: 'Avbryt' }));
    await expect(canvas.queryByRole('button', { name: /^Bekreft/ })).not.toBeInTheDocument();
    await expect(canvas.getByText('Lagret vurdering')).toBeVisible();
    await expect(args.submitCallback).not.toHaveBeenCalled();
    await userEvent.click(canvas.getByRole('button', { name: 'Rediger vurdering' }));
    await expect(canvas.getByRole('textbox', { name: /Begrunnelse/ })).toHaveValue('Lagret vurdering');
  },
};

export const LøstAksjonspunktForVeileder: Story = {
  args: lagTilgangsArgs(lagAksjonspunkt(aksjonspunktStatus.UTFORT, { begrunnelse: 'Lagret vurdering' }), true),
  play: async context => {
    await expect(within(context.canvasElement).getByText('Lagret vurdering')).toBeVisible();
    await kontrollerKunVarsel(context);
  },
};

const lagDokumentasjonsAksjonspunkt = (status: string, overrides: Partial<Aksjonspunkt> = {}) =>
  lagAksjonspunkt(status, {
    definisjon: { kode: aksjonspunktCodes.VURDER_ÅRSKVANTUM_DOK, kodeverk: 'AKSJONSPUNKT_DEF' },
    ...overrides,
  });

export const ApenDokumentasjon: Story = {
  name: 'Åpen dokumentasjonsvurdering',
  args: lagTilgangsArgs(lagDokumentasjonsAksjonspunkt(aksjonspunktStatus.OPPRETTET), false, 101),
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByRole('button', { name: 'Bekreft og fortsett' })).toBeVisible();
    await expect(canvas.queryByRole('button', { name: 'Avbryt' })).not.toBeInTheDocument();
    await userEvent.type(canvas.getByRole('textbox', { name: 'Vurdering' }), 'Dokumentasjonen er vurdert');
    await userEvent.click(canvas.getByRole('radio', { name: 'Ja' }));
    await userEvent.click(canvas.getByRole('button', { name: 'Bekreft og fortsett' }));
    await waitFor(() =>
      expect(args.submitCallback).toHaveBeenCalledWith([
        {
          kode: aksjonspunktCodes.VURDER_ÅRSKVANTUM_DOK,
          begrunnelse: 'Dokumentasjonen er vurdert',
          innvilgePeriodene: 'true',
          fortsettBehandling: true,
        },
      ]),
    );
  },
};

export const ApenDokumentasjonMedLagretBegrunnelse: Story = {
  name: 'Åpen dokumentasjonsvurdering med lagret begrunnelse',
  args: lagTilgangsArgs(
    lagDokumentasjonsAksjonspunkt(aksjonspunktStatus.OPPRETTET, { begrunnelse: 'Tidligere vurdering' }),
    false,
    102,
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByRole('textbox', { name: 'Vurdering' })).toHaveValue('Tidligere vurdering');
    await expect(canvas.getByRole('button', { name: 'Bekreft og fortsett' })).toBeVisible();
  },
};

export const ApenDokumentasjonForVeileder: Story = {
  name: 'Åpen dokumentasjonsvurdering for veileder',
  args: lagTilgangsArgs(
    lagDokumentasjonsAksjonspunkt(aksjonspunktStatus.OPPRETTET, { begrunnelse: 'Tidligere vurdering' }),
    true,
    103,
  ),
  play: async context => {
    await expect(
      within(context.canvasElement).getByText('Vurder om søker har rett til å få utbetalt dager.'),
    ).toBeVisible();
    await expect(within(context.canvasElement).queryByText('Behandlet aksjonspunkt:')).not.toBeInTheDocument();
    await kontrollerKunVarsel(context);
  },
};

export const DokumentasjonSomIkkeKanLøses: Story = {
  args: lagTilgangsArgs(lagDokumentasjonsAksjonspunkt(aksjonspunktStatus.OPPRETTET, { kanLoses: false }), false, 104),
  play: kontrollerKunVarsel,
};

export const LøstDokumentasjonsaksjonspunkt: Story = {
  args: lagTilgangsArgs(
    lagDokumentasjonsAksjonspunkt(aksjonspunktStatus.UTFORT, { begrunnelse: 'Lagret vurdering' }),
    false,
    105,
  ),
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    await expect(canvas.queryByRole('button', { name: /^Bekreft/ })).not.toBeInTheDocument();
    await expect(canvas.getByText('Lagret vurdering')).toBeVisible();
    await userEvent.click(canvas.getByRole('link', { name: 'Rediger vurdering' }));
    await expect(canvas.getByRole('button', { name: 'Bekreft og fortsett' })).toBeVisible();
    await userEvent.clear(canvas.getByRole('textbox', { name: 'Vurdering' }));
    await userEvent.type(canvas.getByRole('textbox', { name: 'Vurdering' }), 'Endret vurdering');
    await userEvent.click(canvas.getByRole('button', { name: 'Avbryt' }));
    await expect(canvas.queryByRole('button', { name: /^Bekreft/ })).not.toBeInTheDocument();
    await expect(canvas.getByText('Lagret vurdering')).toBeVisible();
    await expect(args.submitCallback).not.toHaveBeenCalled();
    await userEvent.click(canvas.getByRole('link', { name: 'Rediger vurdering' }));
    await expect(canvas.getByRole('textbox', { name: 'Vurdering' })).toHaveValue('Lagret vurdering');
  },
};

export const LøstDokumentasjonsaksjonspunktForVeileder: Story = {
  args: lagTilgangsArgs(
    lagDokumentasjonsAksjonspunkt(aksjonspunktStatus.UTFORT, { begrunnelse: 'Lagret vurdering' }),
    true,
    106,
  ),
  beforeEach: () => {
    FormState.setState('106-saerlig-smittevern', { åpenForRedigering: true });
    return () => FormState.deleteState('106-saerlig-smittevern');
  },
  play: async context => {
    await expect(within(context.canvasElement).getByText('Lagret vurdering')).toBeVisible();
    await kontrollerKunVarsel(context);
  },
};
