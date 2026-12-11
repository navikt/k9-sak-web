import { AksjonspunktDefinisjon } from '@k9-sak-web/backend/ungsak/kodeverk/behandling/aksjonspunkt/AksjonspunktDefinisjon.js';
import { AksjonspunktStatus } from '@k9-sak-web/backend/ungsak/kodeverk/behandling/aksjonspunkt/AksjonspunktStatus.js';
import { VurderÅrsak } from '@k9-sak-web/backend/ungsak/kodeverk/behandling/aksjonspunkt/VurderÅrsak.js';
import { BostedsvilkårIkkeOppfyltÅrsak } from '@k9-sak-web/backend/ungsak/kodeverk/vilkår/BostedsvilkårIkkeOppfyltÅrsak.js';
import type { BehandlingOperasjonerDto } from '@k9-sak-web/backend/ungsak/kontrakt/behandling/BehandlingOperasjonerDto.js';
import type { InnloggetAnsattUngV2Dto } from '@k9-sak-web/backend/ungsak/kontrakt/nav-ansatt/InnloggetAnsattUngV2Dto.js';
import type { TotrinnskontrollSkjermlenkeContextDto } from '@k9-sak-web/backend/ungsak/kontrakt/vedtak/TotrinnskontrollSkjermlenkeContextDto.js';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, fn, spyOn, userEvent } from 'storybook/test';
import { FakeAktivitetspengerApi } from '../../storybook/mocks/FakeAktivitetspengerApi.js';
import { AktivitetspengerOpphør } from './AktivitetspengerOpphør.js';
import {
  fakeArgsBase,
  fakeBehandling,
  fakeBostedVilkårMedHistoriskePerioder,
  fakeInnloggetBruker,
  lagAksjonspunkt,
  lagFakeBostedVilkårsavklaringVurderinger,
} from './AktivitetspengerOpphør.storyUtils.js';

const meta = {
  title: 'gui/prosess/aktivitetspenger-opphør/AktivitetspengerOpphør/Totrinnskontroll',
  component: AktivitetspengerOpphør,
} satisfies Meta<typeof AktivitetspengerOpphør>;
export default meta;

type Story = StoryObj<typeof meta>;

const fakeBehandlingMedId = { ...fakeBehandling, id: 123 };

const apiMedForhåndsvisningsspion = Object.assign(new FakeAktivitetspengerApi(), {
  forhåndsvisVedtaksbrev: fn(async () => new Blob()),
  hentVilkårsavklaringVurderinger: async () =>
    lagFakeBostedVilkårsavklaringVurderinger(BostedsvilkårIkkeOppfyltÅrsak.IKKE_BOSATTADRESSE_I_TRONDHEIM),
});

const mockWindowOpen = () => {
  const windowOpenSpy = spyOn(window, 'open').mockReturnValue(window);
  return () => windowOpenSpy.mockRestore();
};

const fakeInnloggetBrukerSomKanBeslutte = {
  aktivitetspengerDel1SaksbehandlerTilgang: {
    kanSaksbehandle: false,
    kanBeslutte: true,
  },
} satisfies InnloggetAnsattUngV2Dto;

const fakeLovligeBehandlingsoperasjonerTilGodkjenning = {
  uuid: 'fake-behandling-uuid',
  behandlingTilGodkjenningVedNavKontor: true,
} satisfies BehandlingOperasjonerDto;

const fakeTotrinnskontrollContext: TotrinnskontrollSkjermlenkeContextDto[] = [
  {
    skjermlenkeType: 'OPPHØR',
    totrinnskontrollAksjonspunkter: [
      { aksjonspunktKode: AksjonspunktDefinisjon.VURDER_FAKTA_OM_BOSTED },
      { aksjonspunktKode: AksjonspunktDefinisjon.VURDER_BOSTEDSVILKÅR_OPPHØR },
    ],
  },
];

const fakeBeslutterArgsBase = {
  ...fakeArgsBase,
  innloggetBruker: fakeInnloggetBrukerSomKanBeslutte,
  lovligeBehandlingsoperasjoner: fakeLovligeBehandlingsoperasjonerTilGodkjenning,
  totrinnskontrollSkjermlenkeContext: fakeTotrinnskontrollContext,
  aksjonspunkter: [lagAksjonspunkt(AksjonspunktDefinisjon.NAV_KONTOR_BESLUTTER_VILKÅR)],
};

