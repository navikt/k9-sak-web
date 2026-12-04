import type {
  StoppUtsettelseDto,
  StoppUtsettelseRequest,
} from '@k9-sak-web/backend/k9sak/kontrakt/søknad/StoppUtsettelseDto.js';
import {
  utsattSoknad_getStoppUtsettelse,
  utsattSoknad_settStoppUtsettelse,
} from '@k9-sak-web/backend/k9sak/sdk/StoppUtsettelseSdk.js';
import { backendNavn } from '@k9-sak-web/gui/utils/BackendTilhørighet.js';
import type { StoppUtsettelseBackendApiType } from './StoppUtsettelseBackendApiType.js';

export class K9SakStoppUtsettelseBackendClient implements StoppUtsettelseBackendApiType {
  readonly backend = backendNavn.k9sak;

  async hentStoppUtsettelse(behandlingUuid: string): Promise<StoppUtsettelseDto> {
    return (await utsattSoknad_getStoppUtsettelse({ query: { behandlingUuid } })).data;
  }

  async settStoppUtsettelse(request: StoppUtsettelseRequest): Promise<void> {
    await utsattSoknad_settStoppUtsettelse({ body: request });
  }
}
