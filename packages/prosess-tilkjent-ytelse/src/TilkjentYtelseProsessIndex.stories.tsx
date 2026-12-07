import { action } from 'storybook/actions';

import aksjonspunktCodes from '@fpsak-frontend/kodeverk/src/aksjonspunktCodes';
import aksjonspunktStatus from '@fpsak-frontend/kodeverk/src/aksjonspunktStatus';
import { behandlingType } from '@k9-sak-web/backend/k9sak/kodeverk/behandling/BehandlingType.js';
import { fagsakYtelsesType } from '@k9-sak-web/backend/k9sak/kodeverk/FagsakYtelsesType.js';
import { KodeverkProvider } from '@k9-sak-web/gui/kodeverk/index.js';
import alleKodeverk from '@k9-sak-web/gui/storybook/mocks/alleKodeverk.json';
import {
  k9_sak_kontrakt_aksjonspunkt_AksjonspunktDto as AksjonspunktDto,
  k9_sak_kontrakt_behandling_BehandlingDto as BehandlingDto,
} from '@k9-sak-web/backend/k9sak/generated/types.js';
import TilkjentYtelseProsessIndex from './TilkjentYtelseProsessIndex';
import { TilkjentYtelseV1ApiContext } from './api/TilkjentYtelseApiContext';
import type { FeriepengerPrÅr } from './api/tilkjentYtelseApi';
import { withQueryClientProvider } from '@k9-sak-web/gui/storybook/decorators/withQueryClientProvider.js';

const fagsak = {
  sakstype: fagsakYtelsesType.PLEIEPENGER_SYKT_BARN, // FAGSAK_YTELSE
};

const behandling = {
  id: 1,
  versjon: 1,
  uuid: 'mock-treatment-uuid-12345',
} as BehandlingDto;

const beregningsresultat = {
  opphoersdato: '2021-03-27',
  perioder: [
    {
      andeler: [
        {
          aktivitetStatus: 'AT', // kodeverk: 'AKTIVITET_STATUS'
          inntektskategori: 'ARBEIDSTAKER', // kodeverk: 'INNTEKTSKATEGORI'
          aktørId: null,
          arbeidsforholdId: null,
          arbeidsforholdType: '-', // kodeverk: 'OPPTJENING_AKTIVITET_TYPE'
          arbeidsgiverNavn: 'BEDRIFT1 AS',
          arbeidsgiverOrgnr: '123456789',
          eksternArbeidsforholdId: null,
          refusjon: 990,
          sisteUtbetalingsdato: null,
          stillingsprosent: 0,
          tilSoker: 549,
          utbetalingsgrad: 100,
          uttak: [
            {
              periode: {
                fom: '2021-03-12',
                tom: '2021-03-14',
              },
              utbetalingsgrad: 100,
              utfall: 'INNVILGET', // kodeverk: 'UTTAK_UTFALL'
            },
            {
              periode: {
                fom: '2021-03-15',
                tom: '2021-03-15',
              },
              utbetalingsgrad: 100,
              utfall: 'INNVILGET', // kodeverk: 'UTTAK_UTFALL'
            },
          ],
        },
        {
          aktivitetStatus: 'AT', // kodeverk: 'AKTIVITET_STATUS'
          inntektskategori: 'ARBEIDSTAKER', // kodeverk: 'INNTEKTSKATEGORI'
          aktørId: null,
          arbeidsforholdId: null,
          arbeidsforholdType: '-', // kodeverk: 'OPPTJENING_AKTIVITET_TYPE'
          arbeidsgiverNavn: 'BEDRIFT2 AS',
          arbeidsgiverOrgnr: '234567890',
          eksternArbeidsforholdId: null,
          refusjon: 1090,
          sisteUtbetalingsdato: null,
          stillingsprosent: 0,
          tilSoker: 0,
          utbetalingsgrad: 100,
          uttak: [
            {
              periode: {
                fom: '2021-03-16',
                tom: '2021-03-19',
              },
              utbetalingsgrad: 100,
              utfall: 'INNVILGET',
            },
          ],
        },
      ],
      dagsats: 1142,
      fom: '2021-03-12',
      tom: '2021-03-19',
    },
    {
      andeler: [
        {
          aktivitetStatus: 'AT', // kodeverk: 'AKTIVITET_STATUS'
          inntektskategori: 'ARBEIDSTAKER', // kodeverk: 'INNTEKTSKATEGORI'
          aktørId: null,
          arbeidsforholdId: null,
          arbeidsforholdType: '-', // kodeverk: 'OPPTJENING_AKTIVITET_TYPE'
          arbeidsgiverNavn: 'BEDRIFT1 AS',
          arbeidsgiverOrgnr: '123456789',
          eksternArbeidsforholdId: null,
          refusjon: 45,
          sisteUtbetalingsdato: null,
          stillingsprosent: 0,
          tilSoker: 990,
          utbetalingsgrad: 100,
          uttak: [
            {
              periode: {
                fom: '2021-03-22',
                tom: '2021-03-24',
              },
              utbetalingsgrad: 100,
              utfall: 'INNVILGET',
            },
            {
              periode: {
                fom: '2021-03-26',
                tom: '2021-03-26',
              },
              utbetalingsgrad: 100,
              utfall: 'INNVILGET',
            },
            {
              periode: {
                fom: '2021-03-27',
                tom: '2021-03-27',
              },
              utbetalingsgrad: 100,
              utfall: 'AVSLÅTT',
            },
          ],
        },
      ],
      dagsats: 1192,
      fom: '2021-03-22',
      tom: '2021-03-27',
    },
  ],
  skalHindreTilbaketrekk: false,
  utbetaltePerioder: [],
};

