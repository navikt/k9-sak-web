import { Period } from '@fpsak-frontend/utils';
import Beskrivelse from './Beskrivelse';
import Vurderingsperiode from './Vurderingsperiode';
import { Nattevåk } from './TilsynResponse';

class NattevåkType {
  beskrivelser: Beskrivelse[];

  vurderinger: Vurderingsperiode[];

  constructor({ beskrivelser, vurderinger }: Nattevåk) {
    this.beskrivelser = beskrivelser.map(beskrivelse => ({
      ...beskrivelse,
      periode: new Period(beskrivelse.periode.fom, beskrivelse.periode.tom),
    }));

    this.vurderinger = vurderinger
      .map(vurdering => new Vurderingsperiode(vurdering))
      .sort((a, b) => (a.periode.startsBefore(b.periode) ? 1 : -1));
  }

  finnPerioderTilVurdering() {
    return this.vurderinger.filter(vurdering => vurdering.skalVurderes());
  }

  finnPerioderTilVisning() {
    return this.vurderinger.filter(vurdering => vurdering.ikkeRelevant || vurdering.erVurdert());
  }

  harPerioderTilVurdering() {
    return this.vurderinger.some(vurdering => vurdering.skalVurderes());
  }

  harPerioder() {
    return this.vurderinger.length > 0;
  }
}

export default NattevåkType;
