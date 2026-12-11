import { AksjonspunktDefinisjon } from '@k9-sak-web/backend/ungsak/kodeverk/behandling/aksjonspunkt/AksjonspunktDefinisjon.js';
import { AksjonspunktStatus } from '@k9-sak-web/backend/ungsak/kodeverk/behandling/aksjonspunkt/AksjonspunktStatus.js';
import { SkjermlenkeType } from '@k9-sak-web/backend/ungsak/kodeverk/behandling/aksjonspunkt/SkjermlenkeType.js';
import { VurderÅrsak } from '@k9-sak-web/backend/ungsak/kodeverk/behandling/aksjonspunkt/VurderÅrsak.js';
import { BehandlingStatus } from '@k9-sak-web/backend/ungsak/kodeverk/behandling/BehandlingStatus.js';
import { Utfall } from '@k9-sak-web/backend/ungsak/kodeverk/vilkår/Utfall.js';
import { vilkarType } from '@k9-sak-web/backend/ungsak/kodeverk/vilkår/VilkårType.js';
import type { AksjonspunktDto } from '@k9-sak-web/backend/ungsak/kontrakt/aksjonspunkt/AksjonspunktDto.js';
import type { BehandlingDto } from '@k9-sak-web/backend/ungsak/kontrakt/behandling/BehandlingDto.js';
import type { InnloggetAnsattUngV2Dto } from '@k9-sak-web/backend/ungsak/kontrakt/nav-ansatt/InnloggetAnsattUngV2Dto.js';
import type { TotrinnskontrollSkjermlenkeContextDto } from '@k9-sak-web/backend/ungsak/kontrakt/vedtak/TotrinnskontrollSkjermlenkeContextDto.js';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, fn, userEvent, within } from 'storybook/test';
import { FakeAktivitetspengerApi, fakeAktivitetspengerApi } from '../../storybook/mocks/FakeAktivitetspengerApi';
import { AktivitetspengerInngangsvilkår } from './AktivitetspengerInngangsvilkår';

const meta = {
  title: 'gui/prosess/aktivitetspenger-inngangsvilkår/AktivitetspengerInngangsvilkår',
  component: AktivitetspengerInngangsvilkår,
  args: {
    innloggetBruker: {
      aktivitetspengerDel1SaksbehandlerTilgang: { kanSaksbehandle: true },
    } satisfies InnloggetAnsattUngV2Dto,
    lovligeBehandlingsoperasjoner: {
      uuid: 'fake-uuid',
      behandlingTilGodkjenningVedNavKontor: true,
    },
    bostedGrunnlag: {
      perioder: [],
    },
    vilkår: [],
  },
} satisfies Meta<typeof AktivitetspengerInngangsvilkår>;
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

const fakeBehandling = {
  uuid: 'fake-uuid',
  versjon: 1,
} as unknown as BehandlingDto;

const fakeBostedVilkårPeriode = {
  periode: { fom: '2024-01-01', tom: '2024-12-31' },
  vilkarStatus: Utfall.IKKE_VURDERT,
};

const fakeBostedVilkår = {
  vilkarType: vilkarType.BOSTEDSVILKÅR,
  perioder: [fakeBostedVilkårPeriode],
};

export const MedÅpentBistandsvilkår: Story = {
  args: {
    aksjonspunkter: [lagAksjonspunkt(AksjonspunktDefinisjon.VURDER_BISTANDSVILKÅR)],
    api: fakeAktivitetspengerApi,
    behandling: fakeBehandling,
    onAksjonspunktBekreftet: async () => {},
    totrinnskontrollSkjermlenkeContext: [],
  },
};

export const MedUtførtBistandsvilkår: Story = {
  args: {
    aksjonspunkter: [lagAksjonspunkt(AksjonspunktDefinisjon.VURDER_BISTANDSVILKÅR, AksjonspunktStatus.UTFØRT)],
    api: fakeAktivitetspengerApi,
    behandling: fakeBehandling,
    onAksjonspunktBekreftet: async () => {},
    totrinnskontrollSkjermlenkeContext: [],
  },
};

export const MedÅpentLokalkontorForeslårVilkår: Story = {
  args: {
    aksjonspunkter: [lagAksjonspunkt(AksjonspunktDefinisjon.NAV_KONTOR_FORESLÅR_VILKÅR)],
    api: fakeAktivitetspengerApi,
    behandling: fakeBehandling,
    onAksjonspunktBekreftet: async () => {},
    totrinnskontrollSkjermlenkeContext: [],
  },
};