const arbeidsgiverOpplysningerPerId = {
  12345678: {
    navn: 'BEDRIFT1 AS',
    erPrivatPerson: false,
    identifikator: '12345678',
    arbeidsforholdreferanser: [
      {
        internArbeidsforholdId: 'esh3223',
        eksternArbeidsforholdId: 'roijj23r',
      },
    ],
  },
};

const mockFeriepengerPrÅr: FeriepengerPrÅr = new Map([
  [
    2023,
    [
      {
        aktivitetStatus: 'AT',
        arbeidsgiverId: '123456789',
        arbeidsforholdId: null,
        opptjeningsår: 2023,
        årsbeløp: 8000,
        erBrukerMottaker: false,
      },
      {
        aktivitetStatus: 'AT',
        arbeidsgiverId: '123456789',
        arbeidsforholdId: null,
        opptjeningsår: 2023,
        årsbeløp: 4500,
        erBrukerMottaker: true,
      },
    ],
  ],
  [
    2024,
    [
      {
        aktivitetStatus: 'FL',
        arbeidsgiverId: null,
        arbeidsforholdId: null,
        opptjeningsår: 2024,
        årsbeløp: 6200,
        erBrukerMottaker: true,
      },
    ],
  ],
]);

const fakeFeriepengerApi = {
  hentFeriepengegrunnlagPrÅr: async () => mockFeriepengerPrÅr,
};

export default {
  title: 'prosess/prosess-tilkjent-ytelse',
  component: TilkjentYtelseProsessIndex,
  decorators: [
    withQueryClientProvider({ queries: { throwOnError: false } }),
    Story => (
      <TilkjentYtelseV1ApiContext.Provider
        value={{ hentFeriepengegrunnlagPrÅr: async (): Promise<FeriepengerPrÅr> => new Map() }}
      >
        <Story />
      </TilkjentYtelseV1ApiContext.Provider>
    ),
  ],
};

export const VisUtenAksjonspunkt = args => (
  <TilkjentYtelseProsessIndex
    beregningsresultat={beregningsresultat}
    aksjonspunkter={[]}
    behandlingUuid={behandling.uuid}
    alleKodeverk={alleKodeverk as any}
    submitCallback={action('button-click')}
    arbeidsgiverOpplysningerPerId={arbeidsgiverOpplysningerPerId}
    fagsak={fagsak}
    {...args}
  />
);

VisUtenAksjonspunkt.args = {
  isReadOnly: false,
  readOnlySubmitButton: true,
};

export const VisÅpentAksjonspunktTilbaketrekk = args => (
  <TilkjentYtelseProsessIndex
    beregningsresultat={beregningsresultat}
    aksjonspunkter={
      [
        {
          definisjon: aksjonspunktCodes.VURDER_TILBAKETREKK, // kodeverk: ''
          status: aksjonspunktStatus.OPPRETTET, // kodeverk: ''
        },
      ] as AksjonspunktDto[]
    }
    behandlingUuid={behandling.uuid}
    alleKodeverk={alleKodeverk as any}
    submitCallback={action('button-click')}
    arbeidsgiverOpplysningerPerId={arbeidsgiverOpplysningerPerId}
    fagsak={fagsak}
    {...args}
  />
);

VisÅpentAksjonspunktTilbaketrekk.args = {
  isReadOnly: false,
  readOnlySubmitButton: true,
};

export const VisÅpentAksjonspunktManuellTilkjentYtelse = args => (
  <KodeverkProvider
    behandlingType={behandlingType.FØRSTEGANGSSØKNAD}
    kodeverk={alleKodeverk}
    klageKodeverk={{}}
    tilbakeKodeverk={{}}
  >
    <TilkjentYtelseProsessIndex
      beregningsresultat={beregningsresultat}
      aksjonspunkter={
        [
          {
            definisjon: aksjonspunktCodes.MANUELL_TILKJENT_YTELSE, // kodeverk: ''
            status: aksjonspunktStatus.OPPRETTET, // kodeverk: ''
          },
        ] as AksjonspunktDto[]
      }
      behandlingUuid={behandling.uuid}
      submitCallback={action('button-click')}
      arbeidsgiverOpplysningerPerId={arbeidsgiverOpplysningerPerId}
      fagsak={fagsak}
      {...args}
    />
  </KodeverkProvider>
);

VisÅpentAksjonspunktManuellTilkjentYtelse.args = {
  isReadOnly: false,
  readOnlySubmitButton: true,
};

export const VisMedFeriepengerPanel = args => (
  <KodeverkProvider
    behandlingType={behandlingType.FØRSTEGANGSSØKNAD}
    kodeverk={alleKodeverk}
    klageKodeverk={{}}
    tilbakeKodeverk={{}}
  >
    <TilkjentYtelseV1ApiContext.Provider value={fakeFeriepengerApi}>
      <TilkjentYtelseProsessIndex
        beregningsresultat={beregningsresultat}
        aksjonspunkter={[]}
        behandlingUuid={behandling.uuid}
        submitCallback={action('button-click')}
        arbeidsgiverOpplysningerPerId={arbeidsgiverOpplysningerPerId}
        fagsak={fagsak}
        {...args}
      />
    </TilkjentYtelseV1ApiContext.Provider>
  </KodeverkProvider>
);

VisMedFeriepengerPanel.args = {
  isReadOnly: true,
  readOnlySubmitButton: true,
};
