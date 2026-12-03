import { AksjonspunktDefinisjon } from '@k9-sak-web/backend/ungsak/kodeverk/behandling/aksjonspunkt/AksjonspunktDefinisjon.js';
import { AksjonspunktStatus } from '@k9-sak-web/backend/ungsak/kodeverk/behandling/aksjonspunkt/AksjonspunktStatus.js';
import { Avslagsårsak } from '@k9-sak-web/backend/ungsak/kodeverk/vilkår/Avslagsårsak.js';
import { BistandsvilkårIkkeOppfyltÅrsak } from '@k9-sak-web/backend/ungsak/kodeverk/vilkår/BistandsvilkårIkkeOppfyltÅrsak.js';
import { Utfall } from '@k9-sak-web/backend/ungsak/kodeverk/vilkår/Utfall.js';
import { vilkarType } from '@k9-sak-web/backend/ungsak/kodeverk/vilkår/VilkårType.js';
import type { AksjonspunktDto } from '@k9-sak-web/backend/ungsak/kontrakt/aksjonspunkt/AksjonspunktDto.js';
import type { BehandlingDto } from '@k9-sak-web/backend/ungsak/kontrakt/behandling/BehandlingDto.js';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { useQueryClient } from '@tanstack/react-query';
import type { ReactNode } from 'react';
import { expect, userEvent, waitFor, within } from 'storybook/test';
import { FakeAktivitetspengerApi } from '../../../storybook/mocks/FakeAktivitetspengerApi';
import { perioderSomKanAvkortesQueryOptions } from '../../aktivitetspenger-prosess/aktivitetspengerQueryOptions';
import { BehovForBistand } from './BehovForBistand';

const avkortingsperiode = { fom: '2024-01-01', tom: '2024-12-31' };

const avkortingsperioder = {
  resultat: [{ vilkårType: vilkarType.BISTANDSVILKÅR, perioder: [avkortingsperiode] }],
};

class FakeApiMedAvkortingsperiode extends FakeAktivitetspengerApi {
  override async hentPerioderSomKanAvkortes() {
    return avkortingsperioder;
  }
}

// Skjemaet leser avkortingsperioder bare ved første render, så dataene må ligge i cachen før komponenten vises.
const MedForhåndshentetAvkorting = ({
  api,
  behandling,
  children,
}: {
  api: Parameters<typeof perioderSomKanAvkortesQueryOptions>[0];
  behandling: Parameters<typeof perioderSomKanAvkortesQueryOptions>[1];
  children: ReactNode;
}) => {
  const queryClient = useQueryClient();
  const { queryKey } = perioderSomKanAvkortesQueryOptions(api, behandling);
  if (queryClient.getQueryData(queryKey) === undefined) {
    queryClient.setQueryData(queryKey, avkortingsperioder);
  }
  return children;
};

class FakeApiSomHuskerAksjonspunkt extends FakeApiMedAvkortingsperiode {
  sisteBekreftedeAksjonspunkt: unknown;

  override async bekreftAksjonspunkt(...args: unknown[]): Promise<undefined> {
    const [, , bekreftedeAksjonspunkter] = args;
    this.sisteBekreftedeAksjonspunkt = Array.isArray(bekreftedeAksjonspunkter)
      ? bekreftedeAksjonspunkter[0]
      : undefined;
    return undefined;
  }
}

const fakeApiMedAvkortingsperiode = new FakeApiMedAvkortingsperiode();
const apiSomHusker = new FakeApiSomHuskerAksjonspunkt();

const meta = {
  title: 'gui/prosess/aktivitetspenger-inngangsvilkår/BehovForBistand',
  component: BehovForBistand,
  args: {
    api: fakeApiMedAvkortingsperiode,
    behandling: { id: 1, uuid: 'fake-uuid', versjon: 1 } as unknown as BehandlingDto,
    onAksjonspunktBekreftet: async () => {},
    readOnly: false,
    vurderBistandsvilkårAp: undefined,
    lokalkontorForeslårVilkårAp: undefined,
    vurderBistandsvilkårVilkår: {
      vilkarType: vilkarType.BISTANDSVILKÅR,
      perioder: [{ periode: { fom: '2024-01-01', tom: '2024-12-31' }, vilkarStatus: Utfall.IKKE_VURDERT }],
    },
  },
  decorators: [
    (Story, { args }) => (
      <MedForhåndshentetAvkorting api={args.api} behandling={args.behandling}>
        <Story />
      </MedForhåndshentetAvkorting>
    ),
  ],
} satisfies Meta<typeof BehovForBistand>;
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

