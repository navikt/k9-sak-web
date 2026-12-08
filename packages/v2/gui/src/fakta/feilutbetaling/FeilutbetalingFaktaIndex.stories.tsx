import withK9Kodeverkoppslag from '@k9-sak-web/gui/storybook/decorators/withK9Kodeverkoppslag.js';
import withUngKodeverkoppslag from '@k9-sak-web/gui/storybook/decorators/withUngKodeverkoppslag.js';
import type { Decorator, Meta, StoryObj } from '@storybook/react-vite';
import { Suspense } from 'react';
import { expect, fn, userEvent, waitFor, within } from 'storybook/test';
import type { FeilutbetalingFaktaApi } from './api/FeilutbetalingFaktaApi.js';
import { FeilutbetalingFaktaApiContext } from './api/FeilutbetalingFaktaApiContext.js';
import { FeilutbetalingFaktaApiErrorHandler } from './api/FeilutbetalingFaktaApiErrorHandler.js';
import withErrorBoundary from '@k9-sak-web/gui/storybook/decorators/withErrorBoundary.js';
import { makeFakeExtendedApiError } from '@k9-sak-web/gui/storybook/mocks/fakeExtendedApiError.js';
import type {
  FeilutbetalingFaktaViewModel,
  FeilutbetalingÅrsakerPerYtelseViewModel,
} from './api/FeilutbetalingFaktaViewModel.js';
import FeilutbetalingFaktaIndex from './FeilutbetalingFaktaIndex.js';
import { backendNavn } from '@k9-sak-web/gui/utils/BackendTilhørighet.js';

const behandlingFakta: NonNullable<FeilutbetalingFaktaViewModel['behandlingFakta']> = {
  totalPeriodeFom: '2024-01-01',
  totalPeriodeTom: '2024-03-31',
  aktuellFeilUtbetaltBeløp: 15000,
  tidligereVarseltBeløp: 12000,
  begrunnelse: undefined,
  datoForRevurderingsvedtak: '2024-04-15',
  perioder: [
    { fom: '2024-01-01', tom: '2024-01-31', belop: 5000 },
    { fom: '2024-02-01', tom: '2024-02-29', belop: 5000 },
    { fom: '2024-03-01', tom: '2024-03-31', belop: 5000 },
  ],
  tilbakekrevingValg: {
    videreBehandling: 'TILBAKEKR_OPPRETT',
  },
};

const fakta: FeilutbetalingFaktaViewModel = { behandlingFakta };

const faktaMedÅrsaker: FeilutbetalingFaktaViewModel = {
  behandlingFakta: {
    ...behandlingFakta,
    begrunnelse: 'Feil i beregningen førte til for mye utbetalt.',
    perioder: [
      {
        fom: '2024-01-01',
        tom: '2024-01-31',
        belop: 5000,
        feilutbetalingÅrsakDto: {
          hendelseType: 'PSB_ANNET_TYPE',
          hendelseUndertype: 'ANNET_FRITEKST',
        },
      },
      {
        fom: '2024-02-01',
        tom: '2024-02-29',
        belop: 5000,
        feilutbetalingÅrsakDto: {
          hendelseType: 'PSB_ANNET_TYPE',
          hendelseUndertype: 'ANNET_FRITEKST',
        },
      },
    ],
  },
};

const faktaUtenPerioder: FeilutbetalingFaktaViewModel = {
  behandlingFakta: {
    ...behandlingFakta,
    perioder: [],
  },
};

const årsaker: FeilutbetalingÅrsakerPerYtelseViewModel[] = [
  {
    ytelseType: 'PSB',
    hendelseTyper: [
      {
        hendelseType: 'PSB_ANNET_TYPE',
        hendelseUndertyper: ['ANNET_FRITEKST'],
      },
    ],
  },
];

const periodeMedÅrsak = (fom: string, tom: string, hendelseType: string, hendelseUndertype?: string) => ({
  fom,
  tom,
  belop: 5000,
  feilutbetalingÅrsakDto: { hendelseType, hendelseUndertype },
});

const faktaMedUkjenteKoder: FeilutbetalingFaktaViewModel = {
  behandlingFakta: {
    ...behandlingFakta,
    perioder: [periodeMedÅrsak('2024-01-01', '2024-01-31', 'UKJENT_HENDELSE', 'UKJENT_UNDERAARSAK')],
    tilbakekrevingValg: { videreBehandling: 'UKJENT_VIDERE_BEHANDLING' },
  },
};

const årsakerMedUkjenteKoder: FeilutbetalingÅrsakerPerYtelseViewModel[] = [
  {
    ytelseType: 'PSB',
    hendelseTyper: [{ hendelseType: 'UKJENT_HENDELSE', hendelseUndertyper: ['UKJENT_UNDERAARSAK'] }],
  },
];

