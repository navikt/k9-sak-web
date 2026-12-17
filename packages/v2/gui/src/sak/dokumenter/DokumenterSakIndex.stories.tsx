import { k9_kodeverk_dokument_Kommunikasjonsretning as Kommunikasjonsretning } from '@k9-sak-web/backend/k9sak/generated/types.js';
import { fagsakYtelsesType } from '@k9-sak-web/backend/k9sak/kodeverk/FagsakYtelsesType.js';
import { Vurdering } from '@k9-sak-web/backend/k9sak/kontrakt/kompletthet/inntektsmelding/Vurdering.js';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { useQueryClient } from '@tanstack/react-query';
import { expect, fn, screen, userEvent, waitFor, within } from 'storybook/test';
import DokumenterSakIndex from './DokumenterSakIndex';
import withK9Kodeverkoppslag from '../../storybook/decorators/withK9Kodeverkoppslag.js';
import { DokumentfilterGruppe } from '@k9-sak-web/backend/k9sak/kodeverk/dokument/DokumentfilterGruppe.js';
import { withFakeDokumenterApi } from './mock/withFakeDokumenterApi.js';
import { UserFriendlyError } from '../../app/errorhandling/UserFriendlyError.js';

const behandlingId = 1;

const dokumenter = [
  {
    behandlinger: [behandlingId],
    dokumentId: '1',
    gjelderFor: 'Arbeidsgiversen AS',
    journalpostId: '1',
    kommunikasjonsretning: Kommunikasjonsretning.INN,
    brevkode: 'INNTEKTSMELDING',
    dokumentgruppe: [DokumentfilterGruppe.INNTEKTSMELDING],
    tidspunkt: '2017-08-02T00:54:25.455',
    tittel: 'Inntektsmelding',
  },
  {
    behandlinger: [behandlingId],
    dokumentId: '2',
    gjelderFor: 'Søker',
    journalpostId: '2',
    kommunikasjonsretning: Kommunikasjonsretning.INN,
    brevkode: 'PLEIEPENGER_SOKNAD',
    dokumentgruppe: [DokumentfilterGruppe.SØKNAD],
    tidspunkt: '2017-06-01T08:00:00.000',
    tittel: 'Søknad om pleiepenger',
  },
  {
    behandlinger: [behandlingId],
    dokumentId: '3',
    gjelderFor: 'Søker',
    journalpostId: '3',
    kommunikasjonsretning: Kommunikasjonsretning.INN,
    brevkode: 'ETTERSENDELSE_PLEIEPENGER_SYKT_BARN',
    dokumentgruppe: [DokumentfilterGruppe.ETTERSENDELSE],
    tidspunkt: '2017-06-15T09:30:00.000',
    tittel: 'Ettersendelse til pleiepengersøknad',
  },
  {
    behandlinger: [behandlingId],
    dokumentId: '4',
    gjelderFor: 'Søker',
    journalpostId: '4',
    kommunikasjonsretning: Kommunikasjonsretning.INN,
    brevkode: 'K9_PUNSJ_INNSENDING',
    dokumentgruppe: [DokumentfilterGruppe.PUNSJ, DokumentfilterGruppe.SØKNAD],
    tidspunkt: '2017-07-01T12:00:00.000',
    tittel: 'Manuell registrering (punsj)',
  },
  {
    behandlinger: [],
    dokumentId: '5',
    gjelderFor: 'Arbeidsgiversen AS',
    journalpostId: '5',
    kommunikasjonsretning: Kommunikasjonsretning.INN,
    brevkode: 'INNTEKTSMELDING',
    dokumentgruppe: [DokumentfilterGruppe.INNTEKTSMELDING],
    tidspunkt: '2016-12-01T10:00:00.000',
    tittel: 'Inntektsmelding (tidligere behandling)',
  },
  {
    behandlinger: [],
    dokumentId: '6',
    gjelderFor: 'test',
    journalpostId: '6',
    kommunikasjonsretning: Kommunikasjonsretning.UT,
    brevkode: 'INNVILGELSE',
    tidspunkt: '2017-02-02T01:54:25.455',
    tittel: 'Innvilgelsesbrev',
  },
  {
    behandlinger: [],
    dokumentId: '7',
    gjelderFor: 'Dette er en lang tekst som skal kuttes',
    journalpostId: '7',
    kommunikasjonsretning: Kommunikasjonsretning.NOTAT,
    tidspunkt: '2017-01-02T10:54:25.455',
    tittel: 'Internt notat',
  },
];

