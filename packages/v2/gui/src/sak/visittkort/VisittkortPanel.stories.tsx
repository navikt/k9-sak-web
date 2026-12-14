import { k9_kodeverk_person_NavBrukerKjønn as navBrukerKjonn } from '@k9-sak-web/backend/k9sak/generated/types.js';
import { fagsakYtelsesType } from '@k9-sak-web/backend/k9sak/kodeverk/FagsakYtelsesType.js';
import type { EndringsmeldingPsbTilgangDto } from '@k9-sak-web/backend/k9sak/kontrakt/endringsmeldingpsb/EndringsmeldingPsbTilgangDto.js';
import { EndringsmeldingPsbTilgangStatus } from '@k9-sak-web/backend/k9sak/kontrakt/endringsmeldingpsb/EndringsmeldingPsbTilgangStatus.js';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { Button, HStack } from '@navikt/ds-react';
import { useQueryClient } from '@tanstack/react-query';
import dayjs from 'dayjs';
import { type ComponentProps, type PropsWithChildren, useEffect } from 'react';
import { expect, userEvent, within } from 'storybook/test';
import { withFakeEndringsmeldingPsbTilgangApi } from '../../storybook/decorators/withFakeEndringsmeldingPsbTilgangApi.js';
import { withFakeK9StatusApi } from '../../storybook/decorators/withFakeK9StatusApi.js';
import withFeatureToggles from '../../storybook/decorators/withFeatureToggles.js';
import type { MerknaderBackendApi } from '../../shared/statusstriper/MerknaderBackendApi.js';
import VisittkortPanel from './VisittkortPanel';
import type { Personopplysninger } from './types/Personopplysninger';
import diskresjonskodeType from './types/diskresjonskodeType';
import { resetIntent, UserFriendlyError } from '../../app/errorhandling/UserFriendlyError.js';

const fagsakPerson = {
  erDod: false,
  navn: 'Olga Utvikler',
  alder: 41,
  personnummer: '1234567',
  erKvinne: true,
  personstatusType: 'BOSA',
};

const personopplysningerSoker: Personopplysninger = {
  fodselsdato: '1990-01-01',
  navBrukerKjonn: navBrukerKjonn.KVINNE, // NAV_BRUKER_KJONN
  avklartPersonstatus: {
    orginalPersonstatus: 'BOSA', // PERSONSTATUS_TYPE
    overstyrtPersonstatus: 'BOSA', // PERSONSTATUS_TYPE
  },
  personstatus: 'BOSA', // PERSONSTATUS_TYPE
  diskresjonskode: 'KLIENT_ADRESSE', // DISKRESJONSKODE_TYPE
  sivilstand: 'SAMB', // SIVILSTAND_TYPE
  aktoerId: '24sedfs32',
  navn: 'Olga Utvikler',
  adresser: [
    {
      adresseType: 'BOSTEDSADRESSE', // ADRESSE_TYPE
      adresselinje1: 'Oslo',
      land: 'Norge',
      postNummer: '1234',
      poststed: 'Oslo',
    },
  ],
  fnr: '98773895',
  region: 'NORDEN', // REGION
  barnSoktFor: [],
  harVerge: false,
};

const meta = {
  title: 'gui/sak/visittkort/VisittkortPanel',
  component: VisittkortPanel,
  decorators: [withFakeK9StatusApi()],
} satisfies Meta<typeof VisittkortPanel>;

export default meta;

export const Default: StoryObj<typeof VisittkortPanel> = {
  args: {
    fagsakPerson,
    språkkode: 'NN',
    personopplysninger: personopplysningerSoker,
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByText(personopplysningerSoker.navn)).toBeInTheDocument();
    await expect(canvas.getByText('987738 95')).toBeInTheDocument();
    await expect(canvas.getByText(fagsakPerson.navn)).toBeInTheDocument();
  },
};

export const ManglerPersonOpplysninger: StoryObj<typeof VisittkortPanel> = {
  args: {
    ...Default.args,
    personopplysninger: undefined,
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByText(fagsakPerson.navn)).toBeInTheDocument();
    await expect(canvas.getByText('123456 7')).toBeInTheDocument();
  },
};

