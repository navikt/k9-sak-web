/* eslint-disable storybook/prefer-pascal-case */
import { AksjonspunktDefinisjon } from '@k9-sak-web/backend/ungsak/kodeverk/behandling/aksjonspunkt/AksjonspunktDefinisjon.js';
import { AksjonspunktStatus } from '@k9-sak-web/backend/ungsak/kodeverk/behandling/aksjonspunkt/AksjonspunktStatus.js';
import { BehandlingÅrsakType } from '@k9-sak-web/backend/ungsak/kodeverk/behandling/BehandlingÅrsakType.js';
import { Avklaringtype } from '@k9-sak-web/backend/ungsak/kodeverk/vilkår/Avklaringtype.js';
import { BistandsvilkårIkkeOppfyltÅrsak } from '@k9-sak-web/backend/ungsak/kodeverk/vilkår/BistandsvilkårIkkeOppfyltÅrsak.js';
import { Utfall } from '@k9-sak-web/backend/ungsak/kodeverk/vilkår/Utfall.js';
import { type VilkårType, vilkarType } from '@k9-sak-web/backend/ungsak/kodeverk/vilkår/VilkårType.js';
import type { BehandlingDto } from '@k9-sak-web/backend/ungsak/kontrakt/behandling/BehandlingDto.js';
import type { VilkårMedPerioderDto } from '@k9-sak-web/backend/ungsak/kontrakt/vilkår/VilkårMedPerioderDto.js';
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
  fakeBostedVilkår,
  findVarselRadiogroup,
  lagAksjonspunkt,
} from './AktivitetspengerOpphør.storyUtils.js';

const meta = {
  title: 'gui/prosess/aktivitetspenger-opphør/AktivitetspengerOpphør/Bistand',
  component: AktivitetspengerOpphør,
} satisfies Meta<typeof AktivitetspengerOpphør>;
export default meta;

type Story = StoryObj<typeof meta>;

const fakeBistandBehandling = {
  ...fakeBehandling,
  behandlingÅrsaker: [{ behandlingArsakType: BehandlingÅrsakType.ENDRET_BISTANDSBEHOV }],
} as BehandlingDto;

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

