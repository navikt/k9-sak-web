import type { StoppUtsettelseDto } from '@k9-sak-web/backend/k9sak/kontrakt/søknad/StoppUtsettelseDto.js';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, fn, userEvent, waitFor, within } from 'storybook/test';
import { SaksbehandlernavnContext } from '../../../shared/SaksbehandlernavnContext/SaksbehandlernavnContext.js';
import { withFakeStoppUtsettelseApi } from '../../../storybook/decorators/withFakeStoppUtsettelseApi.js';
import { backendNavn } from '../../../utils/BackendTilhørighet.js';
import type { StoppUtsettelseBackendApiType } from './api/StoppUtsettelseBackendApiType.js';
import { MenyStoppUtsettelseIndex } from './MenyStoppUtsettelseIndex.js';

const lagFakeApi = (
  hentStoppUtsettelse: () => Promise<StoppUtsettelseDto>,
  lagre: () => Promise<void> = async () => {},
) => {
  const settStoppUtsettelse = fn(lagre);
  const api: StoppUtsettelseBackendApiType = {
    backend: backendNavn.k9sak,
    hentStoppUtsettelse,
    settStoppUtsettelse,
  };
  return { api, settStoppUtsettelse };
};

const meta = {
  title: 'gui/sak/meny/stopp-utsettelse',
  component: MenyStoppUtsettelseIndex,
  args: {
    behandlingUuid: 'behandling-uuid',
    behandlingVersjon: 1,
  },
} satisfies Meta<typeof MenyStoppUtsettelseIndex>;

export default meta;

type Story = StoryObj<typeof meta>;

const bryterNavn = /Utsett søknader/;

const utsettelsePå = lagFakeApi(async () => ({ stoppUtsettelse: false }));

/** Utgangspunktet: utsettelse er slått på, og bryteren står på. Uten play, så modalen vises slik saksbehandler møter den. */
export const Standard: Story = {
  args: {
    lukkModal: fn(),
    onLagret: fn(),
  },
  decorators: [withFakeStoppUtsettelseApi(utsettelsePå.api)],
};

export const UtsettelseErPå: Story = {
  args: {
    lukkModal: fn(),
    onLagret: fn(),
  },
  decorators: [withFakeStoppUtsettelseApi(utsettelsePå.api)],
  play: async ({ canvas, args, step }) => {
    await canvas.findByRole('checkbox', { name: bryterNavn });
    const dialog = within(await canvas.findByRole('dialog', { name: 'Utsettelse av søknader i denne behandlingen' }));
    const bryter = await dialog.findByRole('checkbox', { name: bryterNavn });

    await step('Viser lagret tilstand uten skjema', async () => {
      await expect(
        dialog.getByRole('heading', { name: 'Utsettelse av søknader i denne behandlingen' }),
      ).toBeInTheDocument();
      await expect(bryter).toBeChecked();
      await expect(dialog.queryByLabelText('Begrunnelse')).not.toBeInTheDocument();
      await expect(dialog.queryByRole('button', { name: 'Slå av utsettelse' })).not.toBeInTheDocument();
    });

    await step('Slår av bryteren og ser hva som skjer', async () => {
      await userEvent.click(bryter);
      await expect(dialog.getByText('Hva skjer når du slår av utsettelse?')).toBeInTheDocument();
      await expect(dialog.getByText('Utsettelse slås på igjen i neste behandling.')).toBeInTheDocument();
    });

    await step('Begrunnelse er påkrevd', async () => {
      await userEvent.click(dialog.getByRole('button', { name: 'Slå av utsettelse' }));
      await expect(await dialog.findByText('Feltet må fylles ut')).toBeInTheDocument();
      await expect(utsettelsePå.settStoppUtsettelse).not.toHaveBeenCalled();
    });

    await step('Begrunnelsen blir stående når bryteren settes tilbake og endres igjen', async () => {
      await userEvent.type(dialog.getByLabelText('Begrunnelse'), '  Søknadene skal behandles samlet  ');
      await userEvent.click(bryter);
      await expect(dialog.queryByLabelText('Begrunnelse')).not.toBeInTheDocument();
      await userEvent.click(bryter);
      await expect(dialog.getByLabelText('Begrunnelse')).toHaveValue('  Søknadene skal behandles samlet  ');
    });

    await step('Slår av utsettelse', async () => {
      await userEvent.click(dialog.getByRole('button', { name: 'Slå av utsettelse' }));
      await waitFor(() =>
        expect(utsettelsePå.settStoppUtsettelse).toHaveBeenLastCalledWith({
          behandlingUuid: 'behandling-uuid',
          stoppUtsettelse: true,
          begrunnelse: 'Søknadene skal behandles samlet',
        }),
      );
      await waitFor(() => expect(args.onLagret).toHaveBeenCalled());
      await expect(args.lukkModal).toHaveBeenCalled();
    });
  },
};

