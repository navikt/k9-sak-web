import { renderWithIntl, renderWithIntlAndReduxForm } from '@fpsak-frontend/utils-test/test-utils';
import aksjonspunktCodes from '@fpsak-frontend/kodeverk/src/aksjonspunktCodes';
import aksjonspunktStatus from '@fpsak-frontend/kodeverk/src/aksjonspunktStatus';
import { ArbeidsforholdV2, Behandling } from '@k9-sak-web/types';
import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import messages from '../i18n/nb_NO.json';
import ÅrskvantumForbrukteDager from './dto/ÅrskvantumForbrukteDager';
import ÅrskvantumIndex from './ÅrskvantumIndex';

const årskvantum: ÅrskvantumForbrukteDager = {
  totaltAntallDager: 17,
  antallKoronadager: 0,
  antallDagerArbeidsgiverDekker: 3,
  antallDagerFraværRapportertSomNyoppstartet: 0,
  forbrukteDager: 7.4,
  restdager: 9.6,
  restTid: 'PT802H30M',
  antallDagerInfotrygd: 2,
  sisteUttaksplan: {
    aktiviteter: [],
    aktiv: true,
    behandlingUUID: '1',
    saksnummer: '2',
    innsendingstidspunkt: '123',
    benyttetRammemelding: true,
  },
  rammevedtak: [],
  barna: [],
};

const behandling = {
  id: 123,
  versjon: 1,
} as Behandling;

const arbeidsforhold = [
  {
    arbeidsgiver: {
      arbeidsgiverOrgnr: '12345678',
    },
  },
] as ArbeidsforholdV2[];

const arbeidsgivere = {
  12345678: {
    erPrivatPerson: false,
    referanse: '999',
    identifikator: '999',
    navn: 'Bedrift AS',
    arbeidsforholdreferanser: [],
  },
};

describe('<ÅrskvantumIndex>', () => {
  it('viser tomtilstand når backend ikke har en uttaksplan', () => {
    renderWithIntl(
      <ÅrskvantumIndex
        årskvantum={{}}
        behandling={behandling}
        alleKodeverk={{}}
        fullUttaksplan={{}}
        submitCallback={vi.fn()}
        arbeidsforhold={arbeidsforhold}
        arbeidsgiverOpplysningerPerId={arbeidsgivere}
      />,
      { messages },
    );

    expect(screen.getByText('Fant ingen uttaksplaner')).toBeInTheDocument();
    expect(screen.queryByTestId('aksjonspunktform')).not.toBeInTheDocument();
  });

  it('viser knapper etter feltene bare under redigering og går tilbake til sammendrag ved avbryt', async () => {
    const user = userEvent.setup();
    renderWithIntlAndReduxForm(
      <ÅrskvantumIndex
        årskvantum={årskvantum}
        aksjonspunkterForSteg={[
          {
            definisjon: { kode: aksjonspunktCodes.VURDER_ÅRSKVANTUM_KVOTE, kodeverk: 'AKSJONSPUNKT_DEF' },
            status: { kode: aksjonspunktStatus.UTFORT, kodeverk: 'AKSJONSPUNKT_STATUS' },
            begrunnelse: 'Lagret vurdering',
            kanLoses: true,
            erAktivt: true,
          },
        ]}
        behandling={behandling}
        alleKodeverk={{}}
        fullUttaksplan={{}}
        submitCallback={vi.fn()}
        arbeidsforhold={arbeidsforhold}
        arbeidsgiverOpplysningerPerId={arbeidsgivere}
        fosterbarn={[]}
      />,
      { messages },
    );

    expect(screen.queryByRole('button', { name: 'Bekreft' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Avbryt' })).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Rediger vurdering' }));

    const bekreft = screen.getByRole('button', { name: 'Bekreft' });
    const avbryt = screen.getByRole('button', { name: 'Avbryt' });
    const sisteFeltKnapp = screen.getByRole('button', { name: 'Legg til fosterbarn' });
    expect(sisteFeltKnapp.compareDocumentPosition(bekreft) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(bekreft.parentElement).toBe(avbryt.parentElement);
    expect(screen.queryByRole('button', { name: 'Rediger vurdering' })).not.toBeInTheDocument();

    await user.click(avbryt);
    expect(screen.queryByRole('button', { name: 'Bekreft' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Avbryt' })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Rediger vurdering' })).toBeInTheDocument();
  });

  it.each([
    [aksjonspunktCodes.ÅRSKVANTUM_FOSTERBARN, 1],
    [aksjonspunktCodes.VURDER_ÅRSKVANTUM_KVOTE, 1],
    ['ukjent', 0],
  ])('rendrer skjema for aksjonspunkt %s bare når koden støttes', (kode, forventetAntallSkjema) => {
    renderWithIntlAndReduxForm(
      <ÅrskvantumIndex
        årskvantum={årskvantum}
        aksjonspunkterForSteg={[
          {
            definisjon: {
              kode,
              kodeverk: '',
            },
            status: {
              kode: '',
              kodeverk: '',
            },
            kanLoses: true,
            erAktivt: true,
          },
        ]}
        behandling={behandling}
        alleKodeverk={{}}
        fullUttaksplan={{}}
        submitCallback={() => undefined}
        arbeidsforhold={arbeidsforhold}
        arbeidsgiverOpplysningerPerId={arbeidsgivere}
        fosterbarn={[]}
      />,
      { messages },
    );

    expect(screen.queryAllByTestId('aksjonspunktform')).toHaveLength(forventetAntallSkjema);
  });

  it('rendrer ikke aksjonspunkt-form hvis det ikke finnes aksjonspunkter', () => {
    renderWithIntl(
      <ÅrskvantumIndex
        årskvantum={årskvantum}
        aksjonspunkterForSteg={[]}
        behandling={behandling}
        alleKodeverk={{}}
        fullUttaksplan={{}}
        submitCallback={() => undefined}
        arbeidsforhold={arbeidsforhold}
        arbeidsgiverOpplysningerPerId={arbeidsgivere}
      />,
      { messages },
    );

    expect(screen.queryByTestId('aksjonspunktform')).not.toBeInTheDocument();
  });
});