export const MedÅpentLokalkontorBeslutterVilkår: Story = {
  args: {
    aksjonspunkter: [
      lagAksjonspunkt(AksjonspunktDefinisjon.VURDER_BISTANDSVILKÅR, AksjonspunktStatus.UTFØRT),
      lagAksjonspunkt(AksjonspunktDefinisjon.NAV_KONTOR_BESLUTTER_VILKÅR),
    ],
    innloggetBruker: {
      aktivitetspengerDel1SaksbehandlerTilgang: { kanSaksbehandle: true, kanBeslutte: true },
    } satisfies InnloggetAnsattUngV2Dto,
    api: fakeAktivitetspengerApi,
    behandling: fakeBehandling,
    vilkår: [{ ...fakeBostedVilkår, perioder: [{ ...fakeBostedVilkårPeriode, vurderesIBehandlingen: true }] }],
    onAksjonspunktBekreftet: async () => {},
    totrinnskontrollSkjermlenkeContext: [
      {
        skjermlenkeType: SkjermlenkeType.BOSTEDSVILKÅR,
        totrinnskontrollAksjonspunkter: [{ aksjonspunktKode: '5014', totrinnskontrollGodkjent: undefined }],
      },
      {
        skjermlenkeType: SkjermlenkeType.BISTANDSVILKÅR,
        totrinnskontrollAksjonspunkter: [
          { aksjonspunktKode: AksjonspunktDefinisjon.VURDER_BISTANDSVILKÅR, totrinnskontrollGodkjent: undefined },
        ],
      },
    ] satisfies TotrinnskontrollSkjermlenkeContextDto[],
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByRole('tab', { name: 'Beslutter' })).toHaveAttribute('aria-selected', 'true');
    await expect(canvas.getByRole('tabpanel', { name: 'Beslutter' })).toBeVisible();
    await expect(canvas.getByText('01.01.2024')).toBeInTheDocument();
  },
};

export const BeslutterValidering: Story = {
  args: {
    ...MedÅpentLokalkontorBeslutterVilkår.args,
    api: Object.assign(new FakeAktivitetspengerApi(), { bekreftAksjonspunkt: fn(async () => {}) }),
  },
  play: async ({ canvas, args }) => {
    const panel = within(canvas.getByRole('tabpanel', { name: 'Beslutter' }));
    const bekreft = panel.getByRole('button', { name: 'Bekreft' });
    const [førsteGodkjent, andreGodkjent] = panel.getAllByRole('radio', { name: 'Godkjent' });
    const [, andreVurdering] = panel.getAllByRole('radiogroup', { name: 'Vurder om vilkåret er godkjent' });
    const [vurderPåNytt] = panel.getAllByRole('radio', { name: 'Vurder på nytt' });
    if (!førsteGodkjent || !andreGodkjent || !andreVurdering || !vurderPåNytt) {
      throw new Error('Forventet to vurderinger');
    }
    await userEvent.click(vurderPåNytt);
    await userEvent.click(panel.getByRole('checkbox', { name: 'Annet' }));
    await expect(panel.queryByText('Velg minst én årsak')).not.toBeInTheDocument();
    await expect(panel.getByRole('textbox', { name: 'Begrunnelse' })).not.toHaveAttribute('aria-invalid', 'true');
    await userEvent.click(panel.getByRole('checkbox', { name: 'Annet' }));
    await userEvent.click(bekreft);
    await expect(andreVurdering).toHaveAttribute('aria-invalid', 'true');
    await expect(panel.getByText('Velg minst én årsak')).toBeVisible();
    await expect(panel.getByRole('textbox', { name: 'Begrunnelse' })).toHaveAttribute('aria-invalid', 'true');
    await expect(args.api.bekreftAksjonspunkt).not.toHaveBeenCalled();
    await userEvent.click(andreGodkjent);
    for (const name of ['Feil regelforståelse', 'Feil lovanvendelse', 'Annet', 'Feil fakta']) {
      const checkbox = panel.getByRole('checkbox', { name });
      await userEvent.click(checkbox);
      await expect(panel.queryByText('Velg minst én årsak')).not.toBeInTheDocument();
      await userEvent.click(checkbox);
      await expect(panel.getByText('Velg minst én årsak')).toBeVisible();
    }
    await userEvent.click(panel.getByRole('checkbox', { name: 'Annet' }));
    await userEvent.click(bekreft);
    await expect(args.api.bekreftAksjonspunkt).not.toHaveBeenCalled();
    await userEvent.type(panel.getByRole('textbox', { name: 'Begrunnelse' }), 'Vurder faktagrunnlaget på nytt.');
    await userEvent.click(bekreft);
    await expect(args.api.bekreftAksjonspunkt).toHaveBeenCalledWith('fake-uuid', 1, [
      {
        '@type': AksjonspunktDefinisjon.NAV_KONTOR_BESLUTTER_VILKÅR,
        aksjonspunktGodkjenningDtos: [
          {
            aksjonspunktKode: '5014',
            godkjent: false,
            begrunnelse: 'Vurder faktagrunnlaget på nytt.',
            arsaker: [VurderÅrsak.ANNET],
          },
          {
            aksjonspunktKode: AksjonspunktDefinisjon.VURDER_BISTANDSVILKÅR,
            godkjent: true,
            begrunnelse: undefined,
            arsaker: [],
          },
        ],
      },
    ]);
  },
};