const ingenMerknad = { aktiv: false };
const merknaderApi = {
  getMerknader: () =>
    Promise.resolve({ hastesak: { aktiv: true }, utenlandssak: ingenMerknad, direkteutbetaling: ingenMerknad }),
  getFagsakMerknader: () =>
    Promise.resolve({ hastesak: ingenMerknad, utenlandssak: { aktiv: true }, direkteutbetaling: ingenMerknad }),
} satisfies MerknaderBackendApi;

export const ManglerPersonopplysningerMedMerknader: StoryObj<typeof VisittkortPanel> = {
  args: {
    ...Default.args,
    personopplysninger: undefined,
    saksnummer: '123',
    behandlingUuid: 'behandling-uuid',
    erPbSak: true,
  },
  decorators: [withFakeK9StatusApi(merknaderApi)],
  play: async ({ canvas }) => {
    await expect(await canvas.findByText('Utenlandssak')).toBeInTheDocument();
    await expect(await canvas.findByText('Hastesak')).toBeInTheDocument();
    await expect(canvas.getByText('PB-sak')).toBeInTheDocument();
  },
};

export const MerknaderFeiler: StoryObj<typeof VisittkortPanel> = {
  args: {
    ...Default.args,
    personopplysninger: {
      ...personopplysningerSoker,
      annenPart: {
        ...personopplysningerSoker,
        navn: 'Annen Part Utvikler',
        navBrukerKjonn: navBrukerKjonn.MANN,
        aktoerId: 'annen-part-aktoer-id',
        fnr: '10987654321',
      },
      barnSoktFor: [
        {
          ...personopplysningerSoker,
          navn: 'Testbarn Utvikler',
          navBrukerKjonn: navBrukerKjonn.MANN,
          aktoerId: 'barn-aktoer-id',
          fnr: '12345678901',
          fodselsdato: dayjs().subtract(3, 'year').format('YYYY-MM-DD'),
        },
      ],
    },
    saksnummer: '123',
    behandlingUuid: 'behandling-uuid',
  },
  decorators: [
    withFakeK9StatusApi({
      ...merknaderApi,
      getMerknader: () => Promise.reject(new Error('k9-sak er utilgjengelig')),
    }),
  ],
  play: async ({ canvas }) => {
    await expect(canvas.getByText('Annen Part Utvikler')).toBeInTheDocument();
    await expect(canvas.getByText('Testbarn Utvikler')).toBeInTheDocument();
    await expect(await canvas.findByText('Får ikke sjekket om behandlingen er hastesak')).toBeInTheDocument();
    await expect(await canvas.findByText('Utenlandssak')).toBeInTheDocument();
    await expect(canvas.queryByText('Får ikke sjekket om saken er utenlandssak')).not.toBeInTheDocument();
    await expect(canvas.getByText(personopplysningerSoker.navn)).toBeInTheDocument();
  },
};

export const FagsakMerknaderFeiler: StoryObj<typeof VisittkortPanel> = {
  args: MerknaderFeiler.args,
  decorators: [
    withFakeK9StatusApi({
      ...merknaderApi,
      getFagsakMerknader: () => Promise.reject(new Error('k9-sak er utilgjengelig')),
    }),
  ],
  play: async ({ canvas }) => {
    await expect(await canvas.findByText('Får ikke sjekket om saken er utenlandssak')).toBeInTheDocument();
    await expect(await canvas.findByText('Hastesak')).toBeInTheDocument();
    await expect(canvas.queryByText('Får ikke sjekket om behandlingen er hastesak')).not.toBeInTheDocument();
    await expect(canvas.getByText(personopplysningerSoker.navn)).toBeInTheDocument();
  },
};

let behandlingMerknaderHarFeilet = false;
export const MerknaderFeilerFørsteGang: StoryObj<typeof VisittkortPanel> = {
  args: MerknaderFeiler.args,
  beforeEach: () => {
    behandlingMerknaderHarFeilet = false;
  },
  decorators: [
    withFakeK9StatusApi({
      ...merknaderApi,
      getMerknader: () => {
        if (!behandlingMerknaderHarFeilet) {
          behandlingMerknaderHarFeilet = true;
          return Promise.reject(new Error('k9-sak er utilgjengelig'));
        }
        return merknaderApi.getMerknader();
      },
    }),
  ],
  play: async ({ canvas }) => {
    await userEvent.click(await canvas.findByRole('button', { name: /Får ikke sjekket om behandlingen er hastesak/ }));
    const modal = within(await within(document.body).findByRole('alertdialog'));
    await userEvent.click(modal.getByRole('button', { name: 'Prøv på nytt' }));
    await expect(await canvas.findByText('Hastesak')).toBeInTheDocument();
    await expect(canvas.queryByText('Får ikke sjekket om behandlingen er hastesak')).not.toBeInTheDocument();
  },
};

