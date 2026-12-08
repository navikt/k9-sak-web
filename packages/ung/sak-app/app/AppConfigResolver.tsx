import { ReactElement, useEffect } from 'react';

import { useGlobalUnhandledErrors } from '@k9-sak-web/gui/app/errorhandling/GlobalUnhandledErrorCatcher.js';
import { LoadingPanel } from '@k9-sak-web/gui/shared/loading-panel/LoadingPanel.js';

import { globalMessages } from '@k9-sak-web/behandling-felles';
import { FeilutbetalingFaktaApiContext } from '@k9-sak-web/gui/fakta/feilutbetaling/api/FeilutbetalingFaktaApiContext.js';
import { UngTilbakeFeilutbetalingFaktaBackendClient } from '@k9-sak-web/gui/fakta/feilutbetaling/api/UngTilbakeFeilutbetalingFaktaBackendClient.js';
import { UngTilbakeVergeBackendClient } from '@k9-sak-web/gui/fakta/verge/api/UngTilbakeVergeBackendClient.js';
import { VergeApiContext } from '@k9-sak-web/gui/fakta/verge/api/VergeApiContext.js';
import { FeilutbetalingFaktaApiErrorHandler } from '@k9-sak-web/gui/fakta/feilutbetaling/api/FeilutbetalingFaktaApiErrorHandler.js';
import { UngKodeverkoppslagContext } from '@k9-sak-web/gui/kodeverk/oppslag/UngKodeverkoppslagContext.js';
import { useUngKodeverkoppslag } from '@k9-sak-web/gui/kodeverk/oppslag/useUngKodeverkoppslag.js';
import { AvregningBackendClientContext } from '@k9-sak-web/gui/prosess/avregning/AvregningBackendClientContext.js';
import { UngAvregningBackendClient } from '@k9-sak-web/gui/prosess/avregning/UngAvregningBackendClient.js';
import { KlageVurderingApiContext } from '@k9-sak-web/gui/prosess/klagevurdering/api/KlageVurderingApiContext.js';
import UngSakKlageVurderingBackendClient from '@k9-sak-web/gui/prosess/klagevurdering/api/UngSakKlageVurderingBackendClient.js';
import UngSakVedtakKlageBackendClient from '@k9-sak-web/gui/prosess/vedtak-klage/api/UngSakVedtakKlageBackendClient.js';
import { VedtakKlageApiContext } from '@k9-sak-web/gui/prosess/vedtak-klage/api/VedtakKlageApiContext.js';
import { DokumenterApiContext } from '@k9-sak-web/gui/sak/dokumenter/api/DokumenterApiContext.js';
import { UngSakDokumenterBackendClient } from '@k9-sak-web/gui/sak/dokumenter/api/UngSakDokumenterBackendClient.js';
import NotatBackendClient from '@k9-sak-web/gui/sak/notat/NotatBackendClient.js';
import { NotatBackendClientContext } from '@k9-sak-web/gui/sak/notat/NotatBackendClientContext.js';
import ApplicationContextPath from '@k9-sak-web/sak-app/src/app/ApplicationContextPath';
import { IntlProvider } from 'react-intl';
import { requestApi } from '../data/ungsakApi';
import useGetEnabledApplikasjonContext from './useGetEnabledApplikasjonContext';
import useHentInitLenker from './useHentInitLenker';
import useHentKodeverk from './useHentKodeverk';

interface OwnProps {
  children: ReactElement<any>;
}

/**
 * Komponent som henter backend-data som skal kunne aksesseres globalt i applikasjonen. Denne dataen blir kun hentet en gang.
 */
const AppConfigResolver = ({ children }: OwnProps) => {
  const { legacyErrorNotifier } = useGlobalUnhandledErrors();
  useEffect(() => {
    requestApi.setErrorNotifier(legacyErrorNotifier);
  }, [legacyErrorNotifier]);

  const [harHentetFerdigInitLenker, harK9sakInitKallFeilet] = useHentInitLenker();

  const harHentetFerdigKodeverk = useHentKodeverk(harHentetFerdigInitLenker);

  const enabledApplicationContexts = useGetEnabledApplikasjonContext();
  const tilbakeAktivert = enabledApplicationContexts.includes(ApplicationContextPath.TILBAKE);
  const ungKodeverkOppslag = useUngKodeverkoppslag(tilbakeAktivert);

  const harFeilet = harK9sakInitKallFeilet;

  const erFerdig = harHentetFerdigInitLenker && harHentetFerdigKodeverk;

  return (
    <IntlProvider locale="nb" messages={globalMessages}>
      <UngKodeverkoppslagContext value={ungKodeverkOppslag}>
        <FeilutbetalingFaktaApiContext
          value={new FeilutbetalingFaktaApiErrorHandler(new UngTilbakeFeilutbetalingFaktaBackendClient())}
        >
          <KlageVurderingApiContext value={new UngSakKlageVurderingBackendClient()}>
            <VedtakKlageApiContext value={new UngSakVedtakKlageBackendClient()}>
              <AvregningBackendClientContext value={new UngAvregningBackendClient()}>
                <NotatBackendClientContext value={new NotatBackendClient('ungSak')}>
                  <DokumenterApiContext value={new UngSakDokumenterBackendClient()}>
                    <VergeApiContext value={new UngTilbakeVergeBackendClient()}>
                      {harFeilet || erFerdig ? children : <LoadingPanel />}
                    </VergeApiContext>
                  </DokumenterApiContext>
                </NotatBackendClientContext>
              </AvregningBackendClientContext>
            </VedtakKlageApiContext>
          </KlageVurderingApiContext>
        </FeilutbetalingFaktaApiContext>
      </UngKodeverkoppslagContext>
    </IntlProvider>
  );
};

export default AppConfigResolver;
