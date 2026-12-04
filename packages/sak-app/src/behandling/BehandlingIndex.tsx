import { Location } from 'history';
import React, { Suspense, useCallback, useContext, useEffect, useMemo } from 'react';
import { NavigateFunction, useLocation, useNavigate, useParams } from 'react-router';

import BehandlingStatus from '@fpsak-frontend/kodeverk/src/behandlingStatus';
import BehandlingType from '@fpsak-frontend/kodeverk/src/behandlingType';
import { LoadingPanel } from '@k9-sak-web/gui/shared/loading-panel/LoadingPanel.js';
import { parseQueryString, replaceNorwegianCharacters } from '@fpsak-frontend/utils';
import { fagsakYtelsesType } from '@k9-sak-web/backend/k9sak/kodeverk/FagsakYtelsesType.js';
import {
  ArbeidsgiverOpplysningerWrapper,
  BehandlingAppKontekst,
  Fagsak,
  FagsakPerson,
  KodeverkMedNavn,
  NavAnsatt,
} from '@k9-sak-web/types';

import BehandlingPleiepengerSluttfaseIndex from '@k9-sak-web/behandling-pleiepenger-sluttfase/src/BehandlingPleiepengerSluttfaseIndex';
import { erFagytelseTypeUtvidetRett } from '@k9-sak-web/behandling-utvidet-rett/src/utils/utvidetRettHjelpfunksjoner';
import {
  finnDatoerForKroniskSyktBarn,
  KroniskSyktBarnDatoContext,
} from '@k9-sak-web/prosess-omsorgsdager/src/ui/components/vilkar-kronisk-sykt-barn/KroniskSyktBarnDatoContext';
import FeatureTogglesContext from '@k9-sak-web/gui/featuretoggles/FeatureTogglesContext.js';
import { AvregningFormProvider } from '@k9-sak-web/gui/prosess/avregning/AvregningContext.js';
import ErrorBoundary from '@k9-sak-web/gui/app/errorhandling/boundary/ErrorBoundary.js';
import {
  getFaktaLocation,
  getLocationWithDefaultProsessStegAndFakta,
  getPathToK9Los,
  getProsessStegLocation,
} from '../app/paths';
import getAccessRights from '../app/util/access';
import { K9sakApiKeys, LinkCategory, requestApi, restApiHooks } from '../data/k9sakApi';
import behandlingEventHandler from './BehandlingEventHandler';
import { gyldigBehandlingId, gyldigBehandlingUuid } from '@k9-sak-web/gui/utils/paths.js';

const BehandlingPleiepengerIndex = React.lazy(() => import('@k9-sak-web/behandling-pleiepenger'));
const BehandlingOmsorgspengerIndex = React.lazy(() => import('@k9-sak-web/behandling-omsorgspenger'));
const BehandlingKlageIndex = React.lazy(() => import('@k9-sak-web/behandling-klage'));
const BehandlingTilbakekrevingIndex = React.lazy(() => import('@k9-sak-web/behandling-tilbakekreving'));
const BehandlingAnkeIndex = React.lazy(() => import('@k9-sak-web/behandling-anke'));
const BehandlingFrisinnIndex = React.lazy(() => import('@k9-sak-web/behandling-frisinn'));
const BehandlingUnntakIndex = React.lazy(() => import('@k9-sak-web/behandling-unntak'));
const BehandlingUtvidetRettIndex = React.lazy(() => import('@k9-sak-web/behandling-utvidet-rett'));
const BehandlingOpplaeringspengerIndex = React.lazy(() => import('@k9-sak-web/behandling-opplaeringspenger'));

const erTilbakekreving = (behandlingTypeKode: string): boolean =>
  behandlingTypeKode === BehandlingType.TILBAKEKREVING ||
  behandlingTypeKode === BehandlingType.TILBAKEKREVING_REVURDERING;

const formatName = (bpName = ''): string => replaceNorwegianCharacters(bpName.toLowerCase());

const getOppdaterProsessStegOgFaktaPanelIUrl =
  (location: Location, navigate: NavigateFunction) =>
  (prosessStegId: string, faktaPanelId: string): void => {
    let newLocation;
    if (prosessStegId === 'default') {
      newLocation = getLocationWithDefaultProsessStegAndFakta(location);
    } else if (prosessStegId) {
      newLocation = getProsessStegLocation(location)(formatName(prosessStegId));
    } else {
      newLocation = getProsessStegLocation(location)(null);
    }

    if (faktaPanelId === 'default') {
      newLocation = getFaktaLocation(newLocation)('default');
    } else if (faktaPanelId) {
      newLocation = getFaktaLocation(newLocation)(formatName(faktaPanelId));
    } else {
      newLocation = getFaktaLocation(newLocation)(null);
    }

    void navigate(newLocation);
  };