export const HarTilbakekrevingVerge: StoryObj<typeof VisittkortPanel> = {
  args: {
    ...Default.args,
    personopplysninger: undefined,
    harTilbakekrevingVerge: true,
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByLabelText('Personen har verge')).toBeInTheDocument();
    await expect(canvas.getByText('Verge')).toBeInTheDocument();
  },
};

export const HarDødsdato: StoryObj<typeof VisittkortPanel> = {
  args: {
    ...Default.args,
    personopplysninger: {
      ...personopplysningerSoker,
      dodsdato: '2019-01-01',
    },
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByLabelText('Personen er død')).toBeInTheDocument();
  },
};

export const HarKode6: StoryObj<typeof VisittkortPanel> = {
  args: {
    ...Default.args,
    personopplysninger: {
      ...personopplysningerSoker,
      diskresjonskode: diskresjonskodeType.KODE6,
    },
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByLabelText('Personen har diskresjonsmerking kode 6')).toBeInTheDocument();
    await expect(canvas.getByText('Kode 6')).toBeInTheDocument();
  },
};

export const HarKode7: StoryObj<typeof VisittkortPanel> = {
  args: {
    ...Default.args,
    personopplysninger: {
      ...personopplysningerSoker,
      diskresjonskode: diskresjonskodeType.KODE7,
    },
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByLabelText('Personen har diskresjonsmerking kode 7')).toBeInTheDocument();
    await expect(canvas.getByText('Kode 7')).toBeInTheDocument();
  },
};

export const HarVerge: StoryObj<typeof VisittkortPanel> = {
  args: {
    ...Default.args,
    personopplysninger: {
      ...personopplysningerSoker,
      harVerge: true,
    },
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByLabelText('Personen har verge')).toBeInTheDocument();
  },
};

export const SøkerUnder18: StoryObj<typeof VisittkortPanel> = {
  args: {
    ...Default.args,
    personopplysninger: {
      ...personopplysningerSoker,
      fodselsdato: '2019-01-01',
    },
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByLabelText('Personen er under 18 år')).toBeInTheDocument();
  },
};

export const HarMerInformasjonOmSøker: StoryObj<typeof VisittkortPanel> = {
  args: {
    ...Default.args,
    personopplysninger: {
      ...personopplysningerSoker,
      fodselsdato: '2019-01-01',
    },
  },
  play: async ({ canvas }) => {
    const buttons = canvas.getAllByRole('button');
    if (buttons[1]) {
      await userEvent.click(buttons[1]);
    }
    await expect(canvas.getByLabelText('Statsborgerskap')).toBeInTheDocument();
    await expect(canvas.getByLabelText('Personstatus')).toBeInTheDocument();
    await expect(canvas.getByLabelText('Sivilstand')).toBeInTheDocument();
    await expect(canvas.getByLabelText('Foretrukket språk')).toBeInTheDocument();
    await expect(canvas.getByText('Bostedsadresse')).toBeInTheDocument();
    await expect(canvas.getByText('Oslo, 1234 Oslo Norge')).toBeInTheDocument();
  },
};

export const HarRelatertFagsakEnSøker: StoryObj<typeof VisittkortPanel> = {
  args: {
    ...Default.args,
    relaterteFagsaker: {
      relaterteSøkere: [
        { søkerIdent: '17499944012', søkerNavn: 'SJØLØVE ANINE', saksnummer: '5YD0i', åpenBehandling: true },
      ],
    },
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByText('SJØLØVE ANINE')).toBeInTheDocument();
  },
};

export const HarRelatertFagsakFlereSøkere: StoryObj<typeof VisittkortPanel> = {
  args: {
    ...Default.args,
    relaterteFagsaker: {
      relaterteSøkere: [
        { søkerIdent: '12345678910', søkerNavn: 'Sjøløve Anine', saksnummer: '5YD0i', åpenBehandling: true },
        { søkerIdent: '10987654321', søkerNavn: 'Kreps Svein', saksnummer: '5YD1W', åpenBehandling: true },
      ],
    },
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByLabelText('Velg relatert søker')).toBeInTheDocument();
    await expect(canvas.getByText('Åpne sak')).toBeInTheDocument();
  },
};

