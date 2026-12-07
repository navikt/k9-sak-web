/* eslint-disable storybook/prefer-pascal-case */
import { AksjonspunktDefinisjon } from '@k9-sak-web/backend/ungsak/kodeverk/behandling/aksjonspunkt/AksjonspunktDefinisjon.js';
import { AksjonspunktStatus } from '@k9-sak-web/backend/ungsak/kodeverk/behandling/aksjonspunkt/AksjonspunktStatus.js';
import { BehandlingÅrsakType } from '@k9-sak-web/backend/ungsak/kodeverk/behandling/BehandlingÅrsakType.js';
import { AktivitetsvilkåretIkkeOppfyltÅrsak } from '@k9-sak-web/backend/ungsak/kodeverk/vilkår/AktivitetsvilkåretIkkeOppfyltÅrsak.js';
import { Avklaringtype } from '@k9-sak-web/backend/ungsak/kodeverk/vilkår/Avklaringtype.js';
import { Utfall } from '@k9-sak-web/backend/ungsak/kodeverk/vilkår/Utfall.js';
import { vilkarType } from '@k9-sak-web/backend/ungsak/kodeverk/vilkår/VilkårType.js';
import type { AksjonspunktDto } from '@k9-sak-web/backend/ungsak/kontrakt/aksjonspunkt/AksjonspunktDto.js';
import type { BehandlingDto } from '@k9-sak-web/backend/ungsak/kontrakt/behandling/BehandlingDto.js';
import type { InnloggetAnsattUngV2Dto } from '@k9-sak-web/backend/ungsak/kontrakt/nav-ansatt/InnloggetAnsattUngV2Dto.js';
import type { VilkårMedPerioderDto } from '@k9-sak-web/backend/ungsak/kontrakt/vilkår/VilkårMedPerioderDto.js';
import type {
  VilkårsavklaringerDto,
  VilkårsavklaringVurderingerDto,
} from '@k9-sak-web/backend/ungsak/kontrakt/vilkår/VilkårsavklaringerDto.js';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, fn, userEvent, waitFor, within } from 'storybook/test';
import { FakeAktivitetspengerApi, fakeAktivitetspengerApi } from '../../storybook/mocks/FakeAktivitetspengerApi.js';
import type { AktivitetspengerApi } from '../aktivitetspenger-prosess/AktivitetspengerApi.js';
import { AktivitetspengerOpphør } from './AktivitetspengerOpphør.js';
import {
  fakeArgsBase,
  fakeBehandling,
  findVarselRadiogroup,
  lagAksjonspunkt,
} from './AktivitetspengerOpphør.storyUtils.js';

const meta = {
  title: 'gui/prosess/aktivitetspenger-opphør/AktivitetspengerOpphør/Aktivitet',
  component: AktivitetspengerOpphør,
} satisfies Meta<typeof AktivitetspengerOpphør>;
export default meta;

type Story = StoryObj<typeof meta>;

const fakeAktivitetBehandling = {
  ...fakeBehandling,
  behandlingÅrsaker: [{ behandlingArsakType: BehandlingÅrsakType.ENDRET_AKTIVITET }],
} as BehandlingDto;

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

