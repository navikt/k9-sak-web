/* eslint-disable storybook/prefer-pascal-case */
import { AksjonspunktDefinisjon } from '@k9-sak-web/backend/ungsak/kodeverk/behandling/aksjonspunkt/AksjonspunktDefinisjon.js';
import { AksjonspunktStatus } from '@k9-sak-web/backend/ungsak/kodeverk/behandling/aksjonspunkt/AksjonspunktStatus.js';
import { BehandlingÅrsakType } from '@k9-sak-web/backend/ungsak/kodeverk/behandling/BehandlingÅrsakType.js';
import { AktivitetsvilkåretIkkeOppfyltÅrsak } from '@k9-sak-web/backend/ungsak/kodeverk/vilkår/AktivitetsvilkåretIkkeOppfyltÅrsak.js';
import { AndreLivsoppholdsytelserIkkeOppfyltÅrsak } from '@k9-sak-web/backend/ungsak/kodeverk/vilkår/AndreLivsoppholdsytelserIkkeOppfyltÅrsak.js';
import { Avklaringtype } from '@k9-sak-web/backend/ungsak/kodeverk/vilkår/Avklaringtype.js';
import { BistandsvilkårIkkeOppfyltÅrsak } from '@k9-sak-web/backend/ungsak/kodeverk/vilkår/BistandsvilkårIkkeOppfyltÅrsak.js';
import { BostedsvilkårIkkeOppfyltÅrsak } from '@k9-sak-web/backend/ungsak/kodeverk/vilkår/BostedsvilkårIkkeOppfyltÅrsak.js';
import { Utfall } from '@k9-sak-web/backend/ungsak/kodeverk/vilkår/Utfall.js';
import { vilkarType } from '@k9-sak-web/backend/ungsak/kodeverk/vilkår/VilkårType.js';
import type { AksjonspunktDto } from '@k9-sak-web/backend/ungsak/kontrakt/aksjonspunkt/AksjonspunktDto.js';
import type { BehandlingOperasjonerDto } from '@k9-sak-web/backend/ungsak/kontrakt/behandling/BehandlingOperasjonerDto.js';
import type { InnloggetAnsattUngV2Dto } from '@k9-sak-web/backend/ungsak/kontrakt/nav-ansatt/InnloggetAnsattUngV2Dto.js';

import type { TotrinnskontrollSkjermlenkeContextDto } from '@k9-sak-web/backend/ungsak/kontrakt/vedtak/TotrinnskontrollSkjermlenkeContextDto.js';

import type { Meta, StoryObj } from '@storybook/react-vite';

import type { VilkårMedPerioderDto } from '@k9-sak-web/backend/ungsak/kontrakt/vilkår/VilkårMedPerioderDto.js';
import type {
  VilkårsavklaringerDto,
  VilkårsavklaringVurderingerDto,
} from '@k9-sak-web/backend/ungsak/kontrakt/vilkår/VilkårsavklaringerDto.js';
import { expect, fn, userEvent, within } from 'storybook/test';
import { FakeAktivitetspengerApi, fakeAktivitetspengerApi } from '../../storybook/mocks/FakeAktivitetspengerApi.js';
import type { AktivitetspengerApi } from '../aktivitetspenger-prosess/AktivitetspengerApi.js';

import { AktivitetspengerOpphør } from './AktivitetspengerOpphør.js';
import { AktivitetPreutfylt } from './AktivitetspengerOpphørAktivitet.stories.js';

import {
  fakeAndreLivsoppholdytelserVilkår,
  fakeArgsBase,
  fakeBehandling,
  fakeBostedApi,
  fakeBostedVilkår,
  fakeInnloggetBruker,
  fakeLovligeBehandlingsoperasjoner,
  lagAksjonspunkt,
  lagFakeBostedApi,
} from './AktivitetspengerOpphør.storyUtils.js';

const meta = {
  title: 'gui/prosess/aktivitetspenger-opphør/AktivitetspengerOpphør',
  component: AktivitetspengerOpphør,
} satisfies Meta<typeof AktivitetspengerOpphør>;

export default meta;

type Story = StoryObj<typeof meta>;

export const DefaultStory: Story = {
  args: {
    aksjonspunkter: [lagAksjonspunkt(AksjonspunktDefinisjon.VURDER_FAKTA_OM_BOSTED)],
    innloggetBruker: fakeInnloggetBruker,
    api: fakeBostedApi,
    behandling: fakeBehandling,
    onAksjonspunktBekreftet: fn(),
    vilkår: [fakeBostedVilkår],
    totrinnskontrollSkjermlenkeContext: [] satisfies TotrinnskontrollSkjermlenkeContextDto[],
    lovligeBehandlingsoperasjoner: fakeLovligeBehandlingsoperasjoner,
  },
};

const fakeAndreLivsoppholdytelserBehandling = {
  ...fakeBehandling,
  behandlingÅrsaker: [{ behandlingArsakType: BehandlingÅrsakType.ENDRET_LIVSOPPHOLDSYTELSE }],
} satisfies typeof fakeBehandling;

const fakeAndreLivsoppholdytelserVilkårsavklaringer = {
  vilkårType: vilkarType.ANDRE_LIVSOPPHOLDSYTELSER_VILKÅR,
  perioder: [{ periode: { fom: '2026-01-29', tom: '2027-01-28' }, utfall: Utfall.OPPFYLT }],
} satisfies VilkårsavklaringerDto;

const fakeAndreLivsoppholdytelserApi: AktivitetspengerApi = Object.assign(Object.create(fakeAktivitetspengerApi), {
  hentVilkårsavklaringer: async () => fakeAndreLivsoppholdytelserVilkårsavklaringer,
});

