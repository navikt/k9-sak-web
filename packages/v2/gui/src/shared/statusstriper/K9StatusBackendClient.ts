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
import { reloadIntent, UserFriendlyError } from '../../app/errorhandling/UserFriendlyError.js';

export default class K9StatusBackendClient implements K9StatusBackendApiType {
  readonly backend = 'k9sak';

  async getAndreSakerPåSøker(saksnummer: string): Promise<MatchFagsakerResponse> {
    return (await fagsak_hentSøkersRelaterteSaker({ query: { saksnummer: { saksnummer } } })).data;
  }

  async getUferdigePunsjoppgaver(saksnummer: string): Promise<GetUferdigJournalpostIderPrAktoer1Response> {
    return (await journalposter_getUferdigJournalpostIderPrAktoer1({ query: { saksnummer: { saksnummer } } })).data;
  }

  async getMerknader(behandlingUuid: string): Promise<MerknadResponse> {
    try {
      return (await los_getMerknad({ query: { behandlingUuid } })).data;
    } catch (e) {
      throw UserFriendlyError.wrap(e)
        .withTitle('Henting av merknader på behandling feilet')
        .withInfo(
          'Henting av eventuelle merknader knyttet til behandlingen feilet. Det er derfor uvisst om denne sak feks er merket som hastesak.',
        )
        .withFixInfo('Du kan fortsette å behandle saken så lenge du ikke er avhengig av evt merknader på saken.')
        .withFixInfo(reloadIntent.info)
        .withFixAction(reloadIntent.action)
        .build();
    }
  }

  async getFagsakMerknader(saksnummer: string): Promise<MerknadResponse> {
    try {
      return (await los_getFagsakMerknad({ query: { saksnummer: { saksnummer } } })).data;
    } catch (e) {
      throw UserFriendlyError.wrap(e)
        .withTitle('Henting av merknader på fagsak feilet')
        .withInfo(
          'Henting av eventuelle merknader knyttet til fagsaken feilet. Det er derfor uvisst om denne sak feks er merket som utenlandssak.',
        )
        .withFixInfo('Du kan fortsette å behandle saken så lenge du ikke er avhengig av evt merknader på saken.')
        .withFixInfo(reloadIntent.info)
        .withFixAction(reloadIntent.action)
        .build();
    }
  }

  async getÅpneGosysOppgaver(saksnummer: string): Promise<OppgaveÅrsak[]> {
    return (await oppgave_hentGosysOppgaverForFagsakensBruker({ query: { saksnummer: { saksnummer } } })).data ?? [];
  }
}
