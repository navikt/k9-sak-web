import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, fn, userEvent, waitFor } from 'storybook/test';
import { AksjonspunktDefinisjon } from '@k9-sak-web/backend/combined/kodeverk/behandling/aksjonspunkt/AksjonspunktDefinisjon.js';
import { TilbakekrevingVidereBehandling } from '@k9-sak-web/backend/combined/kodeverk/økonomi/tilbakekreving/TilbakekrevingVidereBehandling.js';
import type { BehandlingDto } from '@k9-sak-web/backend/combined/kontrakt/behandling/BehandlingDto.js';
import type { DetaljertSimuleringResultatDto } from '@k9-sak-web/backend/combined/kontrakt/simulering/v1/DetaljertSimuleringResultatDto.js';
import { aksjonspunktStatus } from '@k9-sak-web/backend/k9sak/kodeverk/AksjonspunktStatus.js';
import type { AksjonspunktDto } from '@k9-sak-web/backend/k9sak/kontrakt/aksjonspunkt/AksjonspunktDto.js';
import { BehandlingProvider } from '@k9-sak-web/gui/context/BehandlingContext.js';
import { formatCurrencyWithoutKr } from '@k9-sak-web/gui/utils/formatters.js';
import { assertDefined } from '@k9-sak-web/gui/utils/validation/assertDefined.js';
import { FakeBehandlingAvregningBackendApi } from '../../storybook/mocks/FakeBehandlingAvregningBackendApi';
import { AvregningBackendClientContext } from './AvregningBackendClientContext';
import { AvregningFormProvider } from './AvregningContext';
import { sjekkHøyEtterbetalingMock, vurderFeilutbetalingMock } from './AvregningMocks';
import { AvregningProsessIndex } from './AvregningProsessIndex';

const fakeAvregningBackendClient = new FakeBehandlingAvregningBackendApi();
const refetchBehandling = fn(async () => vurderFeilutbetalingMock.behandling);
const settBehandling = fn();
const oppdaterProsessStegOgFaktaPanelIUrl = fn();

const simulering = vurderFeilutbetalingMock.simuleringResultat?.simuleringResultat;
const mottaker = simulering?.perioderPerMottaker?.at(0);
if (!simulering || !mottaker) {
  throw new Error('Testdata må inneholde simulering med minst én mottaker.');
}

const simuleringMedFlereMottakere: DetaljertSimuleringResultatDto = {
  ...simulering,
  perioderPerMottaker: [
    mottaker,
    {
      ...mottaker,
      mottakerType: 'ARBG_ORG',
      mottakerNavn: 'Testbedriften',
      mottakerNummer: '999999999',
    },
  ],
};

const lagUtførtAvregningAksjonspunkt = (
  definisjon:
    typeof AksjonspunktDefinisjon.VURDER_FEILUTBETALING | typeof AksjonspunktDefinisjon.SJEKK_HØY_ETTERBETALING,
  begrunnelse: string,
): AksjonspunktDto => ({
  aksjonspunktType: 'MANU',
  begrunnelse,
  definisjon,
  erAktivt: true,
  kanLoses: true,
  status: aksjonspunktStatus.UTFØRT,
  toTrinnsBehandling: false,
});

const vurderFeilutbetalingUtførtMock = {
  ...vurderFeilutbetalingMock,
  aksjonspunkter: [
    lagUtførtAvregningAksjonspunkt(
      AksjonspunktDefinisjon.VURDER_FEILUTBETALING,
      'Arbeidsgiver har oppgitt for lav inntekt.',
    ),
  ],
  tilbakekrevingvalg: {
    erTilbakekrevingVilkårOppfylt: true,
    videreBehandling: TilbakekrevingVidereBehandling.OPPRETT_TILBAKEKREVING,
    varseltekst: 'Varsel om tilbakekreving sendes.',
  },
};

