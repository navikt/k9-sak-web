/* eslint-disable storybook/prefer-pascal-case */
import { AksjonspunktDefinisjon } from '@k9-sak-web/backend/ungsak/kodeverk/behandling/aksjonspunkt/AksjonspunktDefinisjon.js';
import { BostedsvilkårIkkeOppfyltÅrsak } from '@k9-sak-web/backend/ungsak/kodeverk/vilkår/BostedsvilkårIkkeOppfyltÅrsak.js';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, fn, userEvent, within } from 'storybook/test';
import { AktivitetspengerOpphør } from './AktivitetspengerOpphør.js';
import {
  fakeArgsBase,
  fakeBehandling,
  fakeBostedApiMedHistoriskePerioder,
  fakeBostedVilkårMedHistoriskePerioder,
  findVarselRadiogroup,
  lagAksjonspunkt,
  lagFakeBostedApi,
  lagFakeBostedVilkårsavklaringVurderinger,
} from './AktivitetspengerOpphør.storyUtils.js';

const meta = {
  title: 'gui/prosess/aktivitetspenger-opphør/AktivitetspengerOpphør/Bosted',
  component: AktivitetspengerOpphør,
} satisfies Meta<typeof AktivitetspengerOpphør>;
export default meta;

type Story = StoryObj<typeof meta>;

const fakeBehandlingMedId = { ...fakeBehandling, id: 123 };

export const ÅrsakOgVarselOpphoreUtenVarsel: Story = {
  args: {
    ...fakeArgsBase,
    aksjonspunkter: [lagAksjonspunkt(AksjonspunktDefinisjon.VURDER_FAKTA_OM_BOSTED)],
    onAksjonspunktBekreftet: fn(),
  },
  play: async ({ canvas, step, args }) => {
    await step('Velg "Opphøre fra en dato"', async () => {
      await userEvent.click(canvas.getByRole('radio', { name: 'Opphøre fra en dato' }));
    });

    await step('Fyll inn opphørsdato', async () => {
      await userEvent.type(canvas.getByRole('textbox', { name: /opphøre fra og med/i }), '01.05.2026');
    });

    await step('Velg årsak', async () => {
      await userEvent.selectOptions(
        canvas.getByRole('combobox', { name: /årsak/i }),
        BostedsvilkårIkkeOppfyltÅrsak.IKKE_BOSATTADRESSE_I_TRONDHEIM,
      );
    });

    await step('Velg kilde til opplysningene', async () => {
      await userEvent.selectOptions(
        canvas.getByRole('combobox', { name: /hvor har du fått opplysningene fra/i }),
        'Bruker',
      );
    });

    await step('Svar "Nei" — varsel skal ikke sendes', async () => {
      const varsleGroup = findVarselRadiogroup(canvas);
      await userEvent.click(within(varsleGroup).getByRole('radio', { name: 'Nei' }));
    });

    await step('Fyll inn begrunnelse for å ikke varsle', async () => {
      await userEvent.type(
        canvas.getByRole('textbox', { name: /begrunnelse for hvorfor det ikke er behov for varsel/i }),
        'Bruker varslet om flytting selv',
      );
    });

    await step('Send skjema', async () => {
      await userEvent.click(canvas.getByRole('button', { name: /bekreft og fortsett/i }));
    });

    await step('Callback er kalt etter innsending', async () => {
      await expect(args.api.bekreftAksjonspunkt).toHaveBeenCalledWith(fakeBehandling.uuid, fakeBehandling.versjon, [
        expect.objectContaining({
          avklaringer: [
            expect.objectContaining({
              vurdering: expect.objectContaining({ skalSendeVarsel: false }),
            }),
          ],
        }),
      ]);
      await expect(args.onAksjonspunktBekreftet).toHaveBeenCalled();
    });
  },
};

