import BehandlingStatus from '@fpsak-frontend/kodeverk/src/behandlingStatus';
import BehandlingType from '@fpsak-frontend/kodeverk/src/behandlingType';
import kodeverkTyper from '@fpsak-frontend/kodeverk/src/kodeverkTyper';
import KlagePart from '@k9-sak-web/behandling-klage/src/types/klagePartTsType';
import FeatureTogglesContext from '@k9-sak-web/gui/featuretoggles/FeatureTogglesContext.js';
import MenyData from '@k9-sak-web/gui/sak/meny/MenyData.js';
import { MenySakIndex as MenySakIndexV2 } from '@k9-sak-web/gui/sak/meny/MenySakIndex.js';
import MenyEndreBehandlendeEnhetIndexV2 from '@k9-sak-web/gui/sak/meny/endre-enhet/MenyEndreBehandlendeEnhetIndex.js';
import MenyHenleggIndexV2 from '@k9-sak-web/gui/sak/meny/henlegg-behandling/MenyHenleggIndex.js';
import MenyMarkerBehandlingV2 from '@k9-sak-web/gui/sak/meny/marker-behandling/MenyMarkerBehandling.js';
import MenyNyBehandlingIndexV2 from '@k9-sak-web/gui/sak/meny/ny-behandling/MenyNyBehandlingIndex.js';
import MenySettPaVentIndexV2 from '@k9-sak-web/gui/sak/meny/sett-paa-vent/MenySettPaVentIndex.js';
import { MenyStoppUtsettelseIndex } from '@k9-sak-web/gui/sak/meny/stopp-utsettelse/MenyStoppUtsettelseIndex.js';
import MenyTaAvVentIndexV2 from '@k9-sak-web/gui/sak/meny/ta-av-vent/MenyTaAvVentIndex.js';
import MenyVergeIndexV2 from '@k9-sak-web/gui/sak/meny/verge/MenyVergeIndex.js';
import { erK9SakBehandlingType, erKlage, erTilbakekreving } from '@k9-sak-web/gui/utils/behandlingUtils.js';
import { goToLos } from '@k9-sak-web/lib/paths/paths.js';
import {
  ArbeidsgiverOpplysningerPerId,
  BehandlingAppKontekst,
  Fagsak,
  FagsakPerson,
  KodeverkMedNavn,
  NavAnsatt,
  Personopplysninger,
} from '@k9-sak-web/types';
import moment from 'moment';
import { useCallback, useContext, useEffect, useMemo, useRef } from 'react';
import { useLocation, useNavigate } from 'react-router';
import ApplicationContextPath from '../app/ApplicationContextPath';
import { getLocationWithDefaultProsessStegAndFakta, getPathToK9Los, pathToBehandling } from '../app/paths';
import useGetEnabledApplikasjonContext from '../app/useGetEnabledApplikasjonContext';
import BehandlingRettigheter, { VergeBehandlingmenyValg } from '../behandling/behandlingRettigheterTsType';
import { K9sakApiKeys, restApiHooks } from '../data/k9sakApi';
import { useVisForhandsvisningAvMelding } from '../data/useVisForhandsvisningAvMelding';
import SakRettigheter from '../fagsak/sakRettigheterTsType';
import BehandlingMenuVeiledervisning from './BehandlingMenuVeiledervisning';
import MenyKodeverk from './MenyKodeverk';
import {
  fjernVerge,
  nyBehandlendeEnhet,
  oppfriskBehandling,
  opprettVerge,
  resumeBehandling,
  setBehandlingOnHold,
  shelveBehandling,
} from './behandlingMenuOperations';

const BEHANDLINGSTYPER_SOM_SKAL_KUNNE_OPPRETTES = [
  BehandlingType.FORSTEGANGSSOKNAD,
  BehandlingType.KLAGE,
  BehandlingType.REVURDERING,
  BehandlingType.ANKE,
  BehandlingType.TILBAKEKREVING,
  BehandlingType.TILBAKEKREVING_REVURDERING,
];

const findNewBehandlingId = (alleBehandlinger: BehandlingAppKontekst[]): number => {
  alleBehandlinger.sort((b1, b2) => moment(b2.opprettet).diff(moment(b1.opprettet)));
  return alleBehandlinger[0].id;
};

const getUuidForSisteLukkedeForsteEllerRevurd = (behandlinger: BehandlingAppKontekst[] = []): string => {
  const behandling = behandlinger.find(
    b =>
      b.gjeldendeVedtak &&
      b.status.kode === BehandlingStatus.AVSLUTTET &&
      (b.type.kode === BehandlingType.FORSTEGANGSSOKNAD || b.type.kode === BehandlingType.REVURDERING),
  );
  return behandling ? behandling.uuid : undefined;
};

const EMPTY_ARRAY = [];