export const Aktivitet: Story = {
  args: {
    ...fakeAktivitetArgsBase,
    api: Object.assign(Object.create(fakeAktivitetApi), {
      bekreftAksjonspunkt: fn(),
    }) as AktivitetspengerApi,
  },
  play: async ({ canvas, canvasElement, step, args }) => {
    await step('Skjemaet viser overskrift og lovreferanse', async () => {
      await expect(canvas.getByText('Ikke i aktivitet')).toBeInTheDocument();
      await expect(canvas.getByRole('link', { name: '8' })).toHaveAttribute('href', expect.stringContaining('§8'));
    });

    await step('Velg den nye perioden som ikke er satt', async () => {
      await userEvent.click(await canvas.findByRole('row', { name: /ikke satt/i }));
    });

    await step('Velg opphør fra en dato', async () => {
      await userEvent.click(canvas.getByRole('radio', { name: 'Opphøre fra en dato' }));
      const opphørsdato = canvas.getByRole('textbox', { name: /opphøre fra og med/i });
      await userEvent.clear(opphørsdato);
      await userEvent.type(opphørsdato, '01.05.2026');
    });

    await step('Velg årsak og kilde', async () => {
      await userEvent.selectOptions(
        canvas.getByRole('combobox', { name: /velg årsak/i }),
        AktivitetsvilkåretIkkeOppfyltÅrsak.ANNET,
      );
      await userEvent.selectOptions(
        canvas.getByRole('combobox', { name: /hvor har du fått opplysningene fra/i }),
        'BRUKER',
      );
    });

    await step('Velg å sende varsel, skriv tekst og bekreft forhåndsvarsel', async () => {
      await userEvent.click(within(findVarselRadiogroup(canvas)).getByRole('radio', { name: 'Ja' }));
      await userEvent.type(
        canvas.getByRole('textbox', { name: /tekst i forhåndsvarsel/i }),
        'Bruker har ikke møtt til planlagte aktiviteter.',
      );
      await userEvent.click(canvas.getByRole('button', { name: /bekreft og fortsett/i }));
      const modal = await within(canvasElement.ownerDocument.body).findByRole('dialog', {
        name: /send forhåndsvarsel/i,
      });
      await userEvent.click(within(modal).getByRole('button', { name: /send forhåndsvarsel/i }));
    });

    await step('Payload sendes til riktig aksjonspunkt', async () => {
      await waitFor(() =>
        expect(args.api.bekreftAksjonspunkt).toHaveBeenCalledWith(
          fakeAktivitetBehandling.uuid,
          fakeAktivitetBehandling.versjon,
          [
            {
              '@type': AksjonspunktDefinisjon.VURDER_FAKTA_OM_AKTIVITET,
              begrunnelse: 'Løser aksjonspunkt VURDER_FAKTA_OM_AKTIVITET',
              avklaringer: [
                {
                  periode: { fom: '2026-05-01', tom: undefined },
                  avklaring: expect.objectContaining({
                    ikkeOppfyltÅrsak: AktivitetsvilkåretIkkeOppfyltÅrsak.ANNET,
                    kilde: 'BRUKER',
                    kildeFritekst: undefined,
                    skalSendeVarsel: true,
                    fritekstTilVarsel: 'Bruker har ikke møtt til planlagte aktiviteter.',
                  }),
                },
              ],
            },
          ],
        ),
      );
    });
  },
};
export const AktivitetBytteÅrsakSkjulerOgBevarerVarseltekst: Story = {
  args: {
    ...fakeAktivitetArgsBase,
    api: Object.assign(Object.create(fakeAktivitetApi), {
      bekreftAksjonspunkt: fn(),
    }),
  },
  play: async ({ canvas, canvasElement, step, args }) => {
    const varseltekst = 'Bruker har ikke møtt til planlagte aktiviteter.';

    await step('Fyll inn opphør og forhåndsvarsel med årsak Annet', async () => {
      await userEvent.click(await canvas.findByRole('row', { name: /ikke satt/i }));
      await userEvent.click(canvas.getByRole('radio', { name: 'Opphøre fra en dato' }));
      const opphørsdato = canvas.getByRole('textbox', { name: /opphøre fra og med/i });
      await userEvent.clear(opphørsdato);
      await userEvent.type(opphørsdato, '01.05.2026');
      await userEvent.selectOptions(
        canvas.getByRole('combobox', { name: /velg årsak/i }),
        AktivitetsvilkåretIkkeOppfyltÅrsak.ANNET,
      );
      await userEvent.selectOptions(
        canvas.getByRole('combobox', { name: /hvor har du fått opplysningene fra/i }),
        'BRUKER',
      );
      await userEvent.click(within(findVarselRadiogroup(canvas)).getByRole('radio', { name: 'Ja' }));
      await userEvent.type(canvas.getByRole('textbox', { name: /tekst i forhåndsvarsel/i }), varseltekst);
    });

    await step('Nye årsaker skjuler teksten, og Annet gjenoppretter den', async () => {
      for (const årsak of [
        AktivitetsvilkåretIkkeOppfyltÅrsak.FRAVÆR_FRA_PLANLAGT_AKTIVITET,
        AktivitetsvilkåretIkkeOppfyltÅrsak.AVSTÅR_FRA_TILBUD_OM_ARBEID_UTEN_RIMELIG_GRUNN,
      ]) {
        await userEvent.selectOptions(canvas.getByRole('combobox', { name: /velg årsak/i }), årsak);
        await expect(canvas.queryByRole('textbox', { name: /tekst i forhåndsvarsel/i })).not.toBeInTheDocument();
        await userEvent.selectOptions(
          canvas.getByRole('combobox', { name: /velg årsak/i }),
          AktivitetsvilkåretIkkeOppfyltÅrsak.ANNET,
        );
        await expect(canvas.getByRole('textbox', { name: /tekst i forhåndsvarsel/i })).toHaveValue(varseltekst);
      }
    });

    await step('Send forhåndsvarsel med ny årsak uten den skjulte teksten', async () => {
      await userEvent.selectOptions(
        canvas.getByRole('combobox', { name: /velg årsak/i }),
        AktivitetsvilkåretIkkeOppfyltÅrsak.FRAVÆR_FRA_PLANLAGT_AKTIVITET,
      );
      await userEvent.click(canvas.getByRole('button', { name: /bekreft og fortsett/i }));
      const modal = await within(canvasElement.ownerDocument.body).findByRole('dialog', {
        name: /send forhåndsvarsel/i,
      });
      await userEvent.click(within(modal).getByRole('button', { name: /send forhåndsvarsel/i }));
      await waitFor(() =>
        expect(args.api.bekreftAksjonspunkt).toHaveBeenCalledWith(
          fakeAktivitetBehandling.uuid,
          fakeAktivitetBehandling.versjon,
          [
            expect.objectContaining({
              '@type': AksjonspunktDefinisjon.VURDER_FAKTA_OM_AKTIVITET,
              avklaringer: [
                expect.objectContaining({
                  avklaring: expect.objectContaining({
                    ikkeOppfyltÅrsak: AktivitetsvilkåretIkkeOppfyltÅrsak.FRAVÆR_FRA_PLANLAGT_AKTIVITET,
                    skalSendeVarsel: true,
                    fritekstTilVarsel: undefined,
                  }),
                }),
              ],
            }),
          ],
        ),
      );
    });
  },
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

export const AktivitetPreutfylt: Story = {
  args: {
    ...fakeAktivitetArgsBase,
    behandling: { ...fakeAktivitetBehandling, uuid: 'fake-aktivitet-preutfylt-behandling' },
    api: Object.assign(Object.create(fakeAktivitetspengerApi), {
      bekreftAksjonspunkt: fn(),
      hentVilkårsavklaringer: fn(async () => fakeAktivitetVilkårsavklaringer),
    }) as AktivitetspengerApi,
  },
  play: async ({ canvas, step, args }) => {
    await step('Velg perioden fra avklaringen', async () => {
      await userEvent.click(await canvas.findByRole('row', { name: /29\.01\.2026/i }));
    });

    await step('Åpent aksjonspunkt viser det forhåndsutfylte skjemaet direkte', async () => {
      await expect(canvas.getByRole('button', { name: /bekreft og fortsett/i })).toBeInTheDocument();
      await expect(canvas.queryByRole('button', { name: /rediger vurdering/i })).not.toBeInTheDocument();
    });

    await step('Feltene er forhåndsutfylt', async () => {
      await expect(canvas.getByRole('radio', { name: 'Opphøre fra en dato' })).toBeChecked();
      await expect(canvas.getByRole('combobox', { name: /velg årsak/i })).toHaveValue(
        AktivitetsvilkåretIkkeOppfyltÅrsak.ANNET,
      );
      await expect(canvas.getByRole('combobox', { name: /hvor har du fått opplysningene fra/i })).toHaveValue('BRUKER');
      await expect(canvas.getByRole('radio', { name: 'Nei' })).toBeChecked();
      await expect(
        canvas.getByRole('textbox', { name: /begrunnelse for hvorfor det ikke er behov for varsel/i }),
      ).toHaveValue('Bruker har selv meldt fra.');
    });

    await step('Datoene er tomme når opphør endres til avslag', async () => {
      await userEvent.click(canvas.getByRole('radio', { name: 'Avslå en innvilget periode' }));
      await expect(canvas.getByRole('textbox', { name: 'Fra og med' })).toHaveValue('');
      await expect(canvas.getByRole('textbox', { name: 'Til og med' })).toHaveValue('');
    });

    await step('Nye avslagsdatoer sendes i payload', async () => {
      await userEvent.type(canvas.getByRole('textbox', { name: 'Fra og med' }), '02.03.2026');
      await userEvent.type(canvas.getByRole('textbox', { name: 'Til og med' }), '30.06.2026');
      await userEvent.click(canvas.getByRole('button', { name: /bekreft og fortsett/i }));

      await expect(args.api.bekreftAksjonspunkt).toHaveBeenCalledWith(args.behandling.uuid, args.behandling.versjon, [
        expect.objectContaining({
          avklaringer: [
            expect.objectContaining({
              periode: { fom: '2026-03-02', tom: '2026-06-30' },
            }),
          ],
        }),
      ]);
    });
  },
};

export const AktivitetAvslagPreutfylt: Story = {
  args: {
    ...fakeAktivitetArgsBase,
    aksjonspunkter: [lagAksjonspunkt(AksjonspunktDefinisjon.VURDER_FAKTA_OM_AKTIVITET, AksjonspunktStatus.UTFØRT)],
    behandling: { ...fakeAktivitetBehandling, uuid: 'fake-aktivitet-avslag-preutfylt-behandling' },
    api: Object.assign(new FakeAktivitetspengerApi(), {
      bekreftAksjonspunkt: fn(),
      hentVilkårsavklaringer: fn(async (): Promise<VilkårsavklaringerDto> => ({
        vilkårType: vilkarType.AKTIVITETSVILKÅR,
        perioder: fakeAktivitetVilkårsavklaringer.perioder.map(periode => ({
          ...periode,
          avklaring: {
            ...periode.avklaring,
            avklaringtype: Avklaringtype.AVSLAG,
            periode: { fom: '2026-03-02', tom: '2026-06-30' },
          },
        })),
      })),
    }),
  },
  play: async ({ canvas, args }) => {
    await userEvent.click(canvas.getByRole('button', { name: /Rediger vurdering/i }));
    await expect(canvas.getByRole('radio', { name: 'Avslå en innvilget periode' })).toBeChecked();
    await expect(canvas.getByRole('textbox', { name: 'Fra og med' })).toHaveValue('02.03.2026');
    await expect(canvas.getByRole('textbox', { name: 'Til og med' })).toHaveValue('30.06.2026');

    await userEvent.click(canvas.getByRole('radio', { name: 'Opphøre fra en dato' }));
    const opphørsdato = canvas.getByRole('textbox', { name: 'Opphøre fra og med' });
    await userEvent.clear(opphørsdato);
    await userEvent.type(opphørsdato, '15.04.2026');
    await userEvent.click(canvas.getByRole('button', { name: /bekreft og fortsett/i }));

    await expect(args.api.bekreftAksjonspunkt).toHaveBeenCalledWith(args.behandling.uuid, args.behandling.versjon, [
      expect.objectContaining({
        avklaringer: [
          expect.objectContaining({
            periode: { fom: '2026-04-15', tom: undefined },
          }),
        ],
      }),
    ]);
  },
};

const lagFakeAktivitetVilkårsavklaringVurderinger = (
  ikkeOppfyltÅrsak: AktivitetsvilkåretIkkeOppfyltÅrsak,
  utfall: Utfall = Utfall.IKKE_VURDERT,
  skalSendeVarsel = true,
  vurderingSkalSendeVarsel = true,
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
          skalSendeVarsel,
          vurdertAv: 'Z123456',
          vurdertTidspunkt: '2026-01-29T10:00:00',
          uttalelse: {
            harUttalelse: true,
            mottattTidspunkt: '2026-02-10T09:30:00',
            uttalelseTekst: 'Jeg har vært syk og har derfor ikke møtt opp.',
          },
        },
        vurdering:
          utfall === Utfall.IKKE_VURDERT
            ? undefined
            : {
                begrunnelse: 'Bruker har ikke møtt til avtalte aktiviteter.',
                fritekstVurderingBrev: 'Du har ikke deltatt i aktivitetene du har avtalt med Nav.',
                erManuellVurdering: true,
                erVilkårOppfylt: utfall === Utfall.OPPFYLT,
                skalSendeVarsel: vurderingSkalSendeVarsel,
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
    skalSendeVarsel = true,
    vurderingSkalSendeVarsel = true,
  }: {
    status?: AksjonspunktDto['status'];
    utfall?: Utfall;
    kanSaksbehandle?: boolean;
    skalSendeVarsel?: boolean;
    vurderingSkalSendeVarsel?: boolean;
  } = {},
) => ({
  ...fakeAktivitetArgsBase,
  innloggetBruker: {
    aktivitetspengerDel1SaksbehandlerTilgang: { kanSaksbehandle, kanBeslutte: false },
  } satisfies InnloggetAnsattUngV2Dto,
  aksjonspunkter: [lagAksjonspunkt(AksjonspunktDefinisjon.VURDER_AKTIVITETSVILKÅR_OPPHØR, status)],
  api: Object.assign(Object.create(fakeAktivitetspengerApi), {
    bekreftAksjonspunkt: fn(),
    hentVilkårsavklaringVurderinger: async () =>
      lagFakeAktivitetVilkårsavklaringVurderinger(ikkeOppfyltÅrsak, utfall, skalSendeVarsel, vurderingSkalSendeVarsel),
  }) as AktivitetspengerApi,
  onAksjonspunktBekreftet: fn(),
});