const faktaMedUtilgjengeligeÅrsaker: FeilutbetalingFaktaViewModel = {
  behandlingFakta: {
    ...faktaMedÅrsaker.behandlingFakta,
    perioder: [
      periodeMedÅrsak('2024-01-01', '2024-01-31', 'MEDLEMSKAP', 'ANNET_FRITEKST'),
      periodeMedÅrsak('2024-02-01', '2024-02-29', 'PSB_ANNET_TYPE', 'GAMMEL_UNDERÅRSAK'),
    ],
  },
};

const faktaMedMedlemskap: FeilutbetalingFaktaViewModel = {
  behandlingFakta: {
    ...faktaMedÅrsaker.behandlingFakta,
    perioder: [periodeMedÅrsak('2024-01-01', '2024-01-31', 'MEDLEMSKAP', 'ANNET_FRITEKST')],
  },
};

const årsakerMedHendelseUtenUndertyper: FeilutbetalingÅrsakerPerYtelseViewModel[] = [
  {
    ytelseType: 'PSB',
    hendelseTyper: [
      { hendelseType: 'MEDLEMSKAP', hendelseUndertyper: ['ANNET_FRITEKST'] },
      { hendelseType: 'PSB_ANNET_TYPE', hendelseUndertyper: [] },
    ],
  },
];

const createFakeApi = (
  faktaData: FeilutbetalingFaktaViewModel,
  årsakerData: FeilutbetalingÅrsakerPerYtelseViewModel[],
  backend: FeilutbetalingFaktaApi['backend'] = backendNavn.k9tilbake,
): FeilutbetalingFaktaApi => ({
  backend,
  hentFeilutbetalingFakta: async () => faktaData,
  hentFeilutbetalingÅrsaker: async () => årsakerData,
});

const withApi =
  (api: FeilutbetalingFaktaApi): Decorator =>
  Story => (
    <FeilutbetalingFaktaApiContext value={api}>
      <Suspense>
        <Story />
      </Suspense>
    </FeilutbetalingFaktaApiContext>
  );

const withFakeApi = (
  faktaData: FeilutbetalingFaktaViewModel,
  årsakerData: FeilutbetalingÅrsakerPerYtelseViewModel[],
): Decorator => withApi(createFakeApi(faktaData, årsakerData));

const bekreftMedNyBegrunnelse = async (canvas: ReturnType<typeof within>) => {
  const begrunnelse = await canvas.findByRole('textbox', { name: 'Forklar årsaken(e) til feilutbetalingen' });
  await userEvent.clear(begrunnelse);
  await userEvent.type(begrunnelse, 'Oppdatert begrunnelse');
  const bekreftKnapp = canvas.getByRole('button', { name: /Bekreft og fortsett/ });
  await userEvent.click(bekreftKnapp);
  return bekreftKnapp;
};

const meta = {
  title: 'gui/fakta/feilutbetaling/FeilutbetalingFaktaIndex',
  component: FeilutbetalingFaktaIndex,
  args: {
    behandlingUuid: 'test-uuid',
    behandlingVersjon: 1,
    fagsakYtelseType: 'PSB',
    readOnly: false,
    hasOpenAksjonspunkter: true,
    submitCallback: fn(),
  },
} satisfies Meta<typeof FeilutbetalingFaktaIndex>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  decorators: [withK9Kodeverkoppslag(), withFakeApi(fakta, årsaker)],
  play: async ({ canvas }) => {
    await expect(await canvas.findByText('15.04.2024')).toBeInTheDocument();
    await expect(await canvas.findByText('Feilutbetaling med tilbakekreving')).toBeInTheDocument();
    await expect(await canvas.findAllByRole('option', { name: 'Annet' })).toHaveLength(3);
  },
};

export const UngTilbake: Story = {
  decorators: [withUngKodeverkoppslag(), withApi(createFakeApi(faktaMedÅrsaker, årsaker, backendNavn.ungtilbake))],
  play: async ({ canvas }) => {
    await expect(await canvas.findByText('Feilutbetaling med tilbakekreving')).toBeInTheDocument();
    await expect(await canvas.findAllByRole('option', { name: 'Annet' })).toHaveLength(2);
    await expect(await canvas.findAllByRole('option', { name: 'Annet - fritekst' })).toHaveLength(2);
  },
};

export const ReadOnly: Story = {
  args: {
    readOnly: true,
    hasOpenAksjonspunkter: false,
  },
  decorators: [withK9Kodeverkoppslag(), withFakeApi(faktaMedÅrsaker, årsaker)],
  play: async ({ canvas }) => {
    await expect(canvas.queryByRole('button', { name: 'Bekreft og fortsett' })).not.toBeInTheDocument();
    await expect(canvas.queryByRole('checkbox', { name: 'Behandle alle perioder samlet' })).not.toBeInTheDocument();
    await expect(await canvas.findAllByRole('option', { name: 'Annet - fritekst' })).toHaveLength(2);
  },
};