const sjekkHøyEtterbetalingUtførtMock = {
  ...sjekkHøyEtterbetalingMock,
  aksjonspunkter: [
    lagUtførtAvregningAksjonspunkt(AksjonspunktDefinisjon.SJEKK_HØY_ETTERBETALING, 'Kontrollert høy etterbetaling.'),
  ],
};

const simuleringRespons = vurderFeilutbetalingMock.simuleringResultat;
if (!simuleringRespons) {
  throw new Error('Testdata må inneholde simulering.');
}

const resultatMedInntrekk = {
  ...simuleringRespons.simuleringResultat,
  sumEtterbetaling: 1000,
  sumFeilutbetaling: 0,
  sumInntrekk: -2000,
};
const resultatUtenInntrekk = {
  ...simuleringRespons.simuleringResultat,
  sumEtterbetaling: 3000,
  sumFeilutbetaling: -2000,
  sumInntrekk: 0,
};

const meta = {
  title: 'gui/prosess/avregning/prosess-avregning',
  beforeEach: () => {
    fakeAvregningBackendClient.bekreftAksjonspunktVurderFeilutbetaling.mockClear();
    fakeAvregningBackendClient.bekreftAksjonspunktSjekkHøyEtterbetaling.mockClear();
    refetchBehandling.mockReset();
    settBehandling.mockClear();
    oppdaterProsessStegOgFaktaPanelIUrl.mockClear();
  },
  decorators: [
    Story => (
      <BehandlingProvider
        refetchBehandling={refetchBehandling}
        settBehandling={settBehandling}
        oppdaterProsessStegOgFaktaPanelIUrl={oppdaterProsessStegOgFaktaPanelIUrl}
      >
        <AvregningBackendClientContext value={fakeAvregningBackendClient}>
          <AvregningFormProvider behandlingId={1}>
            <Story />
          </AvregningFormProvider>
        </AvregningBackendClientContext>
      </BehandlingProvider>
    ),
  ],
  component: AvregningProsessIndex,
} satisfies Meta<typeof AvregningProsessIndex>;

type Story = StoryObj<typeof meta>;
export const AksjonspunktVurderFeilutbetaling8084 = () => <AvregningProsessIndex {...vurderFeilutbetalingMock} />;

export const FyllAksjonspunktVurderFeilutbetaling8084: Story = {
  args: { ...vurderFeilutbetalingMock },

  play: async ({ canvas, args }) => {
    await expect(canvas.getByRole('radio', { name: 'Opprett tilbakekreving, ikke send varsel' })).toBeInTheDocument();
    await expect(canvas.getByRole('radio', { name: 'Avvent samordning, ingen tilbakekreving' })).toBeInTheDocument();
    const begrunnelse = canvas.getByRole('textbox', {
      name: 'Forklar hva feilutbetalingen skyldes og valget av videre behandling',
    });
    await userEvent.click(begrunnelse);
    await userEvent.type(begrunnelse, 'Arbeidsgiver har oppgitt for lav inntekt i inntektsmelding');
    await userEvent.click(canvas.getByText('Opprett tilbakekreving, send varsel'));
    const fritekst = canvas.getByRole('textbox', { name: 'Fritekst i varselet' });
    await userEvent.click(fritekst);
    await userEvent.type(fritekst, 'vi skal ha tilbake penga våre!!{enter}{enter}hilsen nav');

    const oppdatering = Promise.withResolvers<BehandlingDto>();
    refetchBehandling.mockReturnValueOnce(oppdatering.promise);
    const bekreftKnapp = canvas.getByRole('button', { name: 'Bekreft og fortsett' });
    await userEvent.click(bekreftKnapp);
    await waitFor(() => expect(refetchBehandling).toHaveBeenCalledOnce());
    await expect(bekreftKnapp).toBeDisabled();
    await expect(oppdaterProsessStegOgFaktaPanelIUrl).not.toHaveBeenCalled();

    const oppdatertBehandling = { ...args.behandling, versjon: assertDefined(args.behandling.versjon) + 1 };
    oppdatering.resolve(oppdatertBehandling);
    await waitFor(() => expect(oppdaterProsessStegOgFaktaPanelIUrl).toHaveBeenCalledWith('default', 'default'));
    await expect(settBehandling).toHaveBeenCalledWith(oppdatertBehandling);
    await expect(fakeAvregningBackendClient.bekreftAksjonspunktVurderFeilutbetaling).toHaveBeenCalledWith(
      args.behandling.id,
      args.behandling.versjon,
      'Arbeidsgiver har oppgitt for lav inntekt i inntektsmelding',
      TilbakekrevingVidereBehandling.OPPRETT_TILBAKEKREVING,
      'vi skal ha tilbake penga våre!!\n\nhilsen nav',
    );
  },
};