export const BeslutterGodkjennerAlle: Story = {
  args: {
    ...fakeBeslutterArgsBase,
    onAksjonspunktBekreftet: fn(),
  },
  play: async ({ canvas, step, args }) => {
    await step('Viser fom-dato for vilkårsperioden som vurderes', async () => {
      await expect(canvas.getByText('29.01.2026')).toBeInTheDocument();
    });

    await step('Godkjenn Årsak og varsel', async () => {
      const godkjentRadioer = canvas.getAllByRole('radio', { name: 'Godkjent' });
      await userEvent.click(godkjentRadioer[0]!);
    });

    await step('Godkjenn Vilkårsvurdering', async () => {
      const godkjentRadioer = canvas.getAllByRole('radio', { name: 'Godkjent' });
      await userEvent.click(godkjentRadioer[1]!);
    });

    await step('Send inn skjema', async () => {
      await userEvent.click(canvas.getByRole('button', { name: /bekreft/i }));
    });

    await step('Callback er kalt etter godkjenning', async () => {
      await expect(args.onAksjonspunktBekreftet).toHaveBeenCalled();
    });
  },
};

export const MedUtførtBeslutterAksjonspunkt: Story = {
  args: {
    ...fakeBeslutterArgsBase,
    aksjonspunkter: [
      lagAksjonspunkt(AksjonspunktDefinisjon.NAV_KONTOR_FORESLÅR_VILKÅR, AksjonspunktStatus.UTFØRT),
      lagAksjonspunkt(AksjonspunktDefinisjon.NAV_KONTOR_BESLUTTER_VILKÅR, AksjonspunktStatus.UTFØRT),
    ],
    onAksjonspunktBekreftet: fn(),
  },
  play: async ({ canvas }) => {
    await expect(canvas.queryByRole('tab', { name: 'Beslutter' })).not.toBeInTheDocument();
    await expect(canvas.getAllByRole('tabpanel', { hidden: true })).toHaveLength(2);
    await expect(canvas.getByRole('tab', { name: 'Vilkårsvurdering' })).toHaveAttribute('aria-selected', 'true');
    await expect(canvas.getByRole('tabpanel', { name: 'Vilkårsvurdering' })).toBeVisible();
  },
};

export const BeslutterSenderTilbake: Story = {
  args: {
    ...fakeBeslutterArgsBase,
    onAksjonspunktBekreftet: fn(),
  },
  play: async ({ canvas, step, args }) => {
    await step('Velg "Vurder på nytt" for Årsak og varsel', async () => {
      const vurderPaNyttRadioer = canvas.getAllByRole('radio', { name: 'Vurder på nytt' });
      await userEvent.click(vurderPaNyttRadioer[0]!);
    });

    await step('Merk årsak "Feil fakta"', async () => {
      await userEvent.click(canvas.getByRole('checkbox', { name: 'Feil fakta' }));
    });

    await step('Fyll inn begrunnelse for Årsak og varsel', async () => {
      await userEvent.type(
        canvas.getByRole('textbox', { name: 'Begrunnelse' }),
        'Fakta om bosted er ikke riktig vurdert.',
      );
    });

    await step('Godkjenn Vilkårsvurdering', async () => {
      const godkjentRadioer = canvas.getAllByRole('radio', { name: 'Godkjent' });
      await userEvent.click(godkjentRadioer[1]!);
    });

    await step('Send inn skjema', async () => {
      await userEvent.click(canvas.getByRole('button', { name: /bekreft/i }));
    });

    await step('Callback er kalt etter innsending', async () => {
      await expect(args.onAksjonspunktBekreftet).toHaveBeenCalled();
    });
  },
};