export type BehandlendeEnheter = {
  enhetId: string;
  enhetNavn: string;
}[];

interface OwnProps {
  fagsak: Fagsak;
  alleBehandlinger: BehandlingAppKontekst[];
  behandlingId?: number;
  behandlingVersjon?: number;
  behandlingRettigheter: BehandlingRettigheter;
  sakRettigheter: SakRettigheter;
  oppfriskBehandlinger: () => void;
  behandlendeEnheter: BehandlendeEnheter;
  personopplysninger?: Personopplysninger;
  arbeidsgiverOpplysningerPerId?: ArbeidsgiverOpplysningerPerId;
}

export const BehandlingMenuIndex = ({
  fagsak,
  alleBehandlinger = EMPTY_ARRAY,
  behandlingId,
  behandlingVersjon,
  sakRettigheter,
  behandlingRettigheter,
  oppfriskBehandlinger,
  behandlendeEnheter,
  personopplysninger,
  arbeidsgiverOpplysningerPerId,
}: OwnProps) => {
  const behandling = alleBehandlinger.find(b => b.id === behandlingId);

  const navigate = useNavigate();
  const location = useLocation();

  const ref = useRef<number>(undefined);
  useEffect(() => {
    const asyncEffect = async () => {
      // Når antallet har endret seg er det laget en ny behandling og denne må da velges
      if (ref.current > 0) {
        const pathname = pathToBehandling(fagsak.saksnummer, findNewBehandlingId(alleBehandlinger));
        await navigate(getLocationWithDefaultProsessStegAndFakta({ ...location, pathname }));
      }

      ref.current = alleBehandlinger.length;
    };
    void asyncEffect();
  }, [alleBehandlinger.length]);

  const { startRequest: sjekkTilbakeKanOpprettes, data: kanBehandlingOpprettes = false } =
    restApiHooks.useRestApiRunner<boolean>(K9sakApiKeys.KAN_TILBAKEKREVING_OPPRETTES);
  const { startRequest: sjekkTilbakeRevurdKanOpprettes, data: kanRevurderingOpprettes = false } =
    restApiHooks.useRestApiRunner<boolean>(K9sakApiKeys.KAN_TILBAKEKREVING_REVURDERING_OPPRETTES);

  const navAnsatt = restApiHooks.useGlobalStateRestApiData<NavAnsatt>(K9sakApiKeys.NAV_ANSATT);

  const erTilbakekrevingAktivert = useGetEnabledApplikasjonContext().includes(ApplicationContextPath.TILBAKE);

  const alleK9SakKodeverk = restApiHooks.useGlobalStateRestApiData<{ [key: string]: KodeverkMedNavn[] }>(
    K9sakApiKeys.KODEVERK,
  );
  const alleTilbakeKodeverk = restApiHooks.useGlobalStateRestApiData<{ [key: string]: KodeverkMedNavn[] }>(
    K9sakApiKeys.KODEVERK_TILBAKE,
  );
  const alleKlageKodeverk = restApiHooks.useGlobalStateRestApiData<{ [key: string]: KodeverkMedNavn[] }>(
    K9sakApiKeys.KODEVERK_KLAGE,
  );
  const menyKodeverk = new MenyKodeverk(behandling?.type)
    .medK9SakKodeverk(alleK9SakKodeverk)
    .medTilbakeKodeverk(alleTilbakeKodeverk)
    .medKlageKodeverk(alleKlageKodeverk);

  const gaaTilSokeside = useCallback(() => {
    window.location.assign(getPathToK9Los() || '/');
  }, []);

  const { startRequest: lagNyBehandlingK9Sak } = restApiHooks.useRestApiRunner<boolean>(
    K9sakApiKeys.NEW_BEHANDLING_K9SAK,
  );
  const { startRequest: lagRevurderingFraStegK9Sak } = restApiHooks.useRestApiRunner<boolean>(
    K9sakApiKeys.NEW_BEHANDLING_REVURDERING_FRA_STEG_K9SAK,
  );
  const { startRequest: lagRevurderingFlerePerioderFraStegK9Sak } = restApiHooks.useRestApiRunner<boolean>(
    K9sakApiKeys.NEW_BEHANDLING_REVURDERING_FLERE_PERIODER_FRA_STEG_K9SAK,
  );
  const { startRequest: lagNyBehandlingTilbake } = restApiHooks.useRestApiRunner<boolean>(
    K9sakApiKeys.NEW_BEHANDLING_TILBAKE,
  );
  const { startRequest: lagNyBehandlingKlage } = restApiHooks.useRestApiRunner<boolean>(
    K9sakApiKeys.NEW_BEHANDLING_KLAGE,
  );
  const { startRequest: lagNyBehandlingUnntak } = restApiHooks.useRestApiRunner<boolean>(
    K9sakApiKeys.NEW_BEHANDLING_UNNTAK,
  );
  const { startRequest: hentMottakere } = restApiHooks.useRestApiRunner<KlagePart[] | undefined | null>(
    K9sakApiKeys.PARTER_MED_KLAGERETT,
  );

  const featureToggles = useContext(FeatureTogglesContext);

  if (featureToggles.UNNTAKSBEHANDLING && !BEHANDLINGSTYPER_SOM_SKAL_KUNNE_OPPRETTES.includes(BehandlingType.UNNTAK)) {
    BEHANDLINGSTYPER_SOM_SKAL_KUNNE_OPPRETTES.push(BehandlingType.UNNTAK);
  }

  const fagsakPerson = restApiHooks.useGlobalStateRestApiData<FagsakPerson>(K9sakApiKeys.SAK_BRUKER);

  const lagNyBehandling = useCallback(async (bTypeKode: string, params: any) => {
    let lagNy = lagNyBehandlingK9Sak;
    if (erTilbakekreving(bTypeKode)) {
      lagNy = lagNyBehandlingTilbake;
    }
    const erRevurderingFraStegPayload =
      bTypeKode === BehandlingType.REVURDERING &&
      typeof params.steg === 'string' &&
      (Array.isArray(params.perioder) || (!!params.fom && !!params.tom));

    if (erRevurderingFraStegPayload) {
      lagNy =
        Array.isArray(params.perioder) && params.perioder.length > 0
          ? lagRevurderingFlerePerioderFraStegK9Sak
          : lagRevurderingFraStegK9Sak;
    }
    if (erKlage(bTypeKode)) {
      lagNy = lagNyBehandlingKlage;
    }
    if (bTypeKode === BehandlingType.UNNTAK) {
      lagNy = lagNyBehandlingUnntak;
    }
    await lagNy(params);
    oppfriskBehandlinger();
  }, []);

  const uuidForSistLukkede = useMemo(
    () => getUuidForSisteLukkedeForsteEllerRevurd(alleBehandlinger),
    [alleBehandlinger],
  );
  const previewHenleggBehandling = useVisForhandsvisningAvMelding(behandling, fagsak);

  const erK9SakBehandling = erK9SakBehandlingType(behandling?.type.kode);

  if (navAnsatt.kanVeilede) {
    return erK9SakBehandling ? <BehandlingMenuVeiledervisning behandlingUuid={behandling?.uuid ?? ''} /> : null;
  }

  const erPaVent = behandling ? behandling.behandlingPåVent : false;
  const behandlingTypeKode = behandling ? behandling.type.kode : undefined;

  const vergeMenyvalg = behandlingRettigheter?.vergeBehandlingsmeny;
  const fjernVergeFn =
    vergeMenyvalg === VergeBehandlingmenyValg.FJERN
      ? fjernVerge(location, navigate, fagsak.saksnummer, behandlingId, behandlingVersjon)
      : undefined;
  const opprettVergeFn =
    vergeMenyvalg === VergeBehandlingmenyValg.OPPRETT
      ? opprettVerge(location, navigate, fagsak.saksnummer, behandlingId, behandlingVersjon)
      : undefined;

  return (
    <MenySakIndexV2
      data={[
        new MenyData(behandlingRettigheter?.behandlingKanGjenopptas, 'Fortsett behandlingen').medModal(lukkModal => (
          <MenyTaAvVentIndexV2
            behandlingId={behandlingId}
            behandlingVersjon={behandlingVersjon}
            taBehandlingAvVent={resumeBehandling}
            lukkModal={lukkModal}
          />
        )),
        new MenyData(behandlingRettigheter?.behandlingKanSettesPaVent, 'Sett behandlingen på vent').medModal(
          lukkModal => (
            <MenySettPaVentIndexV2
              behandlingId={behandlingId}
              behandlingVersjon={behandlingVersjon}
              settBehandlingPaVent={setBehandlingOnHold}
              lukkModal={lukkModal}
              erTilbakekreving={erTilbakekreving(behandlingTypeKode)}
              navigerEtterSattPåVent={goToLos}
            />
          ),
        ),
        new MenyData(erK9SakBehandling, 'Marker behandling').medModal(lukkModal => (
          <MenyMarkerBehandlingV2 behandlingUuid={behandling?.uuid ?? ''} lukkModal={lukkModal} />
        )),
        new MenyData(
          featureToggles.UTSETTELSE_AV_SOKNADER && behandlingRettigheter?.behandlingKanEndreUtsettelseAvSoknader,
          'Utsettelse av søknader',
        ).medModal(lukkModal =>
          behandling ? (
            <MenyStoppUtsettelseIndex
              behandlingUuid={behandling.uuid}
              behandlingVersjon={behandlingVersjon ?? behandling.versjon}
              lukkModal={lukkModal}
              onLagret={() => void oppfriskBehandling()}
            />
          ) : null,
        ),
        new MenyData(behandlingRettigheter?.behandlingKanHenlegges, 'Henlegg behandlingen og avslutt').medModal(
          lukkModal => (
            <MenyHenleggIndexV2
              behandlingId={behandlingId}
              behandlingVersjon={behandlingVersjon}
              forhandsvisHenleggBehandling={previewHenleggBehandling}
              henleggBehandling={shelveBehandling}
              ytelseType={fagsak.sakstype}
              behandlingType={behandling?.type.kode}
              behandlingResultatTyper={menyKodeverk
                .getKodeverkForValgtBehandling(kodeverkTyper.BEHANDLING_RESULTAT_TYPE)
                .map(kodeverk => kodeverk.kode)}
              lukkModal={lukkModal}
              gaaTilSokeside={gaaTilSokeside}
              personopplysninger={personopplysninger}
              arbeidsgiverOpplysningerPerId={arbeidsgiverOpplysningerPerId}
              hentMottakere={hentMottakere}
            />
          ),
        ),
        new MenyData(behandlingRettigheter?.behandlingKanBytteEnhet, 'Endre behandlende enhet').medModal(lukkModal => (
          <MenyEndreBehandlendeEnhetIndexV2
            behandlingId={behandlingId}
            behandlingVersjon={behandlingVersjon}
            behandlendeEnhetId={behandling?.behandlendeEnhetId}
            behandlendeEnhetNavn={behandling?.behandlendeEnhetNavn}
            nyBehandlendeEnhet={nyBehandlendeEnhet}
            behandlendeEnheter={behandlendeEnheter}
            lukkModal={lukkModal}
          />
        )),
        new MenyData(!sakRettigheter.sakSkalTilInfotrygd, 'Opprett ny behandling').medModal(lukkModal => (
          <MenyNyBehandlingIndexV2
            saksnummer={fagsak.saksnummer}
            behandlingId={behandlingId}
            behandlingUuid={behandling?.uuid}
            behandlingVersjon={behandlingVersjon}
            behandlingType={behandling?.type.kode}
            uuidForSistLukkede={uuidForSistLukkede}
            behandlingOppretting={sakRettigheter.behandlingTypeKanOpprettes.map(b => ({
              behandlingType: b.behandlingType.kode,
              kanOppretteBehandling: b.kanOppretteBehandling,
            }))}
            delvisRevurderingsårsaker={sakRettigheter.delvisRevurderingsårsaker?.map(d => ({
              årsak: d.årsak.kode,
              vilkårType: d.vilkårType?.kode,
              periodeType: d.periodeType,
              valgbarePerioder: d.valgbarePerioder,
            }))}
            kanTilbakekrevingOpprettes={{
              kanBehandlingOpprettes,
              kanRevurderingOpprettes,
            }}
            erTilbakekrevingAktivert={erTilbakekrevingAktivert}
            behandlingstyper={menyKodeverk.getKodeverkForBehandlingstyper(
              BEHANDLINGSTYPER_SOM_SKAL_KUNNE_OPPRETTES,
              kodeverkTyper.BEHANDLING_TYPE,
            )}
            tilbakekrevingRevurderingArsaker={menyKodeverk.getKodeverkForBehandlingstype(
              BehandlingType.TILBAKEKREVING_REVURDERING,
              kodeverkTyper.BEHANDLING_AARSAK,
            )}
            revurderingArsaker={menyKodeverk.getKodeverkForBehandlingstype(
              BehandlingType.REVURDERING,
              kodeverkTyper.BEHANDLING_AARSAK,
            )}
            ytelseType={fagsak.sakstype}
            lagNyBehandling={lagNyBehandling}
            sjekkOmTilbakekrevingKanOpprettes={sjekkTilbakeKanOpprettes}
            sjekkOmTilbakekrevingRevurderingKanOpprettes={sjekkTilbakeRevurdKanOpprettes}
            lukkModal={lukkModal}
            aktorId={fagsakPerson.aktørId}
            gjeldendeVedtakBehandlendeEnhetId={alleBehandlinger.find(b => b.gjeldendeVedtak)?.behandlendeEnhetId}
          />
        )),
        new MenyData(
          !erPaVent && (!!opprettVergeFn || !!fjernVergeFn),
          opprettVergeFn ? 'Opprett verge/fullmektig' : 'Fjern verge/fullmektig',
        ).medModal(lukkModal => (
          <MenyVergeIndexV2 fjernVerge={fjernVergeFn} opprettVerge={opprettVergeFn} lukkModal={lukkModal} />
        )),
      ]}
    />
  );
};

export default BehandlingMenuIndex;
