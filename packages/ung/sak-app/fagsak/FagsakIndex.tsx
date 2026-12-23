import { DataFetchPendingModal } from '@fpsak-frontend/shared-components';
import {
  ung_kodeverk_behandling_BehandlingResultatType as BehandlingsresultatType,
  GetUngdomsprogramInformasjonResponse,
} from '@k9-sak-web/backend/ungsak/generated/types.js';
import { ignore404Errors } from '@k9-sak-web/gui/app/errorhandling/ignore404Errors.js';
import FeatureTogglesContext from '@k9-sak-web/gui/featuretoggles/FeatureTogglesContext.js';
import { KodeverkProvider } from '@k9-sak-web/gui/kodeverk/index.js';
import VisittkortPanel from '@k9-sak-web/gui/sak/visittkort/VisittkortPanel.js';
import { LoadingPanel } from '@k9-sak-web/gui/shared/loading-panel/LoadingPanel.js';
import { SaksbehandlernavnContext } from '@k9-sak-web/gui/shared/SaksbehandlernavnContext/SaksbehandlernavnContext.js';
import { isAktivitetspenger } from '@k9-sak-web/gui/utils/urlUtils.js';
import { konverterKodeverkTilKode } from '@k9-sak-web/lib/kodeverk/konverterKodeverkTilKode.js';
import { isRequestNotDone } from '@k9-sak-web/rest-api-hooks/src/RestApiState';
import BehandlingRettigheter from '@k9-sak-web/sak-app/src/behandling/behandlingRettigheterTsType';
import { erTilbakekrevingType } from '@fpsak-frontend/kodeverk/src/behandlingType';
import FagsakGrid from '@k9-sak-web/sak-app/src/fagsak/components/FagsakGrid';
import {
  ArbeidsgiverOpplysningerWrapper,
  Fagsak,
  FagsakPerson,
  KodeverkMedNavn,
  Personopplysninger,
} from '@k9-sak-web/types';
import { useQuery } from '@tanstack/react-query';
import { useCallback, useContext, useMemo, useState } from 'react';
import { Navigate, Route, Routes, useLocation } from 'react-router';
import { behandlingerRoutePath, erBehandlingValgt, erUrlUnderBehandling, pathToMissingPage } from '../app/paths';
import useTrackRouteParam from '../app/useTrackRouteParam';
import BehandlingerIndex from '../behandling/BehandlingerIndex';
import useBehandlingEndret from '../behandling/useBehandlingEndret';
import BehandlingSupportIndex from '../behandlingsupport/BehandlingSupportIndex';
import { UngSakApiKeys, restApiHooks } from '../data/ungsakApi';
import { UngSakBackendClient } from '../data/UngSakBackendClient';
import { useNavAnsattForYtelse } from '../data/useNavAnsattForYtelse.js';
import { FagsakProfileIndex } from '../fagsakprofile/FagsakProfileIndex';
import useHentAlleBehandlinger from './useHentAlleBehandlinger';
import useHentFagsakRettigheter from './useHentFagsakRettigheter';

const api = new UngSakBackendClient();

/**
 * FagsakIndex
 *
 * Container komponent. Er rot for fagsakdelen av hovedvinduet, og har ansvar å legge valgt saksnummer fra URL-en i staten.
 */