export const BeslutterValidererÅrsakOgSenderPayload: Story = {
  args: {
    ...fakeBeslutterArgsBase,
    onAksjonspunktBekreftet: fn(),
    api: Object.assign(new FakeAktivitetspengerApi(), { bekreftAksjonspunkt: fn(async () => {}) }),
  },
  play: async ({ canvas, args }) => {
    const bekreft = canvas.getByRole('button', { name: /bekreft/i });
    const godkjentRadioer = canvas.getAllByRole('radio', { name: 'Godkjent' });
    const vurderPaNyttRadioer = canvas.getAllByRole('radio', { name: 'Vurder på nytt' });
    const vurderingsgrupper = canvas.getAllByRole('radiogroup', { name: 'Vurder om vilkåret er godkjent' });
    const førsteGodkjent = godkjentRadioer[0];
    const andreGodkjent = godkjentRadioer[1];
    const førsteVurdering = vurderingsgrupper[0];
    if (!førsteGodkjent || !andreGodkjent || !førsteVurdering || vurderPaNyttRadioer.length < 1) {
      throw new Error('Forventet to vurderinger');
    }

    await userEvent.click(bekreft);
    await expect(førsteVurdering).toHaveAttribute('aria-invalid', 'true');
    await expect(args.api.bekreftAksjonspunkt).not.toHaveBeenCalled();

    const vurderPaNytt = vurderPaNyttRadioer[0];
    if (!vurderPaNytt) {
      throw new Error('Forventet en vurdering som kan sendes tilbake');
    }
    await userEvent.click(vurderPaNytt);
    await userEvent.click(andreGodkjent);
    const annetCheckbox = canvas.getByRole('checkbox', { name: 'Annet' });
    await userEvent.click(annetCheckbox);
    await expect(canvas.queryByText('Velg minst én årsak')).not.toBeInTheDocument();
    await expect(canvas.getByRole('textbox', { name: 'Begrunnelse' })).not.toHaveAttribute('aria-invalid', 'true');
    await userEvent.click(annetCheckbox);
    await userEvent.click(bekreft);

    await expect(førsteVurdering).not.toHaveAttribute('aria-invalid', 'true');
    await expect(canvas.getByText('Velg minst én årsak')).toBeVisible();
    await expect(canvas.getByRole('textbox', { name: 'Begrunnelse' })).toHaveAttribute('aria-invalid', 'true');
    await expect(args.api.bekreftAksjonspunkt).not.toHaveBeenCalled();

    for (const name of ['Feil fakta', 'Feil regelforståelse', 'Feil lovanvendelse', 'Annet']) {
      const checkbox = canvas.getByRole('checkbox', { name });
      await userEvent.click(checkbox);
      await expect(canvas.queryByText('Velg minst én årsak')).not.toBeInTheDocument();
      await userEvent.click(checkbox);
      await expect(canvas.getByText('Velg minst én årsak')).toBeVisible();
    }

    await userEvent.click(annetCheckbox);
    await userEvent.type(canvas.getByRole('textbox', { name: 'Begrunnelse' }), 'Vurder fakta på nytt.');
    await userEvent.click(bekreft);
    await expect(args.api.bekreftAksjonspunkt).toHaveBeenCalledWith(fakeBehandling.uuid, fakeBehandling.versjon, [
      {
        '@type': AksjonspunktDefinisjon.NAV_KONTOR_BESLUTTER_VILKÅR,
        aksjonspunktGodkjenningDtos: [
          {
            aksjonspunktKode: AksjonspunktDefinisjon.VURDER_FAKTA_OM_BOSTED,
            godkjent: false,
            begrunnelse: 'Vurder fakta på nytt.',
            arsaker: [VurderÅrsak.ANNET],
          },
          {
            aksjonspunktKode: AksjonspunktDefinisjon.VURDER_BOSTEDSVILKÅR_OPPHØR,
            godkjent: true,
            begrunnelse: undefined,
            arsaker: [],
          },
        ],
      },
    ]);
  },
};

export const BeslutterGodkjentSkjulerFeilOgUtelaterLagredeVerdier: Story = {
  args: {
    ...fakeBeslutterArgsBase,
    onAksjonspunktBekreftet: fn(),
    api: Object.assign(new FakeAktivitetspengerApi(), { bekreftAksjonspunkt: fn(async () => {}) }),
    totrinnskontrollSkjermlenkeContext: [
      {
        skjermlenkeType: 'OPPHØR',
        totrinnskontrollAksjonspunkter: [
          {
            aksjonspunktKode: AksjonspunktDefinisjon.VURDER_FAKTA_OM_BOSTED,
            totrinnskontrollGodkjent: false,
            besluttersBegrunnelse: 'Lagret begrunnelse.',
            vurderPaNyttArsaker: [VurderÅrsak.FEIL_LOV],
          },
          {
            aksjonspunktKode: AksjonspunktDefinisjon.VURDER_BOSTEDSVILKÅR_OPPHØR,
            totrinnskontrollGodkjent: true,
          },
        ],
      },
    ],
  },
  play: async ({ canvas, args }) => {
    const bekreft = canvas.getByRole('button', { name: /bekreft/i });
    const godkjentRadioer = canvas.getAllByRole('radio', { name: 'Godkjent' });
    const førsteGodkjent = godkjentRadioer[0];
    if (!førsteGodkjent) {
      throw new Error('Forventet en vurdering');
    }

    const feilLov = canvas.getByRole('checkbox', { name: 'Feil lovanvendelse' });
    await expect(feilLov).toBeChecked();
    await userEvent.click(feilLov);
    await userEvent.click(bekreft);
    await expect(args.api.bekreftAksjonspunkt).not.toHaveBeenCalled();
    await expect(canvas.getByText('Velg minst én årsak')).toBeVisible();
    await userEvent.click(førsteGodkjent);
    await expect(canvas.queryByText('Velg minst én årsak')).not.toBeInTheDocument();
    await expect(canvas.queryByRole('textbox', { name: 'Begrunnelse' })).not.toBeInTheDocument();
    await userEvent.click(bekreft);

    await expect(args.api.bekreftAksjonspunkt).toHaveBeenCalledTimes(1);
    await expect(args.api.bekreftAksjonspunkt).toHaveBeenCalledWith(fakeBehandling.uuid, fakeBehandling.versjon, [
      {
        '@type': AksjonspunktDefinisjon.NAV_KONTOR_BESLUTTER_VILKÅR,
        aksjonspunktGodkjenningDtos: [
          {
            aksjonspunktKode: AksjonspunktDefinisjon.VURDER_FAKTA_OM_BOSTED,
            godkjent: true,
            begrunnelse: undefined,
            arsaker: [],
          },
          {
            aksjonspunktKode: AksjonspunktDefinisjon.VURDER_BOSTEDSVILKÅR_OPPHØR,
            godkjent: true,
            begrunnelse: undefined,
            arsaker: [],
          },
        ],
      },
    ]);
  },
};

