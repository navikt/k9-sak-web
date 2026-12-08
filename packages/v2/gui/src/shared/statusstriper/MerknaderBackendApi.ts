import type { MerknadResponse } from '@k9-sak-web/backend/k9sak/kontrakt/los/MerknadResponse.js';

export interface MerknaderBackendApi {
  getMerknader(behandlingUuid: string): Promise<MerknadResponse>;
  getFagsakMerknader(saksnummer: string): Promise<MerknadResponse>;
}
