import { k9_kodeverk_dokument_Kommunikasjonsretning as Kommunikasjonsretning } from '@k9-sak-web/backend/k9sak/generated/types.js';
import { behandlingType } from '@k9-sak-web/backend/k9sak/kodeverk/behandling/BehandlingType.js';
import { DokumentfilterGruppe } from '@k9-sak-web/backend/k9sak/kodeverk/dokument/DokumentfilterGruppe.js';
import { fagsakYtelsesType } from '@k9-sak-web/backend/k9sak/kodeverk/FagsakYtelsesType.js';
import type { DokumentDto } from '@k9-sak-web/backend/k9sak/kontrakt/dokument/DokumentDto.js';
import { UtsattSøknadStatus } from '@k9-sak-web/backend/k9sak/kontrakt/dokument/UtsattSøknadStatus.js';
import { Vurdering } from '@k9-sak-web/backend/k9sak/kontrakt/kompletthet/inntektsmelding/Vurdering.js';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, screen, userEvent, waitFor, within } from 'storybook/test';
import withFeatureToggles from '../../storybook/decorators/withFeatureToggles.js';
import withK9Kodeverkoppslag from '../../storybook/decorators/withK9Kodeverkoppslag.js';
import withKodeverkContext from '../../storybook/decorators/withKodeverkContext.js';
import DokumenterSakIndex from './DokumenterSakIndex.js';
import { withFakeDokumenterApi } from './mock/withFakeDokumenterApi.js';

const førstegangsbehandlingId = 1;
const revurderingId = 2;

const dokumenter: DokumentDto[] = [
  {
    behandlinger: [revurderingId],
    dokumentId: '10',
    journalpostId: '10',
    kommunikasjonsretning: Kommunikasjonsretning.UT,
    brevkode: 'INNVILGELSE',
    tidspunkt: '2024-03-10T10:00:00.000',
    tittel: 'Innvilgelsesbrev',
  },
  {
    behandlinger: [revurderingId],
    dokumentId: '11',
    journalpostId: '11',
    kommunikasjonsretning: Kommunikasjonsretning.INN,
    brevkode: '4936',
    dokumentgruppe: [DokumentfilterGruppe.INNTEKTSMELDING],
    tidspunkt: '2024-03-01T08:00:00.000',
    tittel: 'Inntektsmelding',
  },
  {
    behandlinger: [revurderingId],
    dokumentId: '12',
    journalpostId: '12',
    kommunikasjonsretning: Kommunikasjonsretning.INN,
    brevkode: 'K9_PUNSJ_INNSENDING',
    dokumentgruppe: [DokumentfilterGruppe.PUNSJ, DokumentfilterGruppe.SØKNAD],
    tidspunkt: '2024-02-20T12:00:00.000',
    tittel: 'Endringsmelding (punsj)',
  },
  {
    behandlinger: [førstegangsbehandlingId],
    dokumentId: '13',
    journalpostId: '13',
    kommunikasjonsretning: Kommunikasjonsretning.UT,
    brevkode: 'INNHENT',
    tidspunkt: '2024-01-15T09:00:00.000',
    tittel: 'Innhente opplysninger',
  },
  {
    behandlinger: [førstegangsbehandlingId],
    dokumentId: '14',
    journalpostId: '14',
    kommunikasjonsretning: Kommunikasjonsretning.INN,
    brevkode: 'PLEIEPENGER_SOKNAD',
    dokumentgruppe: [DokumentfilterGruppe.SØKNAD],
    tidspunkt: '2024-01-02T08:00:00.000',
    tittel: 'Søknad om pleiepenger',
  },
  {
    behandlinger: [førstegangsbehandlingId],
    dokumentId: '15',
    journalpostId: '14',
    kommunikasjonsretning: Kommunikasjonsretning.INN,
    brevkode: 'PLEIEPENGER_SOKNAD',
    dokumentgruppe: [DokumentfilterGruppe.SØKNAD],
    tidspunkt: '2024-01-02T08:00:00.000',
    tittel: 'Legeerklæring',
  },
  {
    behandlinger: [],
    dokumentId: '16',
    journalpostId: '16',
    kommunikasjonsretning: Kommunikasjonsretning.NOTAT,
    tidspunkt: '2023-12-20T10:00:00.000',
    tittel: 'Internt notat',
  },
];

const behandlinger = [
  { id: førstegangsbehandlingId, opprettet: '2024-01-02T09:00:00', type: behandlingType.FØRSTEGANGSSØKNAD },
  { id: revurderingId, opprettet: '2024-02-20T13:00:00', type: behandlingType.REVURDERING },
];

