import { renderWithIntl, renderWithIntlAndReduxForm } from '@fpsak-frontend/utils-test/test-utils';
import { fagsakYtelsesType } from '@k9-sak-web/backend/k9sak/kodeverk/FagsakYtelsesType.js';
import { screen } from '@testing-library/react';
import messages from '../../../i18n/nb_NO.json';
import ConnectedVedtakOpphorRevurderingPanel, { VedtakOpphorRevurderingPanel } from './VedtakOpphorRevurderingPanel';

describe('<VedtakOpphorRevurderingPanel>', () => {
  const vedtakVarsel = {
    avslagsarsak: '1019',
    avslagsarsakFritekst: '',
    id: 1,
    overskrift: 'Overskrift',
    vedtaksdato: '2021-01-01',
    fritekstbrev: 'Fritekstbrev',
    skjæringstidspunkt: { dato: '2021-01-01' },
    redusertUtbetalingÅrsaker: [],
    vedtaksbrev: 'Vedtaksbrev',
  };

  it.each([
    {
      navn: 'uten medlemskapsdato og varsel',
      medlemskapFom: undefined,
      vedtakVarsel: undefined,
      forventetTekst: 'Omsorgspenger opphører',
    },
    {
      navn: 'med medlemskapsdato uten varsel',
      medlemskapFom: '2021-02-01',
      vedtakVarsel: undefined,
      forventetTekst: 'Omsorgspenger opphører f.o.m. 01.02.2021',
    },
    {
      navn: 'med skjæringstidspunkt uten medlemskapsdato',
      medlemskapFom: undefined,
      vedtakVarsel,
      forventetTekst: 'Omsorgspenger opphører f.o.m. 01.01.2021',
    },
    {
      navn: 'med medlemskapsdato som prioriteres foran skjæringstidspunkt',
      medlemskapFom: '2021-02-01',
      vedtakVarsel,
      forventetTekst: 'Omsorgspenger opphører f.o.m. 01.02.2021',
    },
  ])('viser opphør $navn', ({ medlemskapFom, vedtakVarsel, forventetTekst }) => {
    renderWithIntlAndReduxForm(
      <ConnectedVedtakOpphorRevurderingPanel
        ytelseTypeKode={fagsakYtelsesType.OMSORGSPENGER}
        medlemskapFom={medlemskapFom}
        vedtakVarsel={vedtakVarsel}
      />,
      { messages },
    );

    expect(screen.getByText(forventetTekst)).toBeInTheDocument();
  });

  it('skal rendre opphørpanel med avslagsårsak', () => {
    renderWithIntl(
      <VedtakOpphorRevurderingPanel
        ytelseTypeKode={fagsakYtelsesType.FORELDREPENGER}
        medlemskapFom="2021-01-01"
        vedtakVarsel={{
          avslagsarsak: '1019',
          avslagsarsakFritekst: null,
          id: 1,
          overskrift: 'Overskrift',
          vedtaksdato: '2021-01-01',
          fritekstbrev: 'Fritekstbrev',
          skjæringstidspunkt: { dato: '2021-01-01' },
          redusertUtbetalingÅrsaker: [],
          vedtaksbrev: 'Vedtaksbrev',
        }}
      />,
      { messages },
    );

    expect(screen.getByText('Resultat')).toBeInTheDocument();
    expect(screen.getByText('Ytelsen opphører')).toBeInTheDocument();
  });
  it('skal rendre opphørpanel med avslagsårsak før svangerskapspenger', () => {
    renderWithIntl(
      <VedtakOpphorRevurderingPanel
        ytelseTypeKode={fagsakYtelsesType.SVANGERSKAPSPENGER}
        medlemskapFom="2021-01-01"
        vedtakVarsel={{
          avslagsarsak: '1019',
          avslagsarsakFritekst: null,
          id: 1,
          overskrift: 'Overskrift',
          vedtaksdato: '2021-01-01',
          fritekstbrev: 'Fritekstbrev',
          skjæringstidspunkt: { dato: '2021-01-01' },
          redusertUtbetalingÅrsaker: [],
          vedtaksbrev: 'Vedtaksbrev',
        }}
      />,
      { messages },
    );

    expect(screen.getByText('Resultat')).toBeInTheDocument();
    expect(screen.getByText('Ytelsen opphører')).toBeInTheDocument();
  });
});
