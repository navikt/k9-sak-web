import { AksjonspunktDefinisjon } from '@k9-sak-web/backend/ungsak/kodeverk/behandling/aksjonspunkt/AksjonspunktDefinisjon.js';
import { AksjonspunktStatus } from '@k9-sak-web/backend/ungsak/kodeverk/behandling/aksjonspunkt/AksjonspunktStatus.js';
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
  fakeInnloggetBruker,
  fakeBostedVilkårMedHistoriskePerioder,
  lagFakeBostedVilkårsavklaringVurderinger,
  lagAksjonspunkt,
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

    await step('Alert om at inngangsvilkår er ferdig vurdert vises', async () => {
      await expect(
        canvas.findByText(/Alle inngangsvilkår for Nav-kontor er ferdig vurdert/i),
      ).resolves.toBeInTheDocument();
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