const fagsak = {
  sakstype: fagsakYtelsesType.PLEIEPENGER_SYKT_BARN,
  person: {
    personnummer: '12345678910',
  },
};

const meta = {
  title: 'gui/sak/dokumenter/DokumenterSakIndex.tsx',
  component: DokumenterSakIndex,
  decorators: [withK9Kodeverkoppslag(), withFakeDokumenterApi()],
} satisfies Meta<typeof DokumenterSakIndex>;

export default meta;
type Story = StoryObj<typeof meta>;

const render: Story['render'] = props => (
  <div style={{ width: '700px', margin: '50px', padding: '20px', backgroundColor: 'white' }}>
    <DokumenterSakIndex {...props} />
  </div>
);

const defaultArgs = {
  saksnummer: 1,
  behandlingId: behandlingId,
  behandlingUuid: '1',
  fagsak: fagsak,
};

export const DefaultStory: Story = {
  args: { ...defaultArgs, documents: dokumenter },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('link', { name: 'Inntektsmelding' })).toBeInTheDocument();
    await expect(canvas.getByRole('link', { name: 'Inntektsmelding (tidligere behandling)' })).toBeInTheDocument();
    await userEvent.click(canvas.getByRole('combobox', { name: 'Dokumenttype' }));
    await userEvent.click(canvas.getByRole('option', { name: 'Vis kun dokumenter fra denne behandlingen' }));
    await expect(
      canvas.queryByRole('link', { name: 'Inntektsmelding (tidligere behandling)' }),
    ).not.toBeInTheDocument();
    await userEvent.click(canvas.getByRole('combobox', { name: 'Dokumenttype' }));
    await userEvent.click(canvas.getByRole('option', { name: 'Vis kun dokumenter fra denne behandlingen' }));
    await expect(canvas.getByRole('link', { name: 'Inntektsmelding (tidligere behandling)' })).toBeInTheDocument();
  },
  render,
};

const inntektsmeldinger = dokumenter.map(dokument =>
  dokument.brevkode === 'INNTEKTSMELDING' ? { ...dokument, brevkode: '4936' } : dokument,
);

// Som K9SakDokumenterBackendClient, som pakker feilen inn i UserFriendlyError.
const hentingFeilet = () =>
  UserFriendlyError.wrap(new Error('k9-sak er utilgjengelig'))
    .withTitle('Får ikke markert hvilke inntektsmeldinger som brukes i behandlingen')
    .build();

let antallHentinger = 0;
const feilendeHenting = () => {
  antallHentinger++;
  return Promise.reject(hentingFeilet());
};

export const InntektsmeldingerIBrukFeiler: Story = {
  args: { ...defaultArgs, documents: inntektsmeldinger },
  decorators: [withFakeDokumenterApi(feilendeHenting)],
  beforeEach: () => {
    antallHentinger = 0;
  },
  play: async ({ canvas }) => {
    await expect(
      await canvas.findByText('Får ikke markert hvilke inntektsmeldinger som brukes i behandlingen'),
    ).toBeInTheDocument();
    await expect(canvas.getByRole('status')).toHaveTextContent(
      'Får ikke markert hvilke inntektsmeldinger som brukes i behandlingen',
    );
    await expect(antallHentinger).toBe(1);
    await expect(canvas.getByRole('link', { name: 'Inntektsmelding' })).toBeInTheDocument();
    await expect(canvas.getByRole('link', { name: 'Inntektsmelding (tidligere behandling)' })).toBeInTheDocument();
    await expect(canvas.getByRole('link', { name: 'Søknad om pleiepenger' })).toBeInTheDocument();
    await expect(canvas.queryByTitle('Brukes i behandlingen')).not.toBeInTheDocument();
    await userEvent.click(canvas.getByRole('button', { name: 'Vis detaljer' }));
    const modal = within(await screen.findByRole('alertdialog'));
    await expect(
      modal.getByText('Får ikke markert hvilke inntektsmeldinger som brukes i behandlingen'),
    ).toBeInTheDocument();
    await userEvent.click(modal.getByRole('button', { name: 'Last på nytt' }));
    await waitFor(() => expect(antallHentinger).toBe(2));
  },
  render,
};