export const AktivitetVilkårsvurderingOpphør: Story = {
  args: lagFakeAktivitetVilkårsvurderingArgs(AktivitetsvilkåretIkkeOppfyltÅrsak.ANNET),
  play: async ({ canvas, step, args }) => {
    await step('Vilkårsvurdering-fanen er valgt og viser aktivitet med tilbakemelding fra bruker', async () => {
      await expect(await canvas.findByText('Vurdering av ikke i aktivitet')).toBeInTheDocument();
      await expect(canvas.getByText('Har du en tilbakemelding?')).toBeInTheDocument();
      await expect(canvas.getByText('Svar på forhåndsvarsel')).toBeInTheDocument();
      await expect(canvas.getByText('Jeg har vært syk og har derfor ikke møtt opp.')).toBeInTheDocument();
    });

    await step('Fyll inn begrunnelse og velg opphør', async () => {
      await userEvent.type(
        canvas.getByRole('textbox', { name: /vurder om bruker ikke lenger er i aktivitet/i }),
        'Bruker har ikke møtt til avtalte aktiviteter.',
      );
      await userEvent.click(canvas.getByRole('radio', { name: 'Nei' }));
      await expect(
        canvas.queryByRole('radiogroup', { name: 'Er brukeren kjent med at saken vurderes på nytt?' }),
      ).not.toBeInTheDocument();
      await userEvent.click(canvas.getByRole('radio', { name: /ja, fra og med 29\.01\.2026/i }));
      await expect(
        canvas.queryByRole('radiogroup', { name: 'Er brukeren kjent med at saken vurderes på nytt?' }),
      ).not.toBeInTheDocument();
    });

    await step('Fritekst til opphørsbrev vises uten avkrysningsboks når årsaken er annet', async () => {
      await expect(canvas.queryByLabelText('Legg til fritekstbeskrivelse i avslagsbrev')).not.toBeInTheDocument();
      await userEvent.type(
        canvas.getByRole('textbox', { name: 'Fritekst opphørsbrev' }),
        'Du har ikke deltatt i aktivitetene du har avtalt med Nav.',
      );
    });

    await step('Bekreft og fortsett', async () => {
      await userEvent.click(canvas.getByRole('button', { name: /bekreft og fortsett/i }));
    });

    await step('Payload sendes til riktig aksjonspunkt med fritekst', async () => {
      await expect(args.api.bekreftAksjonspunkt).toHaveBeenCalledWith(
        fakeAktivitetBehandling.uuid,
        fakeAktivitetBehandling.versjon,
        [
          {
            '@type': AksjonspunktDefinisjon.VURDER_AKTIVITETSVILKÅR_OPPHØR,
            begrunnelse: 'Bruker har ikke møtt til avtalte aktiviteter.',
            vurdertePerioder: [
              {
                begrunnelse: 'Bruker har ikke møtt til avtalte aktiviteter.',
                erVilkårOppfylt: false,
                periode: { fom: '2026-01-29', tom: '2027-01-28' },
                fritekstVurderingBrev: 'Du har ikke deltatt i aktivitetene du har avtalt med Nav.',
                skalSendeVarsel: true,
              },
            ],
          },
        ],
      );
      await expect(args.onAksjonspunktBekreftet).toHaveBeenCalled();
    });
  },
};