export const ÅrsakOgVarselOpphøreMedForhåndsvarsel: Story = {
  args: {
    ...fakeArgsBase,
    aksjonspunkter: [lagAksjonspunkt(AksjonspunktDefinisjon.VURDER_FAKTA_OM_BOSTED)],
    onAksjonspunktBekreftet: fn(),
  },
  play: async ({ canvas, canvasElement, step, args }) => {
    await step('Velg "Opphøre fra en dato"', async () => {
      await userEvent.click(canvas.getByRole('radio', { name: 'Opphøre fra en dato' }));
    });

    await step('Fyll inn opphørsdato', async () => {
      await userEvent.type(canvas.getByRole('textbox', { name: /opphøre fra og med/i }), '01.05.2026');
    });

    await step('Velg årsak', async () => {
      await userEvent.selectOptions(
        canvas.getByRole('combobox', { name: /årsak/i }),
        BostedsvilkårIkkeOppfyltÅrsak.IKKE_BOSATTADRESSE_I_TRONDHEIM,
      );
    });

    await step('Velg kilde til opplysningene', async () => {
      await userEvent.selectOptions(
        canvas.getByRole('combobox', { name: /hvor har du fått opplysningene fra/i }),
        'Bruker',
      );
    });

    await step('Svar "Ja" — varsel skal sendes', async () => {
      const varsleGroup = findVarselRadiogroup(canvas);
      await userEvent.click(within(varsleGroup).getByRole('radio', { name: 'Ja' }));
    });

    await step('Send skjema — modal skal åpne seg', async () => {
      await userEvent.click(canvas.getByRole('button', { name: /bekreft og fortsett/i }));
    });

    await step('Modal for forhåndsvarsel er synlig', async () => {
      await expect(
        within(canvasElement.ownerDocument.body).findByRole('dialog', { name: /send forhåndsvarsel/i }),
      ).resolves.toBeInTheDocument();
    });

    await step('Bekreft sending i modal', async () => {
      const modal = await within(canvasElement.ownerDocument.body).findByRole('dialog', {
        name: /send forhåndsvarsel/i,
      });
      await userEvent.click(within(modal).getByRole('button', { name: /send forhåndsvarsel/i }));
    });

    await step('Callback er kalt etter bekreftelse', async () => {
      await expect(args.api.bekreftAksjonspunkt).toHaveBeenCalledWith(fakeBehandling.uuid, fakeBehandling.versjon, [
        expect.objectContaining({
          avklaringer: [
            expect.objectContaining({
              vurdering: expect.objectContaining({ skalSendeVarsel: true }),
            }),
          ],
        }),
      ]);
      await expect(args.onAksjonspunktBekreftet).toHaveBeenCalled();
    });
  },
};

export const ÅrsakOgVarselKildeAnnetKreverFritekst: Story = {
  args: {
    ...fakeArgsBase,
    aksjonspunkter: [lagAksjonspunkt(AksjonspunktDefinisjon.VURDER_FAKTA_OM_BOSTED)],
    onAksjonspunktBekreftet: fn(),
  },
  play: async ({ canvas, step, args }) => {
    await step('Velg "Opphøre fra en dato"', async () => {
      await userEvent.click(canvas.getByRole('radio', { name: 'Opphøre fra en dato' }));
    });

    await step('Fyll inn opphørsdato', async () => {
      await userEvent.type(canvas.getByRole('textbox', { name: /opphøre fra og med/i }), '01.05.2026');
    });

    await step('Velg årsak', async () => {
      await userEvent.selectOptions(
        canvas.getByRole('combobox', { name: /årsak/i }),
        BostedsvilkårIkkeOppfyltÅrsak.IKKE_BOSATTADRESSE_I_TRONDHEIM,
      );
    });

    await step('Fritekstfeltet er skjult før "Andre" er valgt', async () => {
      await expect(canvas.queryByRole('textbox', { name: /skriv inn hvor du har fått opplysningene fra/i })).toBeNull();
    });

    await step('Velg kilde "Andre"', async () => {
      await userEvent.selectOptions(
        canvas.getByRole('combobox', { name: /hvor har du fått opplysningene fra/i }),
        'Andre',
      );
    });

    await step('Fyll inn hvor opplysningene kommer fra', async () => {
      await userEvent.type(
        await canvas.findByRole('textbox', { name: /skriv inn hvor du har fått opplysningene fra/i }),
        'Opplyst av veileder ved lokalkontoret',
      );
    });

    await step('Svar "Nei" — varsel skal ikke sendes', async () => {
      const varsleGroup = findVarselRadiogroup(canvas);
      await userEvent.click(within(varsleGroup).getByRole('radio', { name: 'Nei' }));
    });

    await step('Fyll inn begrunnelse for å ikke varsle', async () => {
      await userEvent.type(
        canvas.getByRole('textbox', { name: /begrunnelse for hvorfor det ikke er behov for varsel/i }),
        'Bruker varslet om flytting selv',
      );
    });

    await step('Send skjema', async () => {
      await userEvent.click(canvas.getByRole('button', { name: /bekreft og fortsett/i }));
    });

    await step('Callback er kalt etter innsending', async () => {
      await expect(args.onAksjonspunktBekreftet).toHaveBeenCalled();
    });
  },
};