const inntektsmeldingIBruk = () =>
  Promise.resolve({
    vurderinger: [
      {
        periode: { fom: '2024-01-01', tom: '2024-01-31' },
        vurderinger: [
          {
            arbeidsgiver: { arbeidsforhold: '', arbeidsgiver: {} },
            eksternReferanse: '11',
            erstattetAv: [],
            journalpostId: '11',
            mottatt: '2024-03-01',
            vurdering: Vurdering.I_BRUK,
          },
        ],
      },
    ],
  });

const meta = {
  title: 'gui/sak/dokumenter/NyDokumentliste',
  component: DokumenterSakIndex,
  decorators: [
    withFeatureToggles({ BRUK_NY_DOKUMENTLISTE: true }),
    withK9Kodeverkoppslag(),
    withKodeverkContext(),
    withFakeDokumenterApi(inntektsmeldingIBruk),
  ],
  args: {
    saksnummer: 1,
    behandlingId: revurderingId,
    behandlingUuid: '2',
    fagsak: { sakstype: fagsakYtelsesType.PLEIEPENGER_SYKT_BARN, person: { personnummer: '12345678910' } },
    documents: dokumenter,
    behandlinger,
  },
  render: props => (
    <div style={{ width: '700px', margin: '50px', padding: '20px', backgroundColor: 'white' }}>
      <DokumenterSakIndex {...props} />
    </div>
  ),
} satisfies Meta<typeof DokumenterSakIndex>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Kronologisk: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('columnheader', { name: 'Inn/ut' })).toBeInTheDocument();
    await expect(canvas.queryByRole('columnheader', { name: 'Gjelder' })).not.toBeInTheDocument();
    await expect(canvas.getByTitle('Melding om vedtak')).toBeInTheDocument();
    await expect(canvas.getByTitle('Punsjet')).toBeInTheDocument();
    await expect(canvas.getByTitle('Internt dokument')).toBeInTheDocument();
    await expect(await canvas.findByTitle('Brukt i behandlingen')).toBeInTheDocument();
    await expect(canvas.getByRole('link', { name: 'Vedlegg: Legeerklæring' })).toBeInTheDocument();
    await expect(canvas.getAllByTitle('Inngående dokument')).toHaveLength(2);

    await userEvent.click(canvas.getByRole('combobox', { name: 'Dokumenttype' }));
    await expect(
      canvas.queryByRole('option', { name: 'Vis kun dokumenter fra denne behandlingen' }),
    ).not.toBeInTheDocument();
    await userEvent.click(canvas.getByRole('option', { name: 'Utgående dokumenter' }));
    await expect(canvas.queryByRole('link', { name: 'Inntektsmelding' })).not.toBeInTheDocument();
    await expect(canvas.getByRole('link', { name: 'Innvilgelsesbrev' })).toBeInTheDocument();
  },
};

export const PerBehandling: Story = {
  play: async ({ canvas }) => {
    await userEvent.click(canvas.getByRole('radio', { name: 'Per behandling' }));

    const kortknapp = (navn: string) =>
      within(canvas.getByRole('region', { name: navn })).getByRole('button', { name: 'Vis mer' });
    const viderebehandling = kortknapp('Behandling 2 – viderebehandling');
    const førstegangsbehandling = kortknapp('Behandling 1 – førstegangsbehandling');
    const utenBehandling = kortknapp('Ikke knyttet til en behandling');
    await expect(viderebehandling).toHaveAttribute('aria-expanded', 'true');
    await expect(førstegangsbehandling).toHaveAttribute('aria-expanded', 'false');
    await expect(utenBehandling).toHaveAttribute('aria-expanded', 'false');
    await expect(canvas.queryByRole('columnheader')).not.toBeInTheDocument();

    const åpneAlle = canvas.getByRole('checkbox', { name: 'Åpne alle' });
    await userEvent.click(åpneAlle);
    await expect(førstegangsbehandling).toHaveAttribute('aria-expanded', 'true');
    await expect(utenBehandling).toHaveAttribute('aria-expanded', 'true');
    await expect(await canvas.findByRole('link', { name: 'Vedlegg: Legeerklæring' })).toBeInTheDocument();

    await userEvent.click(åpneAlle);
    await expect(viderebehandling).toHaveAttribute('aria-expanded', 'true');
    await expect(førstegangsbehandling).toHaveAttribute('aria-expanded', 'false');

    await userEvent.click(canvas.getByRole('combobox', { name: 'Dokumenttype' }));
    await userEvent.click(canvas.getByRole('option', { name: 'Utgående dokumenter' }));
    await expect(canvas.queryByRole('region', { name: 'Ikke knyttet til en behandling' })).not.toBeInTheDocument();
  },
};