export const AktivitetVilkårsvurderingIkkeOpphør: Story = {
  args: lagFakeAktivitetVilkårsvurderingArgs(AktivitetsvilkåretIkkeOppfyltÅrsak.AVKORTET, {
    skalSendeVarsel: false,
  }),
  play: async ({ canvas, step, args }) => {
    await step('Avkrysningsboks for fritekst vises ved opphør når årsaken ikke er annet', async () => {
      await userEvent.click(await canvas.findByRole('radio', { name: /ja, fra og med/i }));
      await expect(canvas.getByLabelText('Legg til fritekstbeskrivelse i avslagsbrev')).toBeInTheDocument();
      await expect(canvas.queryByRole('textbox', { name: 'Fritekst opphørsbrev' })).not.toBeInTheDocument();
    });

    await step('Fyll inn begrunnelse og velg nei', async () => {
      await userEvent.type(
        canvas.getByRole('textbox', { name: /vurder om bruker ikke lenger er i aktivitet/i }),
        'Bruker er fortsatt i aktivitet.',
      );
      await userEvent.click(canvas.getByRole('radio', { name: 'Nei' }));
      await expect(canvas.queryByLabelText('Legg til fritekstbeskrivelse i brevet')).not.toBeInTheDocument();
      const brukerInformertGroup = canvas.getByRole('radiogroup', {
        name: 'Er brukeren kjent med at saken vurderes på nytt?',
      });
      await expect(brukerInformertGroup).toBeInTheDocument();
      await expect(
        within(brukerInformertGroup).getByRole('radio', { name: 'Ja (det sendes vedtaksbrev)' }),
      ).not.toBeChecked();
      await userEvent.click(within(brukerInformertGroup).getByRole('radio', { name: 'Ja (det sendes vedtaksbrev)' }));
      await expect(canvas.getByLabelText('Legg til fritekstbeskrivelse i brevet')).toBeInTheDocument();
      await userEvent.click(canvas.getByRole('button', { name: /bekreft og fortsett/i }));
    });

    await step('Vilkåret sendes som oppfylt uten fritekst', async () => {
      await expect(args.api.bekreftAksjonspunkt).toHaveBeenCalledWith(
        fakeAktivitetBehandling.uuid,
        fakeAktivitetBehandling.versjon,
        [
          expect.objectContaining({
            '@type': AksjonspunktDefinisjon.VURDER_AKTIVITETSVILKÅR_OPPHØR,
            vurdertePerioder: [
              expect.objectContaining({
                erVilkårOppfylt: true,
                fritekstVurderingBrev: undefined,
              }),
            ],
          }),
        ],
      );
    });
  },
};

