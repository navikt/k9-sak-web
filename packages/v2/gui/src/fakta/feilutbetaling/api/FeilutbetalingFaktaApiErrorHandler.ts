import { UserFriendlyError } from '../../../app/errorhandling/UserFriendlyError.js';
import type { FeilutbetalingFaktaApi } from './FeilutbetalingFaktaApi.js';
import type {
  FeilutbetalingFaktaViewModel,
  FeilutbetalingÅrsakerPerYtelseViewModel,
} from './FeilutbetalingFaktaViewModel.js';
import { ExtendedApiError } from '@k9-sak-web/backend/shared/errorhandling/ExtendedApiError.js';

/**
 * Pakker inn en FeilutbetalingFaktaApi og gjør 404 ved henting av fakta om feilutbetaling om til en brukervennlig
 * feil. Andre feil kastes videre uendret.
 */
export class FeilutbetalingFaktaApiErrorHandler implements FeilutbetalingFaktaApi {
  readonly #api: FeilutbetalingFaktaApi;
  readonly backend: FeilutbetalingFaktaApi['backend'];

  constructor(api: FeilutbetalingFaktaApi) {
    this.#api = api;
    this.backend = api.backend;
  }

  async hentFeilutbetalingFakta(behandlingUuid: string): Promise<FeilutbetalingFaktaViewModel> {
    try {
      return await this.#api.hentFeilutbetalingFakta(behandlingUuid);
    } catch (e) {
      if (e instanceof ExtendedApiError && e.isNotFound) {
        throw UserFriendlyError.wrap(e)
          .withTitle('Ikke funnet')
          .withInfo(
            'Fakta om feilutbetaling ble ikke funnet. Kan skyldes feil ved henting av kravgrunnlag fra økonomi.',
          )
          .withFixAction({
            info: 'Hvis problemet vedvarer: Meld feil i Porten',
          })
          .build();
      }
      throw e;
    }
  }

  hentFeilutbetalingÅrsaker(): Promise<FeilutbetalingÅrsakerPerYtelseViewModel[]> {
    return this.#api.hentFeilutbetalingÅrsaker();
  }
}
