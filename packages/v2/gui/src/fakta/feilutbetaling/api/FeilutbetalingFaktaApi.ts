import { UserFriendlyError } from '../../../app/errorhandling/UserFriendlyError.js';
import type {
  FeilutbetalingFaktaViewModel,
  FeilutbetalingÅrsakerPerYtelseViewModel,
} from './FeilutbetalingFaktaViewModel.js';
import type { BackendTilhørighet } from '@k9-sak-web/gui/utils/BackendTilhørighet.js';

export interface FeilutbetalingFaktaApi extends BackendTilhørighet<'k9tilbake' | 'ungtilbake'> {
  hentFeilutbetalingFakta(behandlingUuid: string): Promise<FeilutbetalingFaktaViewModel>;
  hentFeilutbetalingÅrsaker(): Promise<FeilutbetalingÅrsakerPerYtelseViewModel[]>;
}

/**
 * Gjør 404 ved henting av fakta om feilutbetaling om til en brukervennlig feil. Andre feil kastes videre uendret.
 */
export const medFeilutbetalingFaktaIkkeFunnetHåndtering = async (
  promise: Promise<FeilutbetalingFaktaViewModel>,
): Promise<FeilutbetalingFaktaViewModel> => {
  try {
    return await promise;
  } catch (e) {
    UserFriendlyError.throwIfNotFoundError(e, 'Ikke funnet', 'Fakta om feilutbetaling ble ikke funnet.', {
      info: 'Hvis problemet vedvarer: Meld feil i Porten',
    });
    throw e;
  }
};
