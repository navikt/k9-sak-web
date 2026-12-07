/* eslint-disable storybook/prefer-pascal-case */
import { AksjonspunktDefinisjon } from '@k9-sak-web/backend/ungsak/kodeverk/behandling/aksjonspunkt/AksjonspunktDefinisjon.js';
import { AksjonspunktStatus } from '@k9-sak-web/backend/ungsak/kodeverk/behandling/aksjonspunkt/AksjonspunktStatus.js';
import { BehandlingÅrsakType } from '@k9-sak-web/backend/ungsak/kodeverk/behandling/BehandlingÅrsakType.js';
import { AndreLivsoppholdsytelserIkkeOppfyltÅrsak } from '@k9-sak-web/backend/ungsak/kodeverk/vilkår/AndreLivsoppholdsytelserIkkeOppfyltÅrsak.js';
import { Avklaringtype } from '@k9-sak-web/backend/ungsak/kodeverk/vilkår/Avklaringtype.js';
import { Utfall } from '@k9-sak-web/backend/ungsak/kodeverk/vilkår/Utfall.js';
import { vilkarType } from '@k9-sak-web/backend/ungsak/kodeverk/vilkår/VilkårType.js';
import type { BehandlingDto } from '@k9-sak-web/backend/ungsak/kontrakt/behandling/BehandlingDto.js';
import type {
  VilkårsavklaringerDto,
  VilkårsavklaringVurderingerDto,
} from '@k9-sak-web/backend/ungsak/kontrakt/vilkår/VilkårsavklaringerDto.js';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, fn, userEvent, waitFor, within } from 'storybook/test';
import { fakeAktivitetspengerApi } from '../../storybook/mocks/FakeAktivitetspengerApi.js';
import type { AktivitetspengerApi } from '../aktivitetspenger-prosess/AktivitetspengerApi.js';
import { AktivitetspengerOpphør } from './AktivitetspengerOpphør.js';
import {
  fakeAndreLivsoppholdytelserVilkår,
  fakeArgsBase,
  fakeBehandling,
  findVarselRadiogroup,
  lagAksjonspunkt,
} from './AktivitetspengerOpphør.storyUtils.js';

const meta = {
  title: 'gui/prosess/aktivitetspenger-opphør/AktivitetspengerOpphør/Andre livsoppholdsytelser',
  component: AktivitetspengerOpphør,
} satisfies Meta<typeof AktivitetspengerOpphør>;
export default meta;

type Story = StoryObj<typeof meta>;

const fakeAndreLivsoppholdytelserBehandling = {
  ...fakeBehandling,
  behandlingÅrsaker: [{ behandlingArsakType: BehandlingÅrsakType.ENDRET_LIVSOPPHOLDSYTELSE }],
} as BehandlingDto;

const fakeAndreLivsoppholdytelserVilkårsavklaringer = {
  vilkårType: vilkarType.ANDRE_LIVSOPPHOLDSYTELSER_VILKÅR,
  perioder: [{ periode: { fom: '2026-01-29', tom: '2027-01-28' }, utfall: Utfall.OPPFYLT }],
} satisfies VilkårsavklaringerDto;

const fakeAndreLivsoppholdytelserApi: AktivitetspengerApi = Object.assign(Object.create(fakeAktivitetspengerApi), {
  hentVilkårsavklaringer: async () => fakeAndreLivsoppholdytelserVilkårsavklaringer,
});

