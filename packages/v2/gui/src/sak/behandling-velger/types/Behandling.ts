import type { BehandlingType } from '@k9-sak-web/backend/combined/kodeverk/behandling/BehandlingType.js';
import type { BehandlingDto } from '@k9-sak-web/backend/k9sak/kontrakt/behandling/BehandlingDto.js';
import type { BehandlingDto as UngBehandlingDto } from '@k9-sak-web/backend/ungsak/kontrakt/behandling/BehandlingDto.js';

export type Behandling = {
  ansvarligSaksbehandler: BehandlingDto['ansvarligSaksbehandler'];
  avsluttet: BehandlingDto['avsluttet'];
  behandlingAnsvarlige?: UngBehandlingDto['behandlingAnsvarlige'];
  behandlingsresultat: BehandlingDto['behandlingsresultat'];
  behandlingÅrsaker: BehandlingDto['behandlingÅrsaker'] | UngBehandlingDto['behandlingÅrsaker'];
  førsteÅrsak?: BehandlingDto['førsteÅrsak'];
  id: number;
  links: BehandlingDto['links'];
  opprettet: BehandlingDto['opprettet'];
  status: BehandlingDto['status'];
  type: BehandlingType;
  uuid: BehandlingDto['uuid'];
  sakstype: BehandlingDto['sakstype'];
  visningsnavn?: UngBehandlingDto['visningsnavn'];
};