const hentVurderingerSomFeilerVedNyHenting = fn();

const vurderingerIBruk = {
  vurderinger: [
    {
      periode: { fom: '2020-01-01', tom: '2020-01-31' },
      vurderinger: [
        {
          arbeidsgiver: { arbeidsforhold: '', arbeidsgiver: {} },
          eksternReferanse: '1',
          erstattetAv: [],
          journalpostId: '1',
          mottatt: '2020-01-01',
          vurdering: Vurdering.I_BRUK,
        },
      ],
    },
  ],
};

const DokumenterMedNyHenting: NonNullable<Story['render']> = props => {
  const queryClient = useQueryClient();
  return (
    <>
      <button type="button" onClick={() => void queryClient.invalidateQueries({ queryKey: ['kompletthet'] })}>
        Hent på nytt
      </button>
      <DokumenterSakIndex {...props} />
    </>
  );
};

export const InntektsmeldingerIBrukFeilerEtterVellykketHenting: Story = {
  args: { ...defaultArgs, documents: inntektsmeldinger },
  decorators: [withFakeDokumenterApi(hentVurderingerSomFeilerVedNyHenting)],
  beforeEach: () => {
    hentVurderingerSomFeilerVedNyHenting
      .mockReset()
      .mockResolvedValueOnce(vurderingerIBruk)
      .mockRejectedValue(hentingFeilet());
  },
  play: async ({ canvas }) => {
    await expect(await canvas.findByTitle('Brukes i behandlingen')).toBeInTheDocument();
    await userEvent.click(canvas.getByRole('button', { name: 'Hent på nytt' }));
    await expect(
      await canvas.findByText('Får ikke markert hvilke inntektsmeldinger som brukes i behandlingen'),
    ).toBeInTheDocument();
    await expect(canvas.queryByTitle('Brukes i behandlingen')).not.toBeInTheDocument();
  },
  render: DokumenterMedNyHenting,
};

export const FiltrerInntektsmeldinger: Story = {
  args: { ...defaultArgs, documents: dokumenter },
  play: async ({ canvas }) => {
    await userEvent.click(canvas.getByRole('combobox', { name: 'Dokumenttype' }));
    await userEvent.click(canvas.getByRole('option', { name: 'Inntektsmelding' }));
    await expect(canvas.getByRole('link', { name: 'Inntektsmelding' })).toBeInTheDocument();
    await expect(canvas.getByRole('link', { name: 'Inntektsmelding (tidligere behandling)' })).toBeInTheDocument();
    await expect(canvas.queryByRole('link', { name: 'Søknad om pleiepenger' })).not.toBeInTheDocument();
  },
  render,
};

export const FiltrerSøknaderOgEttersendelser: Story = {
  args: { ...defaultArgs, documents: dokumenter },
  play: async ({ canvas }) => {
    await userEvent.click(canvas.getByRole('combobox', { name: 'Dokumenttype' }));
    await userEvent.click(canvas.getByRole('option', { name: 'Søknad' }));
    await userEvent.click(canvas.getByRole('combobox', { name: 'Dokumenttype' }));
    await userEvent.click(canvas.getByRole('option', { name: 'Ettersendelse' }));
    await expect(canvas.getByRole('link', { name: 'Søknad om pleiepenger' })).toBeInTheDocument();
    await expect(canvas.getByRole('link', { name: 'Ettersendelse til pleiepengersøknad' })).toBeInTheDocument();
    await expect(canvas.getByRole('link', { name: 'Manuell registrering (punsj)' })).toBeInTheDocument();
    await expect(canvas.queryByRole('link', { name: 'Inntektsmelding' })).not.toBeInTheDocument();
  },
  render,
};

