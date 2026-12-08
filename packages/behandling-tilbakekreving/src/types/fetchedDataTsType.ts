import { Aksjonspunkt, FeilutbetalingPerioderWrapper, BeregningsresultatTilbakekreving } from '@k9-sak-web/types';

interface FetchedData {
  aksjonspunkter: Aksjonspunkt[];
  perioderForeldelse: FeilutbetalingPerioderWrapper;
  beregningsresultat: BeregningsresultatTilbakekreving;
}

export default FetchedData;
