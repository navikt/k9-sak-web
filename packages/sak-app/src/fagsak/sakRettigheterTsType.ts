import { Kodeverk, Periode } from '@k9-sak-web/types';
import type { Kodeverk as GenericKodeverk } from '@k9-sak-web/backend/shared/Kodeverk.js';
import type { BehandlingÅrsakType } from '@k9-sak-web/backend/ungsak/kodeverk/behandling/BehandlingÅrsakType.js';

export type ÅrsakOgPerioder = Readonly<{
  årsak: GenericKodeverk<BehandlingÅrsakType, string>;
  perioder: Periode[];
}>;

export type DelvisRevurderingÅrsak = Readonly<{
  årsak: Kodeverk;
  vilkårType: Kodeverk;
  periodeType?: 'STP' | 'PERIODE';
  valgbarePerioder?: Periode[];
}>;

type BehandlingOppretting = Readonly<{
  behandlingType: Kodeverk;
  kanOppretteBehandling: boolean;
  gyldigePerioderPerÅrsak?: ÅrsakOgPerioder[];
}>;

type SakRettigheter = Readonly<{
  sakSkalTilInfotrygd: boolean;
  behandlingTypeKanOpprettes: BehandlingOppretting[];
  delvisRevurderingsårsaker?: DelvisRevurderingÅrsak[];
}>;

export default SakRettigheter;