// Knappene under MaksimaltInnhold setter neste henting til å feile én gang, så "Prøv igjen" (reset) henter på nytt.
const feilNesteHenting = { behandling: false, fagsak: false };
const testFeil = () =>
  new UserFriendlyError(
    'Test feil tittel!',
    'Jadda, her er beskrivelse av feil',
    resetIntent.info,
    resetIntent.button,
    null,
  );
const merknaderApiSomKanFeile = {
  getMerknader: () => {
    if (feilNesteHenting.behandling) {
      feilNesteHenting.behandling = false;
      return Promise.reject(testFeil());
    }
    return merknaderApi.getMerknader();
  },
  getFagsakMerknader: () => {
    if (feilNesteHenting.fagsak) {
      feilNesteHenting.fagsak = false;
      return Promise.reject(testFeil());
    }
    return merknaderApi.getFagsakMerknader();
  },
} satisfies MerknaderBackendApi;

// resetQueries fjerner data, slik at useSuspenseQuery kaster feilen i stedet for å beholde gamle data.
const MerknadFeilKnapper = () => {
  const queryClient = useQueryClient();
  const feil = (merknad: keyof typeof feilNesteHenting, queryKey: string[]) => {
    feilNesteHenting[merknad] = true;
    void queryClient.resetQueries({ queryKey });
  };
  return (
    <HStack gap="space-8" marginBlock="space-16">
      <Button size="small" variant="secondary" onClick={() => feil('behandling', ['merknader', 'behandling-uuid'])}>
        Feil ved henting av hastesak
      </Button>
      <Button size="small" variant="secondary" onClick={() => feil('fagsak', ['merknader', 'fagsak'])}>
        Feil ved henting av utenlandssak
      </Button>
    </HStack>
  );
};

/**
 * Så fullt visittkort som mulig i en ekte k9-sak, for å se at alt får plass. Pleiepenger sykt barn gir flest
 * elementer samtidig:
 * - Søkeren kan ha kode 6, verge og være under 18 år. Dødsdato ville skjult kode og verge.
 * - Pleietrengende barn vises, og kan være død. Annen part (annenPart) vises ikke, siden k9-sak bare setter den for
 *   ytelser uten pleietrengende (OMP_MA).
 * - Flere relaterte søkere for samme barn.
 * - Merkelappene Fra Infotrygd, PB-sak, Utenlandssak og Hastesak. I programmet, Utmeldt og Ikke-digital bruker
 *   gjelder bare ung-sak.
 */
export const MaksimaltInnhold: StoryObj<typeof VisittkortPanel> = {
  args: {
    fagsakPerson: { ...fagsakPerson, navn: 'Olga Kristine Utvikler-Testesen', alder: 17 },
    språkkode: 'NN',
    personopplysninger: {
      ...personopplysningerSoker,
      navn: 'Olga Kristine Utvikler-Testesen',
      fodselsdato: dayjs().subtract(17, 'year').format('YYYY-MM-DD'),
      diskresjonskode: diskresjonskodeType.KODE6,
      harVerge: true,
      barnSoktFor: [
        {
          ...personopplysningerSoker,
          navn: 'Testbarn Maximilian Utvikler-Testesen',
          navBrukerKjonn: navBrukerKjonn.MANN,
          aktoerId: 'barn-aktoer-id',
          fnr: '12345678901',
          fodselsdato: dayjs().subtract(11, 'month').format('YYYY-MM-DD'),
          dodsdato: dayjs().subtract(2, 'day').format('YYYY-MM-DD'),
          diskresjonskode: diskresjonskodeType.KODE6,
        },
      ],
    },
    relaterteFagsaker: {
      relaterteSøkere: [
        {
          søkerIdent: '10987654321',
          søkerNavn: 'Kreps Svein-Bernhard Utvikler-Testesen',
          saksnummer: '5YD1W',
          åpenBehandling: true,
        },
        {
          søkerIdent: '10987654322',
          søkerNavn: 'Sjøløve Anine Elisabeth',
          saksnummer: '5YD2E',
          åpenBehandling: false,
        },
        { søkerIdent: '10987654323', søkerNavn: 'Hummer Hilde Magnussen', saksnummer: '5YD3R', åpenBehandling: true },
      ],
    },
    direkteOvergangFraInfotrygd: { skjæringstidspunkter: ['2021-03-01'] },
    erPbSak: true,
    saksnummer: '5YD0i',
    behandlingUuid: 'behandling-uuid',
    sakstype: fagsakYtelsesType.PLEIEPENGER_SYKT_BARN,
  },
  beforeEach: () => {
    feilNesteHenting.behandling = false;
    feilNesteHenting.fagsak = false;
  },
  decorators: [
    Story => (
      <>
        <Story />
        <MerknadFeilKnapper />
      </>
    ),
    withFakeK9StatusApi(merknaderApiSomKanFeile),
    withFakeEndringsmeldingPsbTilgangApi({
      status: EndringsmeldingPsbTilgangStatus.KAN_BRUKE,
      tekst: 'Ja, har tilgang',
    }),
  ],
  play: async ({ canvas }) => {
    await expect(await canvas.findByText('Hastesak')).toBeInTheDocument();
    await expect(await canvas.findByText('Utenlandssak')).toBeInTheDocument();
    await expect(canvas.getByText('Fra Infotrygd')).toBeInTheDocument();
    await expect(canvas.getByText('PB-sak')).toBeInTheDocument();
    await expect(canvas.getByText('Kode 6')).toBeInTheDocument();
    await expect(canvas.getByText('Verge')).toBeInTheDocument();
    await expect(canvas.getByText('Under 18')).toBeInTheDocument();
    await expect(canvas.getByText('Testbarn Maximilian Utvikler-Testesen')).toBeInTheDocument();
    await expect(canvas.getByText(/^Død /)).toBeInTheDocument();
    await expect(canvas.getByText('Andre parter (3):')).toBeInTheDocument();
  },
};

