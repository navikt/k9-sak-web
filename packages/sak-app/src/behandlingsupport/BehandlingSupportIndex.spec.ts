import { VergeBehandlingmenyValg } from '../behandling/behandlingRettigheterTsType.js';
import { hentSynligePaneler, hentValgbarePaneler } from './BehandlingSupportIndex.js';

describe('hentSynligePaneler', () => {
  it('skal kunne aksessere alle support-paneler', () => {
    const behandlingRettigheter = {
      behandlingFraBeslutter: true,
      behandlingKanSendeMelding: true,
      behandlingTilGodkjenning: true,
      behandlingKanBytteEnhet: true,
      behandlingKanHenlegges: true,
      behandlingKanGjenopptas: false,
      behandlingKanOpnesForEndringer: true,
      behandlingKanSettesPaVent: true,
      vergeBehandlingsmeny: VergeBehandlingmenyValg.OPPRETT,
    };

    const accessiblePanels = hentSynligePaneler(behandlingRettigheter);

    expect(accessiblePanels).toEqual([
      'TIL_BESLUTTER',
      'FRA_BESLUTTER',
      'HISTORIKK',
      'MELDINGER',
      'DOKUMENTER',
      'NOTATER',
    ]);
  });

  it('skal skjule beslutterfanene når behandlingen verken er til eller fra beslutter', () => {
    const behandlingRettigheter = {
      behandlingFraBeslutter: false,
      behandlingKanSendeMelding: false,
      behandlingTilGodkjenning: false,
      behandlingKanBytteEnhet: true,
      behandlingKanHenlegges: true,
      behandlingKanGjenopptas: false,
      behandlingKanOpnesForEndringer: false,
      behandlingKanSettesPaVent: true,
      vergeBehandlingsmeny: VergeBehandlingmenyValg.OPPRETT,
    };

    const accessiblePanels = hentSynligePaneler(behandlingRettigheter);

    expect(accessiblePanels).toEqual(['HISTORIKK', 'MELDINGER', 'DOKUMENTER', 'NOTATER']);
  });
});

describe('hentValgbarePaneler', () => {
  it('skal vise alle support-panelene som valgbare', () => {
    const accessibleSupportPanels = ['TIL_BESLUTTER', 'FRA_BESLUTTER', 'HISTORIKK', 'MELDINGER', 'DOKUMENTER'];

    const behandlingRettigheter = {
      behandlingFraBeslutter: true,
      behandlingKanSendeMelding: true,
      behandlingTilGodkjenning: false,
      behandlingKanBytteEnhet: true,
      behandlingKanHenlegges: true,
      behandlingKanGjenopptas: false,
      behandlingKanOpnesForEndringer: true,
      behandlingKanSettesPaVent: true,
      vergeBehandlingsmeny: VergeBehandlingmenyValg.OPPRETT,
    };

    const enabledPanels = hentValgbarePaneler(accessibleSupportPanels, behandlingRettigheter);

    expect(enabledPanels).toEqual(['TIL_BESLUTTER', 'FRA_BESLUTTER', 'HISTORIKK', 'MELDINGER', 'DOKUMENTER']);
  });
});