export const VarseltekstSendesIkkeNårVarselErAv: Story = {
  args: { ...vurderFeilutbetalingMock },

  play: async ({ canvas, args }) => {
    const begrunnelse = canvas.getByRole('textbox', {
      name: 'Forklar hva feilutbetalingen skyldes og valget av videre behandling',
    });
    await userEvent.type(begrunnelse, 'Arbeidsgiver har oppgitt for lav inntekt');
    await userEvent.click(canvas.getByRole('radio', { name: 'Opprett tilbakekreving, send varsel' }));
    await userEvent.type(canvas.getByRole('textbox', { name: 'Fritekst i varselet' }), 'Varselutkast som beholdes');

    await userEvent.click(canvas.getByRole('radio', { name: 'Opprett tilbakekreving, ikke send varsel' }));
    await expect(canvas.queryByRole('textbox', { name: 'Fritekst i varselet' })).not.toBeInTheDocument();

    await userEvent.click(canvas.getByRole('radio', { name: 'Opprett tilbakekreving, send varsel' }));
    await expect(canvas.getByRole('textbox', { name: 'Fritekst i varselet' })).toHaveValue('Varselutkast som beholdes');
    await userEvent.click(canvas.getByRole('radio', { name: 'Opprett tilbakekreving, ikke send varsel' }));
    await userEvent.click(canvas.getByRole('button', { name: 'Bekreft og fortsett' }));

    await waitFor(() =>
      expect(fakeAvregningBackendClient.bekreftAksjonspunktVurderFeilutbetaling).toHaveBeenCalledWith(
        args.behandling.id,
        args.behandling.versjon,
        'Arbeidsgiver har oppgitt for lav inntekt',
        TilbakekrevingVidereBehandling.OPPRETT_TILBAKEKREVING,
        undefined,
      ),
    );
  },
};

export const AksjonspunktHøyEtterbetaling8086 = () => <AvregningProsessIndex {...sjekkHøyEtterbetalingMock} />;

export const VurderFeilutbetalingReadOnly: Story = {
  args: { ...vurderFeilutbetalingMock, isReadOnly: true },

  play: async ({ canvas }) => {
    await expect(canvas.getByText('Vurder videre behandling av tilbakekreving')).toBeInTheDocument();
    await expect(canvas.queryByRole('textbox')).not.toBeInTheDocument();
    await expect(canvas.queryByRole('button', { name: 'Bekreft og fortsett' })).not.toBeInTheDocument();
    await expect(fakeAvregningBackendClient.bekreftAksjonspunktVurderFeilutbetaling).not.toHaveBeenCalled();
  },
};

