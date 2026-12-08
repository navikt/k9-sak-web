import { AksjonspunktDefinisjon } from '@k9-sak-web/backend/combined/kodeverk/behandling/aksjonspunkt/AksjonspunktDefinisjon.js';
import type { K9SakProsessApi } from '@k9-sak-web/gui/behandling/prosess/api/K9SakProsessApi.js';
import {
  aksjonspunkterQueryOptions,
  behandlingQueryOptions,
  fagsakQueryOptions,
  simuleringResultatQueryOptions,
  tilbakekrevingvalgQueryOptions,
} from '@k9-sak-web/gui/behandling/prosess/api/k9SakQueryOptions.js';
import { ProsessPanelContext } from '@k9-sak-web/gui/behandling/prosess/ProsessPanelContext.js';
import { ProsessStegIkkeBehandlet } from '@k9-sak-web/gui/behandling/prosess/ProsessStegIkkeBehandlet.js';
import { AvregningProsessIndex } from '@k9-sak-web/gui/prosess/avregning/AvregningProsessIndex.js';
import { prosessStegCodes } from '@k9-sak-web/konstanter';
import type { Behandling, Fagsak } from '@k9-sak-web/types';
import { useSuspenseQueries } from '@tanstack/react-query';
import { useContext } from 'react';

const RELEVANTE_AKSJONSPUNKTER = [
  AksjonspunktDefinisjon.VURDER_FEILUTBETALING,
  AksjonspunktDefinisjon.SJEKK_HØY_ETTERBETALING,
];

const PANEL_ID = prosessStegCodes.AVREGNING;

interface Props {
  behandling: Behandling;
  fagsak: Fagsak;
  isReadOnly: boolean;
  api: K9SakProsessApi;
}

export function SimuleringProsessStegInitPanel(props: Props) {
  const prosessPanelContext = useContext(ProsessPanelContext);
  const erTilBehandlingEllerBehandlet = prosessPanelContext?.erTilBehandlingEllerBehandlet(PANEL_ID);
  const [
    { data: aksjonspunkter = [] },
    { data: fagsakV2 },
    { data: behandlingV2 },
    { data: tilbakekrevingvalgV2 },
    { data: simuleringResultatV2 },
  ] = useSuspenseQueries({
    queries: [
      aksjonspunkterQueryOptions(props.api, props.behandling),
      fagsakQueryOptions(props.api, props.fagsak.saksnummer, props.behandling),
      behandlingQueryOptions(props.api, props.behandling),
      tilbakekrevingvalgQueryOptions(props.api, props.behandling, erTilBehandlingEllerBehandlet),
      simuleringResultatQueryOptions(props.api, props.behandling, erTilBehandlingEllerBehandlet),
    ],
  });

  const erValgt = prosessPanelContext?.erValgt(PANEL_ID);

  if (!erValgt) {
    return null;
  }

  if (!erTilBehandlingEllerBehandlet) {
    return <ProsessStegIkkeBehandlet />;
  }

  const relevanteAksjonspunkterV2 = aksjonspunkter.filter(ap =>
    RELEVANTE_AKSJONSPUNKTER.some(relevantAksjonspunkt => relevantAksjonspunkt === ap.definisjon),
  );

  return (
    <AvregningProsessIndex
      fagsak={fagsakV2}
      behandling={behandlingV2}
      aksjonspunkter={relevanteAksjonspunkterV2}
      simuleringResultat={simuleringResultatV2}
      tilbakekrevingvalg={tilbakekrevingvalgV2}
      isReadOnly={props.isReadOnly}
    />
  );
}
