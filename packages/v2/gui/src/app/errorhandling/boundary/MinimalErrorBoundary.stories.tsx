import { Box } from '@navikt/ds-react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, userEvent, within } from 'storybook/test';
import { UserFriendlyError } from '../UserFriendlyError.js';
import { MinimalErrorBoundary } from './MinimalErrorBoundary.js';

const meta = {
  title: 'gui/app/errorhandling/boundary/MinimalErrorBoundary',
  component: MinimalErrorBoundary,
} satisfies Meta<typeof MinimalErrorBoundary>;

export default meta;

type Story = StoryObj<typeof meta>;

const Feiler = ({ error }: { error: Error }) => {
  throw error;
};

const finnModal = async () => within(await within(document.body).findByRole('alertdialog'));

export const IngenFeil: Story = {
  args: {
    title: 'Får ikke hentet data',
    children: <p>Innholdet vises når det ikke oppstår feil.</p>,
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByText('Innholdet vises når det ikke oppstår feil.')).toBeInTheDocument();
    await expect(canvas.queryByText('Får ikke hentet data')).not.toBeInTheDocument();
  },
};

/** Uten props vises tittelen og fikseknappen fra resolveErrorViewProps. */
export const Standard: Story = {
  args: {
    children: <Feiler error={new Error('Klarte ikke hente data')} />,
  },
  play: async ({ canvas }) => {
    await userEvent.click(await canvas.findByRole('button', { name: /Klarte ikke hente data/ }));
    const modal = await finnModal();
    await expect(modal.getByRole('button', { name: 'Last siden på nytt' })).toBeInTheDocument();
  },
};

/** title erstatter tittelen fra resolveErrorViewProps, både i meldingen og i modalen. */
export const MedTittel: Story = {
  args: {
    title: 'Får ikke sjekket om behandlingen er hastesak',
    children: <Feiler error={new Error('k9-sak er utilgjengelig')} />,
  },
  play: async ({ canvas }) => {
    await userEvent.click(await canvas.findByRole('button', { name: /Får ikke sjekket om behandlingen er hastesak/ }));
    const modal = await finnModal();
    await expect(modal.getByText('Får ikke sjekket om behandlingen er hastesak')).toBeInTheDocument();
    await expect(modal.getByText('k9-sak er utilgjengelig')).toBeInTheDocument();
  },
};

/** prependFixInfo vises som første punkt under "Hva kan du gjøre?", før tekstene fra resolveErrorViewProps. */
export const MedPrependFixInfo: Story = {
  args: {
    title: 'Får ikke sjekket om behandlingen er hastesak',
    prependFixInfo: 'Du kan fortsette å behandle saken, men sjekk om den er hastesak før du sender vedtak.',
    children: <Feiler error={new Error('k9-sak er utilgjengelig')} />,
  },
  play: async ({ canvas, args }) => {
    await userEvent.click(await canvas.findByRole('button', { name: /Får ikke sjekket om behandlingen er hastesak/ }));
    const modal = await finnModal();
    const punkter = modal.getAllByRole('listitem');
    await expect(punkter[0]).toHaveTextContent(args.prependFixInfo ?? '');
    await expect(punkter.length).toBeGreaterThan(1);
  },
};

/** UserFriendlyError med action none gir ingen fikseknapp. prependFixInfo kommer før feilens egen fix.info. */
export const UserFriendlyErrorUtenFikseknapp: Story = {
  args: {
    prependFixInfo: 'Du kan fortsette å behandle saken.',
    children: (
      <Feiler
        error={UserFriendlyError.wrap(new Error('indre feil'))
          .withTitle('Mangler tilgang til merknader')
          .withInfo('Du har ikke tilgang til å se merknadene på saken.')
          .withFixInfo('Kontakt din ident-ansvarlig hvis du mener du skal ha tilgang.')
          .withFixAction('none')
          .build()}
      />
    ),
  },
  play: async ({ canvas }) => {
    await userEvent.click(await canvas.findByRole('button', { name: /Mangler tilgang til merknader/ }));
    const modal = await finnModal();
    const punkter = modal.getAllByRole('listitem');
    await expect(punkter.map(punkt => punkt.textContent)).toEqual([
      'Du kan fortsette å behandle saken.',
      'Kontakt din ident-ansvarlig hvis du mener du skal ha tilgang.',
    ]);
    await expect(modal.queryByRole('button', { name: /Prøv/ })).not.toBeInTheDocument();
  },
};

// Feiler helt til play slår det av, slik at feilen er rettet når bruker prøver på nytt.
let skalFeile = true;
const FeilerTilRettet = () => {
  if (skalFeile) {
    throw new UserFriendlyError('Midlertidig feil', null, null, null);
  }
  return <p>Innholdet ble hentet på nytt.</p>;
};

/** UserFriendlyError har reloadIntent som standard fix. Knappen i modalen nullstiller grensen, og innholdet rendres på nytt. */
export const PrøvPåNytt: Story = {
  args: {
    title: 'Får ikke hentet data',
    children: <FeilerTilRettet />,
  },
  beforeEach: () => {
    skalFeile = true;
  },
  play: async ({ canvas }) => {
    await userEvent.click(await canvas.findByRole('button', { name: /Får ikke hentet data/ }));
    const modal = await finnModal();
    skalFeile = false;
    await userEvent.click(modal.getByRole('button', { name: 'Last på nytt' }));
    await expect(await canvas.findByText('Innholdet ble hentet på nytt.')).toBeInTheDocument();
  },
};

/** Når det ikke er plass, kuttes tittelen med ellipse. Hele tittelen vises i modalen. */
export const SmalPlass: Story = {
  args: {
    title: 'Får ikke sjekket om behandlingen er hastesak',
    children: <Feiler error={new Error('k9-sak er utilgjengelig')} />,
  },
  decorators: [
    Story => (
      <Box maxWidth="12rem">
        <Story />
      </Box>
    ),
  ],
};