export const AktivitetVilkårsvurderingSkjultSvarBlokkererIkkeInnsending: Story = {
  args: lagFakeAktivitetVilkårsvurderingArgs(AktivitetsvilkåretIkkeOppfyltÅrsak.AVKORTET, {
    skalSendeVarsel: false,
  }),
  play: async ({ canvas, step, args }) => {
    await step('Velg nei uten å svare på om brukeren er informert', async () => {
      await userEvent.type(
        canvas.getByRole('textbox', { name: /vurder om bruker ikke lenger er i aktivitet/i }),
        'Bruker er fortsatt i aktivitet.',
      );
      await userEvent.click(canvas.getByRole('radio', { name: 'Nei' }));
      const brukerInformertGroup = canvas.getByRole('radiogroup', {
        name: 'Er brukeren kjent med at saken vurderes på nytt?',
      });
      await expect(brukerInformertGroup).toBeInTheDocument();
      await expect(
        within(brukerInformertGroup).getByRole('radio', { name: 'Ja (det sendes vedtaksbrev)' }),
      ).not.toBeChecked();
      await expect(
        within(brukerInformertGroup).getByRole('radio', { name: 'Nei (det sendes ikke vedtaksbrev)' }),
      ).not.toBeChecked();
    });

    await step('Skjul feltet ved å velge opphør', async () => {
      await userEvent.click(canvas.getByRole('radio', { name: /ja, fra og med 29\.01\.2026/i }));
      await expect(
        canvas.queryByRole('radiogroup', { name: 'Er brukeren kjent med at saken vurderes på nytt?' }),
      ).not.toBeInTheDocument();
    });

    await step('Innsending blokkeres ikke av det skjulte feltet, og svaret sendes ikke', async () => {
      await userEvent.click(canvas.getByRole('button', { name: /bekreft og fortsett/i }));
      await expect(args.api.bekreftAksjonspunkt).toHaveBeenCalledWith(
        fakeAktivitetBehandling.uuid,
        fakeAktivitetBehandling.versjon,
        [
          expect.objectContaining({
            '@type': AksjonspunktDefinisjon.VURDER_AKTIVITETSVILKÅR_OPPHØR,
            vurdertePerioder: [
              expect.objectContaining({
                erVilkårOppfylt: false,
                fritekstVurderingBrev: undefined,
              }),
            ],
          }),
        ],
      );
    });
  },
};