const fakeAndreLivsoppholdytelserVilkårsvurderingApi: AktivitetspengerApi = Object.assign(
  new FakeAktivitetspengerApi(),
  {
    bekreftAksjonspunkt: fn(),
    hentVilkårsavklaringVurderinger: fn(async (): Promise<VilkårsavklaringVurderingerDto> => ({
      perioder: [
        {
          periode: { fom: '2026-01-29', tom: '2027-01-28' },
          utfall: Utfall.IKKE_VURDERT,
          vurderesIBehandlingen: true,
        },
      ],
      vilkårType: vilkarType.ANDRE_LIVSOPPHOLDSYTELSER_VILKÅR,
    })),
  },
);

const fakeAndreLivsoppholdytelserVilkårArgsBase = {
  ...fakeArgsBase,
  behandling: fakeAndreLivsoppholdytelserBehandling,
  vilkår: [fakeAndreLivsoppholdytelserVilkår],
  aksjonspunkter: [lagAksjonspunkt(AksjonspunktDefinisjon.VURDER_ANDRE_LIVSOPPHOLDSYTELSER_OPPHØR)],
  api: fakeAndreLivsoppholdytelserVilkårsvurderingApi,
  onAksjonspunktBekreftet: fn(),
};

const fakeAndreLivsoppholdytelserArgsBase = {
  ...fakeArgsBase,
  api: fakeAndreLivsoppholdytelserApi,
  behandling: fakeAndreLivsoppholdytelserBehandling,
  vilkår: [fakeAndreLivsoppholdytelserVilkår],
  aksjonspunkter: [lagAksjonspunkt(AksjonspunktDefinisjon.VURDER_FAKTA_OM_ANDRE_LIVSOPPHOLDSYTELSER)],
  onAksjonspunktBekreftet: fn(),
};

const fakeVilkårsavklaringer = {
  vilkårType: vilkarType.ANDRE_LIVSOPPHOLDSYTELSER_VILKÅR,
  perioder: [
    {
      periode: { fom: '2026-01-29', tom: '2026-12-31' },
      utfall: Utfall.IKKE_OPPFYLT,
      avklaring: {
        avklaringtype: Avklaringtype.OPPHØR,
        begrunnelseIkkeVarsel: 'Bruker varslet om endringen selv.',
        fritekstTilVarsel: 'Arbeidsavklaringspenger',
        ikkeOppfyltÅrsak: AndreLivsoppholdsytelserIkkeOppfyltÅrsak.MOTTAR_ANNEN_YTELSE,
        kilde: 'BRUKER',
        periode: { fom: '2026-01-29', tom: '2026-12-31' },
        referanse: 'andre-livsoppholdsytelser-ref',
        skalSendeVarsel: false,
        foreslåttIBehandlingen: true,
        vurdertAv: 'Z123456',
        vurdertTidspunkt: '2026-01-29T10:00:00',
      },
    },
  ],
} satisfies VilkårsavklaringerDto;

export const VilkårsvurderingUtenAksjonspunkt: Story = {
  args: { ...fakeAndreLivsoppholdytelserVilkårArgsBase, aksjonspunkter: [] },
  play: async ({ canvas }) => {
    await userEvent.click(canvas.getByRole('tab', { name: 'Vilkårsvurdering' }));
    await expect(canvas.getByText('Perioden er ikke vurdert.')).toBeInTheDocument();
    await expect(
      canvas.queryByRole('button', { name: /Rediger vurdering|Bekreft og fortsett/ }),
    ).not.toBeInTheDocument();
  },
};

