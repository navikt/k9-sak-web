import { act, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';

import behandlingStatus from '@fpsak-frontend/kodeverk/src/behandlingStatus';
import behandlingType from '@fpsak-frontend/kodeverk/src/behandlingType';
import fagsakStatus from '@fpsak-frontend/kodeverk/src/fagsakStatus';
import { fagsakYtelsesType } from '@k9-sak-web/backend/k9sak/kodeverk/FagsakYtelsesType.js';
import { BehandlingAppKontekst, Fagsak } from '@k9-sak-web/types';

import { VergeBehandlingmenyValg } from '../behandling/behandlingRettigheterTsType';
import { K9sakApiKeys, requestApi } from '../data/k9sakApi';
import { BehandlingMenuIndex } from './BehandlingMenuIndex';

const navAnsatt = {
  brukernavn: 'Test',
  kanBehandleKode6: false,
  kanBehandleKode7: false,
  kanBehandleKodeEgenAnsatt: false,
  kanBeslutte: true,
  kanOverstyre: false,
  kanSaksbehandle: true,
  kanVeilede: false,
  navn: 'Test',
};

const fagsak = {
  saksnummer: '123',
  sakstype: fagsakYtelsesType.FORELDREPENGER, // BEHANDLING_TYPE
  status: {
    kode: fagsakStatus.UNDER_BEHANDLING,
    kodeverk: '',
  },
  skalBehandlesAvInfotrygd: false,
};

const alleBehandlinger = [
  {
    id: 1,
    versjon: 2,
    uuid: '423223',
    behandlingKoet: false,
    behandlingPåVent: false,
    kanHenleggeBehandling: true,
    type: {
      kode: behandlingType.REVURDERING,
      kodeverk: 'BEHANDLING_TYPE',
    },
    status: {
      kode: behandlingStatus.BEHANDLING_UTREDES,
      kodeverk: 'BEHANDLING_STATUS',
    },
    behandlendeEnhetId: '2323',
    behandlendeEnhetNavn: 'NAV Viken',
  },
];

vi.mock('react-router', async () => {
  const actual = (await vi.importActual('react-router')) as Record<string, unknown>;
  return {
    ...actual,
    useHistory: () => ({
      push: vi.fn(),
    }),
    useLocation: () => ({
      pathname: 'test',
      search: 'test',
      state: {},
      hash: 'test',
    }),
  };
});

const renderMeny = (behandlinger: typeof alleBehandlinger) => {
  requestApi.mock(K9sakApiKeys.INIT_FETCH_TILBAKE, {});
  requestApi.mock(K9sakApiKeys.INIT_FETCH_KLAGE, {});
  requestApi.mock(K9sakApiKeys.NAV_ANSATT, navAnsatt);

  requestApi.mock(K9sakApiKeys.SAK_BRUKER, []);
  requestApi.mock(K9sakApiKeys.KODEVERK, {});
  requestApi.mock(K9sakApiKeys.KODEVERK_TILBAKE, {});
  requestApi.mock(K9sakApiKeys.KODEVERK_KLAGE, {});
  requestApi.mock(K9sakApiKeys.KAN_TILBAKEKREVING_OPPRETTES, false);
  requestApi.mock(K9sakApiKeys.KAN_TILBAKEKREVING_REVURDERING_OPPRETTES, false);
  requestApi.mock(K9sakApiKeys.LOS_HENTE_MERKNAD, false);

  const sakRettigheter = {
    sakSkalTilInfotrygd: false,
    behandlingTypeKanOpprettes: [],
  };

  const behandlingRettigheter = {
    behandlingFraBeslutter: false,
    behandlingKanSendeMelding: true,
    behandlingTilGodkjenning: false,
    behandlingKanHenlegges: true,
    behandlingKanGjenopptas: false,
    behandlingKanOpnesForEndringer: true,
    behandlingKanSettesPaVent: true,
    vergeBehandlingsmeny: VergeBehandlingmenyValg.OPPRETT,
  };

  render(
    <MemoryRouter>
      <BehandlingMenuIndex
        fagsak={fagsak as Fagsak}
        alleBehandlinger={behandlinger as BehandlingAppKontekst[]}
        behandlingId={1}
        behandlingVersjon={2}
        oppfriskBehandlinger={vi.fn()}
        behandlingRettigheter={behandlingRettigheter}
        sakRettigheter={sakRettigheter}
      />
    </MemoryRouter>,
  );
};

describe('BehandlingMenuIndex', () => {
  afterEach(() => {
    requestApi.clearAllMockData();
  });

  it('skal vise meny der alle menyhandlinger er synlige', async () => {
    renderMeny(alleBehandlinger);

    const knapp = await screen.findByRole('button', { name: 'Behandlingsmeny' });
    expect(await knapp).not.toBeNull();

    expect(screen.queryByText('Fortsett')).toBeNull();
    expect(screen.queryByText('Sett på vent')).not.toBeInTheDocument();
    expect(screen.queryByText('Henlegg')).not.toBeInTheDocument();
    expect(screen.queryByText('Opprett ny behandling')).not.toBeInTheDocument();
    expect(screen.queryByText('Opprett verge/fullmektig')).not.toBeInTheDocument();

    /**
     * Åpne behandlingsmenyen
     */
    await act(async () => {
      await userEvent.click(knapp);
    });

    const behandlingsvalg = within(screen.getByRole('group', { name: 'Valg for behandling' }));
    expect(screen.queryByText('Fortsett')).toBeNull();
    expect(behandlingsvalg.getByRole('menuitem', { name: 'Sett på vent' })).toBeInTheDocument();
    expect(behandlingsvalg.getByRole('menuitem', { name: 'Henlegg' })).toBeInTheDocument();
    expect(behandlingsvalg.getByRole('menuitem', { name: 'Opprett verge/fullmektig' })).toBeInTheDocument();
    expect(behandlingsvalg.getByRole('menuitem', { name: 'Marker' })).toBeInTheDocument();
    expect(behandlingsvalg.queryByRole('menuitem', { name: 'Opprett ny behandling' })).not.toBeInTheDocument();
    expect(screen.getByRole('menuitem', { name: 'Opprett ny behandling' })).toBeInTheDocument();
  });

  it('skal ikke vise marker behandling for tilbakekrevingsbehandling', async () => {
    renderMeny([
      { ...alleBehandlinger[0], type: { kode: behandlingType.TILBAKEKREVING, kodeverk: 'BEHANDLING_TYPE' } },
    ]);

    await userEvent.click(await screen.findByRole('button', { name: 'Behandlingsmeny' }));

    expect(screen.getByRole('menuitem', { name: 'Sett på vent' })).toBeInTheDocument();
    expect(screen.queryByRole('menuitem', { name: 'Marker' })).not.toBeInTheDocument();
  });
});