const utsettelseStoppet = lagFakeApi(async () => ({
  stoppUtsettelse: true,
  begrunnelse: 'Søker har bedt om at alle søknadene behandles nå',
  saksbehandler: 'Z123456',
}));

export const UtsettelseErStoppet: Story = {
  args: {
    lukkModal: fn(),
    onLagret: fn(),
  },
  decorators: [
    withFakeStoppUtsettelseApi(utsettelseStoppet.api),
    Story => (
      <SaksbehandlernavnContext.Provider value={{ Z123456: 'Hanne Jansen' }}>
        <Story />
      </SaksbehandlernavnContext.Provider>
    ),
  ],
  play: async ({ canvas, args, step }) => {
    await canvas.findByRole('checkbox', { name: bryterNavn });
    const dialog = within(await canvas.findByRole('dialog', { name: 'Utsettelse av søknader i denne behandlingen' }));
    const bryter = await dialog.findByRole('checkbox', { name: bryterNavn });

    await step('Viser hvem som slo av utsettelse, med begrunnelsen', async () => {
      await expect(bryter).not.toBeChecked();
      await expect(dialog.getByText('Hanne Jansen slo av utsettelse av søknader.')).toBeInTheDocument();
      await expect(dialog.getByText('Begrunnelse')).toBeInTheDocument();
      await expect(dialog.getByText('Søker har bedt om at alle søknadene behandles nå')).toBeInTheDocument();
    });

    await step('Slår på utsettelse igjen', async () => {
      await userEvent.click(bryter);
      await expect(
        dialog.getByText(/Søknader som kan utsettes, blir igjen utsatt til en senere behandling\./),
      ).toBeInTheDocument();
      await userEvent.type(dialog.getByLabelText('Begrunnelse'), 'Utsettelse skal gjelde likevel');
      await userEvent.click(dialog.getByRole('button', { name: 'Slå på utsettelse igjen' }));
      await waitFor(() =>
        expect(utsettelseStoppet.settStoppUtsettelse).toHaveBeenLastCalledWith({
          behandlingUuid: 'behandling-uuid',
          stoppUtsettelse: false,
          begrunnelse: 'Utsettelse skal gjelde likevel',
        }),
      );
      await waitFor(() => expect(args.onLagret).toHaveBeenCalled());
    });
  },
};

const hentingFeiler = lagFakeApi(async () => {
  throw new Error('Feil ved henting');
});

export const HentingAvStatusFeiler: Story = {
  args: {
    lukkModal: fn(),
    onLagret: fn(),
  },
  decorators: [withFakeStoppUtsettelseApi(hentingFeiler.api)],
  play: async ({ canvas, args }) => {
    await expect(await canvas.findAllByText('Feil ved henting')).not.toHaveLength(0);
    const dialog = within(await canvas.findByRole('dialog'));
    await expect(await dialog.findAllByText('Feil ved henting')).not.toHaveLength(0);
    await userEvent.click(dialog.getByRole('button', { name: 'Lukk' }));
    await expect(args.lukkModal).toHaveBeenCalled();
  },
};