export const VilkårsvurderingMedAvbruttAksjonspunkt: Story = {
  ...VilkårsvurderingUtenAksjonspunkt,
  args: {
    ...fakeAndreLivsoppholdytelserVilkårArgsBase,
    aksjonspunkter: [
      lagAksjonspunkt(AksjonspunktDefinisjon.VURDER_ANDRE_LIVSOPPHOLDSYTELSER_OPPHØR, AksjonspunktStatus.AVBRUTT),
    ],
  },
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

export const BeslutterPåVent: Story = {
  args: {
    ...fakeBeslutterArgsBase,
    behandling: { ...fakeBehandling, behandlingPåVent: true },
    totrinnskontrollSkjermlenkeContext: [
      {
        skjermlenkeType: 'OPPHØR',
        totrinnskontrollAksjonspunkter: [
          { aksjonspunktKode: AksjonspunktDefinisjon.VURDER_FAKTA_OM_BOSTED, totrinnskontrollGodkjent: true },
          { aksjonspunktKode: AksjonspunktDefinisjon.VURDER_BOSTEDSVILKÅR_OPPHØR, totrinnskontrollGodkjent: true },
        ],
      },
    ] satisfies TotrinnskontrollSkjermlenkeContextDto[],
    onAksjonspunktBekreftet: fn(),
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

const fakeBistandBehandling = {
  ...fakeBehandling,
  behandlingÅrsaker: [{ behandlingArsakType: BehandlingÅrsakType.ENDRET_BISTANDSBEHOV }],
} satisfies typeof fakeBehandling;

const fakeBistandVilkår = {
  vilkarType: vilkarType.BISTANDSVILKÅR,
  lovReferanse: 'TODO AKT lovreferanse',
  overstyrbar: true,
  perioder: [
    {
      vilkarStatus: Utfall.IKKE_VURDERT,
      merknad: '-',
      merknadParametere: {},
      periode: { fom: '2026-01-29', tom: '2027-01-28' },
      begrunnelse: '',
      fritekstVurderingBrev: '',
      vurderesIBehandlingen: true,
    },
  ],
} satisfies VilkårMedPerioderDto;

const fakeBistandInnvilgetVilkårsavklaringer = {
  vilkårType: vilkarType.BISTANDSVILKÅR,
  perioder: [{ periode: { fom: '2026-01-29', tom: '2027-01-28' }, utfall: Utfall.OPPFYLT }],
} satisfies VilkårsavklaringerDto;

const fakeBistandApi: AktivitetspengerApi = Object.assign(Object.create(fakeAktivitetspengerApi), {
  hentVilkårsavklaringer: async () => fakeBistandInnvilgetVilkårsavklaringer,
});

const fakeBistandArgsBase = {
  ...fakeArgsBase,
  api: fakeBistandApi,
  behandling: fakeBistandBehandling,
  vilkår: [fakeBistandVilkår],
  aksjonspunkter: [lagAksjonspunkt(AksjonspunktDefinisjon.VURDER_FAKTA_OM_BISTAND)],
  onAksjonspunktBekreftet: fn(),
};

const fakeBistandVilkårsavklaringer = {
  vilkårType: vilkarType.BISTANDSVILKÅR,
  perioder: [
    {
      periode: { fom: '2026-01-29', tom: '2026-12-31' },
      utfall: Utfall.IKKE_OPPFYLT,
      avklaring: {
        avklaringtype: Avklaringtype.OPPHØR,
        begrunnelseIkkeVarsel: 'Bruker har selv meldt fra.',
        ikkeOppfyltÅrsak: BistandsvilkårIkkeOppfyltÅrsak.KOMMET_I_UTDANNING,
        kilde: 'ANNET',
        kildeFritekst: 'Melding fra skolen',
        periode: { fom: '2026-01-29', tom: '2026-12-31' },
        referanse: 'bistand-ref',
        skalSendeVarsel: false,
        foreslåttIBehandlingen: true,
        vurdertAv: 'Z123456',
        vurdertTidspunkt: '2026-01-29T10:00:00',
      },
    },
  ],
} satisfies VilkårsavklaringerDto;

const lagFakeBistandVilkårsavklaringVurderinger = (
  ikkeOppfyltÅrsak: BistandsvilkårIkkeOppfyltÅrsak,
): VilkårsavklaringVurderingerDto => ({
  vilkårType: vilkarType.BISTANDSVILKÅR,
  perioder: [
    {
      periode: { fom: '2026-01-29', tom: '2027-01-28' },
      utfall: Utfall.IKKE_VURDERT,
      vurderesIBehandlingen: true,
      avklaringOgVurdering: {
        avklaring: {
          avklaringtype: Avklaringtype.OPPHØR,
          foreslåttIBehandlingen: true,
          ikkeOppfyltÅrsak,
          kilde: 'BRUKER',
          periode: { fom: '2026-01-29', tom: '2027-01-28' },
          referanse: 'bistand-ref',
          skalSendeVarsel: false,
          vurdertAv: 'Z123456',
          vurdertTidspunkt: '2026-01-29T10:00:00',
        },
      },
    },
  ],
});

const lagAutomatiskBistandsperiodeApi = (utfall: Utfall, vurderesIBehandlingen: boolean): AktivitetspengerApi =>
  Object.assign(new FakeAktivitetspengerApi(), {
    bekreftAksjonspunkt: fn(),
    hentVilkårsavklaringVurderinger: async (): Promise<VilkårsavklaringVurderingerDto> => ({
      vilkårType: vilkarType.BISTANDSVILKÅR,
      perioder: [
        {
          periode: { fom: '2025-01-01', tom: '2026-01-28' },
          utfall: Utfall.OPPFYLT,
          vurderesIBehandlingen: false,
        },
        ...lagFakeBistandVilkårsavklaringVurderinger(BistandsvilkårIkkeOppfyltÅrsak.KOMMET_I_ARBEID).perioder,
        {
          periode: { fom: '2027-01-29', tom: '2027-12-31' },
          utfall,
          vurderesIBehandlingen,
          avklaringOgVurdering: {
            avklaring: {
              avklaringtype: Avklaringtype.OPPHØR,
              foreslåttIBehandlingen: false,
              ikkeOppfyltÅrsak: BistandsvilkårIkkeOppfyltÅrsak.KOMMET_I_ARBEID,
              kilde: 'BRUKER',
              periode: { fom: '2027-01-29', tom: '2027-12-31' },
              referanse: 'automatisk-bistand-ref',
              skalSendeVarsel: false,
              vurdertAv: 'Automatikk',
              vurdertTidspunkt: '2026-01-29T10:00:00',
            },
            vurdering: {
              erManuellVurdering: false,
              erVilkårOppfylt: utfall === Utfall.OPPFYLT,
              begrunnelse: 'Automatisk vurdert periode.',
              fritekstVurderingBrev: 'Automatisk brevtekst.',
              skalSendeVarsel: false,
              vurdertAv: 'Automatikk',
              vurdertTidspunkt: '2026-01-29T10:00:00',
            },
          },
        },
      ],
    }),
  });

const lagFakeBistandVilkårsvurderingArgs = (ikkeOppfyltÅrsak: BistandsvilkårIkkeOppfyltÅrsak) => ({
  ...fakeBistandArgsBase,
  aksjonspunkter: [lagAksjonspunkt(AksjonspunktDefinisjon.VURDER_BISTANDSVILKÅR_OPPHØR)],
  api: Object.assign(new FakeAktivitetspengerApi(), {
    bekreftAksjonspunkt: fn(),
    hentVilkårsavklaringVurderinger: async () => lagFakeBistandVilkårsavklaringVurderinger(ikkeOppfyltÅrsak),
  }),
  onAksjonspunktBekreftet: fn(),
});

export const AutomatiskVurderteBistandsperioder: Story = {
  args: {
    ...lagFakeBistandVilkårsvurderingArgs(BistandsvilkårIkkeOppfyltÅrsak.KOMMET_I_ARBEID),
    behandling: { ...fakeBistandBehandling, id: 123 },
    api: lagAutomatiskBistandsperiodeApi(Utfall.OPPFYLT, false),
  },
  play: async ({ canvas, args }) => {
    await userEvent.click(await canvas.findByRole('tab', { name: 'Vilkårsvurdering' }));
    if (
      args.aksjonspunkter.some(
        ap =>
          ap.definisjon === AksjonspunktDefinisjon.NAV_KONTOR_FORESLÅR_VILKÅR ||
          ap.definisjon === AksjonspunktDefinisjon.NAV_KONTOR_BESLUTTER_VILKÅR,
      )
    ) {
      await canvas.findByRole('button', { name: 'Forhåndsvis brev' });
    }
    for (const dato of ['01.01.2025', '29.01.2027']) {
      await userEvent.click(canvas.getByRole('row', { name: new RegExp(dato.replaceAll('.', '\\.')) }));
      await expect(canvas.getByText('Automatisk vurdert')).toBeInTheDocument();
      await expect(
        canvas.getByText(/Skal ytelsen opphøres fordi bruker ikke lenger har behov for bistand/),
      ).toBeInTheDocument();
      await expect(canvas.getByText('Nei', { exact: true })).toBeInTheDocument();
      await expect(canvas.queryByText('Opphørsårsak')).not.toBeInTheDocument();
      await expect(canvas.queryByRole('radio')).not.toBeInTheDocument();
      await expect(canvas.queryByText('Perioden er ikke vurdert.')).not.toBeInTheDocument();
      await expect(canvas.getByText('Bruker har behov for bistand.', { exact: true })).toBeInTheDocument();
      await expect(canvas.queryByText(/Bruker har behov for bistand fra og med/)).not.toBeInTheDocument();
      await expect(canvas.queryByText('Automatisk brevtekst.')).not.toBeInTheDocument();
      await expect(canvas.queryByText(/^Vurdering av Z123456/)).not.toBeInTheDocument();
      await expect(canvas.queryByText(/Dersom du skal opphøre fra en annen dato/)).not.toBeInTheDocument();
      await expect(canvas.queryByText('Vurder om bruker ikke lenger har behov for bistand.')).not.toBeInTheDocument();
      await expect(canvas.queryByRole('button', { name: 'Forhåndsvis brev' })).not.toBeInTheDocument();
      await expect(
        canvas.queryByRole('button', { name: /Rediger vurdering|Bekreft og fortsett/ }),
      ).not.toBeInTheDocument();
    }
    await expect(args.api.bekreftAksjonspunkt).not.toHaveBeenCalled();
  },
};

export const ManuellBistandsperiodeEtterAutomatisk: Story = {
  ...AutomatiskVurderteBistandsperioder,
  play: async ({ canvas, args }) => {
    await userEvent.click(await canvas.findByRole('tab', { name: 'Vilkårsvurdering' }));
    await userEvent.click(canvas.getByRole('row', { name: /29\.01\.2027/ }));
    await expect(canvas.getByText('Automatisk vurdert')).toBeInTheDocument();
    await userEvent.click(canvas.getByRole('row', { name: /29\.01\.2026/ }));
    await expect(canvas.queryByText('Automatisk vurdert')).not.toBeInTheDocument();
    await expect(
      canvas.getByRole('radiogroup', { name: /Skal ytelsen opphøres fordi bruker ikke lenger har behov for bistand/ }),
    ).toBeInTheDocument();
    await expect(canvas.getByRole('button', { name: 'Bekreft og fortsett' })).toBeInTheDocument();
    await expect(args.api.bekreftAksjonspunkt).not.toHaveBeenCalled();
  },
};

export const AutomatiskIkkeOppfyltAktivPeriode: Story = {
  ...AutomatiskVurderteBistandsperioder,
  args: {
    ...AutomatiskVurderteBistandsperioder.args,
    api: lagAutomatiskBistandsperiodeApi(Utfall.IKKE_OPPFYLT, true),
    aksjonspunkter: [
      lagAksjonspunkt(AksjonspunktDefinisjon.VURDER_BISTANDSVILKÅR_OPPHØR, AksjonspunktStatus.UTFØRT),
      lagAksjonspunkt(AksjonspunktDefinisjon.NAV_KONTOR_FORESLÅR_VILKÅR),
    ],
  },
  play: async ({ canvas, args }) => {
    await userEvent.click(await canvas.findByRole('tab', { name: 'Vilkårsvurdering' }));
    await userEvent.click(canvas.getByRole('row', { name: /29\.01\.2027/ }));
    await expect(canvas.getByText('Automatisk vurdert')).toBeInTheDocument();
    await expect(canvas.getByText('Ja, fra og med 29.01.2027')).toBeInTheDocument();
    await expect(canvas.getByText('Opphørsårsak')).toBeInTheDocument();
    await expect(canvas.getByText('Har kommet i jobb, og har ikke lenger behov for bistand')).toBeInTheDocument();
    await expect(
      canvas.getByText('Bruker har ikke lenger behov for bistand fra og med 29.01.2027.'),
    ).toBeInTheDocument();
    await expect(canvas.queryByRole('radio')).not.toBeInTheDocument();
    await expect(canvas.queryByText('Vurder om bruker ikke lenger har behov for bistand.')).not.toBeInTheDocument();
    await expect(
      canvas.queryByRole('button', {
        name: /Rediger vurdering|Bekreft og fortsett|Send til beslutter|Forhåndsvis brev/,
      }),
    ).not.toBeInTheDocument();
    await expect(args.api.bekreftAksjonspunkt).not.toHaveBeenCalled();
  },
};

export const AutomatiskIkkeOppfyltAktivPeriodeForVeileder: Story = {
  ...AutomatiskIkkeOppfyltAktivPeriode,
  args: {
    ...AutomatiskIkkeOppfyltAktivPeriode.args,
    innloggetBruker: {
      aktivitetspengerDel1SaksbehandlerTilgang: { kanSaksbehandle: false, kanBeslutte: false },
    } satisfies InnloggetAnsattUngV2Dto,
  },
};

export const AutomatiskVurdertBosted: Story = {
  args: {
    ...fakeArgsBase,
    aksjonspunkter: [],
    onAksjonspunktBekreftet: fn(),
    api: lagFakeBostedApi({
      vilkårType: vilkarType.BOSTEDSVILKÅR,
      perioder: [
        {
          periode: { fom: '2027-03-30', tom: '2027-12-31' },
          utfall: Utfall.IKKE_OPPFYLT,
          vurderesIBehandlingen: true,
        },
      ],
    }),
  },
  play: async ({ canvas, args }) => {
    await userEvent.click(await canvas.findByRole('tab', { name: 'Vilkårsvurdering' }));
    await expect(canvas.getByText('Automatisk vurdert')).toBeInTheDocument();
    await expect(
      canvas.getByText('Bruker er ikke lenger bosatt i Trondheim kommune fra og med 30.03.2027.'),
    ).toBeInTheDocument();
    await expect(canvas.queryByText('Opphørsårsak')).not.toBeInTheDocument();
    await expect(
      canvas.queryByRole('button', { name: /Rediger vurdering|Bekreft og fortsett|Send til beslutter/ }),
    ).not.toBeInTheDocument();
    await expect(args.api.bekreftAksjonspunkt).not.toHaveBeenCalled();
  },
};

export const ForhåndsutfyltIkkeOppfyltBostedMedÅpentAksjonspunkt: Story = {
  args: {
    ...fakeArgsBase,
    aksjonspunkter: [lagAksjonspunkt(AksjonspunktDefinisjon.VURDER_BOSTEDSVILKÅR_OPPHØR)],
    onAksjonspunktBekreftet: fn(),
    api: lagFakeBostedApi({
      vilkårType: vilkarType.BOSTEDSVILKÅR,
      perioder: [
        {
          periode: { fom: '2026-01-29', tom: '2027-01-28' },
          utfall: Utfall.IKKE_OPPFYLT,
          vurderesIBehandlingen: true,
        },
      ],
    }),
  },
  play: async ({ canvas }) => {
    await userEvent.click(await canvas.findByRole('tab', { name: 'Vilkårsvurdering' }));
    await expect(canvas.getByRole('button', { name: 'Bekreft og fortsett' })).toBeInTheDocument();
    await expect(canvas.queryByRole('button', { name: /rediger vurdering/i })).not.toBeInTheDocument();
    await expect(canvas.queryByText('Automatisk vurdert')).not.toBeInTheDocument();
  },
};

export const AutomatiskVurdertBostedMedLøstAksjonspunkt: Story = {
  ...AutomatiskVurdertBosted,
  args: {
    ...AutomatiskVurdertBosted.args,
    aksjonspunkter: [lagAksjonspunkt(AksjonspunktDefinisjon.VURDER_BOSTEDSVILKÅR_OPPHØR, AksjonspunktStatus.UTFØRT)],
  },
};

export const AutomatiskVurderteBistandsperioderMedLøstAksjonspunkt: Story = {
  ...AutomatiskVurderteBistandsperioder,
  args: {
    ...AutomatiskVurderteBistandsperioder.args,
    aksjonspunkter: [
      {
        ...lagAksjonspunkt(AksjonspunktDefinisjon.VURDER_BISTANDSVILKÅR_OPPHØR, AksjonspunktStatus.UTFØRT),
        ansvarligSaksbehandler: 'Z123456',
      },
    ],
  },
};

export const AutomatiskVurderteBistandsperioderKlareForBeslutter: Story = {
  ...AutomatiskVurderteBistandsperioder,
  args: {
    ...AutomatiskVurderteBistandsperioder.args,
    aksjonspunkter: [
      lagAksjonspunkt(AksjonspunktDefinisjon.VURDER_BISTANDSVILKÅR_OPPHØR, AksjonspunktStatus.UTFØRT),
      lagAksjonspunkt(AksjonspunktDefinisjon.NAV_KONTOR_FORESLÅR_VILKÅR),
    ],
  },
};

export const AutomatiskVurderteBistandsperioderSendtTilBeslutter: Story = {
  ...AutomatiskVurderteBistandsperioder,
  args: {
    ...AutomatiskVurderteBistandsperioder.args,
    aksjonspunkter: [
      lagAksjonspunkt(AksjonspunktDefinisjon.VURDER_BISTANDSVILKÅR_OPPHØR, AksjonspunktStatus.UTFØRT),
      lagAksjonspunkt(AksjonspunktDefinisjon.NAV_KONTOR_BESLUTTER_VILKÅR),
    ],
  },
};

const fakeAktivitetBehandling = {
  ...fakeBehandling,
  behandlingÅrsaker: [{ behandlingArsakType: BehandlingÅrsakType.ENDRET_AKTIVITET }],
} satisfies typeof fakeBehandling;

const fakeAktivitetVilkår = {
  vilkarType: vilkarType.AKTIVITETSVILKÅR,
  lovReferanse: 'TODO AKT lovreferanse',
  overstyrbar: true,
  perioder: [
    {
      vilkarStatus: Utfall.IKKE_VURDERT,
      merknad: '-',
      merknadParametere: {},
      periode: { fom: '2026-01-29', tom: '2027-01-28' },
      begrunnelse: '',
      fritekstVurderingBrev: '',
      vurderesIBehandlingen: true,
    },
  ],
} satisfies VilkårMedPerioderDto;

const fakeAktivitetInnvilgetVilkårsavklaringer = {
  vilkårType: vilkarType.AKTIVITETSVILKÅR,
  perioder: [{ periode: { fom: '2026-01-29', tom: '2027-01-28' }, utfall: Utfall.OPPFYLT }],
} satisfies VilkårsavklaringerDto;

const fakeAktivitetApi: AktivitetspengerApi = Object.assign(Object.create(fakeAktivitetspengerApi), {
  hentVilkårsavklaringer: async () => fakeAktivitetInnvilgetVilkårsavklaringer,
});

const fakeAktivitetArgsBase = {
  ...fakeArgsBase,
  api: fakeAktivitetApi,
  behandling: fakeAktivitetBehandling,
  vilkår: [fakeAktivitetVilkår],
  aksjonspunkter: [lagAksjonspunkt(AksjonspunktDefinisjon.VURDER_FAKTA_OM_AKTIVITET)],
  onAksjonspunktBekreftet: fn(),
};

const fakeAktivitetVilkårsavklaringer = {
  vilkårType: vilkarType.AKTIVITETSVILKÅR,
  perioder: [
    {
      periode: { fom: '2026-01-29', tom: '2026-12-31' },
      utfall: Utfall.IKKE_OPPFYLT,
      avklaring: {
        avklaringtype: Avklaringtype.OPPHØR,
        begrunnelseIkkeVarsel: 'Bruker har selv meldt fra.',
        ikkeOppfyltÅrsak: AktivitetsvilkåretIkkeOppfyltÅrsak.ANNET,
        kilde: 'BRUKER',
        periode: { fom: '2026-01-29', tom: '2026-12-31' },
        referanse: 'aktivitet-ref',
        skalSendeVarsel: false,
        foreslåttIBehandlingen: true,
        vurdertAv: 'Z123456',
        vurdertTidspunkt: '2026-01-29T10:00:00',
      },
    },
  ],
} satisfies VilkårsavklaringerDto;

export const AktivitetÅrsakOgVarselAvbrytTilbakestillerDato: Story = {
  args: {
    ...AktivitetPreutfylt.args,
    aksjonspunkter: [lagAksjonspunkt(AksjonspunktDefinisjon.VURDER_FAKTA_OM_AKTIVITET, AksjonspunktStatus.UTFØRT)],
  },
  play: async ({ canvas }) => {
    await userEvent.click(canvas.getByRole('button', { name: /Rediger vurdering/i }));
    const dato = canvas.getByRole('textbox', { name: 'Opphøre fra og med' });
    await userEvent.clear(dato);
    await userEvent.type(dato, '02.02.2026');
    await userEvent.tab();
    await userEvent.click(canvas.getByRole('button', { name: 'Avbryt' }));
    await userEvent.click(canvas.getByRole('button', { name: /Rediger vurdering/i }));
    await expect(canvas.getByRole('textbox', { name: 'Opphøre fra og med' })).toHaveValue('29.01.2026');
  },
};

const lagÅrsakOgVarselLesevisning = (
  args: Pick<Parameters<typeof AktivitetspengerOpphør>[0], 'behandling' | 'vilkår' | 'aksjonspunkter'>,
  status: AksjonspunktDto['status'],
  avklaringer: VilkårsavklaringerDto,
  forventedeTekster: string[],
): Story => ({
  args: {
    ...fakeArgsBase,
    ...args,
    innloggetBruker: {
      aktivitetspengerDel1SaksbehandlerTilgang: { kanSaksbehandle: false, kanBeslutte: false },
    },
    aksjonspunkter: args.aksjonspunkter.map(ap => lagAksjonspunkt(ap.definisjon, status)),
    api: Object.assign(new FakeAktivitetspengerApi(), {
      bekreftAksjonspunkt: fn(),
      hentVilkårsavklaringer: async (): Promise<VilkårsavklaringerDto> => ({
        ...avklaringer,
        perioder: [
          ...avklaringer.perioder,
          { periode: { fom: '2027-01-29', tom: '2027-12-31' }, utfall: Utfall.IKKE_VURDERT },
        ],
      }),
    }),
    onAksjonspunktBekreftet: fn(),
  },
  play: async ({ canvas, args, step }) => {
    await step('Lagret avklaring vises uten redigering eller innsending', async () => {
      await userEvent.click(await canvas.findByRole('row', { name: /29\.01\.2026/i }));
      await expect(canvas.getByText('Opphøre fra en dato')).toBeInTheDocument();
      const dato = canvas.getByRole('textbox', { name: 'Opphøre fra og med' });
      await expect(dato).toHaveValue('29.01.2026');
      await expect(dato).toBeDisabled();
      for (const tekst of forventedeTekster) {
        await expect(canvas.getByText(tekst)).toBeInTheDocument();
      }
      await expect(canvas.queryByText('Perioden er ikke vurdert.')).not.toBeInTheDocument();
      await expect(
        canvas.queryByRole('button', { name: /Rediger vurdering|Bekreft og fortsett/ }),
      ).not.toBeInTheDocument();
    });
    await step('Periode uten avklaring viser tomtilstand uten skjema', async () => {
      await userEvent.click(canvas.getByRole('row', { name: /29\.01\.2027/i }));
      await expect(canvas.getByText('Perioden er ikke vurdert.')).toBeInTheDocument();
      await expect(canvas.queryByRole('radio')).not.toBeInTheDocument();
      await expect(canvas.queryByRole('textbox')).not.toBeInTheDocument();
      await expect(canvas.queryByRole('combobox')).not.toBeInTheDocument();
      await expect(
        canvas.queryByRole('button', { name: /Rediger vurdering|Bekreft og fortsett/ }),
      ).not.toBeInTheDocument();
    });
    await expect(args.api.bekreftAksjonspunkt).not.toHaveBeenCalled();
  },
});

const bostedAvklaringerForLesevisning = {
  vilkårType: vilkarType.BOSTEDSVILKÅR,
  perioder: [
    {
      periode: { fom: '2026-01-29', tom: '2026-12-31' },
      utfall: Utfall.IKKE_OPPFYLT,
      avklaring: {
        avklaringtype: Avklaringtype.OPPHØR,
        foreslåttIBehandlingen: true,
        ikkeOppfyltÅrsak: BostedsvilkårIkkeOppfyltÅrsak.IKKE_BOSATTADRESSE_I_TRONDHEIM,
        kilde: 'BRUKER',
        periode: { fom: '2026-01-29', tom: '2026-12-31' },
        referanse: 'bosted-lesevisning-ref',
        skalSendeVarsel: false,
        begrunnelseIkkeVarsel: 'Bruker har selv meldt fra.',
        vurdertAv: 'Z123456',
        vurdertTidspunkt: '2026-01-29T10:00:00',
      },
    },
  ],
} satisfies VilkårsavklaringerDto;

const bostedFaktaArgs = {
  ...fakeArgsBase,
  aksjonspunkter: [lagAksjonspunkt(AksjonspunktDefinisjon.VURDER_FAKTA_OM_BOSTED)],
};

export const BostedÅrsakOgVarselÅpentForVeileder: Story = lagÅrsakOgVarselLesevisning(
  bostedFaktaArgs,
  AksjonspunktStatus.OPPRETTET,
  bostedAvklaringerForLesevisning,
  ['Bruker', 'Bruker har selv meldt fra.'],
);

export const BostedÅrsakOgVarselLøstForVeileder: Story = lagÅrsakOgVarselLesevisning(
  bostedFaktaArgs,
  AksjonspunktStatus.UTFØRT,
  bostedAvklaringerForLesevisning,
  ['Bruker', 'Bruker har selv meldt fra.'],
);

export const BistandÅrsakOgVarselÅpentForVeileder: Story = lagÅrsakOgVarselLesevisning(
  fakeBistandArgsBase,
  AksjonspunktStatus.OPPRETTET,
  fakeBistandVilkårsavklaringer,
  ['Har startet i utdanning, og har ikke lenger behov for bistand', 'Melding fra skolen', 'Bruker har selv meldt fra.'],
);

export const BistandÅrsakOgVarselLøstForVeileder: Story = lagÅrsakOgVarselLesevisning(
  fakeBistandArgsBase,
  AksjonspunktStatus.UTFØRT,
  fakeBistandVilkårsavklaringer,
  ['Har startet i utdanning, og har ikke lenger behov for bistand', 'Melding fra skolen', 'Bruker har selv meldt fra.'],
);

export const AktivitetÅrsakOgVarselÅpentForVeileder: Story = lagÅrsakOgVarselLesevisning(
  fakeAktivitetArgsBase,
  AksjonspunktStatus.OPPRETTET,
  fakeAktivitetVilkårsavklaringer,
  ['Annen årsak', 'Bruker selv', 'Bruker har selv meldt fra.'],
);

export const AktivitetÅrsakOgVarselLøstForVeileder: Story = lagÅrsakOgVarselLesevisning(
  fakeAktivitetArgsBase,
  AksjonspunktStatus.UTFØRT,
  fakeAktivitetVilkårsavklaringer,
  ['Annen årsak', 'Bruker selv', 'Bruker har selv meldt fra.'],
);

export const AndreLivsoppholdytelserÅrsakOgVarselÅpentForVeileder: Story = lagÅrsakOgVarselLesevisning(
  fakeAndreLivsoppholdytelserArgsBase,
  AksjonspunktStatus.OPPRETTET,
  fakeVilkårsavklaringer,
  ['Arbeidsavklaringspenger', 'Bruker varslet om endringen selv.'],
);

export const AndreLivsoppholdytelserÅrsakOgVarselLøstForVeileder: Story = lagÅrsakOgVarselLesevisning(
  fakeAndreLivsoppholdytelserArgsBase,
  AksjonspunktStatus.UTFØRT,
  fakeVilkårsavklaringer,
  ['Arbeidsavklaringspenger', 'Bruker varslet om endringen selv.'],
);

const lagFakeAktivitetVilkårsavklaringVurderinger = (
  ikkeOppfyltÅrsak: AktivitetsvilkåretIkkeOppfyltÅrsak,
  utfall: Utfall = Utfall.IKKE_VURDERT,
  erVilkårOppfylt: boolean | undefined = utfall === Utfall.IKKE_VURDERT ? undefined : utfall === Utfall.OPPFYLT,
): VilkårsavklaringVurderingerDto => ({
  vilkårType: vilkarType.AKTIVITETSVILKÅR,
  perioder: [
    {
      periode: { fom: '2026-01-29', tom: '2027-01-28' },
      utfall,
      vurderesIBehandlingen: true,
      avklaringOgVurdering: {
        avklaring: {
          avklaringtype: Avklaringtype.OPPHØR,
          foreslåttIBehandlingen: true,
          ikkeOppfyltÅrsak,
          kilde: 'BRUKER',
          periode: { fom: '2026-01-29', tom: '2027-01-28' },
          referanse: 'aktivitet-ref',
          skalSendeVarsel: true,
          vurdertAv: 'Z123456',
          vurdertTidspunkt: '2026-01-29T10:00:00',
          uttalelse: {
            harUttalelse: true,
            mottattTidspunkt: '2026-02-10T09:30:00',
            uttalelseTekst: 'Jeg har vært syk og har derfor ikke møtt opp.',
          },
        },
        vurdering:
          erVilkårOppfylt === undefined
            ? undefined
            : {
                begrunnelse: 'Bruker har ikke møtt til avtalte aktiviteter.',
                fritekstVurderingBrev: 'Du har ikke deltatt i aktivitetene du har avtalt med Nav.',
                erManuellVurdering: true,
                erVilkårOppfylt,
                skalSendeVarsel: true,
                vurdertAv: 'Z123456',
                vurdertTidspunkt: '2026-02-12T10:00:00',
              },
      },
    },
  ],
});

const lagFakeAktivitetVilkårsvurderingArgs = (
  ikkeOppfyltÅrsak: AktivitetsvilkåretIkkeOppfyltÅrsak,
  {
    status = AksjonspunktStatus.OPPRETTET,
    utfall = Utfall.IKKE_VURDERT,
    kanSaksbehandle = true,
    erVilkårOppfylt = utfall === Utfall.IKKE_VURDERT ? undefined : utfall === Utfall.OPPFYLT,
  }: {
    status?: AksjonspunktDto['status'];
    utfall?: Utfall;
    kanSaksbehandle?: boolean;
    erVilkårOppfylt?: boolean;
  } = {},
) => ({
  ...fakeAktivitetArgsBase,
  innloggetBruker: {
    aktivitetspengerDel1SaksbehandlerTilgang: { kanSaksbehandle, kanBeslutte: false },
  } satisfies InnloggetAnsattUngV2Dto,
  aksjonspunkter: [lagAksjonspunkt(AksjonspunktDefinisjon.VURDER_AKTIVITETSVILKÅR_OPPHØR, status)],
  api: Object.assign(new FakeAktivitetspengerApi(), {
    bekreftAksjonspunkt: fn(),
    hentVilkårsavklaringVurderinger: async () =>
      lagFakeAktivitetVilkårsavklaringVurderinger(ikkeOppfyltÅrsak, utfall, erVilkårOppfylt),
  }),
  onAksjonspunktBekreftet: fn(),
});

export const ReturnertFraBeslutterMedLagretOpphør: Story = {
  args: {
    ...lagFakeAktivitetVilkårsvurderingArgs(AktivitetsvilkåretIkkeOppfyltÅrsak.ANNET, {
      erVilkårOppfylt: false,
    }),
    aksjonspunkter: [
      {
        definisjon: AksjonspunktDefinisjon.VURDER_AKTIVITETSVILKÅR_OPPHØR,
        status: AksjonspunktStatus.OPPRETTET,
        toTrinnsBehandlingGodkjent: false,
      },
    ],
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('textbox', { name: /vurder om bruker ikke lenger er i aktivitet/i })).toHaveValue(
      'Bruker har ikke møtt til avtalte aktiviteter.',
    );
    await expect(canvas.getByRole('radio', { name: /ja, fra og med/i })).toBeChecked();
    await expect(canvas.getByRole('radio', { name: 'Nei' })).not.toBeChecked();
    await expect(canvas.getByRole('button', { name: 'Bekreft og fortsett' })).toBeInTheDocument();
  },
};

export const ReturnertFraBeslutterUtenOpphør: Story = {
  args: {
    ...lagFakeAktivitetVilkårsvurderingArgs(AktivitetsvilkåretIkkeOppfyltÅrsak.ANNET, {
      erVilkårOppfylt: true,
    }),
    aksjonspunkter: [
      {
        ...lagAksjonspunkt(AksjonspunktDefinisjon.VURDER_AKTIVITETSVILKÅR_OPPHØR),
        toTrinnsBehandlingGodkjent: false,
      },
    ],
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('radio', { name: 'Nei' })).toBeChecked();
    await expect(canvas.getByRole('radio', { name: /ja, fra og med/i })).not.toBeChecked();
    await expect(canvas.getByRole('button', { name: 'Bekreft og fortsett' })).toBeInTheDocument();
  },
};

export const ManuellAktivitetsvurderingMedLøstAksjonspunkt: Story = {
  args: lagFakeAktivitetVilkårsvurderingArgs(AktivitetsvilkåretIkkeOppfyltÅrsak.ANNET, {
    status: AksjonspunktStatus.UTFØRT,
    utfall: Utfall.OPPFYLT,
  }),
  play: async ({ canvas }) => {
    await userEvent.click(await canvas.findByRole('tab', { name: 'Vilkårsvurdering' }));
    const redigerVurdering = await canvas.findByRole('button', { name: /rediger vurdering/i });
    await expect(redigerVurdering).toBeInTheDocument();
    await expect(canvas.queryByRole('button', { name: 'Bekreft og fortsett' })).not.toBeInTheDocument();
    await expect(canvas.queryByText('Automatisk vurdert')).not.toBeInTheDocument();
    await userEvent.click(redigerVurdering);
    await expect(canvas.getByRole('radio', { name: 'Nei' })).toBeChecked();
    await expect(canvas.getByRole('button', { name: 'Bekreft og fortsett' })).toBeInTheDocument();
    await expect(canvas.queryByText('Automatisk vurdert')).not.toBeInTheDocument();
  },
};
