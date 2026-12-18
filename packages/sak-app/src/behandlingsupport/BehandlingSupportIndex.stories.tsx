import { BehandlingType } from '@k9-sak-web/backend/combined/kodeverk/behandling/BehandlingType.js';
import { fagsakStatus } from '@k9-sak-web/backend/k9sak/kodeverk/behandling/FagsakStatus.js';
import { Kommunikasjonsretning } from '@k9-sak-web/backend/k9sak/kodeverk/dokument/Kommunikasjonsretning.js';
import { fagsakYtelsesType } from '@k9-sak-web/backend/k9sak/kodeverk/FagsakYtelsesType.js';
import type { DokumentDto } from '@k9-sak-web/backend/k9sak/kontrakt/dokument/DokumentDto.js';
import { withFakeDokumenterApi } from '@k9-sak-web/gui/sak/dokumenter/mock/withFakeDokumenterApi.js';
import withK9Kodeverkoppslag from '@k9-sak-web/gui/storybook/decorators/withK9Kodeverkoppslag.js';
import type { BehandlingAppKontekst, Fagsak, NavAnsatt } from '@k9-sak-web/types';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { http, HttpResponse } from 'msw';
import { Navigate, useLocation } from 'react-router';
import { expect, fn, waitFor } from 'storybook/test';
import { K9sakApiKeys, requestApi } from '../data/k9sakApi.js';
import BehandlingSupportIndex from './BehandlingSupportIndex.js';

const sakstype = fagsakYtelsesType.PLEIEPENGER_SYKT_BARN;
const dato = '2026-01-01T12:00:00';
const behandling = {
  id: 1,
  versjon: 1,
  uuid: 'behandling-uuid',
  status: { kode: 'OPPRE', kodeverk: 'BEHANDLING_STATUS' },
  sakstype,
  behandlingPåVent: false,
  behandlingHenlagt: false,
  links: [],
  opprettet: dato,
  gjeldendeVedtak: false,
  språkkode: { kode: 'NB', kodeverk: 'SPRAAK_KODE' },
  behandlendeEnhetId: '0000',
  behandlendeEnhetNavn: 'Testenhet',
  behandlingKoet: false,
  toTrinnsBehandling: false,
  behandlingÅrsaker: [],
} satisfies Omit<BehandlingAppKontekst, 'type'>;

const fagsak = {
  saksnummer: '123',
  sakstype,
  relasjonsRolleType: { kode: 'SØKER', kodeverk: 'RELASJONSROLLE_TYPE' },
  status: { kode: fagsakStatus.UNDER_BEHANDLING, kodeverk: 'FAGSAK_STATUS' },
  barnFodt: '2020-01-01',
  person: {
    erDod: false,
    navn: 'Testperson',
    alder: 30,
    personnummer: '',
    erKvinne: false,
    personstatusType: { kode: 'BOSA', kodeverk: 'PERSONSTATUS_TYPE' },
  },
  opprettet: dato,
  endret: dato,
  antallBarn: 1,
  kanRevurderingOpprettes: false,
  skalBehandlesAvInfotrygd: false,
  dekningsgrad: 100,
} satisfies Fagsak;

const navAnsatt = {
  brukernavn: 'Test',
  navn: 'Test',
  kanBehandleKode6: false,
  kanBehandleKode7: false,
  kanBehandleKodeEgenAnsatt: false,
  kanBeslutte: false,
  kanOverstyre: false,
  kanSaksbehandle: true,
  kanVeilede: false,
} satisfies NavAnsatt;

const dokumenter = [
  {
    dokumentId: '1',
    journalpostId: '1',
    tittel: 'Inntektsmelding',
    brevkode: '4936',
    kommunikasjonsretning: Kommunikasjonsretning.INN,
    behandlinger: [behandling.id],
    tidspunkt: dato,
  },
] satisfies DokumentDto[];

const hentVurderinger = fn(() => Promise.resolve({ vurderinger: [] }));

const meta = {
  component: BehandlingSupportIndex,
  args: {
    fagsak,
    behandlingId: behandling.id,
    behandlingVersjon: behandling.versjon,
    personopplysninger: undefined,
    arbeidsgiverOpplysninger: undefined,
    navAnsatt,
  },
  decorators: [
    withK9Kodeverkoppslag(),
    withFakeDokumenterApi(hentVurderinger),
    function VisDokumentfanen(Story) {
      return useLocation().search === '?stotte=DOKUMENTER' ? <Story /> : <Navigate to="?stotte=DOKUMENTER" replace />;
    },
  ],
  parameters: {
    msw: {
      handlers: [
        http.get('/k9/formidling/api/brev/maler', () => HttpResponse.json({})),
        http.get('*/api/brev/maler', () => HttpResponse.json([])),
      ],
    },
  },
  beforeEach: () => {
    hentVurderinger.mockClear();
    requestApi.mock(K9sakApiKeys.ALL_DOCUMENTS, dokumenter);
    return () => requestApi.clearMockData(K9sakApiKeys.ALL_DOCUMENTS);
  },
} satisfies Meta<typeof BehandlingSupportIndex>;

export default meta;
type Story = StoryObj<typeof meta>;

const behandlinger = (kode: BehandlingType): BehandlingAppKontekst[] => [
  { ...behandling, type: { kode, kodeverk: 'BEHANDLING_TYPE' } },
];

const sjekkHenting: NonNullable<Story['play']> = async ({ canvas }) => {
  await canvas.findByRole('link', { name: 'Inntektsmelding' });
  await waitFor(() => expect(hentVurderinger).toHaveBeenCalledWith(behandling.uuid, expect.anything()));
};

const medVurderinger = (kode: BehandlingType): Story => ({
  args: { alleBehandlinger: behandlinger(kode) },
  play: sjekkHenting,
});

const utenVurderinger = (kode: BehandlingType): Story => ({
  args: { alleBehandlinger: behandlinger(kode) },
  play: async ({ canvas }) => {
    await expect(await canvas.findByRole('link', { name: 'Inntektsmelding' })).toBeVisible();
    await expect(hentVurderinger).not.toHaveBeenCalled();
  },
});

export const Førstegangsbehandling: Story = {
  ...medVurderinger(BehandlingType.FØRSTEGANGSSØKNAD),
  play: async context => {
    await sjekkHenting(context);

    const { canvas } = context;
    await expect(canvas.getAllByRole('tab')).toHaveLength(4);
    for (const name of ['Historikk', 'Send melding', 'Dokumenter', 'Notater']) {
      await expect(canvas.getByRole('tab', { name })).toBeVisible();
    }
  },
};
export const Revurdering = medVurderinger(BehandlingType.REVURDERING);
export const Unntaksbehandling = medVurderinger(BehandlingType.UNNTAKSBEHANDLING);
export const Klage = utenVurderinger(BehandlingType.KLAGE);
export const Anke = utenVurderinger(BehandlingType.ANKE);
export const Tilbakekreving = utenVurderinger(BehandlingType.TILBAKEKREVING);
export const RevurderingAvTilbakekreving = utenVurderinger(BehandlingType.REVURDERING_TILBAKEKREVING);
