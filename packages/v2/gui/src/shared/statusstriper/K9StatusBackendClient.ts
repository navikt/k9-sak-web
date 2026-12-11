import {
  fagsak_hentSøkersRelaterteSaker,
  journalposter_getUferdigJournalpostIderPrAktoer1,
  los_getFagsakMerknad,
  los_getMerknad,
  oppgave_hentGosysOppgaverForFagsakensBruker,
} from '@k9-sak-web/backend/k9sak/generated/sdk.js';
import type {
  GetUferdigJournalpostIderPrAktoer1Response,
  MatchFagsakerResponse,
} from '@k9-sak-web/backend/k9sak/generated/types.js';
import type { MerknadResponse } from '@k9-sak-web/backend/k9sak/kontrakt/los/MerknadResponse.js';
import type { OppgaveÅrsak } from '@k9-sak-web/backend/k9sak/kontrakt/oppgave/OppgaveÅrsak.js';
import type { K9StatusBackendApiType } from './K9StatusBackendApiType.js';

export default class K9StatusBackendClient implements K9StatusBackendApiType {
  readonly backend = 'k9sak';

  async getAndreSakerPåSøker(saksnummer: string): Promise<MatchFagsakerResponse> {
    return (await fagsak_hentSøkersRelaterteSaker({ query: { saksnummer: { saksnummer } } })).data;
  }

  async getUferdigePunsjoppgaver(saksnummer: string): Promise<GetUferdigJournalpostIderPrAktoer1Response> {
    return (await journalposter_getUferdigJournalpostIderPrAktoer1({ query: { saksnummer: { saksnummer } } })).data;
  }

  async getMerknader(behandlingUuid: string): Promise<MerknadResponse> {
    return (await los_getMerknad({ query: { behandlingUuid } })).data;
  }

  async getFagsakMerknader(saksnummer: string): Promise<MerknadResponse> {
    return (await los_getFagsakMerknad({ query: { saksnummer: { saksnummer } } })).data;
  }

  async getÅpneGosysOppgaver(saksnummer: string): Promise<OppgaveÅrsak[]> {
    return (await oppgave_hentGosysOppgaverForFagsakensBruker({ query: { saksnummer: { saksnummer } } })).data ?? [];
  }
}
