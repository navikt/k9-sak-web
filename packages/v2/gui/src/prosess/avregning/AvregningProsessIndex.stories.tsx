import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, fn, userEvent, waitFor } from 'storybook/test';
import { TilbakekrevingVidereBehandling } from '@k9-sak-web/backend/combined/kodeverk/økonomi/tilbakekreving/TilbakekrevingVidereBehandling.js';
import type { BehandlingDto } from '@k9-sak-web/backend/combined/kontrakt/behandling/BehandlingDto.js';
import type { DetaljertSimuleringResultatDto } from '@k9-sak-web/backend/combined/kontrakt/simulering/v1/DetaljertSimuleringResultatDto.js';
import { BehandlingProvider } from '@k9-sak-web/gui/context/BehandlingContext.js';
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

export const AksjonspunktHøyEtterbetaling8086 = () => <AvregningProsessIndex {...sjekkHøyEtterbetalingMock} />;

export const VurderFeilutbetalingReadOnly: Story = {
  args: { ...vurderFeilutbetalingMock, isReadOnly: true },

  play: async ({ canvas }) => {
    const bekreftKnapp = canvas.getByRole('button', { name: 'Bekreft og fortsett' });
    await expect(bekreftKnapp).toBeDisabled();
    await userEvent.click(bekreftKnapp);
    await expect(fakeAvregningBackendClient.bekreftAksjonspunktVurderFeilutbetaling).not.toHaveBeenCalled();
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

export const FeilVedLagringAvFeilutbetaling: Story = {
  args: { ...vurderFeilutbetalingMock },
  parameters: { test: { dangerouslyIgnoreUnhandledErrors: true } },
  play: async ({ canvas }) => {
    fakeAvregningBackendClient.bekreftAksjonspunktVurderFeilutbetaling.mockRejectedValueOnce(
      new Error('Lagring feilet'),
    );
    const begrunnelse = canvas.getByRole('textbox', {
      name: 'Forklar hva feilutbetalingen skyldes og valget av videre behandling',
    });
    await userEvent.type(begrunnelse, 'Arbeidsgiver har oppgitt for lav inntekt');
    await userEvent.click(canvas.getByRole('radio', { name: 'Opprett tilbakekreving, ikke send varsel' }));
    const bekreftKnapp = canvas.getByRole('button', { name: 'Bekreft og fortsett' });
    await userEvent.click(bekreftKnapp);
    await waitFor(() =>
      expect(fakeAvregningBackendClient.bekreftAksjonspunktVurderFeilutbetaling).toHaveBeenCalledOnce(),
    );
    await waitFor(() => expect(bekreftKnapp).toBeEnabled());
    await expect(begrunnelse).toHaveValue('Arbeidsgiver har oppgitt for lav inntekt');
    await expect(refetchBehandling).not.toHaveBeenCalled();
    await expect(oppdaterProsessStegOgFaktaPanelIUrl).not.toHaveBeenCalled();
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
export default meta;
