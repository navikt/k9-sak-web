import { AksjonspunktDefinisjon } from '@k9-sak-web/backend/ungsak/kodeverk/behandling/aksjonspunkt/AksjonspunktDefinisjon.js';
import { AksjonspunktStatus } from '@k9-sak-web/backend/ungsak/kodeverk/behandling/aksjonspunkt/AksjonspunktStatus.js';
import { Utfall } from '@k9-sak-web/backend/ungsak/kodeverk/vilkår/Utfall.js';
import { vilkarType } from '@k9-sak-web/backend/ungsak/kodeverk/vilkår/VilkårType.js';
import type { AksjonspunktDto } from '@k9-sak-web/backend/ungsak/kontrakt/aksjonspunkt/AksjonspunktDto.js';
import type { BehandlingDto } from '@k9-sak-web/backend/ungsak/kontrakt/behandling/BehandlingDto.js';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, userEvent, within } from 'storybook/test';
import { FakeAktivitetspengerApi } from '../../../storybook/mocks/FakeAktivitetspengerApi';
import { Aktivitet } from './Aktivitet';

class FakeApiMedAvkortingsperiode extends FakeAktivitetspengerApi {
  override async hentPerioderSomKanAvkortes() {
    return {
      resultat: [{ vilkårType: vilkarType.AKTIVITETSVILKÅR, perioder: [{ fom: '2024-01-01', tom: '2024-12-31' }] }],
    };
  }
}

const fakeApiMedAvkortingsperiode = new FakeApiMedAvkortingsperiode();

const meta = {
  title: 'gui/prosess/aktivitetspenger-inngangsvilkår/Aktivitet',
  component: Aktivitet,
  args: {
    api: fakeApiMedAvkortingsperiode,
    behandling: { id: 1, uuid: 'fake-uuid', versjon: 1 } as unknown as BehandlingDto,
    onAksjonspunktBekreftet: async () => {},
    readOnly: false,
    vurderAktivitetsvilkårAp: undefined,
    lokalkontorForeslårVilkårAp: undefined,
    vurderAktivitetsvilkårVilkår: {
      vilkarType: vilkarType.AKTIVITETSVILKÅR,
      perioder: [{ periode: { fom: '2024-01-01', tom: '2024-12-31' }, vilkarStatus: Utfall.IKKE_VURDERT }],
    },
  },
} satisfies Meta<typeof Aktivitet>;
export default meta;

type Story = StoryObj<typeof meta>;

const lagAksjonspunkt = (
  definisjon: AksjonspunktDto['definisjon'],
  status: AksjonspunktDto['status'] = AksjonspunktStatus.OPPRETTET,
): AksjonspunktDto => ({
  definisjon,
  status,
  kanLoses: status === AksjonspunktStatus.OPPRETTET,
  erAktivt: status === AksjonspunktStatus.OPPRETTET,
});

export const MedÅpentAktivitetsvilkår: Story = {
  args: {
    vurderAktivitetsvilkårAp: lagAksjonspunkt(AksjonspunktDefinisjon.VURDER_AKTIVITETSVILKÅR),
  },
};

export const AapentMedLagretVurdering: Story = {
  args: {
    vurderAktivitetsvilkårAp: lagAksjonspunkt(AksjonspunktDefinisjon.VURDER_AKTIVITETSVILKÅR),
    vurderAktivitetsvilkårVilkår: {
      vilkarType: vilkarType.AKTIVITETSVILKÅR,
      perioder: [
        {
          periode: { fom: '2024-01-01', tom: '2024-12-31' },
          vilkarStatus: Utfall.OPPFYLT,
          begrunnelse: 'Lagret begrunnelse.',
        },
      ],
    },
  },
  play: async ({ canvasElement, step }) => {
    const canvas = within(canvasElement);

    await step('viser skjema og bekreft direkte med lagret vurdering', async () => {
      await expect(canvas.getByRole('textbox', { name: /Vurder om søker oppfyller krav til aktivitet/ })).toHaveValue(
        'Lagret begrunnelse.',
      );
      await expect(canvas.getByRole('button', { name: 'Bekreft og fortsett' })).toBeInTheDocument();
      await expect(canvas.queryByRole('button', { name: 'Rediger vurdering' })).not.toBeInTheDocument();
    });
  },
};