export const UtenDokumentgrupper: Story = {
  args: { ...defaultArgs, documents: dokumenter, visDokumentgrupper: false },
  play: async ({ canvas }) => {
    await userEvent.click(canvas.getByRole('combobox', { name: 'Dokumenttype' }));
    await expect(canvas.getByRole('option', { name: 'Inngående dokumenter' })).toBeInTheDocument();
    await expect(canvas.queryByRole('option', { name: 'Inntektsmelding' })).not.toBeInTheDocument();
    await userEvent.click(canvas.getByRole('option', { name: 'Utgående dokumenter' }));
    await expect(canvas.getByRole('link', { name: 'Innvilgelsesbrev' })).toBeInTheDocument();
    await expect(canvas.queryByRole('link', { name: 'Søknad om pleiepenger' })).not.toBeInTheDocument();
  },
  render,
};

const lagFakeFane = () => {
  const opener: unknown = window;
  const fane = { opener, location: { replace: fn() }, close: fn() };
  const nullstill = () => {
    fane.opener = window;
    fane.location.replace.mockClear();
    fane.close.mockClear();
  };
  return { fane, nullstill };
};

const faneSomFårKode = lagFakeFane();

export const SeModiaÅpnerLenkeMedKode: Story = {
  args: { ...defaultArgs, documents: dokumenter, åpneModiaFane: () => faneSomFårKode.fane },
  beforeEach: faneSomFårKode.nullstill,
  play: async ({ canvas }) => {
    const { fane } = faneSomFårKode;
    await userEvent.click(canvas.getByRole('button', { name: /Se Modia/ }));
    await waitFor(() =>
      expect(fane.location.replace).toHaveBeenCalledWith(
        'https://modiapersonoversikt.intern.dev.nav.no/?sokFnrCode=fake-kode',
      ),
    );
    await expect(fane.opener).toBeNull();
    await expect(fane.close).not.toHaveBeenCalled();
    await expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  },
  render,
};

const faneSomLukkes = lagFakeFane();

export const SeModiaViserAdvarselNårLenkeFeiler: Story = {
  args: { ...defaultArgs, documents: dokumenter, åpneModiaFane: () => faneSomLukkes.fane },
  decorators: [withFakeDokumenterApi(undefined, () => Promise.reject(new Error('Feil fra modiacontextholder')))],
  beforeEach: faneSomLukkes.nullstill,
  play: async ({ canvas }) => {
    const { fane } = faneSomLukkes;
    await userEvent.click(canvas.getByRole('button', { name: /Se Modia/ }));
    const dialog = await screen.findByRole('dialog', { name: 'Modia kan vise feil person' });
    await expect(fane.close).toHaveBeenCalled();
    await expect(fane.location.replace).not.toHaveBeenCalled();
    await expect(within(dialog).getByText(/Vi klarte ikke å åpne personen direkte/)).toBeInTheDocument();
    const gåTilModia = within(dialog).getByRole('button', { name: /Gå til Modia/ });
    await expect(gåTilModia.getAttribute('href')).not.toContain(fagsak.person.personnummer);
    await userEvent.click(within(dialog).getByRole('button', { name: 'Avbryt' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  },
  render,
};

export const SeModiaViserAdvarselNårFanenBlokkeres: Story = {
  args: { ...defaultArgs, documents: dokumenter, åpneModiaFane: () => null },
  play: async ({ canvas }) => {
    await userEvent.click(canvas.getByRole('button', { name: /Se Modia/ }));
    const dialog = await screen.findByRole('dialog', { name: 'Modia kan vise feil person' });
    await expect(within(dialog).getByRole('button', { name: /Gå til Modia/ })).toBeInTheDocument();
    await userEvent.click(within(dialog).getByRole('button', { name: 'Avbryt' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  },
  render,
};