export const SaksbehandlerSerBeslutterFanen: Story = {
  args: {
    ...fakeArgsBase,
    innloggetBruker: fakeInnloggetBruker,
    lovligeBehandlingsoperasjoner: fakeLovligeBehandlingsoperasjonerTilGodkjenning,
    totrinnskontrollSkjermlenkeContext: fakeTotrinnskontrollContext,
    aksjonspunkter: [lagAksjonspunkt(AksjonspunktDefinisjon.NAV_KONTOR_BESLUTTER_VILKÅR)],
    onAksjonspunktBekreftet: fn(),
  },
  play: async ({ canvas, step }) => {
    await step('Beslutter-fanen er aktiv', async () => {
      await expect(canvas.findByRole('tab', { name: 'Beslutter', selected: true })).resolves.toBeInTheDocument();
    });

    await step('Informasjonsmelding om at saken er sendt til beslutter vises', async () => {
      await expect(canvas.findByText('Saken er sendt til beslutter.')).resolves.toBeInTheDocument();
    });
  },
};

export const LokalkontorForeslårVilkår: Story = {
  args: {
    ...fakeArgsBase,
    aksjonspunkter: [lagAksjonspunkt(AksjonspunktDefinisjon.NAV_KONTOR_FORESLÅR_VILKÅR)],
    onAksjonspunktBekreftet: fn(),
  },
  play: async ({ canvas, step, args }) => {
    await step('Vilkårsvurdering-fanen er aktiv', async () => {
      await expect(canvas.findByRole('tab', { name: 'Vilkårsvurdering', selected: true })).resolves.toBeInTheDocument();
    });

    await step('Klikk "Send til beslutter"', async () => {
      await userEvent.click(canvas.getByRole('button', { name: /send til beslutter/i }));
    });

    await step('Callback er kalt etter sending', async () => {
      await expect(args.onAksjonspunktBekreftet).toHaveBeenCalled();
    });
  },
};

export const LokalkontorForeslårBostedMedForhåndsvisning: Story = {
  args: {
    ...fakeArgsBase,
    api: apiMedForhåndsvisningsspion,
    behandling: fakeBehandlingMedId,
    aksjonspunkter: [lagAksjonspunkt(AksjonspunktDefinisjon.NAV_KONTOR_FORESLÅR_VILKÅR)],
    onAksjonspunktBekreftet: fn(),
  },
  beforeEach: mockWindowOpen,
  play: async ({ canvas, args }) => {
    await canvas.findByRole('button', { name: /send til beslutter/i });
    await userEvent.click(await canvas.findByRole('button', { name: 'Forhåndsvis brev' }));
    await expect(args.api.forhåndsvisVedtaksbrev).toHaveBeenCalledWith(fakeBehandlingMedId.id, 'INNVILGELSE');
  },
};

export const BeslutterKanForhåndsvise: Story = {
  args: {
    ...fakeBeslutterArgsBase,
    behandling: fakeBehandlingMedId,
    api: apiMedForhåndsvisningsspion,
    vilkår: [fakeBostedVilkårMedHistoriskePerioder],
    onAksjonspunktBekreftet: fn(),
  },
  beforeEach: mockWindowOpen,
  play: async ({ canvas }) => {
    await userEvent.click(await canvas.findByRole('tab', { name: 'Vilkårsvurdering' }));
    await canvas.findByRole('button', { name: 'Forhåndsvis brev' });
    await expect(canvas.queryByRole('button', { name: /send til beslutter/i })).not.toBeInTheDocument();
  },
};