const endringsmeldingPsbArgs = {
  ...Default.args,
  saksnummer: '5YD0i',
  sakstype: fagsakYtelsesType.PLEIEPENGER_SYKT_BARN,
};

const åpnePopup = async (canvas: ReturnType<typeof within>) => {
  const buttons = canvas.getAllByRole('button');
  if (buttons[1]) {
    await userEvent.click(buttons[1]);
  }
};

const { KAN_BRUKE, KAN_IKKE_BRUKE, MANGLER_TILGANG_TIL_PERSON } = EndringsmeldingPsbTilgangStatus;

// Avslagstekstene speiler IngenTilgangÅrsak.saksbehandlerTekst i k9-sak-innsyn-api
const svarvarianter = {
  'Ja, har tilgang': { status: KAN_BRUKE, tekst: 'Ja, har tilgang' },
  'Nei, ingen sak': { status: KAN_IKKE_BRUKE, tekst: 'Nei, søkeren har ingen sak' },
  'Nei, utenfor endringsperioden': {
    status: KAN_IKKE_BRUKE,
    tekst: 'Nei, søknadsperiodene er utenfor perioden som kan endres',
  },
  'Nei, mer enn én sak': { status: KAN_IKKE_BRUKE, tekst: 'Nei, søkeren har mer enn én sak' },
  'Nei, ingen søknadsperioder': { status: KAN_IKKE_BRUKE, tekst: 'Nei, søkeren har ingen søknadsperioder' },
  'Nei, omsorgen for er ikke vurdert': { status: KAN_IKKE_BRUKE, tekst: 'Nei, omsorgen for er ikke vurdert' },
  'Nei, selvstendig næringsdrivende': {
    status: KAN_IKKE_BRUKE,
    tekst: 'Nei, søkeren har arbeidstid som selvstendig næringsdrivende',
  },
  'Nei, to ansettelser samme uke': {
    status: KAN_IKKE_BRUKE,
    tekst: 'Nei, to ansettelser hos samme arbeidsgiver i samme uke, med opphold',
  },
  'Nei, ukjent arbeidsgiver': {
    status: KAN_IKKE_BRUKE,
    tekst: 'Nei, flere ansettelsesforhold hos ukjent arbeidsgiver',
  },
  'Mangler tilgang til person': {
    status: MANGLER_TILGANG_TIL_PERSON,
    tekst: 'Uvisst, du har ikke tilgang til å se svaret',
  },
  'Feil fra k9-sak': new Error('k9-sak svarte med feil'),
  'Tomt svar (204)': null,
} satisfies Record<string, EndringsmeldingPsbTilgangDto | null | Error>;

type Svarvariant = keyof typeof svarvarianter;

