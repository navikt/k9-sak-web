import type { StoppUtsettelseDto } from '@k9-sak-web/backend/k9sak/kontrakt/søknad/StoppUtsettelseDto.js';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, fn, userEvent, waitFor, within } from 'storybook/test';
import { withFakeStoppUtsettelseApi } from '../../../storybook/decorators/withFakeStoppUtsettelseApi.js';
import { backendNavn } from '../../../utils/BackendTilhørighet.js';
import type { StoppUtsettelseBackendApiType } from './api/StoppUtsettelseBackendApiType.js';
import { MenyStoppUtsettelseIndex } from './MenyStoppUtsettelseIndex.js';

const lagFakeApi = (hentStoppUtsettelse: () => Promise<StoppUtsettelseDto>) => {
  const settStoppUtsettelse = fn(async () => {});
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

const utsettelsePå = lagFakeApi(async () => ({ stoppUtsettelse: false }));

export const UtsettelseErPå: Story = {
  args: {
    lukkModal: fn(),
    onLagret: fn(),
  },
  decorators: [withFakeStoppUtsettelseApi(utsettelsePå.api)],
  play: async ({ canvas, args, step }) => {
    const dialog = within(await canvas.findByRole('dialog', { name: 'Stopp utsettelse av søknader' }));

    await step('Viser status og hva som skjer ved stopp', async () => {
      await expect(await dialog.findByRole('heading', { name: 'Stopp utsettelse av søknader' })).toBeInTheDocument();
      await expect(dialog.getByText('slått på')).toBeInTheDocument();
      await expect(dialog.getByRole('heading', { name: 'Hva skjer hvis du går videre?' })).toBeInTheDocument();
      await expect(
        dialog.getByText('Ingen søknader blir utsatt i denne behandlingen. Alle søknadene blir behandlet nå.'),
      ).toBeInTheDocument();
    });

    await step('Begrunnelse er påkrevd', async () => {
      await userEvent.click(dialog.getByRole('button', { name: 'Stopp utsettelse' }));
      await expect(await dialog.findByText('Feltet må fylles ut')).toBeInTheDocument();
      await expect(utsettelsePå.settStoppUtsettelse).not.toHaveBeenCalled();
    });

    await step('Stopper utsettelse med begrunnelse', async () => {
      await userEvent.type(dialog.getByLabelText('Begrunnelse'), '  Søknadene skal behandles samlet  ');
      await expect(dialog.queryByText('Feltet må fylles ut')).not.toBeInTheDocument();
      await userEvent.click(dialog.getByRole('button', { name: 'Stopp utsettelse' }));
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
}));

export const UtsettelseErStoppet: Story = {
  args: {
    lukkModal: fn(),
    onLagret: fn(),
  },
  decorators: [withFakeStoppUtsettelseApi(utsettelseStoppet.api)],
  play: async ({ canvas, args, step }) => {
    const dialog = within(await canvas.findByRole('dialog', { name: 'Slå på utsettelse av søknader igjen' }));

    await step('Viser status, lagret begrunnelse og hva som skjer når utsettelse slås på igjen', async () => {
      await expect(
        await dialog.findByRole('heading', { name: 'Slå på utsettelse av søknader igjen' }),
      ).toBeInTheDocument();
      await expect(dialog.getByText('stoppet')).toBeInTheDocument();
      await expect(dialog.getByText('Søker har bedt om at alle søknadene behandles nå')).toBeInTheDocument();
      await expect(
        dialog.getByText('Søknader som kan utsettes, blir igjen utsatt til en senere behandling.'),
      ).toBeInTheDocument();
    });

    await step('Slår på utsettelse igjen', async () => {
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
    const dialog = within(await canvas.findByRole('dialog'));
    await expect(
      await dialog.findByText('Kunne ikke hente status for utsettelse av søknader. Prøv igjen senere.'),
    ).toBeInTheDocument();
    await userEvent.click(dialog.getByRole('button', { name: 'Lukk' }));
    await expect(args.lukkModal).toHaveBeenCalled();
  },
};