export const AktivitetVilkårsvurderingNullstillerInformertSvarVedOpphør: Story = {
  args: lagFakeAktivitetVilkårsvurderingArgs(AktivitetsvilkåretIkkeOppfyltÅrsak.AVKORTET, {
    skalSendeVarsel: false,
  }),
  play: async ({ canvas, step, args }) => {
    await step('Svar «Nei» på spørsmålet ved nei uten varsel', async () => {
      await userEvent.type(
        canvas.getByRole('textbox', { name: /vurder om bruker ikke lenger er i aktivitet/i }),
        'Bruker har ikke møtt til avtalte aktiviteter.',
      );
      await userEvent.click(canvas.getByRole('radio', { name: 'Nei' }));
      const brukerInformertGroup = canvas.getByRole('radiogroup', {
        name: 'Er brukeren kjent med at saken vurderes på nytt?',
      });
      await userEvent.click(
        within(brukerInformertGroup).getByRole('radio', { name: 'Nei (det sendes ikke vedtaksbrev)' }),
      );
    });

    await step('Spørsmålet er ubesvart når det vises igjen etter opphør', async () => {
      await userEvent.click(canvas.getByRole('radio', { name: /ja, fra og med 29\.01\.2026/i }));
      await expect(
        canvas.queryByRole('radiogroup', { name: 'Er brukeren kjent med at saken vurderes på nytt?' }),
      ).not.toBeInTheDocument();
      await userEvent.click(canvas.getByRole('radio', { name: 'Nei' }));
      const brukerInformertGroup = canvas.getByRole('radiogroup', {
        name: 'Er brukeren kjent med at saken vurderes på nytt?',
      });
      await expect(
        within(brukerInformertGroup).getByRole('radio', { name: 'Ja (det sendes vedtaksbrev)' }),
      ).not.toBeChecked();
      await expect(
        within(brukerInformertGroup).getByRole('radio', { name: 'Nei (det sendes ikke vedtaksbrev)' }),
      ).not.toBeChecked();
    });

    await step('Svar «Nei», velg opphør og send inn med skalSendeVarsel=true', async () => {
      await userEvent.click(
        within(finnBrukerInformertGroup(canvas)).getByRole('radio', { name: 'Nei (det sendes ikke vedtaksbrev)' }),
      );
      await userEvent.click(canvas.getByRole('radio', { name: /ja, fra og med 29\.01\.2026/i }));
      await userEvent.click(canvas.getByRole('button', { name: /bekreft og fortsett/i }));
      await waitFor(() =>
        expect(args.api.bekreftAksjonspunkt).toHaveBeenCalledWith(
          fakeAktivitetBehandling.uuid,
          fakeAktivitetBehandling.versjon,
          [
            expect.objectContaining({
              vurdertePerioder: [expect.objectContaining({ erVilkårOppfylt: false, skalSendeVarsel: true })],
            }),
          ],
        ),
      );
    });
  },
};

const finnBrukerInformertGroup = (canvas: Pick<ReturnType<typeof within>, 'getByRole'>) =>
  canvas.getByRole('radiogroup', { name: 'Er brukeren kjent med at saken vurderes på nytt?' });

export const AktivitetVilkårsvurderingForhåndsutfyltSendeVarselJa: Story = {
  args: lagFakeAktivitetVilkårsvurderingArgs(AktivitetsvilkåretIkkeOppfyltÅrsak.AVKORTET, {
    status: AksjonspunktStatus.UTFØRT,
    utfall: Utfall.OPPFYLT,
    skalSendeVarsel: false,
    vurderingSkalSendeVarsel: true,
  }),
  play: async ({ canvas, step, args }) => {
    await step('Lagret skalSendeVarsel=true gir forhåndsvalgt «Ja»', async () => {
      await userEvent.click(await canvas.findByRole('tab', { name: 'Vilkårsvurdering' }));
      await userEvent.click(await canvas.findByRole('button', { name: /rediger vurdering/i }));
      const group = finnBrukerInformertGroup(canvas);
      await expect(within(group).getByRole('radio', { name: 'Ja (det sendes vedtaksbrev)' })).toBeChecked();
      await expect(within(group).getByRole('radio', { name: 'Nei (det sendes ikke vedtaksbrev)' })).not.toBeChecked();
      await expect(canvas.getByRole('textbox', { name: 'Fritekst' })).toHaveValue(
        'Du har ikke deltatt i aktivitetene du har avtalt med Nav.',
      );
    });

    await step('Valg av «Nei» sender skalSendeVarsel=false', async () => {
      await userEvent.click(
        within(finnBrukerInformertGroup(canvas)).getByRole('radio', { name: 'Nei (det sendes ikke vedtaksbrev)' }),
      );
      await expect(canvas.queryByRole('textbox', { name: 'Fritekst' })).not.toBeInTheDocument();
      await expect(canvas.queryByLabelText('Legg til fritekstbeskrivelse i brevet')).not.toBeInTheDocument();
      await userEvent.click(canvas.getByRole('button', { name: /bekreft og fortsett/i }));
      await waitFor(() =>
        expect(args.api.bekreftAksjonspunkt).toHaveBeenCalledWith(
          fakeAktivitetBehandling.uuid,
          fakeAktivitetBehandling.versjon,
          [
            expect.objectContaining({
              vurdertePerioder: [
                expect.objectContaining({
                  erVilkårOppfylt: true,
                  skalSendeVarsel: false,
                  fritekstVurderingBrev: undefined,
                }),
              ],
            }),
          ],
        ),
      );
    });
  },
};

