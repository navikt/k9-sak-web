import { behandlingType as BehandlingTypeK9Klage } from '@k9-sak-web/backend/k9klage/kodeverk/behandling/BehandlingType.js';
import { BehandlingÅrsakType as BehandlingÅrsakDtoBehandlingArsakType } from '@k9-sak-web/backend/k9sak/kodeverk/behandling/BehandlingÅrsakType.js';
import { behandlingType as BehandlingTypeK9Sak } from '@k9-sak-web/backend/k9sak/kodeverk/behandling/BehandlingType.js';
import { fagsakYtelsesType } from '@k9-sak-web/backend/k9sak/kodeverk/FagsakYtelsesType.js';
import { behandlingÅrsakType as tilbakekrevingBehandlingÅrsakType } from '@k9-sak-web/backend/k9tilbake/kodeverk/behandling/BehandlingÅrsakType.js';
import type { KodeverkObject } from '@k9-sak-web/lib/kodeverk/types.js';
import {
  getBehandlingAarsaker,
  getBehandlingTyper,
  getEnabledBehandlingstyper,
  type BehandlingOppretting,
} from './NyBehandlingModal.js';

describe('<NyBehandlingModal>', () => {
  it('skal finne filtrerte behandlingsårsaker når det er valgt behandlingstype TILBAKEKREVING_REVURDERING', () => {
    const behandlingArsakerK9Tilbake = [
      {
        kode: tilbakekrevingBehandlingÅrsakType.RE_KLAGE_KA,
        navn: 'RE_KLAGE_KA',
        kodeverk: '',
      },
      {
        kode: tilbakekrevingBehandlingÅrsakType.RE_KLAGE_NFP,
        navn: 'RE_KLAGE_KA',
        kodeverk: '',
      },
      {
        kode: tilbakekrevingBehandlingÅrsakType.RE_OPPLYSNINGER_OM_VILKÅR,
        navn: 'Nye opplysninger om vilkårsvurdering',
        kodeverk: '',
      },
      {
        kode: tilbakekrevingBehandlingÅrsakType.RE_OPPLYSNINGER_OM_FORELDELSE,
        navn: 'Nye opplysninger om foreldelse',
        kodeverk: '',
      },
      {
        kode: tilbakekrevingBehandlingÅrsakType.RE_FEILUTBETALT_BELØP_HELT_ELLER_DELVIS_BORTFALT,
        navn: 'Feilutbetalt beløp helt eller delvis bortfalt',
        kodeverk: '',
      },
    ];
    const bType = BehandlingTypeK9Klage.REVURDERING_TILBAKEKREVING;

    const behandlingÅrsakerK9Sak = [] as KodeverkObject[];

    const res = getBehandlingAarsaker(
      behandlingÅrsakerK9Sak,
      behandlingArsakerK9Tilbake,
      bType,
      fagsakYtelsesType.PLEIEPENGER_SYKT_BARN,
    );

    expect(res).toEqual(expect.arrayContaining([behandlingArsakerK9Tilbake[3], behandlingArsakerK9Tilbake[2]]));
  });

  it('skal finne filtrerte behandlingsårsaker når det er valgt behandlingstype REVURDERING', () => {
    const behandlingÅrsakerK9Sak = [
      {
        kode: BehandlingÅrsakDtoBehandlingArsakType.RE_ANNET,
        navn: 'annet',
        kodeverk: '',
      },
      {
        kode: BehandlingÅrsakDtoBehandlingArsakType.RE_FEIL_I_LOVANDVENDELSE,
        navn: 'feil i lovandvendelse',
        kodeverk: '',
      },
      {
        kode: BehandlingÅrsakDtoBehandlingArsakType.RE_FEIL_ELLER_ENDRET_FAKTA,
        navn: 'feil eller endret fakta',
        kodeverk: '',
      },
      {
        kode: BehandlingÅrsakDtoBehandlingArsakType.RE_FEIL_REGELVERKSFORSTÅELSE,
        navn: 'feil regelverksforstaelse',
        kodeverk: '',
      },
      {
        kode: BehandlingÅrsakDtoBehandlingArsakType.RE_FEIL_PROSESSUELL,
        navn: 'feil prosessuell',
        kodeverk: '',
      },
    ] as KodeverkObject[];
    const bType = BehandlingTypeK9Klage.REVURDERING;
    const behandlingArsakerK9Tilbake = [] as KodeverkObject[];

    const res = getBehandlingAarsaker(
      behandlingÅrsakerK9Sak,
      behandlingArsakerK9Tilbake,
      bType,
      fagsakYtelsesType.PLEIEPENGER_SYKT_BARN,
    );

    expect(res).toEqual(
      expect.arrayContaining([
        behandlingÅrsakerK9Sak[0],
        behandlingÅrsakerK9Sak[2],
        behandlingÅrsakerK9Sak[1],
        behandlingÅrsakerK9Sak[4],
        behandlingÅrsakerK9Sak[3],
      ]),
    );
  });

  it('skal begrense revurderingsårsaker for aleneomsorg kun når toggelen er på', () => {
    const årsaker = [
      BehandlingÅrsakDtoBehandlingArsakType.RE_OPPLYSNINGER_OM_ALENE_OMSORG,
      BehandlingÅrsakDtoBehandlingArsakType.RE_OPPLYSNINGER_OM_SØKERS_REL,
      BehandlingÅrsakDtoBehandlingArsakType.RE_ANNET,
      BehandlingÅrsakDtoBehandlingArsakType.RE_OPPLYSNINGER_OM_MEDLEMSKAP,
    ].map(kode => ({ kode, navn: kode, kodeverk: 'BEHANDLING_ARSAK_TYPE' }));

    const aleneomsorgÅrsaker = getBehandlingAarsaker(
      årsaker,
      [],
      BehandlingTypeK9Sak.REVURDERING,
      fagsakYtelsesType.OMSORGSPENGER_AO,
      true,
    );
    expect(aleneomsorgÅrsaker.map(årsak => årsak.kode)).toEqual([
      BehandlingÅrsakDtoBehandlingArsakType.RE_OPPLYSNINGER_OM_ALENE_OMSORG,
      BehandlingÅrsakDtoBehandlingArsakType.RE_ANNET,
      BehandlingÅrsakDtoBehandlingArsakType.RE_OPPLYSNINGER_OM_SØKERS_REL,
    ]);
    const årsakerUtenToggle = getBehandlingAarsaker(
      årsaker,
      [],
      BehandlingTypeK9Sak.REVURDERING,
      fagsakYtelsesType.OMSORGSPENGER_AO,
    );
    expect(årsakerUtenToggle.map(årsak => årsak.kode)).toEqual([
      BehandlingÅrsakDtoBehandlingArsakType.RE_ANNET,
      BehandlingÅrsakDtoBehandlingArsakType.RE_OPPLYSNINGER_OM_MEDLEMSKAP,
      BehandlingÅrsakDtoBehandlingArsakType.RE_OPPLYSNINGER_OM_SØKERS_REL,
    ]);
  });

  it('skal finne filtrere behandlingstyper for kun fpsak', () => {
    const kodeverkFpSak = [
      {
        kode: BehandlingTypeK9Klage.TILBAKEKREVING,
        navn: 'tilbakekreving',
        kodeverk: 'BEHANDLING_TYPE',
      },
      {
        kode: BehandlingTypeK9Klage.REVURDERING,
        navn: 'revurdering',
        kodeverk: 'BEHANDLING_TYPE',
      },
      {
        kode: BehandlingTypeK9Sak.FØRSTEGANGSSØKNAD,
        navn: 'forstegangssoknad',
        kodeverk: 'BEHANDLING_TYPE',
      },
    ];

    const res = getBehandlingTyper(kodeverkFpSak);

    expect(res).toEqual(expect.arrayContaining([kodeverkFpSak[2], kodeverkFpSak[1]]));
  });

  it('skal filtrere bort tilbakekreving når denne ikke kan lages', () => {
    const behandlingstyper = [
      {
        kode: BehandlingTypeK9Klage.TILBAKEKREVING,
        navn: '',
        kodeverk: 'BEHANDLING_TYPE',
      },
      {
        kode: BehandlingTypeK9Klage.REVURDERING_TILBAKEKREVING,
        navn: '',
        kodeverk: 'BEHANDLING_TYPE',
      },
      {
        kode: BehandlingTypeK9Sak.FØRSTEGANGSSØKNAD,
        navn: '',
        kodeverk: 'BEHANDLING_TYPE',
      },
      {
        kode: BehandlingTypeK9Klage.REVURDERING,
        navn: '',
        kodeverk: 'BEHANDLING_TYPE',
      },
      {
        kode: BehandlingTypeK9Klage.KLAGE,
        navn: '',
        kodeverk: 'BEHANDLING_TYPE',
      },
    ];

    const behandlingOppretting = [
      {
        behandlingType: BehandlingTypeK9Sak.FØRSTEGANGSSØKNAD,
        kanOppretteBehandling: true,
      },
      {
        behandlingType: BehandlingTypeK9Klage.REVURDERING,
        kanOppretteBehandling: true,
      },
      {
        behandlingType: BehandlingTypeK9Klage.KLAGE,
        kanOppretteBehandling: true,
      },
    ] as BehandlingOppretting[];
    const kanTilbakekrevingOpprettes = {
      kanBehandlingOpprettes: false,
      kanRevurderingOpprettes: true,
    };

    const res = getEnabledBehandlingstyper(behandlingstyper, behandlingOppretting, kanTilbakekrevingOpprettes);

    expect(res).toEqual([behandlingstyper[2], behandlingstyper[3], behandlingstyper[4], behandlingstyper[1]]);
  });

  it('skal filtrere bort tilbakekreving-revurdering når denne ikke kan lages', () => {
    const behandlingstyper = [
      {
        kode: BehandlingTypeK9Klage.TILBAKEKREVING,
        navn: '',
        kodeverk: 'BEHANDLING_TYPE',
      },
      {
        kode: BehandlingTypeK9Klage.REVURDERING_TILBAKEKREVING,
        navn: '',
        kodeverk: 'BEHANDLING_TYPE',
      },
      {
        kode: BehandlingTypeK9Sak.FØRSTEGANGSSØKNAD,
        navn: '',
        kodeverk: 'BEHANDLING_TYPE',
      },
      {
        kode: BehandlingTypeK9Klage.REVURDERING,
        navn: '',
        kodeverk: 'BEHANDLING_TYPE',
      },
      {
        kode: BehandlingTypeK9Klage.KLAGE,
        navn: '',
        kodeverk: 'BEHANDLING_TYPE',
      },
    ];

    const behandlingOppretting = [
      {
        behandlingType: BehandlingTypeK9Sak.FØRSTEGANGSSØKNAD,
        kanOppretteBehandling: true,
      },
      {
        behandlingType: BehandlingTypeK9Klage.REVURDERING,
        kanOppretteBehandling: true,
      },
      {
        behandlingType: BehandlingTypeK9Klage.KLAGE,
        kanOppretteBehandling: true,
      },
    ] as BehandlingOppretting[];
    const kanTilbakekrevingOpprettes = {
      kanBehandlingOpprettes: true,
      kanRevurderingOpprettes: false,
    };

    const res = getEnabledBehandlingstyper(behandlingstyper, behandlingOppretting, kanTilbakekrevingOpprettes);

    expect(res).toEqual([behandlingstyper[2], behandlingstyper[3], behandlingstyper[4], behandlingstyper[0]]);
  });

  it('skal filtrere bort førstegangsbehandling når denne ikke kan lages', () => {
    const behandlingstyper = [
      {
        kode: BehandlingTypeK9Klage.TILBAKEKREVING,
        navn: '',
        kodeverk: 'BEHANDLING_TYPE',
      },
      {
        kode: BehandlingTypeK9Klage.REVURDERING_TILBAKEKREVING,
        navn: '',
        kodeverk: 'BEHANDLING_TYPE',
      },
      {
        kode: BehandlingTypeK9Sak.FØRSTEGANGSSØKNAD,
        navn: '',
        kodeverk: 'BEHANDLING_TYPE',
      },
      {
        kode: BehandlingTypeK9Klage.REVURDERING,
        navn: '',
        kodeverk: 'BEHANDLING_TYPE',
      },
      {
        kode: BehandlingTypeK9Klage.KLAGE,
        navn: '',
        kodeverk: 'BEHANDLING_TYPE',
      },
    ];

    const behandlingOppretting = [
      {
        behandlingType: BehandlingTypeK9Sak.FØRSTEGANGSSØKNAD,
        kanOppretteBehandling: false,
      },
      {
        behandlingType: BehandlingTypeK9Klage.REVURDERING,
        kanOppretteBehandling: true,
      },
      {
        behandlingType: BehandlingTypeK9Klage.KLAGE,
        kanOppretteBehandling: true,
      },
    ] as BehandlingOppretting[];
    const kanTilbakekrevingOpprettes = {
      kanBehandlingOpprettes: true,
      kanRevurderingOpprettes: true,
    };

    const res = getEnabledBehandlingstyper(behandlingstyper, behandlingOppretting, kanTilbakekrevingOpprettes);

    expect(res).toEqual([behandlingstyper[3], behandlingstyper[4], behandlingstyper[0], behandlingstyper[1]]);
  });

  it('skal filtrere bort revurdering når denne ikke kan lages', () => {
    const behandlingstyper = [
      {
        kode: BehandlingTypeK9Klage.TILBAKEKREVING,
        navn: '',
        kodeverk: 'BEHANDLING_TYPE',
      },
      {
        kode: BehandlingTypeK9Klage.REVURDERING_TILBAKEKREVING,
        navn: '',
        kodeverk: 'BEHANDLING_TYPE',
      },
      {
        kode: BehandlingTypeK9Sak.FØRSTEGANGSSØKNAD,
        navn: '',
        kodeverk: 'BEHANDLING_TYPE',
      },
      {
        kode: BehandlingTypeK9Klage.REVURDERING,
        navn: '',
        kodeverk: 'BEHANDLING_TYPE',
      },
    ];

    const behandlingOppretting = [
      {
        behandlingType: BehandlingTypeK9Sak.FØRSTEGANGSSØKNAD,
        kanOppretteBehandling: true,
      },
      {
        behandlingType: BehandlingTypeK9Klage.REVURDERING,
        kanOppretteBehandling: false,
      },
      {
        behandlingType: BehandlingTypeK9Klage.KLAGE,
        kanOppretteBehandling: true,
      },
    ] as BehandlingOppretting[];

    const kanTilbakekrevingOpprettes = {
      kanBehandlingOpprettes: true,
      kanRevurderingOpprettes: true,
    };

    const res = getEnabledBehandlingstyper(behandlingstyper, behandlingOppretting, kanTilbakekrevingOpprettes);

    expect(res).toEqual([behandlingstyper[2], behandlingstyper[0], behandlingstyper[1]]);
  });
});