export const UtførtVurderFeilutbetaling5084: Story = {
  args: { ...vurderFeilutbetalingUtførtMock },
  play: async ({ canvas }) => {
    await expect(canvas.getByText('Arbeidsgiver har oppgitt for lav inntekt.')).toBeInTheDocument();
    await expect(canvas.getByText('Opprett tilbakekreving, send varsel')).toBeInTheDocument();
    await expect(canvas.getByText('Varsel om tilbakekreving sendes.')).toBeInTheDocument();
    await expect(canvas.queryByRole('button', { name: 'Bekreft og fortsett' })).not.toBeInTheDocument();
    await userEvent.click(canvas.getByRole('button', { name: 'Rediger vurdering' }));
    await expect(
      canvas.getByRole('textbox', {
        name: 'Forklar hva feilutbetalingen skyldes og valget av videre behandling',
      }),
    ).toHaveValue('Arbeidsgiver har oppgitt for lav inntekt.');
    await expect(canvas.getByRole('textbox', { name: 'Fritekst i varselet' })).toHaveValue(
      'Varsel om tilbakekreving sendes.',
    );
    await expect(canvas.getByRole('button', { name: 'Bekreft og fortsett' })).toBeInTheDocument();
  },
};

export const UtførtVurderFeilutbetaling5084ReadOnly: Story = {
  args: { ...vurderFeilutbetalingUtførtMock, isReadOnly: true },
  play: async ({ canvas }) => {
    await expect(canvas.getByText('Arbeidsgiver har oppgitt for lav inntekt.')).toBeInTheDocument();
    await expect(canvas.getByText('Varsel om tilbakekreving sendes.')).toBeInTheDocument();
    await expect(canvas.queryByRole('button', { name: 'Rediger vurdering' })).not.toBeInTheDocument();
    await expect(canvas.queryByRole('button', { name: 'Bekreft og fortsett' })).not.toBeInTheDocument();
  },
};

export const FyllAksjonspunktHøyEtterbetaling8086: Story = {
  args: { ...sjekkHøyEtterbetalingMock },

  play: async ({ canvas, args }) => {
    const begrunnelse = canvas.getByRole('textbox', {
      name: 'Begrunn hvorfor du går videre med denne behandlingen.',
    });
    await userEvent.click(begrunnelse);
    await userEvent.type(begrunnelse, 'Nye inntektsopplysninger tilsier at søker har krav på etterbetalingen');

    await userEvent.click(canvas.getByRole('button', { name: 'Bekreft og fortsett' }));
    await waitFor(() => expect(oppdaterProsessStegOgFaktaPanelIUrl).toHaveBeenCalledWith('default', 'default'));
    await expect(fakeAvregningBackendClient.bekreftAksjonspunktSjekkHøyEtterbetaling).toHaveBeenCalledWith(
      args.behandling.id,
      args.behandling.versjon,
      'Nye inntektsopplysninger tilsier at søker har krav på etterbetalingen',
    );
  },
};

export const AksjonspunktHøyEtterbetaling8086ReadOnly: Story = {
  args: { ...sjekkHøyEtterbetalingMock, isReadOnly: true },
  play: async ({ canvas }) => {
    await expect(
      canvas.getByText(/Endrede opplysninger vil føre til en høy etterbetaling til bruker/),
    ).toBeInTheDocument();
    await expect(canvas.queryByRole('textbox')).not.toBeInTheDocument();
    await expect(canvas.queryByRole('button', { name: 'Bekreft og fortsett' })).not.toBeInTheDocument();
  },
};

export const UtførtHøyEtterbetaling8086: Story = {
  args: { ...sjekkHøyEtterbetalingUtførtMock },
  play: async ({ canvas }) => {
    const begrunnelse = canvas.getByRole('textbox', {
      name: 'Begrunn hvorfor du går videre med denne behandlingen.',
    });
    await expect(begrunnelse).toHaveValue('Kontrollert høy etterbetaling.');
    await expect(canvas.queryByRole('button', { name: 'Bekreft og fortsett' })).not.toBeInTheDocument();
    await userEvent.click(canvas.getByRole('button', { name: 'Rediger vurdering' }));
    await expect(begrunnelse).toHaveValue('Kontrollert høy etterbetaling.');
    await expect(canvas.getByRole('button', { name: 'Bekreft og fortsett' })).toBeInTheDocument();
  },
};