const lagringFeiler = lagFakeApi(
  async () => ({ stoppUtsettelse: false }),
  async () => {
    throw new Error('Feil ved lagring');
  },
);

export const LagringFeiler: Story = {
  args: {
    lukkModal: fn(),
    onLagret: fn(),
  },
  decorators: [withFakeStoppUtsettelseApi(lagringFeiler.api)],
  play: async ({ canvas, args, step }) => {
    await canvas.findByRole('checkbox', { name: bryterNavn });
    const skjema = within(await canvas.findByRole('dialog', { name: 'Utsettelse av søknader i denne behandlingen' }));

    await step('Lagrer', async () => {
      await userEvent.click(await skjema.findByRole('checkbox', { name: bryterNavn }));
      await userEvent.type(skjema.getByLabelText('Begrunnelse'), 'Søknadene skal behandles samlet');
      await userEvent.click(skjema.getByRole('button', { name: 'Slå av utsettelse' }));
    });

    await step('Viser feilen i en modal over skjemaet', async () => {
      const feilmodal = within(await canvas.findByRole('dialog', { name: 'Utsettelse ble ikke slått av' }));
      await expect(feilmodal.getAllByText('Feil ved lagring')).not.toHaveLength(0);
      await expect(args.onLagret).not.toHaveBeenCalled();
      await expect(args.lukkModal).not.toHaveBeenCalled();
    });

    await step('Viser teknisk info uten å sende inn skjemaet på nytt', async () => {
      const feilmodal = within(canvas.getByRole('dialog', { name: 'Utsettelse ble ikke slått av' }));
      const infoknapp = feilmodal.getByRole('button', { name: 'Vis teknisk info om feil' });
      await userEvent.click(infoknapp);
      await expect(infoknapp).toHaveAttribute('aria-expanded', 'true');
      await expect(lagringFeiler.settStoppUtsettelse).toHaveBeenCalledTimes(1);
      await userEvent.click(infoknapp);
    });

    await step('Lukker feilen, og skjemaet står med begrunnelsen', async () => {
      const feilmodal = within(canvas.getByRole('dialog', { name: 'Utsettelse ble ikke slått av' }));
      await userEvent.click(feilmodal.getByRole('button', { name: 'Lukk' }));
      await waitFor(() =>
        expect(canvas.queryByRole('dialog', { name: 'Utsettelse ble ikke slått av' })).not.toBeInTheDocument(),
      );
      await expect(skjema.getByLabelText('Begrunnelse')).toHaveValue('Søknadene skal behandles samlet');
      await expect(skjema.getByText('Utsettelse ble ikke slått av.')).toBeInTheDocument();
      await expect(args.lukkModal).not.toHaveBeenCalled();
    });

    await step('Åpner feilen på nytt fra skjemaet', async () => {
      await userEvent.click(skjema.getByRole('button', { name: 'Vis feilen' }));
      const feilmodal = within(await canvas.findByRole('dialog', { name: 'Utsettelse ble ikke slått av' }));
      await userEvent.click(feilmodal.getByRole('button', { name: 'Lukk' }));
      await waitFor(() =>
        expect(canvas.queryByRole('dialog', { name: 'Utsettelse ble ikke slått av' })).not.toBeInTheDocument(),
      );
    });

    await step('Prøver å lagre på nytt, og feilen åpnes igjen', async () => {
      await userEvent.click(skjema.getByRole('button', { name: 'Slå av utsettelse' }));
      await waitFor(() => expect(lagringFeiler.settStoppUtsettelse).toHaveBeenCalledTimes(2));
      await expect(await canvas.findByRole('dialog', { name: 'Utsettelse ble ikke slått av' })).toBeInTheDocument();
    });
  },
};