export const AktivitetVilkårsvurderingForhåndsutfyltSendeVarselNei: Story = {
  args: lagFakeAktivitetVilkårsvurderingArgs(AktivitetsvilkåretIkkeOppfyltÅrsak.AVKORTET, {
    status: AksjonspunktStatus.UTFØRT,
    utfall: Utfall.OPPFYLT,
    skalSendeVarsel: false,
    vurderingSkalSendeVarsel: false,
  }),
  play: async ({ canvas, step, args }) => {
    await step('Lagret skalSendeVarsel=false gir forhåndsvalgt «Nei»', async () => {
      await userEvent.click(await canvas.findByRole('tab', { name: 'Vilkårsvurdering' }));
      await userEvent.click(await canvas.findByRole('button', { name: /rediger vurdering/i }));
      const group = finnBrukerInformertGroup(canvas);
      await expect(within(group).getByRole('radio', { name: 'Nei (det sendes ikke vedtaksbrev)' })).toBeChecked();
      await expect(within(group).getByRole('radio', { name: 'Ja (det sendes vedtaksbrev)' })).not.toBeChecked();
      await expect(canvas.queryByRole('textbox', { name: 'Fritekst' })).not.toBeInTheDocument();
    });

    await step('Valg av «Ja» sender skalSendeVarsel=true', async () => {
      await userEvent.click(
        within(finnBrukerInformertGroup(canvas)).getByRole('radio', { name: 'Ja (det sendes vedtaksbrev)' }),
      );
      await expect(canvas.getByRole('textbox', { name: 'Fritekst' })).toHaveValue(
        'Du har ikke deltatt i aktivitetene du har avtalt med Nav.',
      );
      await userEvent.click(canvas.getByRole('button', { name: /bekreft og fortsett/i }));
      await waitFor(() =>
        expect(args.api.bekreftAksjonspunkt).toHaveBeenCalledWith(
          fakeAktivitetBehandling.uuid,
          fakeAktivitetBehandling.versjon,
          [
            expect.objectContaining({
              vurdertePerioder: [
                expect.objectContaining({
                  erVilkårOppfylt: true,
                  skalSendeVarsel: true,
                  fritekstVurderingBrev: 'Du har ikke deltatt i aktivitetene du har avtalt med Nav.',
                }),
              ],
            }),
          ],
        ),
      );
    });
  },
};

export const AktivitetVilkårsvurderingUtenLagretSendeVarsel: Story = {
  args: lagFakeAktivitetVilkårsvurderingArgs(AktivitetsvilkåretIkkeOppfyltÅrsak.AVKORTET, {
    skalSendeVarsel: false,
  }),
  play: async ({ canvas, step, args }) => {
    await step('Uten lagret vurdering er ingen svar forhåndsvalgt', async () => {
      await userEvent.type(
        await canvas.findByRole('textbox', { name: /vurder om bruker ikke lenger er i aktivitet/i }),
        'Bruker er fortsatt i aktivitet.',
      );
      await userEvent.click(canvas.getByRole('radio', { name: 'Nei' }));
      const group = finnBrukerInformertGroup(canvas);
      await expect(within(group).getByRole('radio', { name: 'Ja (det sendes vedtaksbrev)' })).not.toBeChecked();
      await expect(within(group).getByRole('radio', { name: 'Nei (det sendes ikke vedtaksbrev)' })).not.toBeChecked();
    });

    await step('Innsending blokkeres til spørsmålet er besvart', async () => {
      await userEvent.click(canvas.getByRole('button', { name: /bekreft og fortsett/i }));
      await expect(await canvas.findByText('Feltet må fylles ut')).toBeInTheDocument();
      await expect(args.api.bekreftAksjonspunkt).not.toHaveBeenCalled();
    });

    await step('Valg av «Nei» sender skalSendeVarsel=false', async () => {
      await userEvent.click(
        within(finnBrukerInformertGroup(canvas)).getByRole('radio', { name: 'Nei (det sendes ikke vedtaksbrev)' }),
      );
      await userEvent.click(canvas.getByRole('button', { name: /bekreft og fortsett/i }));
      await waitFor(() =>
        expect(args.api.bekreftAksjonspunkt).toHaveBeenCalledWith(
          fakeAktivitetBehandling.uuid,
          fakeAktivitetBehandling.versjon,
          [
            expect.objectContaining({
              vurdertePerioder: [expect.objectContaining({ erVilkårOppfylt: true, skalSendeVarsel: false })],
            }),
          ],
        ),
      );
    });
  },
};

export const AktivitetVilkårsvurderingÅpentForVeileder: Story = {
  args: lagFakeAktivitetVilkårsvurderingArgs(AktivitetsvilkåretIkkeOppfyltÅrsak.ANNET, { kanSaksbehandle: false }),
  play: async ({ canvas, step }) => {
    await step('Varselet vises, men aksjonspunktet kan ikke løses', async () => {
      await expect(await canvas.findByText('Vurder om bruker ikke lenger er i aktivitet.')).toBeInTheDocument();
      await expect(canvas.queryByRole('button', { name: /bekreft og fortsett/i })).not.toBeInTheDocument();
    });
  },
};