export const ApentAksjonspunktPaaVent: Story = {
  args: {
    readOnly: true,
    vurderAktivitetsvilkårAp: lagAksjonspunkt(AksjonspunktDefinisjon.VURDER_AKTIVITETSVILKÅR),
    vurderAktivitetsvilkårVilkår: {
      vilkarType: vilkarType.AKTIVITETSVILKÅR,
      perioder: [{ periode: { fom: '2024-01-01', tom: '2024-12-31' }, vilkarStatus: Utfall.IKKE_VURDERT }],
    },
  },
  play: async ({ canvasElement, step }) => {
    const canvas = within(canvasElement);

    await step('viser advarselen for et åpent aksjonspunkt på vent', async () => {
      await expect(canvas.getByText('Vurder om søker er i aktivitet på virkningstidspunktet.')).toBeInTheDocument();
    });

    await step('viser verken vurdering eller skjema', async () => {
      await expect(canvas.getByText('Perioden er ikke vurdert.')).toBeInTheDocument();
      await expect(canvas.queryByRole('radio')).not.toBeInTheDocument();
      await expect(canvas.queryByRole('button', { name: 'Bekreft og fortsett' })).not.toBeInTheDocument();
    });
  },
};

export const MedUtførtAktivitetsvilkår: Story = {
  args: {
    vurderAktivitetsvilkårAp: lagAksjonspunkt(
      AksjonspunktDefinisjon.VURDER_AKTIVITETSVILKÅR,
      AksjonspunktStatus.UTFØRT,
    ),
    vurderAktivitetsvilkårVilkår: {
      vilkarType: vilkarType.AKTIVITETSVILKÅR,
      perioder: [
        {
          periode: { fom: '2024-01-01', tom: '2024-12-31' },
          vilkarStatus: Utfall.OPPFYLT,
          begrunnelse: 'Søker er i aktivitet.',
        },
      ],
    },
  },
};

export const ReadOnly: Story = {
  args: {
    readOnly: true,
    vurderAktivitetsvilkårAp: lagAksjonspunkt(
      AksjonspunktDefinisjon.VURDER_AKTIVITETSVILKÅR,
      AksjonspunktStatus.UTFØRT,
    ),
    vurderAktivitetsvilkårVilkår: {
      vilkarType: vilkarType.AKTIVITETSVILKÅR,
      perioder: [
        {
          periode: { fom: '2024-01-01', tom: '2024-12-31' },
          vilkarStatus: Utfall.OPPFYLT,
          begrunnelse: 'Søker er i aktivitet.',
        },
      ],
    },
  },
  play: async ({ canvasElement, step }) => {
    const canvas = within(canvasElement);

    await step('viser lagret vurdering uten redigerings- eller bekreft-knapp', async () => {
      await expect(canvas.getByText('Søker er i aktivitet.')).toBeInTheDocument();
      await expect(canvas.queryByRole('button', { name: 'Rediger vurdering' })).not.toBeInTheDocument();
      await expect(canvas.queryByRole('button', { name: 'Bekreft og fortsett' })).not.toBeInTheDocument();
    });
  },
};

export const LøstKanRedigeresOgAvbrytes: Story = {
  args: {
    vurderAktivitetsvilkårAp: lagAksjonspunkt(
      AksjonspunktDefinisjon.VURDER_AKTIVITETSVILKÅR,
      AksjonspunktStatus.UTFØRT,
    ),
    vurderAktivitetsvilkårVilkår: {
      vilkarType: vilkarType.AKTIVITETSVILKÅR,
      perioder: [
        {
          periode: { fom: '2024-01-01', tom: '2024-12-31' },
          vilkarStatus: Utfall.OPPFYLT,
          begrunnelse: 'Lagret begrunnelse.',
        },
      ],
    },
  },
  play: async ({ canvasElement, step }) => {
    const canvas = within(canvasElement);

    await step('gjenredigerer lagret vurdering og forkaster endringen med Avbryt', async () => {
      await userEvent.click(canvas.getByLabelText('Rediger vurdering'));
      const begrunnelse = canvas.getByRole('textbox', {
        name: /Vurder om søker oppfyller krav til aktivitet/,
      });
      await userEvent.clear(begrunnelse);
      await userEvent.type(begrunnelse, 'Endret begrunnelse.');
      await userEvent.click(canvas.getByRole('button', { name: 'Avbryt' }));

      await expect(canvas.getByText('Lagret begrunnelse.')).toBeInTheDocument();
      await userEvent.click(canvas.getByLabelText('Rediger vurdering'));
      await expect(canvas.getByRole('textbox', { name: /Vurder om søker oppfyller krav til aktivitet/ })).toHaveValue(
        'Lagret begrunnelse.',
      );
    });
  },
};

