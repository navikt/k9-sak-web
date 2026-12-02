import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import { expect, fn, userEvent } from 'storybook/test';
import { VilkårSplittPanel, type VilkårSplittPanelPeriod } from './VilkårSplittPanel.js';

const perioder: VilkårSplittPanelPeriod[] = [
  { id: '1', status: 'success', label: '01.01.2024 - 31.01.2024' },
  { id: '2', status: 'warning', label: '01.02.2024 - 28.02.2024' },
  { id: '3', status: 'error', label: '01.03.2024 - 31.03.2024' },
];

const meta = {
  title: 'gui/shared/vilkårSplittPanel/VilkårSplittPanel',
  component: VilkårSplittPanel,
  args: {
    periods: perioder,
    selectedItemId: '1',
    onItemSelect: fn(),
    detailHeading: 'Vurdering',
    children: <p>Innhold her</p>,
  },
  render: function Render(args) {
    const [selectedItemId, setSelectedItemId] = useState(args.selectedItemId);
    return (
      <VilkårSplittPanel
        {...args}
        selectedItemId={selectedItemId}
        onItemSelect={id => {
          setSelectedItemId(id);
          args.onItemSelect(id);
        }}
      />
    );
  },
} satisfies Meta<typeof VilkårSplittPanel>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const IngenValgtPeriode: Story = {
  args: {
    selectedItemId: '',
    defaultIsLocked: true,
    lockedContent: <p>Vurdert av saksbehandler</p>,
    afterEditButton: <button type="button">Forhåndsvis brev</button>,
    children: (isLocked: boolean) => <p>{isLocked ? 'Lesevisning' : 'Redigerbart skjema'}</p>,
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByText('Lesevisning')).toBeInTheDocument();
    await expect(canvas.queryByText('Redigerbart skjema')).not.toBeInTheDocument();
    await expect(canvas.queryByRole('button', { name: /Rediger vurdering/ })).not.toBeInTheDocument();
    await expect(canvas.queryByText('Vurdert av saksbehandler')).not.toBeInTheDocument();
    await expect(canvas.queryByRole('button', { name: 'Forhåndsvis brev' })).not.toBeInTheDocument();

    await userEvent.click(canvas.getByText('01.01.2024 - 31.01.2024'));

    await expect(canvas.getByText('Vurdert av saksbehandler')).toBeInTheDocument();
    await expect(canvas.getByRole('button', { name: 'Forhåndsvis brev' })).toBeInTheDocument();
    await expect(canvas.getByRole('button', { name: /Rediger vurdering/ })).toBeInTheDocument();
  },
};

export const UgyldigValgtPeriode: Story = {
  ...IngenValgtPeriode,
  args: { ...IngenValgtPeriode.args, selectedItemId: 'finnes-ikke' },
};

export const MedLovreferanse: Story = {
  args: {
    lovreferanse: '§ 9-10',
    isAktivitetspenger: true,
  },
};

export const Låst: Story = {
  args: {
    defaultIsLocked: true,
    lockedContent: <p>Låst innhold</p>,
    children: (isLocked: boolean) => <p>{isLocked ? 'Vurdering er låst' : 'Redigerbar vurdering'}</p>,
  },
};

export const ReadOnly: Story = {
  args: {
    readOnly: true,
    children: (isLocked: boolean) => <p>{isLocked ? 'Skrivebeskyttet vurdering' : 'Redigerbar vurdering'}</p>,
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByText('Skrivebeskyttet vurdering')).toBeInTheDocument();
    await expect(canvas.queryByRole('button', { name: /Rediger vurdering/i })).not.toBeInTheDocument();
  },
};

export const SuccessPeriodeViserSkjema: Story = {
  args: {
    selectedItemId: '1',
    children: (isLocked: boolean) => <p>{isLocked ? 'Låst tekst' : 'Redigerbar tekst'}</p>,
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByText('Redigerbar tekst')).toBeInTheDocument();
    await expect(canvas.queryByRole('button', { name: /Rediger vurdering/i })).not.toBeInTheDocument();
  },
};

export const KlikkerPeriodeKallerOnItemSelect: Story = {
  play: async ({ canvas, args }) => {
    await userEvent.click(canvas.getByText('01.02.2024 - 28.02.2024'));
    void expect(args.onItemSelect).toHaveBeenCalledWith('2');
  },
};

export const LåsOppVurdering: Story = {
  args: {
    defaultIsLocked: true,
    children: (isLocked: boolean) => <p>{isLocked ? 'Låst tekst' : 'Redigerbar tekst'}</p>,
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByText('Låst tekst')).toBeInTheDocument();

    await userEvent.click(canvas.getByRole('button', { name: /Rediger vurdering/i }));

    await expect(canvas.getByText('Redigerbar tekst')).toBeInTheDocument();
    await expect(canvas.queryByRole('button', { name: /Rediger vurdering/i })).not.toBeInTheDocument();
  },
};

export const PeriodeskifteNullstillerModus: Story = {
  args: {
    defaultIsLocked: true,
    children: (isLocked: boolean) => <p>{isLocked ? 'Låst tekst' : 'Redigerbar tekst'}</p>,
  },
  play: async ({ canvas }) => {
    await userEvent.click(canvas.getByRole('button', { name: /Rediger vurdering/i }));
    await expect(canvas.getByText('Redigerbar tekst')).toBeInTheDocument();

    await userEvent.click(canvas.getByText('01.02.2024 - 28.02.2024'));

    await expect(canvas.getByText('Låst tekst')).toBeInTheDocument();
    await expect(canvas.getByRole('button', { name: /Rediger vurdering/i })).toBeInTheDocument();
  },
};
