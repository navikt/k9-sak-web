import { erTilbakekrevingType } from '@fpsak-frontend/kodeverk/src/behandlingType';
import {
  BehandlingResultatType,
  isBehandlingResultatType,
} from '@k9-sak-web/backend/combined/kodeverk/behandling/BehandlingResultatType.js';
import { BehandlingStatus } from '@k9-sak-web/backend/combined/kodeverk/behandling/BehandlingStatus.js';
import { BehandlingType } from '@k9-sak-web/backend/combined/kodeverk/behandling/BehandlingType.js';
import { BeslutterModalIndex } from '@k9-sak-web/gui/sak/totrinnskontroll/BeslutterModalIndex.js';
import { TotrinnskontrollSakIndex } from '@k9-sak-web/gui/sak/totrinnskontroll/TotrinnskontrollSakIndex.js';
import type { TotrinnskontrollApi } from '@k9-sak-web/gui/sak/totrinnskontroll/api/TotrinnskontrollApi.js';
import type { TotrinnskontrollBehandling } from '@k9-sak-web/gui/sak/totrinnskontroll/types/TotrinnskontrollBehandling.js';
import { LoadingPanel } from '@k9-sak-web/gui/shared/loading-panel/LoadingPanel.js';
import { ensureKodeVerdiString } from '@k9-sak-web/gui/utils/typehelp/ensureKodeverdiString.js';
import { BehandlingAppKontekst, Fagsak } from '@k9-sak-web/types';
import { useQuery } from '@tanstack/react-query';
import { useMemo, useState } from 'react';
import { useNavAnsattForYtelse } from '../../data/useNavAnsattForYtelse.js';

interface OwnProps {
  fagsak: Fagsak;
  alleBehandlinger: BehandlingAppKontekst[];
  behandlingId: number | undefined;
  api: TotrinnskontrollApi;
  urlEtterpå: string;
}

/**
 * TotrinnskontrollIndex
 *
 * Containerklass ansvarlig for att rita opp vilkår og aksjonspunkter med toTrinnskontroll
 */
const TotrinnskontrollIndex = ({ fagsak, alleBehandlinger, behandlingId, api, urlEtterpå }: OwnProps) => {
  const [visBeslutterModal, setVisBeslutterModal] = useState(false);
  const [erAlleAksjonspunktGodkjent, setAlleAksjonspunktTilGodkjent] = useState(false);

  const behandling = alleBehandlinger.find(b => b.id === behandlingId);
  if (behandling == null) {
    throw new Error(`Kunne ikke finne behandling med id ${behandlingId}`);
  }

  // Map legacy BehandlingDto til TotrinnskontrollBehandling type som v2 komponenter forventer.
  // Dette kan fjernast i framtida viss vi får v2 BehandlingDto inn her.
  // useMemo for å unngå re-rendering viss ikkje behandling er endra.
  const totrinnskontrollBehandling: TotrinnskontrollBehandling = useMemo(
    () => ({
      id: behandling.id,
      uuid: behandling.uuid,
      versjon: behandling.versjon,
      type: behandling.type.kode,
      status: behandling.status.kode as BehandlingStatus,
      toTrinnsBehandling: behandling.toTrinnsBehandling,
      behandlingsresultatType:
        behandling.behandlingsresultat != null && isBehandlingResultatType(behandling.behandlingsresultat.type.kode)
          ? behandling.behandlingsresultat.type.kode
          : BehandlingResultatType.IKKE_FASTSATT,
    }),
    [behandling],
  );

  const { brukernavn, kanVeilede, kanBeslutte } = useNavAnsattForYtelse(fagsak.sakstype, {
    erTilbakekreving: erTilbakekrevingType(behandling.type),
  });

  const totrinnsÅrsakerQuery = useQuery({
    queryKey: ['totrinnskontroll', 'årsaker', behandling.uuid, behandling.status.kode, api.backend],
    queryFn: () => api.hentTotrinnskontrollSkjermlenkeContext(behandling.uuid),
    enabled: behandling.status.kode == BehandlingStatus.FATTER_VEDTAK,
    throwOnError: true,
  });

  const totrinnArsakerReadOnlyQuery = useQuery({
    queryKey: ['totrinnskontroll', 'årsaker', 'readonly', behandling.uuid, behandling.status.kode, api.backend],
    queryFn: () => api.hentTotrinnskontrollvurderingSkjermlenkeContext(behandling.uuid),
    enabled: behandling.status.kode == BehandlingStatus.UTREDES,
    throwOnError: true,
  });

  const totrinnsKlageVurderingQuery = useQuery({
    queryKey: ['totrinnskontroll', 'klagevurdering', behandling.uuid, behandling.versjon, api.backend],
    queryFn: () => api.hentTotrinnsKlageVurdering?.(behandling.uuid) ?? Promise.resolve(null),
    // Sjekk på behandling.type under kan fjernast når endepunkt getKlageVurdering i ung-sak er endra til å handtere å bli
    // spurt om vanlege behandlinger og. (Men det vil føre til ein unødvendig request på vanlege behandlinger då)
    enabled: totrinnskontrollBehandling.type == BehandlingType.KLAGE && api.hentTotrinnsKlageVurdering != undefined,
    throwOnError: true,
  });

  const onBekreftet = (alleGodkjent: boolean) => {
    setAlleAksjonspunktTilGodkjent(alleGodkjent);
    setVisBeslutterModal(true);
  };

  if (
    (totrinnsÅrsakerQuery.isEnabled && totrinnsÅrsakerQuery.isPending) ||
    (totrinnArsakerReadOnlyQuery.isEnabled && totrinnArsakerReadOnlyQuery.isPending) ||
    (totrinnsKlageVurderingQuery.isEnabled && totrinnsKlageVurderingQuery.isPending)
  ) {
    return <LoadingPanel />;
  }

  const totrinnskontrollData = totrinnsÅrsakerQuery.data ?? totrinnArsakerReadOnlyQuery.data;
  if (totrinnskontrollData != null) {
    return (
      <>
        <TotrinnskontrollSakIndex
          behandling={totrinnskontrollBehandling}
          totrinnskontrollData={totrinnskontrollData}
          readOnly={brukernavn === behandling.ansvarligSaksbehandler || kanVeilede || !kanBeslutte}
          behandlingKlageVurdering={totrinnsKlageVurderingQuery.data ?? undefined}
          onBekreftet={onBekreftet}
          api={api}
        />
        {visBeslutterModal && (
          <BeslutterModalIndex
            behandling={totrinnskontrollBehandling}
            fagsakYtelseType={ensureKodeVerdiString(fagsak.sakstype)}
            erAlleAksjonspunktGodkjent={erAlleAksjonspunktGodkjent}
            erKlageWithKA={totrinnsKlageVurderingQuery.data?.klageVurderingResultatNK != null}
            urlEtterpå={urlEtterpå}
          />
        )}
      </>
    );
  } else {
    return null;
  }
};

export default TotrinnskontrollIndex;