export const MedKunVilkårUtenAksjonspunkt: Story = {
  args: {
    vurderAktivitetsvilkårAp: undefined,
    vurderAktivitetsvilkårVilkår: {
      vilkarType: vilkarType.AKTIVITETSVILKÅR,
      perioder: [
        {
          periode: { fom: '2024-01-01', tom: '2024-12-31' },
          vilkarStatus: Utfall.OPPFYLT,
          begrunnelse: 'Lagret begrunnelse.',
        },
      ],
    },
  },
  play: async ({ canvasElement, step }) => {
    const canvas = within(canvasElement);

    await step('viser lagret vurdering uten redigerings- eller bekreft-knapp', async () => {
      await expect(canvas.getByText('Lagret begrunnelse.')).toBeInTheDocument();
      await expect(canvas.queryByRole('button', { name: 'Rediger vurdering' })).not.toBeInTheDocument();
      await expect(canvas.queryByRole('button', { name: 'Bekreft og fortsett' })).not.toBeInTheDocument();
    });
  },
};

export const AvbruttAksjonspunkt: Story = {
  args: {
    vurderAktivitetsvilkårAp: lagAksjonspunkt(
      AksjonspunktDefinisjon.VURDER_AKTIVITETSVILKÅR,
      AksjonspunktStatus.AVBRUTT,
    ),
    vurderAktivitetsvilkårVilkår: {
      vilkarType: vilkarType.AKTIVITETSVILKÅR,
      perioder: [
        {
          periode: { fom: '2024-01-01', tom: '2024-12-31' },
          vilkarStatus: Utfall.OPPFYLT,
          begrunnelse: 'Lagret begrunnelse.',
        },
      ],
    },
  },
  play: async ({ canvasElement, step }) => {
    const canvas = within(canvasElement);

    await step('viser lagret vurdering uten redigerings- eller bekreft-knapp', async () => {
      await expect(canvas.getByText('Lagret begrunnelse.')).toBeInTheDocument();
      await expect(canvas.queryByRole('button', { name: 'Rediger vurdering' })).not.toBeInTheDocument();
      await expect(canvas.queryByRole('button', { name: 'Bekreft og fortsett' })).not.toBeInTheDocument();
    });
  },
};

export const BytterFelterBasertPåVurdering: Story = {
  args: {
    vurderAktivitetsvilkårAp: lagAksjonspunkt(AksjonspunktDefinisjon.VURDER_AKTIVITETSVILKÅR),
  },
  play: async ({ canvasElement, step }) => {
    const canvas = within(canvasElement);

    await step('viser datofelter når bruker velger Ja', async () => {
      await userEvent.click(canvas.getByRole('radio', { name: 'Ja' }));
      await expect(canvas.getByLabelText('Fra og med')).toBeInTheDocument();
      await expect(canvas.getByLabelText('Til og med')).toBeInTheDocument();
    });

    await step('viser fritekstfelt direkte når bruker velger Nei', async () => {
      await userEvent.click(canvas.getByRole('radio', { name: 'Nei' }));
      await expect(canvas.getByLabelText('Fritekst avslagsbrev')).toBeInTheDocument();
    });
  },
};

export const AvslagMedLokalkontorBeslutter: Story = {
  args: {
    vurderAktivitetsvilkårAp: lagAksjonspunkt(
      AksjonspunktDefinisjon.VURDER_AKTIVITETSVILKÅR,
      AksjonspunktStatus.UTFØRT,
    ),
    lokalkontorBeslutterAp: lagAksjonspunkt(AksjonspunktDefinisjon.NAV_KONTOR_BESLUTTER_VILKÅR),
    vurderAktivitetsvilkårVilkår: {
      vilkarType: vilkarType.AKTIVITETSVILKÅR,
      perioder: [
        {
          periode: { fom: '2024-01-01', tom: '2024-12-31' },
          vilkarStatus: Utfall.IKKE_OPPFYLT,
          vurderesIBehandlingen: true,
        },
      ],
    },
  },
  play: async ({ canvasElement, step }) => {
    const canvas = within(canvasElement);

    await step('viser bare forhåndsvisning når lokalkontoret beslutter', async () => {
      await expect(await canvas.findByRole('button', { name: 'Forhåndsvis brev' })).toBeInTheDocument();
      await expect(canvas.queryByRole('button', { name: 'Send til beslutter' })).not.toBeInTheDocument();
    });
  },
};