export const AktivitetVilkårsvurderingRedigerVurdering: Story = {
  args: lagFakeAktivitetVilkårsvurderingArgs(AktivitetsvilkåretIkkeOppfyltÅrsak.ANNET, {
    status: AksjonspunktStatus.UTFØRT,
    utfall: Utfall.IKKE_OPPFYLT,
  }),
  play: async ({ canvas, step }) => {
    await step('Vurderingen vises i lesevisning', async () => {
      await userEvent.click(await canvas.findByRole('tab', { name: 'Vilkårsvurdering' }));
      await expect(await canvas.findByText('Vurdering av ikke i aktivitet')).toBeInTheDocument();
      await expect(canvas.queryByRole('button', { name: /bekreft og fortsett/i })).not.toBeInTheDocument();
    });

    await step('Rediger vurdering åpner forhåndsutfylt skjema', async () => {
      await userEvent.click(canvas.getByRole('button', { name: /rediger vurdering/i }));
      await expect(canvas.getByRole('textbox', { name: /vurder om bruker ikke lenger er i aktivitet/i })).toHaveValue(
        'Bruker har ikke møtt til avtalte aktiviteter.',
      );
      await expect(canvas.getByRole('radio', { name: /ja, fra og med 29\.01\.2026/i })).toBeChecked();
      await expect(canvas.getByRole('textbox', { name: 'Fritekst opphørsbrev' })).toHaveValue(
        'Du har ikke deltatt i aktivitetene du har avtalt med Nav.',
      );
      await expect(canvas.getByRole('button', { name: /bekreft og fortsett/i })).toBeInTheDocument();
    });

    await step('Avbryt går tilbake til lesevisning', async () => {
      await userEvent.click(canvas.getByRole('button', { name: 'Avbryt' }));
      await expect(canvas.queryByRole('button', { name: /bekreft og fortsett/i })).not.toBeInTheDocument();
    });
  },
};

export const AktivitetVilkårsvurderingLesevisning: Story = {
  args: lagFakeAktivitetVilkårsvurderingArgs(AktivitetsvilkåretIkkeOppfyltÅrsak.ANNET, {
    status: AksjonspunktStatus.UTFØRT,
    utfall: Utfall.IKKE_OPPFYLT,
    kanSaksbehandle: false,
  }),
  play: async ({ canvas, step }) => {
    await step('Vurderingen vises uten mulighet til å redigere', async () => {
      await userEvent.click(await canvas.findByRole('tab', { name: 'Vilkårsvurdering' }));
      await expect(await canvas.findByText('Vurdering av ikke i aktivitet')).toBeInTheDocument();
      await expect(canvas.queryByRole('button', { name: /rediger vurdering/i })).not.toBeInTheDocument();
      await expect(canvas.queryByRole('button', { name: /bekreft og fortsett/i })).not.toBeInTheDocument();
    });
  },
};

export const AktivitetVilkårsvurderingPåVent: Story = {
  args: {
    ...lagFakeAktivitetVilkårsvurderingArgs(AktivitetsvilkåretIkkeOppfyltÅrsak.ANNET),
    behandling: { ...fakeAktivitetBehandling, behandlingPåVent: true },
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByText('Vurder om bruker ikke lenger er i aktivitet.')).toBeInTheDocument();
    await expect(canvas.getByRole('heading', { name: 'Vurdering av ikke i aktivitet' })).toBeVisible();
    await expect(canvas.getByRole('row', { name: /29\.01\.2026/i })).toBeVisible();
    await expect(canvas.getByText('Jeg har vært syk og har derfor ikke møtt opp.')).toBeVisible();
    await expect(canvas.getByText('Perioden er ikke vurdert.')).toBeVisible();
    await expect(canvas.queryByRole('textbox')).not.toBeInTheDocument();
    await expect(canvas.queryByRole('radiogroup')).not.toBeInTheDocument();
    await expect(canvas.queryByRole('button', { name: /bekreft og fortsett/i })).not.toBeInTheDocument();
    await expect(canvas.queryByRole('button', { name: /rediger vurdering/i })).not.toBeInTheDocument();
  },
};

export const AktivitetVilkårsvurderingUtførtPåVent: Story = {
  args: {
    ...lagFakeAktivitetVilkårsvurderingArgs(AktivitetsvilkåretIkkeOppfyltÅrsak.ANNET, {
      status: AksjonspunktStatus.UTFØRT,
      utfall: Utfall.IKKE_OPPFYLT,
    }),
    behandling: { ...fakeAktivitetBehandling, behandlingPåVent: true },
  },
  play: async ({ canvas }) => {
    await userEvent.click(await canvas.findByRole('tab', { name: 'Vilkårsvurdering' }));
    await expect(await canvas.findByText('Bruker har ikke møtt til avtalte aktiviteter.')).toBeInTheDocument();
    await expect(canvas.getByText('Du har ikke deltatt i aktivitetene du har avtalt med Nav.')).toBeInTheDocument();
    await expect(canvas.queryByRole('textbox')).not.toBeInTheDocument();
    await expect(
      canvas.getByRole('radiogroup', { name: /skal ytelsen opphøre fordi bruker ikke er i aktivitet/i }),
    ).toHaveAttribute('aria-readonly', 'true');
    await expect(canvas.getByRole('radio', { name: /ja, fra og med 29\.01\.2026/i })).toBeChecked();
    await expect(canvas.queryByRole('button', { name: /bekreft og fortsett/i })).not.toBeInTheDocument();
    await expect(canvas.queryByRole('button', { name: /rediger vurdering/i })).not.toBeInTheDocument();
  },
};