interface OwnProps {
  setBehandlingIdOgVersjon: (behandlingId: number | undefined, behandlingVersjon: number | undefined) => void;
  fagsak: Fagsak;
  alleBehandlinger: BehandlingAppKontekst[];
  arbeidsgiverOpplysninger?: ArbeidsgiverOpplysningerWrapper;
  setRequestPendingMessage: (message: string) => void;
}

/**
 * BehandlingIndex
 *
 * Er rot for for den delen av hovedvinduet som har innhold for en valgt behandling, og styrer livssyklusen til de mekanismene som er
 * relatert til den valgte behandlingen.
 */
const BehandlingIndex = ({
  setBehandlingIdOgVersjon,
  fagsak,
  alleBehandlinger,
  arbeidsgiverOpplysninger,
  setRequestPendingMessage,
}: OwnProps) => {
  const { behandlingIdOrUuid } = useParams();

  const behandling: BehandlingAppKontekst | undefined = alleBehandlinger.find(
    b => b.id === gyldigBehandlingId(behandlingIdOrUuid) || b.uuid === gyldigBehandlingUuid(behandlingIdOrUuid),
  );

  useEffect(() => {
    if (behandling != null) {
      requestApi.setLinks(behandling.links, LinkCategory.BEHANDLING);
      setBehandlingIdOgVersjon(behandling?.id, behandling?.versjon);
    }
  }, [behandling]);

  const oppdaterBehandlingVersjon = useCallback(
    versjon => setBehandlingIdOgVersjon(behandling?.id, versjon),
    [behandling?.id],
  );

  const kodeverk = restApiHooks.useGlobalStateRestApiData<{ [key: string]: [KodeverkMedNavn] }>(K9sakApiKeys.KODEVERK);
  const klageKodeverk = restApiHooks.useGlobalStateRestApiData<{ [key: string]: [KodeverkMedNavn] }>(
    K9sakApiKeys.KODEVERK_KLAGE,
  );

  const fagsakPerson = restApiHooks.useGlobalStateRestApiData<FagsakPerson>(K9sakApiKeys.SAK_BRUKER);
  const featureToggles = useContext(FeatureTogglesContext);

  const navAnsatt = restApiHooks.useGlobalStateRestApiData<NavAnsatt>(K9sakApiKeys.NAV_ANSATT);
  const rettigheter = useMemo(
    () => getAccessRights(navAnsatt, fagsak.status, behandling?.status, behandling?.type),
    [fagsak.status, behandling?.id, behandling?.status, behandling?.type],
  );

  const location = useLocation();
  const navigate = useNavigate();
  const opneSokeside = useCallback(() => {
    window.location.assign(getPathToK9Los() || '/');
  }, []);
  const oppdaterProsessStegOgFaktaPanelIUrl = useCallback(getOppdaterProsessStegOgFaktaPanelIUrl(location, navigate), [
    location,
    navigate,
  ]);

  const query = parseQueryString(location.search);

  const behandlingTypeKode = behandling?.type ? behandling.type.kode : undefined;

  const defaultProps = {
    behandlingId: behandling?.id,
    oppdaterBehandlingVersjon,
    behandlingEventHandler,
    kodeverk: behandlingTypeKode === BehandlingType.KLAGE ? klageKodeverk : kodeverk,
    fagsak,
    fagsakPerson,
    rettigheter,
    arbeidsgiverOpplysninger,
    featureToggles,
    opneSokeside,
    setRequestPendingMessage,
    valgtProsessSteg: query.punkt,
  };

  const fagsakBehandlingerInfo = useMemo(
    () =>
      alleBehandlinger
        .filter(b => !b.behandlingHenlagt)
        .map(b => ({
          id: b.id,
          uuid: b.uuid,
          type: b.type,
          status: b.status,
          opprettet: b.opprettet,
          avsluttet: b.avsluttet,
        })),
    [alleBehandlinger],
  );

  if (behandling == null) {
    return <LoadingPanel />;
  }

  const renderContent = () => {
    if (behandlingTypeKode === BehandlingType.KLAGE) {
      return (
        <Suspense fallback={<LoadingPanel />}>
          <ErrorBoundary>
            <BehandlingKlageIndex
              oppdaterProsessStegOgFaktaPanelIUrl={oppdaterProsessStegOgFaktaPanelIUrl}
              alleBehandlinger={fagsakBehandlingerInfo}
              key={behandling.id}
              {...defaultProps}
            />
          </ErrorBoundary>
        </Suspense>
      );
    }

    if (behandlingTypeKode === BehandlingType.ANKE) {
      return (
        <Suspense fallback={<LoadingPanel />}>
          <ErrorBoundary>
            <BehandlingAnkeIndex
              oppdaterProsessStegOgFaktaPanelIUrl={oppdaterProsessStegOgFaktaPanelIUrl}
              alleBehandlinger={fagsakBehandlingerInfo}
              key={behandling.id}
              {...defaultProps}
            />
          </ErrorBoundary>
        </Suspense>
      );
    }

    if (behandlingTypeKode === BehandlingType.UNNTAK) {
      return (
        <Suspense fallback={<LoadingPanel />}>
          <ErrorBoundary>
            <BehandlingUnntakIndex
              oppdaterProsessStegOgFaktaPanelIUrl={oppdaterProsessStegOgFaktaPanelIUrl}
              valgtFaktaSteg={query.fakta}
              key={behandling.id}
              {...defaultProps}
            />
          </ErrorBoundary>
        </Suspense>
      );
    }

    if (erTilbakekreving(behandlingTypeKode)) {
      return (
        <Suspense fallback={<LoadingPanel />}>
          <ErrorBoundary>
            <BehandlingTilbakekrevingIndex
              oppdaterProsessStegOgFaktaPanelIUrl={oppdaterProsessStegOgFaktaPanelIUrl}
              harApenRevurdering={fagsakBehandlingerInfo.some(
                b => b.type.kode === BehandlingType.REVURDERING && b.status.kode !== BehandlingStatus.AVSLUTTET,
              )}
              valgtFaktaSteg={query.fakta}
              key={behandling.id}
              {...defaultProps}
            />
          </ErrorBoundary>
        </Suspense>
      );
    }

    if (fagsak.sakstype === fagsakYtelsesType.OMSORGSPENGER) {
      return (
        <Suspense fallback={<LoadingPanel />}>
          <ErrorBoundary>
            <BehandlingOmsorgspengerIndex
              oppdaterProsessStegOgFaktaPanelIUrl={oppdaterProsessStegOgFaktaPanelIUrl}
              valgtFaktaSteg={query.fakta}
              key={behandling.id}
              {...defaultProps}
            />
          </ErrorBoundary>
        </Suspense>
      );
    }

    if (fagsak.sakstype === fagsakYtelsesType.PLEIEPENGER_NÆRSTÅENDE) {
      return (
        <Suspense fallback={<LoadingPanel />}>
          <ErrorBoundary>
            <BehandlingPleiepengerSluttfaseIndex
              oppdaterProsessStegOgFaktaPanelIUrl={oppdaterProsessStegOgFaktaPanelIUrl}
              valgtFaktaSteg={query.fakta}
              key={behandling.id}
              {...defaultProps}
            />
          </ErrorBoundary>
        </Suspense>
      );
    }

    if (erFagytelseTypeUtvidetRett(fagsak.sakstype)) {
      return (
        <Suspense fallback={<LoadingPanel />}>
          <ErrorBoundary>
            <KroniskSyktBarnDatoContext.Provider value={finnDatoerForKroniskSyktBarn(alleBehandlinger, behandling.id)}>
              <BehandlingUtvidetRettIndex
                oppdaterProsessStegOgFaktaPanelIUrl={oppdaterProsessStegOgFaktaPanelIUrl}
                valgtFaktaSteg={query.fakta}
                key={behandling.id}
                {...defaultProps}
              />
            </KroniskSyktBarnDatoContext.Provider>
          </ErrorBoundary>
        </Suspense>
      );
    }

    if (fagsak.sakstype === fagsakYtelsesType.FRISINN) {
      return (
        <Suspense fallback={<LoadingPanel />}>
          <ErrorBoundary>
            <BehandlingFrisinnIndex
              oppdaterProsessStegOgFaktaPanelIUrl={oppdaterProsessStegOgFaktaPanelIUrl}
              valgtFaktaSteg={query.fakta}
              key={behandling.id}
              {...defaultProps}
            />
          </ErrorBoundary>
        </Suspense>
      );
    }

    if (fagsak.sakstype === fagsakYtelsesType.OPPLÆRINGSPENGER) {
      return (
        <Suspense fallback={<LoadingPanel />}>
          <ErrorBoundary>
            <BehandlingOpplaeringspengerIndex
              oppdaterProsessStegOgFaktaPanelIUrl={oppdaterProsessStegOgFaktaPanelIUrl}
              valgtFaktaSteg={query.fakta}
              key={behandling.id}
              {...defaultProps}
            />
          </ErrorBoundary>
        </Suspense>
      );
    }

    return (
      <Suspense fallback={<LoadingPanel />}>
        <ErrorBoundary>
          <BehandlingPleiepengerIndex
            oppdaterProsessStegOgFaktaPanelIUrl={oppdaterProsessStegOgFaktaPanelIUrl}
            valgtFaktaSteg={query.fakta}
            key={behandling.id}
            {...defaultProps}
          />
        </ErrorBoundary>
      </Suspense>
    );
  };

  return (
    <AvregningFormProvider behandlingId={behandling.id}>
      {/* key sørger for at ErrorBoundary nullstilles når saksbehandler bytter behandling */}
      <React.Fragment key={behandling.id}>{renderContent()}</React.Fragment>
    </AvregningFormProvider>
  );
};

export default BehandlingIndex;