export const FinnSøkerAndreSteder: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByText('Finn søker andre steder')).toBeInTheDocument();
    await expect(canvas.getByRole('button', { name: /^Modia/ })).toBeInTheDocument();
    await expect(canvas.getByRole('button', { name: /^Gosys/ })).toHaveAttribute('target', '_blank');
    await expect(canvas.getByRole('button', { name: /^A-inntekt/ })).toHaveAttribute(
      'href',
      '/k9/sak/api/register/redirect-to/a-inntekt?saksnummer=1',
    );
    await expect(canvas.getByRole('button', { name: /^AA-reg/ })).toHaveAttribute(
      'href',
      '/k9/sak/api/register/redirect-to/aa-reg?saksnummer=1',
    );
  },
};

export const ForklaringAvIkoner: Story = {
  play: async ({ canvas }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Forklaring av ikoner' }));
    const dialog = within(await screen.findByRole('dialog', { name: 'Forklaring av ikoner og tagger' }));
    await expect(dialog.getByText('Inngående dokument')).toBeInTheDocument();
    await expect(dialog.getByText('Punsjet')).toBeInTheDocument();
    await expect(dialog.getByText('Utsatt')).toBeInTheDocument();
    await expect(dialog.getByText('– Søknad utsatt og venter på behandling')).toBeInTheDocument();
    await expect(
      dialog.getByText('– Søknad har vært utsatt og er tatt opp i en senere behandling'),
    ).toBeInTheDocument();
    await expect(dialog.getByText('Tidligere utsatt')).toBeInTheDocument();
    const lukkeknapper = dialog.getAllByRole('button', { name: 'Lukk' });
    await expect(lukkeknapper).toHaveLength(2);
    const lukkIFooter = lukkeknapper.at(-1);
    if (!lukkIFooter) {
      throw new Error('Fant ikke Lukk-knappen');
    }
    await userEvent.click(lukkIFooter);
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  },
};

const utsattSøknad: DokumentDto = {
  behandlinger: [revurderingId],
  dokumentId: '20',
  journalpostId: '20',
  kommunikasjonsretning: Kommunikasjonsretning.INN,
  brevkode: 'PLEIEPENGER_SOKNAD',
  dokumentgruppe: [DokumentfilterGruppe.SØKNAD],
  tidspunkt: '2024-03-15T08:00:00.000',
  tittel: 'Utsatt søknad om pleiepenger',
  utsattSøknadStatus: UtsattSøknadStatus.UTSATT,
};

const dokumenterMedUtsattSøknad: DokumentDto[] = [
  utsattSøknad,
  ...dokumenter.map(dokument =>
    dokument.dokumentId === '14'
      ? {
          ...dokument,
          behandlinger: [førstegangsbehandlingId, revurderingId],
          utsattSøknadStatus: UtsattSøknadStatus.GJENOPPTATT,
        }
      : dokument,
  ),
];

export const UtsatteSøknader: Story = {
  args: { documents: dokumenterMedUtsattSøknad },
  play: async ({ canvas }) => {
    const utsattRad = canvas.getByRole('row', { name: /Utsatt søknad om pleiepenger/ });
    await expect(within(utsattRad).getByText('Utsatt')).toBeInTheDocument();
    const gjenopptattRad = canvas.getByRole('row', { name: /Søknad om pleiepenger/ });
    await expect(within(gjenopptattRad).getByText('Tidligere utsatt')).toBeInTheDocument();

    await userEvent.click(canvas.getByRole('radio', { name: 'Per behandling' }));
    const regioner = canvas.getAllByRole('region');
    await expect(regioner[0]).toHaveAccessibleName('Utsatt søknad');
    await expect(canvas.getByText('Søknad er utsatt til senere behandling og behandles ikke nå')).toBeInTheDocument();

    await userEvent.click(canvas.getByRole('checkbox', { name: 'Åpne alle' }));
    // Den utsatte søknaden vises bare i gruppen for utsatte søknader, ikke i behandlingen den er koblet til
    await expect(await canvas.findAllByRole('link', { name: 'Utsatt søknad om pleiepenger' })).toHaveLength(1);
    const viderebehandling = canvas.getByRole('region', { name: 'Behandling 2 – viderebehandling' });
    await expect(
      within(viderebehandling).queryByRole('link', { name: 'Utsatt søknad om pleiepenger' }),
    ).not.toBeInTheDocument();
  },
};