export const BeslutterGodkjenningSkjulerFeil: Story = {
  args: {
    ...BeslutterValidering.args,
    api: Object.assign(new FakeAktivitetspengerApi(), { bekreftAksjonspunkt: fn(async () => {}) }),
  },
  play: async ({ canvas, args }) => {
    const panel = within(canvas.getByRole('tabpanel', { name: 'Beslutter' }));
    const [vurderPåNytt] = panel.getAllByRole('radio', { name: 'Vurder på nytt' });
    if (!vurderPåNytt) {
      throw new Error('Forventet en vurdering');
    }
    await userEvent.click(vurderPåNytt);
    await userEvent.type(panel.getByRole('textbox', { name: 'Begrunnelse' }), 'Lagret utkast');
    await userEvent.click(panel.getByRole('button', { name: 'Bekreft' }));
    await expect(panel.getByText('Velg minst én årsak')).toBeVisible();
    await userEvent.click(panel.getByRole('checkbox', { name: 'Feil lovanvendelse' }));
    for (const radio of panel.getAllByRole('radio', { name: 'Godkjent' })) {
      await userEvent.click(radio);
    }
    await expect(panel.queryByText('Velg minst én årsak')).not.toBeInTheDocument();
    await expect(panel.queryByRole('textbox', { name: 'Begrunnelse' })).not.toBeInTheDocument();
    await userEvent.click(vurderPåNytt);
    await expect(panel.getByRole('textbox', { name: 'Begrunnelse' })).toHaveValue('Lagret utkast');
    await expect(panel.getByRole('checkbox', { name: 'Feil lovanvendelse' })).toBeChecked();
    const [godkjent] = panel.getAllByRole('radio', { name: 'Godkjent' });
    if (!godkjent) {
      throw new Error('Forventet en vurdering');
    }
    await userEvent.click(godkjent);
    await userEvent.click(panel.getByRole('button', { name: 'Bekreft' }));
    await expect(args.api.bekreftAksjonspunkt).toHaveBeenCalledWith('fake-uuid', 1, [
      {
        '@type': AksjonspunktDefinisjon.NAV_KONTOR_BESLUTTER_VILKÅR,
        aksjonspunktGodkjenningDtos: [
          { aksjonspunktKode: '5014', godkjent: true, begrunnelse: undefined, arsaker: [] },
          {
            aksjonspunktKode: AksjonspunktDefinisjon.VURDER_BISTANDSVILKÅR,
            godkjent: true,
            begrunnelse: undefined,
            arsaker: [],
          },
        ],
      },
    ]);
  },
};

export const BeslutterMedLagredeÅrsaker: Story = {
  args: {
    ...BeslutterValidering.args,
    totrinnskontrollSkjermlenkeContext: [
      {
        skjermlenkeType: SkjermlenkeType.BOSTEDSVILKÅR,
        totrinnskontrollAksjonspunkter: [
          {
            aksjonspunktKode: '5014',
            totrinnskontrollGodkjent: false,
            vurderPaNyttArsaker: [VurderÅrsak.FEIL_LOV, VurderÅrsak.ANNET],
            besluttersBegrunnelse: 'Vurder faktagrunnlaget på nytt.',
          },
        ],
      },
    ],
  },
  play: async ({ canvas }) => {
    const panel = within(canvas.getByRole('tabpanel', { name: 'Beslutter' }));
    await expect(panel.getByRole('radio', { name: 'Vurder på nytt' })).toBeChecked();
    await expect(panel.getByRole('checkbox', { name: 'Feil lovanvendelse' })).toBeChecked();
    await expect(panel.getByRole('checkbox', { name: 'Annet' })).toBeChecked();
    await expect(panel.getByRole('checkbox', { name: 'Feil fakta' })).not.toBeChecked();
    await expect(panel.getByRole('checkbox', { name: 'Feil regelforståelse' })).not.toBeChecked();
    await expect(panel.getByRole('textbox', { name: 'Begrunnelse' })).toHaveValue('Vurder faktagrunnlaget på nytt.');
  },
};

