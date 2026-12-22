import { requireProps, usePrevious } from '@fpsak-frontend/shared-components';
import { LoadingPanel } from '@k9-sak-web/gui/shared/loading-panel/LoadingPanel.js';
import DokumenterSakIndexV2 from '@k9-sak-web/gui/sak/dokumenter/DokumenterSakIndex.js';
import { konverterKodeverkTilKode } from '@k9-sak-web/lib/kodeverk/konverterKodeverkTilKode.js';
import type { FeatureToggles } from '@k9-sak-web/gui/featuretoggles/FeatureToggles.js';
import { RestApiState } from '@k9-sak-web/rest-api-hooks';
import {
  type k9_sak_kontrakt_dokument_DokumentDto as DokumentDto,
  type k9_sak_kontrakt_fagsak_FagsakDto as FagsakDto,
} from '@k9-sak-web/backend/k9sak/generated/types.js';
import type { BehandlingAppKontekst } from '@k9-sak-web/types';
import type { DokumentlisteBehandling } from '@k9-sak-web/gui/sak/dokumenter/components/NyDocumentList.js';
import { useMemo } from 'react';
import useBehandlingEndret from '../../behandling/useBehandlingEndret';
import { K9sakApiKeys, restApiHooks } from '../../data/k9sakApi';

const sorterDokumenter = (dok1: DokumentDto, dok2: DokumentDto): number => {
  if (!dok1.tidspunkt) {
    return +1;
  }

  if (!dok2.tidspunkt) {
    return -1;
  }
  return dok2.tidspunkt.localeCompare(dok1.tidspunkt);
};

interface OwnProps {
  saksnummer: number;
  behandlingId?: number;
  behandlingVersjon?: number;
  fagsak: FagsakDto;
  behandlingUuid?: string;
  alleBehandlinger?: BehandlingAppKontekst[];
  featureToggles?: FeatureToggles;
}

const EMPTY_ARRAY = [];

/**
 * DokumentIndex
 *
 * Container komponent. Har ansvar for å hente sakens dokumenter fra state og rendre det i en liste.
 */
export const DokumentIndex = ({
  behandlingId,
  behandlingVersjon,
  fagsak,
  saksnummer,
  behandlingUuid,
  alleBehandlinger = EMPTY_ARRAY,
}: OwnProps) => {
  const forrigeSaksnummer = usePrevious(saksnummer);
  const erBehandlingEndretFraUndefined = useBehandlingEndret(behandlingId, behandlingVersjon);
  const { data: alleDokumenter = EMPTY_ARRAY, state } = restApiHooks.useRestApi<DokumentDto[]>(
    K9sakApiKeys.ALL_DOCUMENTS,
    { saksnummer },
    {
      updateTriggers: [behandlingId, behandlingVersjon],
      suspendRequest: !!forrigeSaksnummer && erBehandlingEndretFraUndefined,
      keepData: true,
    },
  );

  const sorterteDokumenter = useMemo(() => alleDokumenter.sort(sorterDokumenter), [alleDokumenter]);
  const kodeverkKonvertertFagsak: FagsakDto = useMemo(() => {
    const clonedFagsak = JSON.parse(JSON.stringify(fagsak));
    konverterKodeverkTilKode(clonedFagsak, false);
    return clonedFagsak;
  }, [fagsak]);

  const behandlinger: DokumentlisteBehandling[] = useMemo(
    () =>
      alleBehandlinger.map(b => ({
        id: b.id,
        opprettet: b.opprettet,
        type: b.type.kode,
        visningsnavn: b.visningsnavn,
      })),
    [alleBehandlinger],
  );

  if (state === RestApiState.LOADING) {
    return <LoadingPanel />;
  }

  return (
    <DokumenterSakIndexV2
      documents={sorterteDokumenter}
      behandlingId={behandlingId}
      behandlingVersjon={behandlingVersjon}
      fagsak={kodeverkKonvertertFagsak}
      saksnummer={saksnummer}
      behandlingUuid={behandlingUuid}
      behandlinger={behandlinger}
    />
  );
};

export default requireProps(['saksnummer'], <LoadingPanel />)(DokumentIndex);
