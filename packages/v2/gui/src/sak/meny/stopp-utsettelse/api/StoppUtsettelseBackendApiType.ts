import type {
  StoppUtsettelseDto,
  StoppUtsettelseRequest,
} from '@k9-sak-web/backend/k9sak/kontrakt/søknad/StoppUtsettelseDto.js';
import type { BackendTilhørighet } from '@k9-sak-web/gui/utils/BackendTilhørighet.js';

export interface StoppUtsettelseBackendApiType extends BackendTilhørighet {
  hentStoppUtsettelse(behandlingUuid: string): Promise<StoppUtsettelseDto>;
  settStoppUtsettelse(request: StoppUtsettelseRequest): Promise<void>;
}
