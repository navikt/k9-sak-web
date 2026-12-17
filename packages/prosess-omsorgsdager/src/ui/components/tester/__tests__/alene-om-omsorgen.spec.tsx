import { BehandlingÅrsakType } from '@k9-sak-web/backend/k9sak/kodeverk/behandling/BehandlingÅrsakType.js';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { axe } from 'vitest-axe';
import { AleneOmOmsorgenProps } from '../../../../types/AleneOmOmsorgenProps';
import AleneOmOmsorgen from '../../alene-om-omsorgen/AleneOmOmsorgen';
import FormStateTilTest from '../dataTilTest/FormStateTilTest';
import './axe-setup';

describe('<AleneOmOmsorgen>', () => {
  const aleneomsorgÅrsak = BehandlingÅrsakType.RE_OPPLYSNINGER_OM_ALENE_OMSORG;
  const annenÅrsak = BehandlingÅrsakType.RE_FEIL_I_LOVANDVENDELSE;

  test.each([
    {
      navn: 'revurdering med nye opplysninger om aleneomsorg blant årsakene og toggle på',
      erBehandlingstypeRevurdering: true,
      redigerFraDatoVedRevurdering: true,
      behandlingÅrsakTyper: [annenÅrsak, aleneomsorgÅrsak],
      fraDatoDeaktivert: false,
      visOpphørsskjema: true,
    },
    {
      navn: 'revurdering med nye opplysninger om aleneomsorg og toggle av',
      erBehandlingstypeRevurdering: true,
      redigerFraDatoVedRevurdering: false,
      behandlingÅrsakTyper: [aleneomsorgÅrsak],
      fraDatoDeaktivert: true,
      visOpphørsskjema: false,
    },
    {
      navn: 'revurdering med en annen årsak og toggle på',
      erBehandlingstypeRevurdering: true,
      redigerFraDatoVedRevurdering: true,
      behandlingÅrsakTyper: [annenÅrsak],
      fraDatoDeaktivert: true,
      visOpphørsskjema: false,
    },
    {
      navn: 'førstegangsbehandling med toggle på',
      erBehandlingstypeRevurdering: false,
      redigerFraDatoVedRevurdering: true,
      behandlingÅrsakTyper: [aleneomsorgÅrsak],
      fraDatoDeaktivert: false,
      visOpphørsskjema: false,
    },
  ])(
    'viser åpent aksjonspunkt og Fra-dato for $navn',
    async ({
      erBehandlingstypeRevurdering,
      redigerFraDatoVedRevurdering,
      behandlingÅrsakTyper,
      fraDatoDeaktivert,
      visOpphørsskjema,
    }) => {
      const user = userEvent.setup();
      const losAksjonspunkt = vi.fn();
      const props = {
        behandlingsID: '123',
        aksjonspunktLost: false,
        lesemodus: false,
        fraDatoFraVilkar: '2026-10-27',
        tilDatoFraVilkar: '2040-12-31',
        fraDatoFraSoknad: '2026-11-21',
        vedtakFattetVilkarOppfylt: false,
        informasjonOmVilkar: {
          begrunnelse: 'begrunnelse',
          navnPåAksjonspunkt: 'Utvidet rett',
          vilkarOppfylt: true,
          vilkar: '§ 9-3 vilkar',
        },
        informasjonTilLesemodus: {
          begrunnelse: '',
          avslagsårsakKode: '',
          vilkarOppfylt: true,
          fraDato: '',
          tilDato: '22.12.2020',
        },
        erBehandlingstypeRevurdering,
        redigerFraDatoVedRevurdering,
        behandlingÅrsakTyper,
        losAksjonspunkt,
        formState: FormStateTilTest,
      } satisfies AleneOmOmsorgenProps;

      render(<AleneOmOmsorgen {...props} />);

      if (visOpphørsskjema) {
        expect(screen.getByText('Hvordan skal perioden endres?')).toBeInTheDocument();
        expect(screen.queryByRole('radio', { name: 'Ja' })).not.toBeInTheDocument();
        expect(screen.queryByLabelText('Fra')).not.toBeInTheDocument();
        return;
      }

      expect(
        screen.getByText(
          visOpphørsskjema
            ? 'Vurder om vedtaket om aleneomsorg skal opphøre.'
            : 'Vurder om vilkår for alene om omsorgen er oppfylt.',
        ),
      ).toBeInTheDocument();
      expect(screen.getByText('Fra dato oppgitt')).toBeInTheDocument();
      expect(screen.getByText('Er vilkåret om alene om omsorgen er oppfylt?')).toBeInTheDocument();
      expect(screen.getByText('21.11.2026')).toBeInTheDocument();
      expect(screen.queryByText('27.10.2026')).not.toBeInTheDocument();
      expect(screen.queryByText('Fra dato i søknaden')).not.toBeInTheDocument();

      await user.click(screen.getByRole('radio', { name: 'Ja' }));
      expect(screen.getByLabelText('Fra')).toHaveValue('27.10.2026');
      expect(screen.getByLabelText('Fra')).toHaveProperty('disabled', fraDatoDeaktivert);
    },
  );

  test('AleneOmOmsorgen viser åpen aksjonspunkt med informasjon fra tidigare lost vilkar (kommer tillbake etter totrinnskontroll)', () => {
    const props = {
      behandlingsID: '123',
      aksjonspunktLost: false,
      lesemodus: false,
      fraDatoFraVilkar: '22.22.02',
      vedtakFattetVilkarOppfylt: false,
      informasjonOmVilkar: {
        begrunnelse: 'begrunnelse',
        navnPåAksjonspunkt: 'Utvidet rett',
        vilkarOppfylt: true,
        vilkar: '§ 9-3 vilkar',
      },
      informasjonTilLesemodus: {
        begrunnelse: 'Begrunnelse',
        avslagsårsakKode: '1077',
        vilkarOppfylt: true,
        fraDato: '22.12.1994',
        tilDato: '22.12.2020',
      },
      erBehandlingstypeRevurdering: false,
      losAksjonspunkt: () => {
        console.log('losAksjonspunkt alene om omsorgen');
      },
      formState: FormStateTilTest,
    } as AleneOmOmsorgenProps;

    render(<AleneOmOmsorgen {...props} />);

    const hentetBegrunnelseInputText = screen.getByText(props.informasjonTilLesemodus.begrunnelse);
    expect(hentetBegrunnelseInputText).toBeInTheDocument();

    // Må justeres til å finne skjemaelementene isteden, verifiser tilbake fra beslutter oppførsel
    // const hentetFraDato = screen.getByDisplayValue(props.informasjonTilLesemodus.fraDato);
    // expect(hentetFraDato).toBeDefined();
  });

  test('AleneOmOmsorgen viser åpen aksjonspunkt med informasjon fra tidigare lost vilkar (kommer tillbake etter totrinnskontroll) - revurdering', () => {
    const props = {
      behandlingsID: '123',
      aksjonspunktLost: false,
      lesemodus: false,
      fraDatoFraVilkar: '22.22.02',
      vedtakFattetVilkarOppfylt: false,
      informasjonOmVilkar: {
        begrunnelse: 'begrunnelse',
        navnPåAksjonspunkt: 'Utvidet rett',
        vilkarOppfylt: true,
        vilkar: '§ 9-3 vilkar',
      },
      informasjonTilLesemodus: {
        begrunnelse: 'Begrunnelse',
        avslagsårsakKode: '1077',
        vilkarOppfylt: true,
        fraDato: '22.12.1994',
        tilDato: '22.12.2020',
      },
      erBehandlingstypeRevurdering: true,
      losAksjonspunkt: () => {
        console.log('losAksjonspunkt alene om omsorgen');
      },
      formState: FormStateTilTest,
    } as AleneOmOmsorgenProps;

    render(<AleneOmOmsorgen {...props} />);

    const hentetBegrunnelseInputText = screen.getByText(props.informasjonTilLesemodus.begrunnelse);
    expect(hentetBegrunnelseInputText).toBeInTheDocument();

    // Må justeres til å finne skjemaelementene isteden, verifiser tilbake fra beslutter oppførsel
    // const hentetFraDato = screen.getByDisplayValue(props.informasjonTilLesemodus.fraDato);
    // expect(hentetFraDato).toBeDefined();

    // const hentetTilDato = screen.getByDisplayValue(props.informasjonTilLesemodus.tilDato);
    // expect(hentetTilDato).toBeDefined();
  });

  test('AleneOmOmsorgen viser lesemodus', () => {
    const props = {
      behandlingsID: '123',
      aksjonspunktLost: false,
      lesemodus: true,
      fraDatoFraVilkar: '2002.07.22',
      fraDatoFraSoknad: '2002-08-15',
      vedtakFattetVilkarOppfylt: false,
      informasjonOmVilkar: {
        begrunnelse: 'begrunnelse',
        navnPåAksjonspunkt: 'Utvidet rett',
        vilkarOppfylt: true,
        vilkar: '§ 9-3 vilkar',
      },
      informasjonTilLesemodus: {
        begrunnelse: 'Begrunnelse',
        avslagsårsakKode: '1077',
        vilkarOppfylt: true,
        fraDato: '1994-12-12',
        tilDato: '2020-12-12',
      },
      erBehandlingstypeRevurdering: false,
      losAksjonspunkt: () => {
        console.log('losAksjonspunkt alene om omsorgen');
      },
      formState: FormStateTilTest,
    } as AleneOmOmsorgenProps;

    render(<AleneOmOmsorgen {...props} />);

    const aksjonspunkt = 'Vurder om vilkår for alene om omsorgen er oppfylt.';

    const hentetAksjonspunkt = screen.getByText(aksjonspunkt);
    expect(hentetAksjonspunkt).toBeInTheDocument();

    const hentetPeriode = screen.getAllByText('15.08.2002');
    expect(hentetPeriode).toHaveLength(1);
    expect(screen.queryByText('22.07.2002')).not.toBeInTheDocument();

    const hentetBegrunnelseTekst = screen.getByText('Vurdering');
    expect(hentetBegrunnelseTekst).toBeInTheDocument();

    const hentetBegrunnelse = screen.getByText(props.informasjonTilLesemodus.begrunnelse);
    expect(hentetBegrunnelse).toBeInTheDocument();

    const hentetVilkarOppfylt = screen.getByText(props.informasjonTilLesemodus.vilkarOppfylt ? 'Ja' : 'Nei');
    expect(hentetVilkarOppfylt).toBeInTheDocument();

    const hentetVilkarOppfyltPeriodeTekst = screen.getByText('Fra hvilken dato er vedtaket gyldig?');
    expect(hentetVilkarOppfyltPeriodeTekst).toBeInTheDocument();

    const hentetVilkarOppfyltPeriode = screen.getByText('12.12.1994');
    expect(hentetVilkarOppfyltPeriode).toBeInTheDocument();
  });

  test('AleneOmOmsorgen viser lesemodus - revurdering', () => {
    const props = {
      behandlingsID: '123',
      aksjonspunktLost: false,
      lesemodus: true,
      fraDatoFraVilkar: '2000.02.02',
      vedtakFattetVilkarOppfylt: false,
      informasjonOmVilkar: {
        begrunnelse: 'begrunnelse',
        navnPåAksjonspunkt: 'Utvidet rett',
        vilkarOppfylt: true,
        vilkar: '§ 9-3 vilkar',
      },
      informasjonTilLesemodus: {
        begrunnelse: 'Begrunnelse',
        avslagsårsakKode: '1077',
        vilkarOppfylt: true,
        fraDato: '1993.02.02',
        tilDato: '1994.02.02',
      },
      erBehandlingstypeRevurdering: true,
      losAksjonspunkt: () => {
        console.log('losAksjonspunkt alene om omsorgen');
      },
      formState: FormStateTilTest,
    } as AleneOmOmsorgenProps;

    render(<AleneOmOmsorgen {...props} />);

    const aksjonspunkt = 'Vurder om vilkår for alene om omsorgen er oppfylt.';

    const hentetAksjonspunkt = screen.getByText(aksjonspunkt);
    expect(hentetAksjonspunkt).toBeInTheDocument();

    const hentetPeriode = screen.getAllByText('Ikke oppgitt');
    expect(hentetPeriode).toHaveLength(1);

    const hentetBegrunnelseTekst = screen.getByText('Vurdering');
    expect(hentetBegrunnelseTekst).toBeInTheDocument();

    const hentetBegrunnelse = screen.getByText(props.informasjonTilLesemodus.begrunnelse);
    expect(hentetBegrunnelse).toBeInTheDocument();

    const hentetVilkarOppfylt = screen.getByText(props.informasjonTilLesemodus.vilkarOppfylt ? 'Ja' : 'Nei');
    expect(hentetVilkarOppfylt).toBeInTheDocument();

    const hentetVilkarOppfyltPeriodeTekst = screen.getByText('I hvilken periode er vedtaket gyldig?');
    expect(hentetVilkarOppfyltPeriodeTekst).toBeInTheDocument();

    const hentetVilkarOppfyltPeriode = screen.getByText('02.02.1993 - 02.02.1994');
    expect(hentetVilkarOppfyltPeriode).toBeInTheDocument();
  });

  test('AleneOmOmsorgen viser lesemodus med rediger', () => {
    const props = {
      behandlingsID: '123',
      aksjonspunktLost: true,
      lesemodus: true,
      fraDatoFraVilkar: '22.22.02',
      vedtakFattetVilkarOppfylt: false,
      informasjonOmVilkar: {
        begrunnelse: 'begrunnelse',
        navnPåAksjonspunkt: 'Utvidet rett',
        vilkarOppfylt: true,
        vilkar: '§ 9-3 vilkar',
      },
      informasjonTilLesemodus: {
        begrunnelse: 'Begrunnelse',
        avslagsårsakKode: '1077',
        vilkarOppfylt: true,
        fraDato: '22.12.1994',
        tilDato: '22.12.2020',
      },
      erBehandlingstypeRevurdering: false,
      losAksjonspunkt: () => {
        console.log('losAksjonspunkt alene om omsorgen');
      },
      formState: FormStateTilTest,
    } as AleneOmOmsorgenProps;

    render(<AleneOmOmsorgen {...props} />);

    const hentetRedigerVurderingTekst = screen.getByText('Rediger vurdering');
    expect(hentetRedigerVurderingTekst).toBeInTheDocument();
  });

  test('AleneOmOmsorgen viser informasjon om vilkar etter fattet vedtak', () => {
    const props = {
      behandlingsID: '123',
      aksjonspunktLost: false,
      lesemodus: false,
      fraDatoFraVilkar: '22.22.02',
      vedtakFattetVilkarOppfylt: true,
      informasjonOmVilkar: {
        begrunnelse: 'begrunnelse',
        navnPåAksjonspunkt: 'Utvidet rett',
        vilkarOppfylt: true,
        vilkar: '§ 9-3 vilkar',
      },
      informasjonTilLesemodus: {
        begrunnelse: 'Begrunnelse',
        avslagsårsakKode: '1077',
        vilkarOppfylt: true,
        fraDato: '22.12.1994',
        tilDato: '22.12.2020',
      },
      erBehandlingstypeRevurdering: false,
      losAksjonspunkt: () => {
        console.log('losAksjonspunkt alene om omsorgen');
      },
      formState: FormStateTilTest,
    } as AleneOmOmsorgenProps;

    render(<AleneOmOmsorgen {...props} />);

    const hentetNavnPåAksjonspunkt = screen.getByText(props.informasjonOmVilkar.navnPåAksjonspunkt);
    expect(hentetNavnPåAksjonspunkt).toBeInTheDocument();

    const hentetVilkar = screen.getByText(props.informasjonOmVilkar.vilkar);
    expect(hentetVilkar).toBeInTheDocument();

    const hentetBegrunnelse = screen.getByText(props.informasjonOmVilkar.begrunnelse);
    expect(hentetBegrunnelse).toBeInTheDocument();

    const hentetVilkarOppfylt = screen.getByText('Vilkåret er oppfylt');
    expect(hentetVilkarOppfylt).toBeInTheDocument();
  });

  test('Alene om omsorgen viser informasjon om vilkar ikke oppfylt etter fattet vedtak', () => {
    const props = {
      behandlingsID: '123',
      aksjonspunktLost: false,
      lesemodus: false,
      fraDatoFraVilkar: '22.22.02',
      vedtakFattetVilkarOppfylt: true,
      informasjonOmVilkar: {
        begrunnelse: 'begrunnelse',
        navnPåAksjonspunkt: 'Utvidet rett',
        vilkarOppfylt: false,
        vilkar: '§ 9-3 vilkar',
      },
      informasjonTilLesemodus: {
        begrunnelse: 'Begrunnelse',
        avslagsårsakKode: '1077',
        vilkarOppfylt: false,
        fraDato: '22.12.1994',
        tilDato: '22.12.2020',
      },
      erBehandlingstypeRevurdering: false,
      losAksjonspunkt: () => {
        console.log('losAksjonspunkt alene om omsorgen');
      },
      formState: FormStateTilTest,
    } as AleneOmOmsorgenProps;

    render(<AleneOmOmsorgen {...props} />);

    const hentetVilkar = screen.getByText(props.informasjonOmVilkar.vilkar);
    expect(hentetVilkar).toBeInTheDocument();

    const hentetBegrunnelse = screen.getByText(props.informasjonOmVilkar.begrunnelse);
    expect(hentetBegrunnelse).toBeInTheDocument();

    const hentetVilkarOppfylt = screen.getByText('Vilkåret er ikke oppfylt');
    expect(hentetVilkarOppfylt).toBeInTheDocument();
  });

  test('Den har ingen a11y violations', async () => {
    const props = {
      behandlingsID: '123',
      aksjonspunktLost: false,
      lesemodus: false,
      fraDatoFraVilkar: '22.22.02',
      vedtakFattetVilkarOppfylt: false,
      informasjonOmVilkar: {
        begrunnelse: 'begrunnelse',
        navnPåAksjonspunkt: 'Utvidet rett',
        vilkarOppfylt: true,
        vilkar: '§ 9-3 vilkar',
      },
      informasjonTilLesemodus: {
        begrunnelse: 'Begrunnelse',
        avslagsårsakKode: '1077',
        vilkarOppfylt: true,
        fraDato: '22.12.1994',
        tilDato: '22.12.2020',
      },
      erBehandlingstypeRevurdering: false,
      losAksjonspunkt: () => {
        console.log('losAksjonspunkt alene om omsorgen');
      },
      formState: FormStateTilTest,
    } as AleneOmOmsorgenProps;

    const { container } = render(<AleneOmOmsorgen {...props} />);

    const a11yResults = await axe(container);
    // @ts-expect-error vitest-axe doesn't work with vitest v1
    expect(a11yResults).toHaveNoViolations();
  });
});