export const Bekreft: Story = {
  args: {
    // Lagringen fullføres aldri, slik at vi kan sjekke at knappen er deaktivert mens den pågår
    submitCallback: fn(() => new Promise<void>(() => {})),
  },
  decorators: [withK9Kodeverkoppslag(), withFakeApi(faktaMedÅrsaker, årsaker)],
  play: async ({ canvas, args }) => {
    const bekreftKnapp = await bekreftMedNyBegrunnelse(canvas);
    const årsak = { hendelseType: 'PSB_ANNET_TYPE', hendelseUndertype: 'ANNET_FRITEKST' };
    await waitFor(() =>
      expect(args.submitCallback).toHaveBeenCalledWith([
        {
          kode: '7003',
          begrunnelse: 'Oppdatert begrunnelse',
          feilutbetalingFakta: [
            { fom: '2024-01-01', tom: '2024-01-31', årsak },
            { fom: '2024-02-01', tom: '2024-02-29', årsak },
          ],
        },
      ]),
    );
    await expect(bekreftKnapp).toBeDisabled();
    await userEvent.click(bekreftKnapp);
    await expect(args.submitCallback).toHaveBeenCalledTimes(1);
  },
};

export const BytterTilHendelseUtenUnderårsaker: Story = {
  decorators: [withK9Kodeverkoppslag(), withFakeApi(faktaMedMedlemskap, årsakerMedHendelseUtenUndertyper)],
  play: async ({ canvas, args }) => {
    await userEvent.selectOptions(
      await canvas.findByRole('combobox', { name: 'Hendelse for perioden 01.01.2024 - 31.01.2024' }),
      'PSB_ANNET_TYPE',
    );
    await expect(canvas.queryByRole('combobox', { name: /Underårsak for perioden/ })).not.toBeInTheDocument();
    await bekreftMedNyBegrunnelse(canvas);
    await waitFor(() =>
      expect(args.submitCallback).toHaveBeenCalledWith([
        {
          kode: '7003',
          begrunnelse: 'Oppdatert begrunnelse',
          feilutbetalingFakta: [
            {
              fom: '2024-01-01',
              tom: '2024-01-31',
              årsak: { hendelseType: 'PSB_ANNET_TYPE', hendelseUndertype: undefined },
            },
          ],
        },
      ]),
    );
  },
};

export const UtilgjengeligeÅrsaker: Story = {
  decorators: [withK9Kodeverkoppslag(), withFakeApi(faktaMedUtilgjengeligeÅrsaker, årsaker)],
  play: async ({ canvas, args }) => {
    await bekreftMedNyBegrunnelse(canvas);
    await expect(await canvas.findByText('Valgt hendelse er ikke tilgjengelig for denne ytelsen')).toBeInTheDocument();
    await expect(await canvas.findByText('Valgt underårsak er ikke tilgjengelig for hendelsen')).toBeInTheDocument();
    await expect(args.submitCallback).not.toHaveBeenCalled();
  },
};

export const UkjenteKoder: Story = {
  decorators: [withK9Kodeverkoppslag(), withFakeApi(faktaMedUkjenteKoder, årsakerMedUkjenteKoder)],
  play: async ({ canvas }) => {
    await expect(await canvas.findByRole('option', { name: 'UKJENT_HENDELSE' })).toBeInTheDocument();
    await expect(canvas.getByRole('option', { name: 'UKJENT_UNDERAARSAK' })).toBeInTheDocument();
    await expect(canvas.getByText('UKJENT_VIDERE_BEHANDLING')).toBeInTheDocument();
  },
};

export const UtenPerioder: Story = {
  decorators: [withK9Kodeverkoppslag(), withFakeApi(faktaUtenPerioder, årsaker)],
  play: async ({ canvas }) => {
    await expect(await canvas.findByRole('cell', { name: 'Ingen perioder med feilutbetaling' })).toBeInTheDocument();
  },
};

export const FaktaIkkeFunnet: Story = {
  decorators: [
    withErrorBoundary(),
    withK9Kodeverkoppslag(),
    withApi(
      new FeilutbetalingFaktaApiErrorHandler({
        ...createFakeApi(fakta, årsaker),
        hentFeilutbetalingFakta: () => Promise.reject(makeFakeExtendedApiError({ status: 404 })),
      }),
    ),
  ],
  play: async ({ canvas }) => {
    await expect(
      await canvas.findByText(
        'Fakta om feilutbetaling ble ikke funnet. Kan skyldes feil ved henting av kravgrunnlag fra økonomi.',
      ),
    ).toBeInTheDocument();
  },
};