export const Bistand: Story = {
  args: {
    ...fakeBistandArgsBase,
    api: Object.assign(Object.create(fakeBistandApi), {
      bekreftAksjonspunkt: fn(),
    }) as AktivitetspengerApi,
  },
  play: async ({ canvas, canvasElement, step, args }) => {
    await step('Skjemaet viser overskrift og lovreferanse', async () => {
      await expect(canvas.getByText('Ikke lenger behov for bistand')).toBeInTheDocument();
      await expect(canvas.getByRole('link', { name: '6' })).toHaveAttribute('href', expect.stringContaining('§6'));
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

    await step('Velg årsak', async () => {
      await userEvent.selectOptions(
        canvas.getByRole('combobox', { name: /velg årsak/i }),
        BistandsvilkårIkkeOppfyltÅrsak.KOMMET_I_ARBEID,
      );
    });

    await step('Velg kilde', async () => {
      await userEvent.selectOptions(
        canvas.getByRole('combobox', { name: /hvor har du fått opplysningene fra/i }),
        'BRUKER',
      );
    });

    await step('Velg å sende varsel og bekreft forhåndsvarsel', async () => {
      await userEvent.click(within(findVarselRadiogroup(canvas)).getByRole('radio', { name: 'Ja' }));
      await expect(canvas.queryByRole('textbox', { name: /tekst i forhåndsvarsel/i })).not.toBeInTheDocument();
      await userEvent.click(canvas.getByRole('button', { name: /bekreft og fortsett/i }));
      const modal = await within(canvasElement.ownerDocument.body).findByRole('dialog', {
        name: /send forhåndsvarsel/i,
      });
      await userEvent.click(within(modal).getByRole('button', { name: /send forhåndsvarsel/i }));
    });

    await step('Payload sendes til riktig aksjonspunkt', async () => {
      await waitFor(() =>
        expect(args.api.bekreftAksjonspunkt).toHaveBeenCalledWith(
          fakeBistandBehandling.uuid,
          fakeBistandBehandling.versjon,
          [
            {
              '@type': AksjonspunktDefinisjon.VURDER_FAKTA_OM_BISTAND,
              begrunnelse: 'Løser aksjonspunkt VURDER_FAKTA_OM_BISTAND',
              avklaringer: [
                {
                  periode: { fom: '2026-05-01', tom: undefined },
                  avklaring: expect.objectContaining({
                    ikkeOppfyltÅrsak: BistandsvilkårIkkeOppfyltÅrsak.KOMMET_I_ARBEID,
                    kilde: 'BRUKER',
                    skalSendeVarsel: true,
                    fritekstTilVarsel: undefined,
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

export const BistandÅrsakValg: Story = {
  args: fakeBistandArgsBase,
  play: async ({ canvas, step }) => {
    await step('Velg den nye perioden som ikke er satt', async () => {
      await userEvent.click(await canvas.findByRole('row', { name: /ikke satt/i }));
    });

    await step('Velg mellom konkrete årsaker uten forhåndsvalgt verdi', async () => {
      const årsak = canvas.getByRole('combobox', { name: /velg årsak/i });
      await expect(årsak).toHaveValue('');
      await expect(
        within(årsak)
          .getAllByRole('option')
          .map(option => ({ value: option.getAttribute('value'), label: option.textContent })),
      ).toEqual([
        {
          value: BistandsvilkårIkkeOppfyltÅrsak.KOMMET_I_ARBEID,
          label: 'Har kommet i jobb, og har ikke lenger behov for bistand',
        },
        {
          value: BistandsvilkårIkkeOppfyltÅrsak.KOMMET_I_UTDANNING,
          label: 'Har startet i utdanning, og har ikke lenger behov for bistand',
        },
        { value: BistandsvilkårIkkeOppfyltÅrsak.ANNET, label: 'Annen årsak' },
      ]);
      await userEvent.click(within(findVarselRadiogroup(canvas)).getByRole('radio', { name: 'Ja' }));
      await userEvent.selectOptions(årsak, BistandsvilkårIkkeOppfyltÅrsak.KOMMET_I_UTDANNING);
      await expect(årsak).toHaveValue(BistandsvilkårIkkeOppfyltÅrsak.KOMMET_I_UTDANNING);
      await expect(canvas.queryByRole('textbox', { name: /tekst i forhåndsvarsel/i })).not.toBeInTheDocument();
    });
  },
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

export const BistandPreutfylt: Story = {
  args: {
    ...fakeBistandArgsBase,
    behandling: { ...fakeBistandBehandling, uuid: 'fake-bistand-preutfylt-behandling' },
    api: Object.assign(Object.create(fakeAktivitetspengerApi), {
      hentVilkårsavklaringer: fn(async () => fakeBistandVilkårsavklaringer),
    }) as AktivitetspengerApi,
  },
  play: async ({ canvas, step }) => {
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
        BistandsvilkårIkkeOppfyltÅrsak.KOMMET_I_UTDANNING,
      );
      await expect(canvas.getByRole('combobox', { name: /hvor har du fått opplysningene fra/i })).toHaveValue('ANNET');
      await expect(canvas.getByRole('radio', { name: 'Nei' })).toBeChecked();
      await expect(
        canvas.getByRole('textbox', { name: /begrunnelse for hvorfor det ikke er behov for varsel/i }),
      ).toHaveValue('Bruker har selv meldt fra.');
    });
  },
};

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

const lagFakeBistandVilkårsvurderingArgs = (ikkeOppfyltÅrsak: BistandsvilkårIkkeOppfyltÅrsak) => ({
  ...fakeBistandArgsBase,
  aksjonspunkter: [lagAksjonspunkt(AksjonspunktDefinisjon.VURDER_BISTANDSVILKÅR_OPPHØR)],
  api: Object.assign(Object.create(fakeAktivitetspengerApi), {
    bekreftAksjonspunkt: fn(),
    hentVilkårsavklaringVurderinger: async () => lagFakeBistandVilkårsavklaringVurderinger(ikkeOppfyltÅrsak),
  }) as AktivitetspengerApi,
  onAksjonspunktBekreftet: fn(),
});

export const BistandVilkårsvurderingOpphørMedFritekst: Story = {
  args: lagFakeBistandVilkårsvurderingArgs(BistandsvilkårIkkeOppfyltÅrsak.KOMMET_I_ARBEID),
  play: async ({ canvas, step, args }) => {
    await step('Vilkårsvurdering-fanen er valgt og viser bistand', async () => {
      await expect(await canvas.findByText('Vurdering av ikke lenger behov for bistand')).toBeInTheDocument();
    });

    await step('Fyll inn begrunnelse og velg opphør', async () => {
      await userEvent.type(
        canvas.getByRole('textbox', { name: /vurder om bruker ikke lenger har behov for bistand/i }),
        'Bruker har kommet i fast arbeid.',
      );
      await userEvent.click(canvas.getByRole('radio', { name: /ja, fra og med 29\.01\.2026/i }));
    });

    await step('Fritekst vises først når avkrysningsboksen er valgt', async () => {
      await expect(canvas.queryByRole('textbox', { name: 'Fritekst opphørsbrev' })).not.toBeInTheDocument();
      await userEvent.click(canvas.getByLabelText('Legg til fritekstbeskrivelse i avslagsbrev'));
      await userEvent.type(
        canvas.getByRole('textbox', { name: 'Fritekst opphørsbrev' }),
        'Du har kommet i arbeid og har ikke lenger behov for bistand.',
      );
    });

    await step('Bekreft og fortsett', async () => {
      await userEvent.click(canvas.getByRole('button', { name: /bekreft og fortsett/i }));
    });

    await step('Payload sendes til riktig aksjonspunkt med fritekst', async () => {
      await expect(args.api.bekreftAksjonspunkt).toHaveBeenCalledWith(
        fakeBistandBehandling.uuid,
        fakeBistandBehandling.versjon,
        [
          {
            '@type': AksjonspunktDefinisjon.VURDER_BISTANDSVILKÅR_OPPHØR,
            begrunnelse: 'Bruker har kommet i fast arbeid.',
            vurdertePerioder: [
              {
                begrunnelse: 'Bruker har kommet i fast arbeid.',
                erVilkårOppfylt: false,
                periode: { fom: '2026-01-29', tom: '2027-01-28' },
                fritekstVurderingBrev: 'Du har kommet i arbeid og har ikke lenger behov for bistand.',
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

export const BistandVilkårsvurderingIkkeOpphør: Story = {
  args: lagFakeBistandVilkårsvurderingArgs(BistandsvilkårIkkeOppfyltÅrsak.KOMMET_I_UTDANNING),
  play: async ({ canvas, step, args }) => {
    await step('Fyll inn begrunnelse og velg nei', async () => {
      await userEvent.type(
        await canvas.findByRole('textbox', { name: /vurder om bruker ikke lenger har behov for bistand/i }),
        'Bruker har fortsatt behov for bistand.',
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
        fakeBistandBehandling.uuid,
        fakeBistandBehandling.versjon,
        [
          expect.objectContaining({
            vurdertePerioder: [expect.objectContaining({ erVilkårOppfylt: true, fritekstVurderingBrev: undefined })],
          }),
        ],
      );
    });
  },
};

export const BistandVilkårsvurderingAnnenÅrsakKreverFritekst: Story = {
  args: lagFakeBistandVilkårsvurderingArgs(BistandsvilkårIkkeOppfyltÅrsak.ANNET),
  play: async ({ canvas, step }) => {
    await step('Velg opphør', async () => {
      await userEvent.click(await canvas.findByRole('radio', { name: /ja, fra og med/i }));
    });

    await step('Fritekst til opphørsbrev vises uten avkrysningsboks', async () => {
      await expect(canvas.getByRole('textbox', { name: 'Fritekst opphørsbrev' })).toBeInTheDocument();
      await expect(canvas.queryByLabelText('Legg til fritekstbeskrivelse i avslagsbrev')).not.toBeInTheDocument();
    });
  },
};

const tomVilkårsavklaringVurderinger = (type: VilkårType): VilkårsavklaringVurderingerDto => ({
  vilkårType: type,
  perioder: [],
});

export const KunVilkåretForBehandlingsårsakenVises: Story = {
  args: {
    ...fakeBistandArgsBase,
    vilkår: [fakeBostedVilkår, fakeBistandVilkår, fakeAndreLivsoppholdytelserVilkår],
    aksjonspunkter: [
      lagAksjonspunkt(AksjonspunktDefinisjon.VURDER_FAKTA_OM_BOSTED),
      lagAksjonspunkt(AksjonspunktDefinisjon.VURDER_FAKTA_OM_BISTAND, AksjonspunktStatus.UTFØRT),
      lagAksjonspunkt(AksjonspunktDefinisjon.VURDER_BISTANDSVILKÅR_OPPHØR),
      lagAksjonspunkt(AksjonspunktDefinisjon.VURDER_ANDRE_LIVSOPPHOLDSYTELSER_OPPHØR),
    ],
    api: Object.assign(Object.create(fakeAktivitetspengerApi), {
      hentVilkårsavklaringer: fn(async (_behandlingUuid: string, type: VilkårType) =>
        type === vilkarType.BISTANDSVILKÅR
          ? fakeBistandInnvilgetVilkårsavklaringer
          : { vilkårType: type, perioder: [] },
      ),
      hentVilkårsavklaringVurderinger: fn(async (_behandlingUuid: string, type: VilkårType) =>
        type === vilkarType.BISTANDSVILKÅR
          ? lagFakeBistandVilkårsavklaringVurderinger(BistandsvilkårIkkeOppfyltÅrsak.ANNET)
          : tomVilkårsavklaringVurderinger(type),
      ),
    }) as AktivitetspengerApi,
  },
  play: async ({ canvas, step, args }) => {
    await step('Årsak og varsel viser bare bistand', async () => {
      await userEvent.click(await canvas.findByRole('tab', { name: 'Årsak og varsel' }));
      await expect(await canvas.findByText('Ikke lenger behov for bistand')).toBeInTheDocument();
      await expect(canvas.queryByText('Ikke lenger bosatt i Trondheim kommune')).not.toBeInTheDocument();
      await expect(canvas.queryByText('Mottar annen livsoppholdytelse')).not.toBeInTheDocument();
      await expect(canvas.queryByText('Ikke i aktivitet')).not.toBeInTheDocument();
    });

    await step('Vilkårsvurdering viser bare bistand', async () => {
      await userEvent.click(canvas.getByRole('tab', { name: 'Vilkårsvurdering' }));
      await expect(await canvas.findByText('Vurdering av ikke lenger behov for bistand')).toBeInTheDocument();
      await expect(canvas.queryByText('Vurdering av ikke lenger bosatt i Trondheim kommune')).not.toBeInTheDocument();
      await expect(canvas.queryByText('Vurdering av andre livsoppholdsytelser')).not.toBeInTheDocument();
    });

    await step('Det hentes bare data for bistandsvilkåret', async () => {
      for (const type of [vilkarType.BOSTEDSVILKÅR, vilkarType.ANDRE_LIVSOPPHOLDSYTELSER_VILKÅR]) {
        await expect(args.api.hentVilkårsavklaringer).not.toHaveBeenCalledWith(expect.anything(), type);
        await expect(args.api.hentVilkårsavklaringVurderinger).not.toHaveBeenCalledWith(expect.anything(), type);
      }
    });
  },
};