const fakeAndreLivsoppholdytelserVilkårArgsBase = {
  ...fakeArgsBase,
  behandling: fakeAndreLivsoppholdytelserBehandling,
  vilkår: [fakeAndreLivsoppholdytelserVilkår],
  aksjonspunkter: [lagAksjonspunkt(AksjonspunktDefinisjon.VURDER_ANDRE_LIVSOPPHOLDSYTELSER_OPPHØR)],
  api: Object.assign(Object.create(fakeAktivitetspengerApi), {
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
  }) as AktivitetspengerApi,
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

export const AndreLivsoppholdytelser: Story = {
  args: fakeAndreLivsoppholdytelserArgsBase,
  play: async ({ canvas, step }) => {
    await step('Velg den nye perioden som ikke er satt', async () => {
      await userEvent.click(await canvas.findByRole('row', { name: /ikke satt/i }));
    });

    await step('Skjemaet viser feltet for livsoppholdytelse', async () => {
      const ytelse = canvas.getByRole('combobox', { name: /hvilken ytelse mottar bruker/i });
      await expect(ytelse).toBeInTheDocument();
      await expect(ytelse).toHaveValue('');
    });

    await step('Velg arbeidsavklaringspenger', async () => {
      await userEvent.selectOptions(
        canvas.getByRole('combobox', { name: /hvilken ytelse mottar bruker/i }),
        AndreLivsoppholdsytelserIkkeOppfyltÅrsak.MOTTAR_ARBEIDSAVKLARINGSPENGER,
      );
    });
  },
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

export const AndreLivsoppholdytelserPreutfylt: Story = {
  tags: ['avklarings-prefill-test'],
  args: {
    ...fakeAndreLivsoppholdytelserArgsBase,
    behandling: { ...fakeAndreLivsoppholdytelserBehandling, uuid: 'fake-preutfylt-behandling' },
    api: Object.assign(Object.create(fakeAktivitetspengerApi), {
      hentVilkårsavklaringer: fn(async () => fakeVilkårsavklaringer),
    }) as AktivitetspengerApi,
  },
  play: async ({ canvas, step }) => {
    await step('Velg perioden fra avklaringen', async () => {
      await userEvent.click(canvas.getByRole('row', { name: /29\.01\.2026/i }));
    });

    await step('Åpent aksjonspunkt viser det forhåndsutfylte skjemaet direkte', async () => {
      await expect(canvas.getByRole('button', { name: /bekreft og fortsett/i })).toBeInTheDocument();
      await expect(canvas.queryByRole('button', { name: /rediger vurdering/i })).not.toBeInTheDocument();
    });

    await step('Perioden og feltene er forhåndsutfylt', async () => {
      await expect(canvas.getByRole('radio', { name: 'Opphøre fra en dato' })).toBeChecked();
      await expect(canvas.getByRole('combobox', { name: /hvilken ytelse mottar bruker/i })).toHaveValue(
        AndreLivsoppholdsytelserIkkeOppfyltÅrsak.MOTTAR_ANNEN_YTELSE,
      );
      await expect(canvas.getByRole('textbox', { name: /skriv inn hvilken ytelse/i })).toHaveValue(
        'Arbeidsavklaringspenger',
      );
      await expect(canvas.getByRole('combobox', { name: /hvor har du fått opplysningene fra/i })).toHaveValue('BRUKER');
      await expect(canvas.getByRole('radio', { name: 'Nei' })).toBeChecked();
      await expect(
        canvas.getByRole('textbox', { name: /begrunnelse for hvorfor det ikke er behov for varsel/i }),
      ).toHaveValue('Bruker varslet om endringen selv.');
    });
  },
};

export const AndreLivsoppholdytelserMedForhåndsvarsel: Story = {
  args: {
    ...fakeAndreLivsoppholdytelserArgsBase,
    api: Object.assign(Object.create(fakeAndreLivsoppholdytelserApi), {
      bekreftAksjonspunkt: fn(),
    }) as AktivitetspengerApi,
  },
  play: async ({ canvas, canvasElement, step, args }) => {
    await step('Velg den nye perioden som ikke er satt', async () => {
      await userEvent.click(await canvas.findByRole('row', { name: /ikke satt/i }));
    });

    await step('Velg opphør fra en dato', async () => {
      await userEvent.click(canvas.getByRole('radio', { name: 'Opphøre fra en dato' }));
      const opphørsdato = canvas.getByRole('textbox', { name: /opphøre fra og med/i });

      await userEvent.clear(opphørsdato);
      await userEvent.type(opphørsdato, '01.05.2026');
    });

    await step('Velg annen livsoppholdytelse', async () => {
      await userEvent.selectOptions(
        canvas.getByRole('combobox', { name: /hvilken ytelse mottar bruker/i }),
        AndreLivsoppholdsytelserIkkeOppfyltÅrsak.MOTTAR_ARBEIDSAVKLARINGSPENGER,
      );
    });

    await step('Velg kilde og svar at bruker skal varsles', async () => {
      await userEvent.selectOptions(
        canvas.getByRole('combobox', { name: /hvor har du fått opplysningene fra/i }),
        'BRUKER',
      );
      const varsleGroup = findVarselRadiogroup(canvas);
      await userEvent.click(within(varsleGroup).getByRole('radio', { name: 'Ja' }));
    });

    await step('Åpne og bekreft forhåndsvarsel', async () => {
      await userEvent.click(canvas.getByRole('button', { name: /bekreft og fortsett/i }));
      const modal = await within(canvasElement.ownerDocument.body).findByRole('dialog', {
        name: /send forhåndsvarsel/i,
      });
      await userEvent.click(within(modal).getByRole('button', { name: /send forhåndsvarsel/i }));
    });

    await step('Payload sendes til riktig aksjonspunkt', async () => {
      await expect(args.api.bekreftAksjonspunkt).toHaveBeenCalledWith(
        fakeAndreLivsoppholdytelserBehandling.uuid,
        fakeAndreLivsoppholdytelserBehandling.versjon,
        [expect.objectContaining({ '@type': AksjonspunktDefinisjon.VURDER_FAKTA_OM_ANDRE_LIVSOPPHOLDSYTELSER })],
      );
    });
  },
};

export const AndreLivsoppholdytelserVilkårsvurdering: Story = {
  args: fakeAndreLivsoppholdytelserVilkårArgsBase,
  play: async ({ canvas, step, args }) => {
    await step('Åpne Vilkårsvurdering-fanen', async () => {
      await userEvent.click(canvas.getByRole('tab', { name: 'Vilkårsvurdering' }));
    });

    await step('Hent vurderinger fra endepunktet', async () => {
      await expect(args.api.hentVilkårsavklaringVurderinger).toHaveBeenCalledWith(
        fakeAndreLivsoppholdytelserBehandling.uuid,
        vilkarType.ANDRE_LIVSOPPHOLDSYTELSER_VILKÅR,
      );
    });

    await step('Fyll inn vurderingens begrunnelse', async () => {
      await userEvent.type(
        canvas.getByRole('textbox', { name: /vurder om bruker mottar annen livoppholdsytelse/i }),
        'Bruker mottar arbeidsavklaringspenger.',
      );
    });

    await step('Velg at bruker mottar annen livsoppholdsytelse', async () => {
      await userEvent.click(canvas.getByRole('radio', { name: /ja, fra og med/i }));
    });

    await step('Vis fritekstfeltet når avhukingen velges', async () => {
      await expect(canvas.queryByRole('textbox', { name: 'Fritekst opphørsbrev' })).not.toBeInTheDocument();
      await userEvent.click(canvas.getByLabelText('Legg til fritekstbeskrivelse i avslagsbrev'));
      await expect(canvas.getByRole('textbox', { name: 'Fritekst opphørsbrev' })).toBeInTheDocument();
    });

    await step('Fyll inn fritekst til opphørsbrev', async () => {
      await userEvent.type(
        canvas.getByRole('textbox', { name: 'Fritekst opphørsbrev' }),
        'Søker mottar arbeidsavklaringspenger.',
      );
    });

    await step('Send vurderingen til beslutter', async () => {
      await userEvent.click(canvas.getByRole('button', { name: /bekreft og fortsett/i }));
      await expect(args.api.bekreftAksjonspunkt).toHaveBeenCalledWith(
        fakeAndreLivsoppholdytelserBehandling.uuid,
        fakeAndreLivsoppholdytelserBehandling.versjon,
        [
          expect.objectContaining({
            vurdertePerioder: [
              expect.objectContaining({
                erVilkårOppfylt: false,
                fritekstVurderingBrev: 'Søker mottar arbeidsavklaringspenger.',
              }),
            ],
          }),
        ],
      );
    });
  },
};

export const AndreLivsoppholdytelserVilkårsvurderingUtenFritekst: Story = {
  ...AndreLivsoppholdytelserVilkårsvurdering,
  play: async ({ canvas, step, args }) => {
    await step('Åpne Vilkårsvurdering-fanen', async () => {
      await userEvent.click(canvas.getByRole('tab', { name: 'Vilkårsvurdering' }));
    });
    await userEvent.type(
      canvas.getByRole('textbox', { name: /vurder om bruker mottar annen livoppholdsytelse/i }),
      'Bruker mottar arbeidsavklaringspenger.',
    );
    await userEvent.click(canvas.getByRole('radio', { name: /ja, fra og med/i }));
    await userEvent.click(canvas.getByLabelText('Legg til fritekstbeskrivelse i avslagsbrev'));
    await userEvent.type(
      canvas.getByRole('textbox', { name: 'Fritekst opphørsbrev' }),
      'Teksten skal ikke bli med etter at avhukingen fjernes.',
    );
    await userEvent.click(canvas.getByLabelText('Legg til fritekstbeskrivelse i avslagsbrev'));
    await expect(canvas.queryByRole('textbox', { name: 'Fritekst opphørsbrev' })).not.toBeInTheDocument();
    await userEvent.click(canvas.getByRole('button', { name: /bekreft og fortsett/i }));
    await expect(args.api.bekreftAksjonspunkt).toHaveBeenCalledWith(
      fakeAndreLivsoppholdytelserBehandling.uuid,
      fakeAndreLivsoppholdytelserBehandling.versjon,
      [
        expect.objectContaining({
          vurdertePerioder: [
            expect.objectContaining({
              erVilkårOppfylt: false,
              fritekstVurderingBrev: undefined,
            }),
          ],
        }),
      ],
    );
  },
};

export const AndreLivsoppholdytelserVilkårsvurderingByttTilNeiFjernerFritekst: Story = {
  ...AndreLivsoppholdytelserVilkårsvurdering,
  play: async ({ canvas, step, args }) => {
    await step('Åpne Vilkårsvurdering-fanen', async () => {
      await userEvent.click(canvas.getByRole('tab', { name: 'Vilkårsvurdering' }));
    });

    await step('Fyll inn vurderingens begrunnelse', async () => {
      await userEvent.type(
        canvas.getByRole('textbox', { name: /vurder om bruker mottar annen livoppholdsytelse/i }),
        'Bruker mottar arbeidsavklaringspenger.',
      );
    });

    await step('Velg at bruker mottar annen livsoppholdsytelse', async () => {
      await userEvent.click(canvas.getByRole('radio', { name: /ja, fra og med/i }));
    });

    await step('Legg til fritekst i opphørsbrevet', async () => {
      await userEvent.click(canvas.getByLabelText('Legg til fritekstbeskrivelse i avslagsbrev'));
      await userEvent.type(canvas.getByRole('textbox', { name: 'Fritekst opphørsbrev' }), 'Tidligere fritekst.');
    });

    await step('Bytt til nei og behold friteksten når vedtaksbrev skal sendes', async () => {
      await userEvent.click(canvas.getByRole('radio', { name: 'Nei' }));
      await expect(canvas.queryByRole('textbox', { name: 'Fritekst' })).not.toBeInTheDocument();
      const brukerInformertGroup = canvas.getByRole('radiogroup', {
        name: 'Er brukeren kjent med at saken vurderes på nytt?',
      });
      await expect(brukerInformertGroup).toBeInTheDocument();
      await expect(
        within(brukerInformertGroup).getByRole('radio', { name: 'Ja (det sendes vedtaksbrev)' }),
      ).not.toBeChecked();
      await userEvent.click(within(brukerInformertGroup).getByRole('radio', { name: 'Ja (det sendes vedtaksbrev)' }));
      await expect(canvas.getByRole('textbox', { name: 'Fritekst' })).toHaveValue('Tidligere fritekst.');
    });

    await step('Bekreft vurderingen med fritekst i payloaden', async () => {
      await userEvent.click(canvas.getByRole('button', { name: /bekreft og fortsett/i }));
      await waitFor(async () => {
        await expect(args.api.bekreftAksjonspunkt).toHaveBeenCalledWith(
          fakeAndreLivsoppholdytelserBehandling.uuid,
          fakeAndreLivsoppholdytelserBehandling.versjon,
          [
            expect.objectContaining({
              vurdertePerioder: [
                expect.objectContaining({
                  erVilkårOppfylt: true,
                  fritekstVurderingBrev: 'Tidligere fritekst.',
                }),
              ],
            }),
          ],
        );
      });
    });
  },
};

export const AndreLivsoppholdytelserVilkårsvurderingLåst: Story = {
  args: {
    ...fakeAndreLivsoppholdytelserVilkårArgsBase,
    aksjonspunkter: [
      lagAksjonspunkt(AksjonspunktDefinisjon.VURDER_ANDRE_LIVSOPPHOLDSYTELSER_OPPHØR, AksjonspunktStatus.UTFØRT),
    ],
  },
  play: async ({ canvas, step }) => {
    await step('Vilkårsvurdering-fanen er valgt', async () => {
      await userEvent.click(canvas.getByRole('tab', { name: 'Vilkårsvurdering' }));
    });

    await step('Skjemaet er låst etter vurdering', async () => {
      await expect(canvas.getByText('Vilkårsvurdering')).toBeInTheDocument();
      await expect(canvas.queryByRole('button', { name: /bekreft og fortsett/i })).not.toBeInTheDocument();
    });
  },
};

export const AndreLivsoppholdytelserVilkårsvurderingRedigerVurdering: Story = {
  args: {
    ...fakeAndreLivsoppholdytelserVilkårArgsBase,
    aksjonspunkter: [
      lagAksjonspunkt(AksjonspunktDefinisjon.VURDER_ANDRE_LIVSOPPHOLDSYTELSER_OPPHØR, AksjonspunktStatus.UTFØRT),
    ],
    api: Object.assign(Object.create(fakeAktivitetspengerApi), {
      bekreftAksjonspunkt: fn(),
      hentVilkårsavklaringVurderinger: async () =>
        ({
          vilkårType: vilkarType.ANDRE_LIVSOPPHOLDSYTELSER_VILKÅR,
          perioder: [
            {
              periode: { fom: '2026-01-29', tom: '2027-01-28' },
              utfall: Utfall.IKKE_OPPFYLT,
              vurderesIBehandlingen: true,
              avklaringOgVurdering: {
                avklaring: {
                  avklaringtype: Avklaringtype.OPPHØR,
                  foreslåttIBehandlingen: true,
                  ikkeOppfyltÅrsak: AndreLivsoppholdsytelserIkkeOppfyltÅrsak.MOTTAR_DAGPENGER,
                  kilde: 'BRUKER',
                  periode: { fom: '2026-01-29', tom: '2027-01-28' },
                  referanse: 'andre-livsopphold-ref',
                  skalSendeVarsel: false,
                  vurdertAv: 'Z123456',
                  vurdertTidspunkt: '2026-01-29T10:00:00',
                },
                vurdering: {
                  begrunnelse: 'Bruker mottar dagpenger.',
                  fritekstVurderingBrev: 'Du mottar dagpenger.',
                  erManuellVurdering: true,
                  erVilkårOppfylt: false,
                  skalSendeVarsel: false,
                  vurdertAv: 'Z123456',
                  vurdertTidspunkt: '2026-02-12T10:00:00',
                },
              },
            },
          ],
        }) satisfies VilkårsavklaringVurderingerDto,
    }) as AktivitetspengerApi,
  },
  play: async ({ canvas, step, args }) => {
    await step('Vurderingen vises i lesevisning', async () => {
      await userEvent.click(await canvas.findByRole('tab', { name: 'Vilkårsvurdering' }));
      await expect(await canvas.findByText('Vurdering av andre livsoppholdsytelser')).toBeInTheDocument();
      await expect(canvas.queryByRole('button', { name: /bekreft og fortsett/i })).not.toBeInTheDocument();
    });

    await step('Rediger vurdering åpner forhåndsutfylt skjema', async () => {
      await userEvent.click(canvas.getByRole('button', { name: /rediger vurdering/i }));
      await expect(
        canvas.getByRole('textbox', { name: /vurder om bruker mottar annen livoppholdsytelse/i }),
      ).toHaveValue('Bruker mottar dagpenger.');
      await expect(canvas.getByRole('radio', { name: /ja, fra og med 29\.01\.2026/i })).toBeChecked();
      await expect(canvas.getByLabelText('Legg til fritekstbeskrivelse i avslagsbrev')).toBeChecked();
      await expect(canvas.getByRole('textbox', { name: 'Fritekst opphørsbrev' })).toHaveValue('Du mottar dagpenger.');
      await expect(canvas.getByRole('button', { name: /bekreft og fortsett/i })).toBeInTheDocument();
    });

    await step('Ny bekreftelse beholder friteksten selv om lagret skalSendeVarsel er false', async () => {
      await userEvent.click(canvas.getByRole('button', { name: /bekreft og fortsett/i }));
      await waitFor(() =>
        expect(args.api.bekreftAksjonspunkt).toHaveBeenCalledWith(
          fakeAndreLivsoppholdytelserBehandling.uuid,
          fakeAndreLivsoppholdytelserBehandling.versjon,
          [
            expect.objectContaining({
              vurdertePerioder: [
                expect.objectContaining({
                  erVilkårOppfylt: false,
                  fritekstVurderingBrev: 'Du mottar dagpenger.',
                }),
              ],
            }),
          ],
        ),
      );
    });
  },
};