const FagsakIndex = () => {
  const [behandlingerTeller, setBehandlingTeller] = useState(0);
  const [requestPendingMessage, setRequestPendingMessage] = useState<string>();
  const [behandlingIdOgVersjon, setIdOgVersjon] = useState({ behandlingId: undefined, behandlingVersjon: undefined });
  const setBehandlingIdOgVersjon = useCallback(
    (behandlingId, behandlingVersjon) => setIdOgVersjon({ behandlingId, behandlingVersjon }),
    [],
  );
  const { behandlingId, behandlingVersjon } = behandlingIdOgVersjon;

  const oppfriskBehandlinger = useCallback(() => setBehandlingTeller(behandlingerTeller + 1), [behandlingerTeller]);

  const { selected: selectedSaksnummer } = useTrackRouteParam<string>({
    paramName: 'saksnummer',
  });

  const alleKodeverkUngSak = restApiHooks.useGlobalStateRestApiData<{ [key: string]: KodeverkMedNavn[] }>(
    UngSakApiKeys.KODEVERK,
  );

  const alleKodeverkTilbake = restApiHooks.useGlobalStateRestApiData<{ [key: string]: KodeverkMedNavn[] }>(
    UngSakApiKeys.KODEVERK_TILBAKE,
  );

  const erBehandlingEndretFraUndefined = useBehandlingEndret(behandlingId, behandlingVersjon);

  const { data: fagsakPerson, state: fagsakPersonState } = restApiHooks.useGlobalStateRestApi<FagsakPerson>(
    UngSakApiKeys.SAK_BRUKER,
    { saksnummer: selectedSaksnummer },
    {
      updateTriggers: [selectedSaksnummer],
      suspendRequest: !selectedSaksnummer,
    },
  );

  const { data: fagsak, state: fagsakState } = restApiHooks.useRestApi<Fagsak>(
    UngSakApiKeys.FETCH_FAGSAK,
    { saksnummer: selectedSaksnummer },
    {
      updateTriggers: [selectedSaksnummer, behandlingId, behandlingVersjon],
      suspendRequest: !selectedSaksnummer || erBehandlingEndretFraUndefined,
      keepData: true,
    },
  );

  const [fagsakRettigheter, harFerdighentetfagsakRettigheter] = useHentFagsakRettigheter(
    selectedSaksnummer,
    behandlingId,
    behandlingVersjon,
  );

  const [alleBehandlinger, harFerdighentetAlleBehandlinger] = useHentAlleBehandlinger(
    selectedSaksnummer,
    behandlingId,
    behandlingVersjon,
    behandlingerTeller,
  );

  const location = useLocation();
  const skalIkkeHenteData =
    !selectedSaksnummer || erUrlUnderBehandling(location) || (erBehandlingValgt(location) && !behandlingId);

  const options = {
    updateTriggers: [skalIkkeHenteData, behandlingId, behandlingVersjon],
    suspendRequest: skalIkkeHenteData,
    keepData: true,
  };

  const { data: behandlingPersonopplysninger, state: personopplysningerState } =
    restApiHooks.useRestApi<Personopplysninger>(UngSakApiKeys.BEHANDLING_PERSONOPPLYSNINGER, undefined, options);

  const behandlingPersonopplysningerV2 = useMemo(() => {
    if (!behandlingPersonopplysninger) {
      return undefined;
    }
    const deepCopy = JSON.parse(JSON.stringify(behandlingPersonopplysninger));
    konverterKodeverkTilKode(deepCopy, false);
    return deepCopy;
  }, [behandlingPersonopplysninger]);

  const behandling = alleBehandlinger.find(b => b.id === behandlingId);

  const { data: ungdomsprogramInformasjon } = restApiHooks.useRestApi<GetUngdomsprogramInformasjonResponse>(
    UngSakApiKeys.UNGDOMSPROGRAM_INFORMASJON,
    {},
    {
      updateTriggers: [behandlingId],
      suspendRequest: !behandling,
    },
  );

  const ungdomsytelseDeltakerStatus = useMemo(() => {
    const erUtmeldt = !!ungdomsprogramInformasjon?.opphørsdato;
    const erIProgrammet =
      !erUtmeldt && alleBehandlinger.some(b => b.behandlingsresultat?.type.kode === BehandlingsresultatType.INNVILGET);

    return { deltakerErUtmeldt: erUtmeldt, deltakerErIProgrammet: erIProgrammet };
  }, [alleBehandlinger, ungdomsprogramInformasjon]);

  const { data: arbeidsgiverOpplysninger } = restApiHooks.useRestApi<ArbeidsgiverOpplysningerWrapper>(
    UngSakApiKeys.ARBEIDSGIVERE,
    {},
    {
      updateTriggers: [behandlingId],
      suspendRequest: !behandling || isAktivitetspenger(),
    },
  );

  const { data: behandlingRettigheter } = restApiHooks.useRestApi<BehandlingRettigheter>(
    UngSakApiKeys.BEHANDLING_RETTIGHETER,
    { uuid: behandling?.uuid },
    options,
  );

  const { data: saksbehandlereSomHarGjortEndringerIBehandlingen } = useQuery({
    queryKey: ['saksbehandlere', api.backend, behandling?.uuid, behandling?.versjon],
    throwOnError: ignore404Errors,
    queryFn: () => api.hentSaksbehandlere(behandling?.uuid ?? ''),
    enabled: !!behandling?.uuid && !skalIkkeHenteData,
  });

  const featureToggles = useContext(FeatureTogglesContext);

  const navAnsatt = useNavAnsattForYtelse(fagsak?.sakstype ?? '-', {
    erTilbakekreving: erTilbakekrevingType(behandling?.type),
  });

  if (!fagsak) {
    if (isRequestNotDone(fagsakState)) {
      return <LoadingPanel />;
    }
    return <Navigate to={pathToMissingPage()} />;
  }

  const harIkkeHentetfagsakPersonData = isRequestNotDone(fagsakPersonState);

  if (harIkkeHentetfagsakPersonData || !harFerdighentetfagsakRettigheter) {
    return <LoadingPanel />;
  }

  if (fagsak.saksnummer !== selectedSaksnummer) {
    return <Navigate to={pathToMissingPage()} />;
  }

  return (
    <>
      <KodeverkProvider
        behandlingType={behandling ? behandling?.type?.kode : undefined}
        kodeverk={alleKodeverkUngSak}
        tilbakeKodeverk={alleKodeverkTilbake}
        klageKodeverk={alleKodeverkUngSak}
      >
        <SaksbehandlernavnContext.Provider
          value={saksbehandlereSomHarGjortEndringerIBehandlingen?.saksbehandlere || {}}
        >
          <FagsakGrid
            behandlingContent={
              <Routes>
                <Route
                  path={behandlingerRoutePath}
                  element={
                    <BehandlingerIndex
                      fagsak={fagsak}
                      alleBehandlinger={alleBehandlinger}
                      arbeidsgiverOpplysninger={arbeidsgiverOpplysninger}
                      setBehandlingIdOgVersjon={setBehandlingIdOgVersjon}
                      setRequestPendingMessage={setRequestPendingMessage}
                    />
                  }
                />
              </Routes>
            }
            profileAndNavigationContent={
              <FagsakProfileIndex
                fagsak={fagsak}
                behandlingId={behandlingId}
                behandlingVersjon={behandlingVersjon}
                alleBehandlinger={alleBehandlinger}
                harHentetBehandlinger={harFerdighentetAlleBehandlinger}
                oppfriskBehandlinger={oppfriskBehandlinger}
                fagsakRettigheter={fagsakRettigheter}
                behandlingRettigheter={behandlingRettigheter}
                personopplysninger={behandlingPersonopplysninger}
                arbeidsgiverOpplysningerPerId={arbeidsgiverOpplysninger?.arbeidsgivere ?? {}}
              />
            }
            supportContent={() => {
              if (isRequestNotDone(personopplysningerState)) {
                return <LoadingPanel />;
              }

              return (
                <BehandlingSupportIndex
                  fagsak={fagsak}
                  alleBehandlinger={alleBehandlinger}
                  behandlingId={behandlingId}
                  behandlingVersjon={behandlingVersjon}
                  behandlingRettigheter={behandlingRettigheter}
                  navAnsatt={navAnsatt}
                  featureToggles={featureToggles}
                />
              );
            }}
            visittkortContent={() => {
              if (skalIkkeHenteData) {
                return null;
              }

              return (
                <div style={{ overflow: 'hidden' }}>
                  <VisittkortPanel
                    personopplysninger={behandlingPersonopplysningerV2}
                    // @ts-expect-error: Skal endres til språkkode når det er gjort i ung-sak
                    sprakkode={behandling?.sprakkode.kode}
                    fagsakPerson={fagsakPerson || fagsak.person}
                    erPbSak={fagsak.erPbSak}
                    hideVisittkortDetaljerPopup={true}
                    ungdomsytelseDeltakerStatus={isAktivitetspenger() ? undefined : ungdomsytelseDeltakerStatus}
                    erIkkeDigitalBruker={fagsak.erIkkeDigitalBruker}
                  />
                </div>
              );
            }}
          />
        </SaksbehandlernavnContext.Provider>
      </KodeverkProvider>
      {requestPendingMessage && <DataFetchPendingModal pendingMessage={requestPendingMessage} />}
    </>
  );
};

export default FagsakIndex;