// Storyen beholder samme QueryClient når kontrollen endres, så cachen må tømmes for å hente nytt svar
const NullstillQueryCache = ({ nøkkel, children }: PropsWithChildren<{ nøkkel: string }>) => {
  const queryClient = useQueryClient();
  useEffect(() => {
    void queryClient.resetQueries();
  }, [queryClient, nøkkel]);
  return children;
};

export const EndringsmeldingPsb: StoryObj<ComponentProps<typeof VisittkortPanel> & { svar: Svarvariant }> = {
  name: 'EndringsmeldingPSB',
  args: { ...endringsmeldingPsbArgs, svar: 'Ja, har tilgang' },
  argTypes: {
    svar: {
      name: 'Svar fra k9-sak',
      control: 'select',
      options: Object.keys(svarvarianter),
    },
  },
  decorators: [
    withFeatureToggles({ VIS_ENDRINGSMELDING_PSB_TILGANG: true }),
    (Story, context) => (
      <NullstillQueryCache nøkkel={context.args.svar}>
        {withFakeEndringsmeldingPsbTilgangApi(svarvarianter[context.args.svar])(Story, context)}
      </NullstillQueryCache>
    ),
  ],
  play: async ({ canvas }) => {
    await åpnePopup(canvas);
    await expect(await canvas.findByText('Ja, har tilgang')).toBeInTheDocument();
  },
};

export const EndringsmeldingPsbFeil: typeof EndringsmeldingPsb = {
  ...EndringsmeldingPsb,
  name: 'EndringsmeldingPSB: feil fra k9-sak',
  args: { ...EndringsmeldingPsb.args, svar: 'Feil fra k9-sak' },
  play: async ({ canvas }) => {
    await åpnePopup(canvas);
    await expect(await canvas.findByText('Uvisst, kunne ikke hente svar')).toBeInTheDocument();
    await expect(canvas.queryByText('Ja, har tilgang')).not.toBeInTheDocument();
  },
};

export const EndringsmeldingPsbTomtSvar: typeof EndringsmeldingPsb = {
  ...EndringsmeldingPsb,
  name: 'EndringsmeldingPSB: tomt svar',
  args: { ...EndringsmeldingPsb.args, svar: 'Tomt svar (204)' },
  play: async ({ canvas }) => {
    await åpnePopup(canvas);
    await expect(await canvas.findByText('Uvisst, kunne ikke hente svar')).toBeInTheDocument();
    await expect(canvas.queryByText('Ja, har tilgang')).not.toBeInTheDocument();
  },
};

export const EndringsmeldingPsbManglerTilgangTilPerson: typeof EndringsmeldingPsb = {
  ...EndringsmeldingPsb,
  name: 'EndringsmeldingPSB: mangler tilgang til person',
  args: { ...EndringsmeldingPsb.args, svar: 'Mangler tilgang til person' },
  play: async ({ canvas }) => {
    await åpnePopup(canvas);
    await expect(await canvas.findByText('Uvisst, du har ikke tilgang til å se svaret')).toBeInTheDocument();
    await expect(canvas.queryByText('Uvisst, kunne ikke hente svar')).not.toBeInTheDocument();
  },
};

export const EndringsmeldingPsbAnnenYtelse: StoryObj<typeof VisittkortPanel> = {
  name: 'EndringsmeldingPSB: annen ytelse',
  args: {
    ...endringsmeldingPsbArgs,
    sakstype: fagsakYtelsesType.OMSORGSPENGER,
  },
  decorators: [withFeatureToggles({ VIS_ENDRINGSMELDING_PSB_TILGANG: true })],
  play: async ({ canvas }) => {
    await åpnePopup(canvas);
    await expect(canvas.getByText('Bostedsadresse')).toBeInTheDocument();
    await expect(canvas.queryByText('Endringsmelding')).not.toBeInTheDocument();
  },
};

// Uventede feil, her manglende EndringsmeldingPsbTilgangApiContext, fanges av boundaryen rundt visittkortet.
export const UventetFeil: StoryObj<typeof VisittkortPanel> = {
  args: endringsmeldingPsbArgs,
  decorators: [withFeatureToggles({ VIS_ENDRINGSMELDING_PSB_TILGANG: true })],
  play: async ({ canvas }) => {
    await expect(await canvas.findByText('Uventet feil')).toBeInTheDocument();
    await expect(canvas.queryByText(personopplysningerSoker.navn)).not.toBeInTheDocument();
  },
};