export const VilkårsvurderingFyllUtOgSend: Story = {
  args: {
    ...fakeArgsBase,
    aksjonspunkter: [lagAksjonspunkt(AksjonspunktDefinisjon.VURDER_BOSTEDSVILKÅR_OPPHØR)],
    api: lagFakeBostedApi(),
    onAksjonspunktBekreftet: fn(),
  },
  play: async ({ canvas, step, args }) => {
    await step('Fyll inn begrunnelse', async () => {
      await userEvent.type(
        canvas.getByRole('textbox', { name: /vurder om bruker har flyttet/i }),
        'Bruker har ikke lenger bostedsadresse i Trondheim.',
      );
    });

    await step('Velg at bruker ikke bor i Trondheim', async () => {
      await userEvent.click(canvas.getByRole('radio', { name: /nei, bruker bor fortsatt/i }));
      const brukerInformertGroup = canvas.getByRole('radiogroup', {
        name: 'Er brukeren kjent med at saken vurderes på nytt?',
      });
      await expect(brukerInformertGroup).toBeInTheDocument();
      await expect(
        within(brukerInformertGroup).getByRole('radio', { name: 'Ja (det sendes vedtaksbrev)' }),
      ).not.toBeChecked();
      await userEvent.click(within(brukerInformertGroup).getByRole('radio', { name: 'Ja (det sendes vedtaksbrev)' }));
    });

    await step('Bekreft og fortsett', async () => {
      await userEvent.click(canvas.getByRole('button', { name: /Bekreft og fortsett/i }));
    });

    await step('Callback er kalt etter innsending', async () => {
      await expect(args.onAksjonspunktBekreftet).toHaveBeenCalled();
    });

    await step('Payload inneholder ikke tom fritekst', async () => {
      await expect(args.api.bekreftAksjonspunkt).toHaveBeenCalledWith(fakeBehandling.uuid, fakeBehandling.versjon, [
        expect.objectContaining({
          vurdertePerioder: [
            expect.objectContaining({
              erVilkårOppfylt: true,
              fritekstVurderingBrev: undefined,
            }),
          ],
        }),
      ]);
      await expect(args.api.bekreftAksjonspunkt).not.toHaveBeenCalledWith(
        expect.anything(),
        expect.anything(),
        expect.arrayContaining([
          expect.objectContaining({
            vurdertePerioder: expect.arrayContaining([
              expect.objectContaining({ erBrukerInformert: expect.anything() }),
            ]),
          }),
        ]),
      );
    });
  },
};

export const VilkårsvurderingFlyttetMedFritekst: Story = {
  args: {
    ...fakeArgsBase,
    aksjonspunkter: [lagAksjonspunkt(AksjonspunktDefinisjon.VURDER_BOSTEDSVILKÅR_OPPHØR)],
    api: lagFakeBostedApi(lagFakeBostedVilkårsavklaringVurderinger(BostedsvilkårIkkeOppfyltÅrsak.ANNET)),
    onAksjonspunktBekreftet: fn(),
  },
  play: async ({ canvas, step, args }) => {
    await step('Fyll inn begrunnelse', async () => {
      await userEvent.type(
        canvas.getByRole('textbox', { name: /vurder om bruker har flyttet/i }),
        'Bruker har flyttet fra Trondheim kommune.',
      );
    });

    await step('Velg at bruker har flyttet fra Trondheim', async () => {
      await userEvent.click(canvas.getByRole('radio', { name: /ja, fra og med/i }));
    });

    await step('Vis fritekstfeltet for årsaken Annet', async () => {
      await expect(canvas.getByRole('textbox', { name: 'Fritekst opphørsbrev' })).toBeInTheDocument();
    });

    await step('Fyll inn fritekst til opphørsbrev', async () => {
      await userEvent.type(
        canvas.getByRole('textbox', { name: 'Fritekst opphørsbrev' }),
        'Bruker har flyttet fra Trondheim kommune.',
      );
    });

    await step('Bekreft og fortsett', async () => {
      await userEvent.click(canvas.getByRole('button', { name: /Bekreft og fortsett/i }));
    });

    await step('Payload inneholder fritekst til opphørsbrev', async () => {
      await expect(args.api.bekreftAksjonspunkt).toHaveBeenCalledWith(fakeBehandling.uuid, fakeBehandling.versjon, [
        expect.objectContaining({
          vurdertePerioder: [
            expect.objectContaining({
              erVilkårOppfylt: false,
              fritekstVurderingBrev: 'Bruker har flyttet fra Trondheim kommune.',
            }),
          ],
        }),
      ]);
    });
  },
};