export const UtførtHøyEtterbetaling8086ReadOnly: Story = {
  args: { ...sjekkHøyEtterbetalingUtførtMock, isReadOnly: true },
  play: async ({ canvas }) => {
    const begrunnelse = canvas.getByRole('textbox', {
      name: 'Begrunn hvorfor du går videre med denne behandlingen.',
    });
    await expect(begrunnelse).toHaveValue('Kontrollert høy etterbetaling.');
    await expect(canvas.queryByRole('button', { name: 'Rediger vurdering' })).not.toBeInTheDocument();
    await expect(canvas.queryByRole('button', { name: 'Bekreft og fortsett' })).not.toBeInTheDocument();
  },
};

export const FeilVedLagringAvFeilutbetaling: Story = {
  args: { ...vurderFeilutbetalingMock },
  play: async ({ canvas }) => {
    const lagringsfeil = new Error('Lagring feilet');
    fakeAvregningBackendClient.bekreftAksjonspunktVurderFeilutbetaling.mockRejectedValueOnce(lagringsfeil);
    const begrunnelse = canvas.getByRole('textbox', {
      name: 'Forklar hva feilutbetalingen skyldes og valget av videre behandling',
    });
    await userEvent.type(begrunnelse, 'Arbeidsgiver har oppgitt for lav inntekt');
    await userEvent.click(canvas.getByRole('radio', { name: 'Opprett tilbakekreving, ikke send varsel' }));
    const bekreftKnapp = canvas.getByRole('button', { name: 'Bekreft og fortsett' });
    const avvisninger: unknown[] = [];
    const fangAvvisning = (event: PromiseRejectionEvent) => {
      if (event.reason === lagringsfeil) {
        event.preventDefault();
        avvisninger.push(event.reason);
      }
    };
    window.addEventListener('unhandledrejection', fangAvvisning);
    try {
      await userEvent.click(bekreftKnapp);
      await waitFor(() =>
        expect(fakeAvregningBackendClient.bekreftAksjonspunktVurderFeilutbetaling).toHaveBeenCalledOnce(),
      );
      await waitFor(() => expect(avvisninger).toEqual([lagringsfeil, lagringsfeil]));
      await waitFor(() => expect(bekreftKnapp).toBeEnabled());
      await expect(begrunnelse).toHaveValue('Arbeidsgiver har oppgitt for lav inntekt');
      await expect(refetchBehandling).not.toHaveBeenCalled();
      await expect(oppdaterProsessStegOgFaktaPanelIUrl).not.toHaveBeenCalled();
    } finally {
      window.removeEventListener('unhandledrejection', fangAvvisning);
    }
  },
};

export const SimuleringMedFlereMottakere: Story = {
  args: {
    ...vurderFeilutbetalingMock,
    aksjonspunkter: [],
    simuleringResultat: {
      simuleringResultat: simuleringMedFlereMottakere,
      simuleringResultatUtenInntrekk: simuleringMedFlereMottakere,
      slåttAvInntrekk: false,
    },
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByText('Etterbetaling:')).toBeInTheDocument();
    await expect(canvas.getByText('Feilutbetaling:')).toBeInTheDocument();
    await expect(canvas.getByText('Inntrekk:')).toBeInTheDocument();
    await expect(canvas.getAllByRole('table')).toHaveLength(2);
    await expect(canvas.getByText('Testbedriften (999999999)')).toBeInTheDocument();
    await expect(canvas.queryByText('Pleiepenger nærstående nytt beløp')).not.toBeInTheDocument();

    const knapp = canvas.getAllByRole('button', { name: 'Vis flere detaljer Lukket' }).at(0);
    if (!knapp) {
      throw new Error('Forventet knapp for å vise detaljer.');
    }
    await userEvent.click(knapp);
    await expect(canvas.getByText('Pleiepenger nærstående nytt beløp')).toBeInTheDocument();
    await userEvent.click(canvas.getByRole('button', { name: 'Vis færre detaljer Ekspandert' }));
    await expect(canvas.queryByText('Pleiepenger nærstående nytt beløp')).not.toBeInTheDocument();
  },
};

