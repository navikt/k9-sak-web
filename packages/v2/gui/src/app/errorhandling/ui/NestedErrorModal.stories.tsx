import { Button, Modal, Textarea, VStack } from '@navikt/ds-react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import { expect, userEvent, waitFor, within } from 'storybook/test';
import { makeFakeExtendedApiError } from '../../../storybook/mocks/fakeExtendedApiError.js';
import { NestedErrorModal } from './NestedErrorModal.js';

const lagFeil = (status: 400 | 401 | 500): Error =>
  makeFakeExtendedApiError({
    status,
    method: 'POST',
    body: status === 400 ? { feilmelding: 'Begrunnelse inneholder ugyldige tegn.' } : '',
  });

// Skjema i en modal der lagring alltid feiler, for å vise NestedErrorModal over en åpen Modal.
const SkjemaModal = ({ status }: { status: 400 | 401 | 500 }) => {
  const [begrunnelse, setBegrunnelse] = useState('');
  const [feil, setFeil] = useState<Error | undefined>(undefined);
  return (
    <Modal
      open
      onClose={() => {}}
      aria-label="Skjema"
      width="38.375rem"
      header={{ heading: 'Skjema', size: 'small', closeButton: false }}
    >
      <form
        onSubmit={event => {
          event.preventDefault();
          setFeil(lagFeil(status));
        }}
      >
        <Modal.Body>
          <VStack gap="space-16">
            <Textarea
              label="Begrunnelse"
              size="small"
              value={begrunnelse}
              onChange={event => setBegrunnelse(event.target.value)}
            />
            <NestedErrorModal error={feil} heading="Endringen ble ikke lagret" />
          </VStack>
        </Modal.Body>
        <Modal.Footer>
          <Button size="small" type="submit">
            Lagre
          </Button>
        </Modal.Footer>
      </form>
    </Modal>
  );
};

const meta = {
  title: 'gui/app/errorhandling/ui/NestedErrorModal',
  component: SkjemaModal,
  args: { status: 500 },
  argTypes: { status: { control: 'radio', options: [500, 400, 401] } },
} satisfies Meta<typeof SkjemaModal>;

export default meta;

type Story = StoryObj<typeof meta>;

/** Feilen vises i en modal over skjemaet. Etter lukking kan den åpnes igjen fra skjemaet. */
export const FeilVedLagring: Story = {
  play: async ({ canvas, step }) => {
    const skjema = within(await canvas.findByRole('dialog', { name: 'Skjema' }));
    const feilmodal = () => canvas.queryByRole('dialog', { name: 'Endringen ble ikke lagret' });

    await step('Lagrer, og feilen vises over skjemaet', async () => {
      await userEvent.type(skjema.getByLabelText('Begrunnelse'), 'En begrunnelse');
      await userEvent.click(skjema.getByRole('button', { name: 'Lagre' }));
      await expect(await canvas.findByRole('dialog', { name: 'Endringen ble ikke lagret' })).toBeInTheDocument();
    });

    await step('Teknisk info åpnes uten å sende inn skjemaet', async () => {
      const infoknapp = within(await canvas.findByRole('dialog', { name: 'Endringen ble ikke lagret' })).getByRole(
        'button',
        { name: 'Vis teknisk info om feil' },
      );
      await userEvent.click(infoknapp);
      await expect(infoknapp).toHaveAttribute('aria-expanded', 'true');
      await userEvent.click(infoknapp);
    });

    await step('Lukker feilen, og skjemaet står med indikator', async () => {
      await userEvent.click(
        within(canvas.getByRole('dialog', { name: 'Endringen ble ikke lagret' })).getByRole('button', { name: 'Lukk' }),
      );
      await waitFor(() => expect(feilmodal()).not.toBeInTheDocument());
      await expect(skjema.getByLabelText('Begrunnelse')).toHaveValue('En begrunnelse');
      await expect(skjema.getByText('Endringen ble ikke lagret.')).toBeInTheDocument();
    });

    await step('Åpner feilen igjen fra indikatoren', async () => {
      await userEvent.click(skjema.getByRole('button', { name: 'Vis feilen' }));
      await expect(await canvas.findByRole('dialog', { name: 'Endringen ble ikke lagret' })).toBeInTheDocument();
      await userEvent.click(
        within(canvas.getByRole('dialog', { name: 'Endringen ble ikke lagret' })).getByRole('button', { name: 'Lukk' }),
      );
      await waitFor(() => expect(feilmodal()).not.toBeInTheDocument());
    });

    await step('Ny feil åpner modalen automatisk', async () => {
      await userEvent.click(skjema.getByRole('button', { name: 'Lagre' }));
      await expect(await canvas.findByRole('dialog', { name: 'Endringen ble ikke lagret' })).toBeInTheDocument();
    });
  },
};