export const VilkårsvurderingFlyttetUtenFritekst: Story = {
  ...VilkårsvurderingFyllUtOgSend,
  play: async ({ canvas, step, args }) => {
    await step('Fyll inn begrunnelse og velg flytting', async () => {
      await userEvent.type(
        canvas.getByRole('textbox', { name: /vurder om bruker har flyttet/i }),
        'Bruker har flyttet fra Trondheim kommune.',
      );
      await userEvent.click(canvas.getByRole('radio', { name: /ja, fra og med/i }));
      await userEvent.click(canvas.getByLabelText('Legg til fritekstbeskrivelse i avslagsbrev'));
      await userEvent.type(
        canvas.getByRole('textbox', { name: 'Fritekst opphørsbrev' }),
        'Teksten skal ikke bli med etter at avhukingen fjernes.',
      );
      await userEvent.click(canvas.getByLabelText('Legg til fritekstbeskrivelse i avslagsbrev'));
      await expect(canvas.queryByRole('textbox', { name: 'Fritekst opphørsbrev' })).not.toBeInTheDocument();
    });

    await step('Bekreft uten fritekst', async () => {
      await userEvent.click(canvas.getByRole('button', { name: /Bekreft og fortsett/i }));
      await expect(args.api.bekreftAksjonspunkt).toHaveBeenCalledWith(fakeBehandling.uuid, fakeBehandling.versjon, [
        expect.objectContaining({
          vurdertePerioder: [
            expect.objectContaining({
              erVilkårOppfylt: false,
              fritekstVurderingBrev: undefined,
            }),
          ],
        }),
      ]);
    });
  },
};

export const ÅrsakOgVarselAvslå: Story = {
  args: {
    ...fakeArgsBase,
    aksjonspunkter: [lagAksjonspunkt(AksjonspunktDefinisjon.VURDER_FAKTA_OM_BOSTED)],
    onAksjonspunktBekreftet: fn(),
  },
  play: async ({ canvas, step, args }) => {
    await step('Velg "Avslå en innvilget periode"', async () => {
      await userEvent.click(canvas.getByRole('radio', { name: 'Avslå en innvilget periode' }));
    });

    await step('Fyll inn Fra og med dato', async () => {
      await userEvent.type(canvas.getByRole('textbox', { name: 'Fra og med' }), '02.03.2026');
    });

    await step('Fyll inn Til og med dato', async () => {
      await userEvent.type(canvas.getByRole('textbox', { name: 'Til og med' }), '30.04.2026');
    });

    await step('Velg årsak', async () => {
      await userEvent.selectOptions(
        canvas.getByRole('combobox', { name: /årsak/i }),
        BostedsvilkårIkkeOppfyltÅrsak.IKKE_BOSATTADRESSE_I_TRONDHEIM,
      );
    });

    await step('Velg kilde til opplysningene', async () => {
      await userEvent.selectOptions(
        canvas.getByRole('combobox', { name: /hvor har du fått opplysningene fra/i }),
        'Bruker',
      );
    });

    await step('Svar "Nei" — varsel skal ikke sendes', async () => {
      const varsleGroup = findVarselRadiogroup(canvas);
      await userEvent.click(within(varsleGroup).getByRole('radio', { name: 'Nei' }));
    });

    await step('Fyll inn begrunnelse for å ikke varsle', async () => {
      await userEvent.type(
        canvas.getByRole('textbox', { name: /begrunnelse for hvorfor det ikke er behov for varsel/i }),
        'Bruker ble varslet på annen måte',
      );
    });

    await step('Send skjema', async () => {
      await userEvent.click(canvas.getByRole('button', { name: /bekreft og fortsett/i }));
    });

    await step('Callback er kalt etter innsending', async () => {
      await expect(args.onAksjonspunktBekreftet).toHaveBeenCalled();
    });
  },
};

export const HistoriskBostedsperiodeKanIkkeRedigeres: Story = {
  args: {
    ...fakeArgsBase,
    behandling: fakeBehandlingMedId,
    api: fakeBostedApiMedHistoriskePerioder,
    vilkår: [fakeBostedVilkårMedHistoriskePerioder],
    aksjonspunkter: [lagAksjonspunkt(AksjonspunktDefinisjon.VURDER_BOSTEDSVILKÅR_OPPHØR)],
    onAksjonspunktBekreftet: fn(),
  },
  play: async ({ canvas }) => {
    await userEvent.click(await canvas.findByRole('tab', { name: 'Vilkårsvurdering' }));
    await userEvent.click(await canvas.findByRole('row', { name: /01\.01\.2025/i }));
    await expect(canvas.getByText('Automatisk vurdert')).toBeInTheDocument();
    await expect(canvas.queryByRole('button', { name: /rediger vurdering/i })).not.toBeInTheDocument();
    await expect(canvas.queryByRole('button', { name: /bekreft og fortsett/i })).not.toBeInTheDocument();

    await userEvent.click(await canvas.findByRole('row', { name: /01\.01\.2026/i }));
    await expect(canvas.getByRole('button', { name: /bekreft og fortsett/i })).toBeInTheDocument();
    await expect(canvas.queryByRole('button', { name: /rediger vurdering/i })).not.toBeInTheDocument();
    await expect(canvas.queryByText('Automatisk vurdert')).not.toBeInTheDocument();
  },
};