export const SimuleringMedAktivtInntrekk: Story = {
  args: {
    ...vurderFeilutbetalingMock,
    aksjonspunkter: [],
    simuleringResultat: {
      simuleringResultat: { ...simulering, sumFeilutbetaling: 1234 },
      simuleringResultatUtenInntrekk: { ...simulering, sumFeilutbetaling: 5678 },
      slåttAvInntrekk: false,
    },
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByText(assertDefined(formatCurrencyWithoutKr(1234)))).toBeInTheDocument();
    await expect(canvas.queryByText(assertDefined(formatCurrencyWithoutKr(5678)))).not.toBeInTheDocument();
  },
};

export const IngenPerioderMedAvvik: Story = {
  args: {
    ...vurderFeilutbetalingMock,
    aksjonspunkter: [],
    simuleringResultat: {
      simuleringResultat: { ...simulering, ingenPerioderMedAvvik: true, perioderPerMottaker: [] },
      simuleringResultatUtenInntrekk: { ...simulering, ingenPerioderMedAvvik: true, perioderPerMottaker: [] },
      slåttAvInntrekk: false,
    },
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByText('Ingen periode med avvik')).toBeInTheDocument();
    await expect(canvas.queryByRole('table')).not.toBeInTheDocument();
  },
};

export const IngenSimulering: Story = {
  args: { ...vurderFeilutbetalingMock, aksjonspunkter: [], simuleringResultat: null },
  play: async ({ canvas }) => {
    await expect(canvas.getByText('Ingen informasjon om simulering mottatt fra økonomiløsningen.')).toBeInTheDocument();
    await expect(canvas.queryByRole('table')).not.toBeInTheDocument();
  },
};

export const ApenTilbakekrevingsbehandling: Story = {
  args: {
    ...vurderFeilutbetalingMock,
    tilbakekrevingvalg: {
      erTilbakekrevingVilkårOppfylt: true,
      videreBehandling: TilbakekrevingVidereBehandling.TILBAKEKR_OPPDATER,
    },
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByText(/Det foreligger en åpen tilbakekrevingsbehandling/)).toBeInTheDocument();
  },
};

export const SimuleringMedInntrekk: Story = {
  args: {
    ...vurderFeilutbetalingMock,
    aksjonspunkter: [],
    simuleringResultat: {
      simuleringResultat: resultatMedInntrekk,
      simuleringResultatUtenInntrekk: resultatUtenInntrekk,
      slåttAvInntrekk: false,
    },
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByText('1 000')).toBeInTheDocument();
    await expect(canvas.getByText('Inntrekk:')).toHaveTextContent('Inntrekk:−2 000');
    await expect(canvas.queryByText('3 000')).not.toBeInTheDocument();
  },
};

export const SimuleringMedAvslåttInntrekk: Story = {
  args: {
    ...vurderFeilutbetalingMock,
    aksjonspunkter: [],
    simuleringResultat: {
      ...simuleringRespons,
      simuleringResultat: resultatUtenInntrekk,
      slåttAvInntrekk: true,
    },
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByText('3 000')).toBeInTheDocument();
    await expect(canvas.getByText('−2 000')).toBeInTheDocument();
    await expect(canvas.getByText('Inntrekk:')).toHaveTextContent('Inntrekk:0');
    await expect(canvas.queryByText('1 000')).not.toBeInTheDocument();
  },
};
export const SimuleringMedAvslåttInntrekkOgBeggeResultater: Story = {
  args: {
    ...vurderFeilutbetalingMock,
    aksjonspunkter: [],
    simuleringResultat: {
      simuleringResultat: resultatMedInntrekk,
      simuleringResultatUtenInntrekk: resultatUtenInntrekk,
      slåttAvInntrekk: true,
    },
  },
  play: SimuleringMedAvslåttInntrekk.play,
};
export default meta;
