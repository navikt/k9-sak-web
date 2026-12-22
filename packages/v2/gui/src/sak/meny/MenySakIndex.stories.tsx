import { ArrowForwardIcon, CircleSlashIcon, HourglassIcon, PlayIcon, PlusIcon, TagIcon } from '@navikt/aksel-icons';
import { Modal } from '@navikt/ds-react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, userEvent, within } from 'storybook/test';
import MenyData from './MenyData';
import MenySakIndex from './MenySakIndex';

const meta = {
  title: 'gui/sak/meny/behandlingsmeny',
  component: MenySakIndex,
} satisfies Meta<typeof MenySakIndex>;

export default meta;

type Story = StoryObj<typeof meta>;

const lagMeny = (erPaVent: boolean) => {
  const modal = (tekst: string) => (lukkModal: () => void) => (
    <Modal open aria-label={tekst} onClose={lukkModal}>
      <Modal.Body>{tekst}</Modal.Body>
    </Modal>
  );
  return [
    new MenyData(erPaVent, 'Fortsett').medIkon(<PlayIcon />).medModal(modal('Fortsett')),
    new MenyData(!erPaVent, 'Sett på vent').medIkon(<HourglassIcon />).medModal(modal('Sett på vent')),
    new MenyData(true, 'Marker').medIkon(<TagIcon />).medModal(modal('Marker')),
    new MenyData(true, 'Utsett søknader').medIkon(<ArrowForwardIcon />).medModal(modal('Utsett søknader')),
    new MenyData(true, 'Henlegg').medIkon(<CircleSlashIcon />).medModal(modal('Henlegg')),
    new MenyData(true, 'Opprett ny behandling')
      .visUnderSkillelinje()
      .medIkon(<PlusIcon />)
      .medModal(modal('Opprett ny behandling')),
  ];
};

export const BehandlingIkkePaVent: Story = {
  args: { data: lagMeny(false) },
  play: async ({ canvasElement }) => {
    await userEvent.click(within(canvasElement).getByRole('button', { name: 'Behandlingsmeny' }));
    const side = within(canvasElement.ownerDocument.body);
    const behandlingsvalg = within(await side.findByRole('group', { name: 'Valg for behandling' }));

    await expect(behandlingsvalg.getByRole('menuitem', { name: 'Sett på vent' })).toBeVisible();
    await expect(behandlingsvalg.queryByRole('menuitem', { name: 'Fortsett' })).not.toBeInTheDocument();
    await expect(behandlingsvalg.queryByRole('menuitem', { name: 'Opprett ny behandling' })).not.toBeInTheDocument();
    await expect(side.getByRole('menuitem', { name: 'Opprett ny behandling' })).toBeVisible();
  },
};

export const BehandlingPaVent: Story = {
  args: { data: lagMeny(true) },
  play: async ({ canvasElement }) => {
    await userEvent.click(within(canvasElement).getByRole('button', { name: 'Behandlingsmeny' }));
    const behandlingsvalg = within(
      await within(canvasElement.ownerDocument.body).findByRole('group', { name: 'Valg for behandling' }),
    );

    await expect(behandlingsvalg.getByRole('menuitem', { name: 'Fortsett' })).toBeVisible();
    await expect(behandlingsvalg.queryByRole('menuitem', { name: 'Sett på vent' })).not.toBeInTheDocument();
  },
};