export const MedÅpentLokalkontorBeslutterVilkårPåVent: Story = {
  args: {
    ...MedÅpentLokalkontorBeslutterVilkår.args,
    behandling: { ...fakeBehandling, behandlingPåVent: true },
    totrinnskontrollSkjermlenkeContext: [
      {
        skjermlenkeType: SkjermlenkeType.BOSTEDSVILKÅR,
        totrinnskontrollAksjonspunkter: [{ aksjonspunktKode: '5014', totrinnskontrollGodkjent: true }],
      },
      {
        skjermlenkeType: SkjermlenkeType.BISTANDSVILKÅR,
        totrinnskontrollAksjonspunkter: [
          {
            aksjonspunktKode: AksjonspunktDefinisjon.VURDER_BISTANDSVILKÅR,
            totrinnskontrollGodkjent: true,
          },
        ],
      },
    ] satisfies TotrinnskontrollSkjermlenkeContextDto[],
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('tab', { name: 'Beslutter' })).toHaveAttribute('aria-selected', 'true');
    const radiogrupper = canvas.getAllByRole('radiogroup', { name: /Vurder om vilkåret er godkjent/ });
    await expect(radiogrupper).toHaveLength(2);
    for (const radiogruppe of radiogrupper) {
      await expect(radiogruppe).toHaveAttribute('aria-readonly', 'true');
      const gruppe = within(radiogruppe);
      await userEvent.click(gruppe.getByRole('radio', { name: 'Vurder på nytt' }));
      await expect(gruppe.getByRole('radio', { name: 'Godkjent' })).toBeChecked();
    }
    await expect(canvas.queryByRole('button', { name: 'Bekreft' })).not.toBeInTheDocument();
    await expect(canvas.queryByText('Saken er sendt til beslutter.')).not.toBeInTheDocument();
  },
};

export const MedUtførtLokalkontorBeslutterVilkår: Story = {
  args: {
    ...MedÅpentLokalkontorBeslutterVilkår.args,
    aksjonspunkter: [
      lagAksjonspunkt(AksjonspunktDefinisjon.VURDER_BISTANDSVILKÅR, AksjonspunktStatus.UTFØRT),
      lagAksjonspunkt(AksjonspunktDefinisjon.NAV_KONTOR_BESLUTTER_VILKÅR, AksjonspunktStatus.UTFØRT),
    ],
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.queryByRole('tab', { name: 'Beslutter' })).not.toBeInTheDocument();
    await expect(canvas.queryByRole('tabpanel', { name: 'Beslutter', hidden: true })).not.toBeInTheDocument();
    await expect(canvas.getByRole('tab', { name: 'Behov for bistand' })).toHaveAttribute('aria-selected', 'true');
    await expect(canvas.getByRole('tabpanel', { name: 'Behov for bistand' })).toBeVisible();
  },
};

export const MedÅpentBostedVilkår: Story = {
  args: {
    aksjonspunkter: [lagAksjonspunkt(AksjonspunktDefinisjon.VURDER_BOSTEDVILKÅR)],
    vilkår: [fakeBostedVilkår],
    api: fakeAktivitetspengerApi,
    behandling: fakeBehandling,
    onAksjonspunktBekreftet: async () => {},
    totrinnskontrollSkjermlenkeContext: [],
  },
};

export const MedÅpentBostedVilkårPåVent: Story = {
  args: {
    ...MedÅpentBostedVilkår.args,
    behandling: { ...fakeBehandling, behandlingPåVent: true },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByRole('tab', { name: 'Bosatt i Trondheim kommune' })).toHaveAttribute(
      'aria-selected',
      'true',
    );
    await expect(canvas.queryByRole('button', { name: 'Bekreft og fortsett' })).not.toBeInTheDocument();
  },
};

export const MedUtførtBostedVilkår: Story = {
  args: {
    aksjonspunkter: [lagAksjonspunkt(AksjonspunktDefinisjon.VURDER_BOSTEDVILKÅR, AksjonspunktStatus.UTFØRT)],
    vilkår: [{ ...fakeBostedVilkår, perioder: [{ ...fakeBostedVilkårPeriode, vilkarStatus: Utfall.OPPFYLT }] }],
    api: fakeAktivitetspengerApi,
    behandling: fakeBehandling,
    onAksjonspunktBekreftet: async () => {},
    totrinnskontrollSkjermlenkeContext: [],
  },
};

export const AvsluttetBehandlingKanIkkeGjenredigeres: Story = {
  args: {
    ...MedUtførtBostedVilkår.args,
    behandling: { ...fakeBehandling, status: BehandlingStatus.AVSLUTTET },
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByText('Bor søker i Trondheim kommune?')).toBeInTheDocument();
    await expect(
      canvas.queryByRole('button', { name: /Rediger vurdering|Bekreft og fortsett/ }),
    ).not.toBeInTheDocument();
  },
};