export const MedÅpentBistandsvilkår: Story = {
  args: {
    vurderBistandsvilkårAp: lagAksjonspunkt(AksjonspunktDefinisjon.VURDER_BISTANDSVILKÅR),
  },
};

export const AapentMedLagretVurdering: Story = {
  args: {
    vurderBistandsvilkårAp: lagAksjonspunkt(AksjonspunktDefinisjon.VURDER_BISTANDSVILKÅR),
    vurderBistandsvilkårVilkår: {
      vilkarType: vilkarType.BISTANDSVILKÅR,
      perioder: [{ periode: avkortingsperiode, vilkarStatus: Utfall.OPPFYLT, begrunnelse: 'Lagret begrunnelse.' }],
    },
  },
  play: async ({ canvasElement, step }) => {
    const canvas = within(canvasElement);

    await step('viser skjema og bekreft direkte med lagret vurdering', async () => {
      await expect(canvas.getByRole('textbox', { name: /Vurder om søker har behov for bistand/ })).toHaveValue(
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
    vurderBistandsvilkårAp: lagAksjonspunkt(AksjonspunktDefinisjon.VURDER_BISTANDSVILKÅR),
    vurderBistandsvilkårVilkår: {
      vilkarType: vilkarType.BISTANDSVILKÅR,
      perioder: [{ periode: avkortingsperiode, vilkarStatus: Utfall.IKKE_VURDERT }],
    },
  },
  play: async ({ canvasElement, step }) => {
    const canvas = within(canvasElement);

    await step('viser advarselen for et åpent aksjonspunkt på vent', async () => {
      await expect(canvas.getByText('Vurder behov for bistand på virkningstidspunktet.')).toBeInTheDocument();
    });

    await step('viser verken vurdering eller skjema', async () => {
      await expect(canvas.getByText('Perioden er ikke vurdert.')).toBeInTheDocument();
      await expect(canvas.queryByRole('radio')).not.toBeInTheDocument();
      await expect(canvas.queryByRole('button', { name: 'Bekreft og fortsett' })).not.toBeInTheDocument();
    });
  },
};

export const MedUtførtBistandsvilkår: Story = {
  args: {
    vurderBistandsvilkårAp: lagAksjonspunkt(AksjonspunktDefinisjon.VURDER_BISTANDSVILKÅR, AksjonspunktStatus.UTFØRT),
    vurderBistandsvilkårVilkår: {
      vilkarType: vilkarType.BISTANDSVILKÅR,
      perioder: [
        {
          periode: { fom: '2024-01-01', tom: '2024-12-31' },
          vilkarStatus: Utfall.OPPFYLT,
          begrunnelse: 'Søker har behov for bistand.',
        },
      ],
    },
  },
};

export const MedÅpentLokalkontorForeslår: Story = {
  args: {
    vurderBistandsvilkårAp: lagAksjonspunkt(AksjonspunktDefinisjon.VURDER_BISTANDSVILKÅR, AksjonspunktStatus.UTFØRT),
    lokalkontorForeslårVilkårAp: lagAksjonspunkt(AksjonspunktDefinisjon.NAV_KONTOR_FORESLÅR_VILKÅR),
  },
};

export const IkkeSaksbehandler: Story = {
  args: {
    vurderBistandsvilkårAp: lagAksjonspunkt(AksjonspunktDefinisjon.VURDER_BISTANDSVILKÅR),
  },
};

export const MedKunVilkårUtenAksjonspunkt: Story = {
  args: {
    vurderBistandsvilkårAp: undefined,
    lokalkontorForeslårVilkårAp: undefined,
    vurderBistandsvilkårVilkår: {
      vilkarType: vilkarType.BISTANDSVILKÅR,
      perioder: [
        {
          periode: { fom: '2024-01-01', tom: '2024-12-31' },
          vilkarStatus: Utfall.OPPFYLT,
          begrunnelse: 'Søker har behov for bistand.',
        },
      ],
    },
  },
  play: async ({ canvasElement, step }) => {
    const canvas = within(canvasElement);

    await step('viser ikke advarsel når aksjonspunkt mangler', async () => {
      await expect(
        canvas.queryByText('Vurder behov for bistand på virkningstidspunktet.', { exact: false }),
      ).not.toBeInTheDocument();
    });

    await step('viser lagret vurdering uten redigerings- eller bekreft-knapp', async () => {
      await expect(canvas.queryByRole('button', { name: 'Bekreft og fortsett' })).not.toBeInTheDocument();
      await expect(canvas.queryByRole('button', { name: 'Rediger vurdering' })).not.toBeInTheDocument();
      await expect(canvas.getByText('Søker har behov for bistand.')).toBeInTheDocument();
    });
  },
};

export const AvbruttAksjonspunkt: Story = {
  args: {
    vurderBistandsvilkårAp: lagAksjonspunkt(AksjonspunktDefinisjon.VURDER_BISTANDSVILKÅR, AksjonspunktStatus.AVBRUTT),
    vurderBistandsvilkårVilkår: {
      vilkarType: vilkarType.BISTANDSVILKÅR,
      perioder: [{ periode: avkortingsperiode, vilkarStatus: Utfall.OPPFYLT, begrunnelse: 'Lagret begrunnelse.' }],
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

export const ReadOnly: Story = {
  args: {
    readOnly: true,
    vurderBistandsvilkårAp: lagAksjonspunkt(AksjonspunktDefinisjon.VURDER_BISTANDSVILKÅR, AksjonspunktStatus.UTFØRT),
    vurderBistandsvilkårVilkår: {
      vilkarType: vilkarType.BISTANDSVILKÅR,
      perioder: [
        {
          periode: { fom: '2024-01-01', tom: '2024-12-31' },
          vilkarStatus: Utfall.OPPFYLT,
          begrunnelse: 'Søker har behov for bistand.',
        },
      ],
    },
  },
  play: async ({ canvasElement, step }) => {
    const canvas = within(canvasElement);

    await step('viser lagret vurdering uten redigerings- eller bekreft-knapp', async () => {
      await expect(canvas.getByText('Søker har behov for bistand.')).toBeInTheDocument();
      await expect(canvas.queryByRole('button', { name: 'Rediger vurdering' })).not.toBeInTheDocument();
      await expect(canvas.queryByRole('button', { name: 'Bekreft og fortsett' })).not.toBeInTheDocument();
    });
  },
};

export const LøstKanRedigeresOgAvbrytes: Story = {
  args: {
    vurderBistandsvilkårAp: lagAksjonspunkt(AksjonspunktDefinisjon.VURDER_BISTANDSVILKÅR, AksjonspunktStatus.UTFØRT),
    vurderBistandsvilkårVilkår: {
      vilkarType: vilkarType.BISTANDSVILKÅR,
      perioder: [{ periode: avkortingsperiode, vilkarStatus: Utfall.OPPFYLT, begrunnelse: 'Lagret begrunnelse.' }],
    },
  },
  play: async ({ canvasElement, step }) => {
    const canvas = within(canvasElement);

    await step('gjenredigerer lagret vurdering og forkaster endringen med Avbryt', async () => {
      await userEvent.click(canvas.getByLabelText('Rediger vurdering'));
      const begrunnelse = canvas.getByRole('textbox', { name: /Vurder om søker har behov for bistand/ });
      await userEvent.clear(begrunnelse);
      await userEvent.type(begrunnelse, 'Endret begrunnelse.');
      await userEvent.click(canvas.getByRole('button', { name: 'Avbryt' }));

      await expect(canvas.getByText('Lagret begrunnelse.')).toBeInTheDocument();
      await userEvent.click(canvas.getByLabelText('Rediger vurdering'));
      await expect(canvas.getByRole('textbox', { name: /Vurder om søker har behov for bistand/ })).toHaveValue(
        'Lagret begrunnelse.',
      );
    });
  },
};

export const BytterFelterBasertPåVurdering: Story = {
  args: {
    vurderBistandsvilkårAp: lagAksjonspunkt(AksjonspunktDefinisjon.VURDER_BISTANDSVILKÅR),
  },
  play: async ({ canvasElement, step }) => {
    const canvas = within(canvasElement);

    await step('viser datofelter når bruker velger oppfylt', async () => {
      await userEvent.click(canvas.getByRole('radio', { name: 'Ja' }));
      await expect(canvas.getByLabelText('Fra')).toBeInTheDocument();
      await expect(canvas.getByLabelText('Til og med')).toBeInTheDocument();
      await expect(canvas.getByRole('checkbox', { name: 'Rediger til og med' })).toBeInTheDocument();
    });

    await step('viser avslagsårsak når bruker velger ikke oppfylt', async () => {
      await userEvent.click(canvas.getByRole('radio', { name: 'Nei' }));
      await expect(canvas.getByText('Avslagsårsak')).toBeInTheDocument();
      await expect(canvas.getByRole('radio', { name: 'Fritekst' })).toBeInTheDocument();
    });

    await step('viser fritekstfelt når fritekst velges', async () => {
      await userEvent.click(canvas.getByRole('radio', { name: 'Fritekst' }));
      await expect(canvas.getByLabelText('Fritekst avslagsbrev')).toBeInTheDocument();
    });
  },
};

export const AlleredeAvkortet: Story = {
  args: {
    vurderBistandsvilkårVilkår: {
      vilkarType: vilkarType.BISTANDSVILKÅR,
      perioder: [
        {
          periode: { fom: '2024-01-01', tom: '2024-06-30' },
          vilkarStatus: Utfall.OPPFYLT,
          begrunnelse: 'Søker har behov for bistand.',
        },
        {
          periode: { fom: '2024-07-01', tom: '2024-12-31' },
          vilkarStatus: Utfall.IKKE_OPPFYLT,
          avslagKode: Avslagsårsak.AVKORTET,
          begrunnelse: 'Perioden er avkortet etter avtale med søker.',
        },
      ],
    },
    vurderBistandsvilkårAp: lagAksjonspunkt(AksjonspunktDefinisjon.VURDER_BISTANDSVILKÅR),
  },
  play: async ({ canvasElement, step }) => {
    const canvas = within(canvasElement);

    await step('slår sammen oppfylt og avkortet periode til én rad', async () => {
      await expect(await canvas.findAllByText('01.01.2024 - 30.06.2024')).not.toHaveLength(0);
    });

    await step('viser skjema direkte med eksisterende vurdering', async () => {
      await expect(canvas.getByRole('button', { name: 'Bekreft og fortsett' })).toBeInTheDocument();
      await expect(await canvas.findByLabelText('Rediger til og med')).toBeChecked();
      await expect(await canvas.findByLabelText('Til og med')).toHaveValue('30.06.2024');
      await expect(await canvas.findByLabelText('Begrunn kortere periode enn 260 dager')).toHaveValue(
        'Perioden er avkortet etter avtale med søker.',
      );
    });
  },
};

export const RedigererMaksdato: Story = {
  args: {
    api: apiSomHusker,
    vurderBistandsvilkårVilkår: {
      vilkarType: vilkarType.BISTANDSVILKÅR,
      perioder: [
        {
          periode: avkortingsperiode,
          vilkarStatus: Utfall.OPPFYLT,
          begrunnelse: 'Søker har behov for bistand.',
        },
      ],
    },
    vurderBistandsvilkårAp: lagAksjonspunkt(AksjonspunktDefinisjon.VURDER_BISTANDSVILKÅR),
  },
  play: async ({ canvasElement, step }) => {
    const canvas = within(canvasElement);
    apiSomHusker.sisteBekreftedeAksjonspunkt = undefined;

    await step('maksdato er låst før avkorting er slått på', async () => {
      await expect(canvas.getByRole('button', { name: 'Bekreft og fortsett' })).toBeInTheDocument();
      await expect(await canvas.findByLabelText('Til og med')).toBeDisabled();
      await expect(canvas.queryByLabelText('Begrunn kortere periode enn 260 dager')).not.toBeInTheDocument();
    });

    await step('sender avkortet periode med årsak AVKORTET', async () => {
      await userEvent.click(await canvas.findByLabelText('Rediger til og med'));

      const maksdato = await canvas.findByLabelText('Til og med');
      await userEvent.clear(maksdato);
      await userEvent.type(maksdato, '01.07.2024');
      await userEvent.type(
        await canvas.findByLabelText('Begrunn kortere periode enn 260 dager'),
        'Søker trenger bistand kortere enn maksperioden.',
      );

      await userEvent.click(canvas.getByRole('button', { name: 'Bekreft og fortsett' }));

      await waitFor(async () => {
        await expect(apiSomHusker.sisteBekreftedeAksjonspunkt).toEqual({
          '@type': AksjonspunktDefinisjon.VURDER_BISTANDSVILKÅR,
          begrunnelse: 'Aksjonspunkt 5141 VURDER_BISTANDSVILKÅR bekreftet',
          vurdertePerioder: [
            {
              avslagsårsak: undefined,
              begrunnelse: 'Søker har behov for bistand.',
              erVilkårOppfylt: true,
              periode: { fom: '2024-01-01', tom: '2024-07-01' },
              fritekstVurderingBrev: undefined,
            },
            {
              avslagsårsak: BistandsvilkårIkkeOppfyltÅrsak.AVKORTET,
              begrunnelse: 'Søker trenger bistand kortere enn maksperioden.',
              erVilkårOppfylt: false,
              periode: { fom: '2024-07-02', tom: '2024-12-31' },
              fritekstVurderingBrev: undefined,
            },
          ],
        });
      });
    });
  },
};

export const MedAapentLokalkontorForeslarUtenAvslag: Story = {
  args: {
    vurderBistandsvilkårAp: lagAksjonspunkt(AksjonspunktDefinisjon.VURDER_BISTANDSVILKÅR, AksjonspunktStatus.UTFØRT),
    lokalkontorForeslårVilkårAp: lagAksjonspunkt(AksjonspunktDefinisjon.NAV_KONTOR_FORESLÅR_VILKÅR),
    vurderBistandsvilkårVilkår: {
      vilkarType: vilkarType.BISTANDSVILKÅR,
      perioder: [{ periode: avkortingsperiode, vilkarStatus: Utfall.OPPFYLT }],
    },
  },
  play: async ({ canvasElement, step }) => {
    const canvas = within(canvasElement);

    await step('viser send til beslutter uten forhåndsvisning når det ikke er avslag', async () => {
      await expect(await canvas.findByRole('button', { name: 'Send til beslutter' })).toBeInTheDocument();
      await expect(canvas.queryByRole('button', { name: 'Forhåndsvis brev' })).not.toBeInTheDocument();
    });
  },
};

export const MedAapentLokalkontorForeslarMedAvslag: Story = {
  args: {
    vurderBistandsvilkårAp: lagAksjonspunkt(AksjonspunktDefinisjon.VURDER_BISTANDSVILKÅR, AksjonspunktStatus.UTFØRT),
    lokalkontorForeslårVilkårAp: lagAksjonspunkt(AksjonspunktDefinisjon.NAV_KONTOR_FORESLÅR_VILKÅR),
    vurderBistandsvilkårVilkår: {
      vilkarType: vilkarType.BISTANDSVILKÅR,
      perioder: [
        {
          periode: avkortingsperiode,
          vilkarStatus: Utfall.IKKE_OPPFYLT,
          avslagKode: Avslagsårsak.AVKORTET,
        },
      ],
    },
  },
  play: async ({ canvasElement, step }) => {
    const canvas = within(canvasElement);

    await step('viser begge knappene når lokalkontoret foreslår avslag', async () => {
      await expect(await canvas.findByRole('button', { name: 'Send til beslutter' })).toBeInTheDocument();
      await expect(await canvas.findByRole('button', { name: 'Forhåndsvis brev' })).toBeInTheDocument();
    });
  },
};
export const LesevisningViserTekst: Story = {
  args: {
    vurderBistandsvilkårVilkår: {
      vilkarType: vilkarType.BISTANDSVILKÅR,
      perioder: [
        { periode: avkortingsperiode, vilkarStatus: Utfall.OPPFYLT, begrunnelse: 'Søker har behov for bistand.' },
      ],
    },
    vurderBistandsvilkårAp: lagAksjonspunkt(AksjonspunktDefinisjon.VURDER_BISTANDSVILKÅR, AksjonspunktStatus.UTFØRT),
  },
  play: async ({ canvasElement, step }) => {
    const canvas = within(canvasElement);

    await step('viser vurderingen som tekst, ikke som skjemafelter', async () => {
      await expect(await canvas.findByText('Søker har behov for bistand.')).toBeInTheDocument();
      await expect(canvas.getByText('Behov for bistand:')).toBeInTheDocument();
      await expect(canvas.getByText('01.01.2024 – 31.12.2024')).toBeInTheDocument();
      await expect(canvas.queryByRole('textbox')).not.toBeInTheDocument();
      await expect(canvas.queryByRole('radio')).not.toBeInTheDocument();
    });
  },
};

export const LesevisningAvslagsårsak: Story = {
  args: {
    vurderBistandsvilkårVilkår: {
      vilkarType: vilkarType.BISTANDSVILKÅR,
      perioder: [
        {
          periode: avkortingsperiode,
          vilkarStatus: Utfall.IKKE_OPPFYLT,
          ikkeOppfyltÅrsak: BistandsvilkårIkkeOppfyltÅrsak.KOMMET_I_ARBEID,
          fritekstVurderingBrev: 'Denne teksten skal ikke vises.',
        },
      ],
    },
    vurderBistandsvilkårAp: lagAksjonspunkt(AksjonspunktDefinisjon.VURDER_BISTANDSVILKÅR, AksjonspunktStatus.UTFØRT),
  },
  play: async ({ canvasElement, step }) => {
    const canvas = within(canvasElement);

    await step('viser den lagrede avslagsårsaken uten fritekstfelt', async () => {
      await expect(
        await canvas.findByText('Søker er i arbeid, og har ikke behov for bistand fra Nav'),
      ).toBeInTheDocument();
      await expect(canvas.queryByText('Fritekst avslagsbrev')).not.toBeInTheDocument();
      await expect(canvas.queryByText('Denne teksten skal ikke vises.')).not.toBeInTheDocument();
    });
  },
};

export const MaksdatoMåVæreKortere: Story = {
  args: {
    vurderBistandsvilkårVilkår: {
      vilkarType: vilkarType.BISTANDSVILKÅR,
      perioder: [
        { periode: avkortingsperiode, vilkarStatus: Utfall.OPPFYLT, begrunnelse: 'Søker har behov for bistand.' },
      ],
    },
    vurderBistandsvilkårAp: lagAksjonspunkt(AksjonspunktDefinisjon.VURDER_BISTANDSVILKÅR, AksjonspunktStatus.UTFØRT),
  },
  play: async ({ canvasElement, step }) => {
    const canvas = within(canvasElement);

    await step('viser valideringsfeil når maksdato ikke faktisk redigeres', async () => {
      await userEvent.click(await canvas.findByRole('button', { name: /Rediger vurdering/ }));
      await userEvent.click(await canvas.findByLabelText('Rediger til og med'));
      await userEvent.click(canvas.getByRole('button', { name: 'Bekreft og fortsett' }));
      await expect(
        canvas.getByText(
          'Velg en tidligere dato, eller fjern avhukingen hvis du vil bruke senest mulig "til og med" dato.',
        ),
      ).toBeInTheDocument();
    });
  },
};

export const ByttTilOppfyltFjernerFritekst: Story = {
  args: {
    api: apiSomHusker,
    vurderBistandsvilkårAp: lagAksjonspunkt(AksjonspunktDefinisjon.VURDER_BISTANDSVILKÅR),
  },
  play: async ({ canvasElement, step }) => {
    const canvas = within(canvasElement);
    apiSomHusker.sisteBekreftedeAksjonspunkt = undefined;

    await step('Fyll inn begrunnelse for vurderingen', async () => {
      await userEvent.type(
        canvas.getByRole('textbox', { name: /Vurder om søker har behov for bistand/ }),
        'Søker har behov for bistand.',
      );
    });

    await step('Velg ikke oppfylt og legg til fritekst i avslagsbrevet', async () => {
      await userEvent.click(canvas.getByRole('radio', { name: 'Nei' }));
      await userEvent.click(canvas.getByRole('radio', { name: 'Fritekst' }));
      await userEvent.type(canvas.getByRole('textbox', { name: 'Fritekst avslagsbrev' }), 'Tidligere fritekst.');
    });

    await step('Bytt til oppfylt og skjul fritekstfeltet', async () => {
      await userEvent.click(canvas.getByRole('radio', { name: 'Ja' }));
      await expect(canvas.queryByRole('textbox', { name: 'Fritekst avslagsbrev' })).not.toBeInTheDocument();
    });

    await step('Bekreft vurderingen uten fritekst i payloaden', async () => {
      await userEvent.click(canvas.getByRole('button', { name: 'Bekreft og fortsett' }));
      await waitFor(async () => {
        await expect(apiSomHusker.sisteBekreftedeAksjonspunkt).toEqual(
          expect.objectContaining({
            vurdertePerioder: [
              expect.objectContaining({
                erVilkårOppfylt: true,
                avslagsårsak: undefined,
                fritekstVurderingBrev: undefined,
              }),
            ],
          }),
        );
      });
    });
  },
};
