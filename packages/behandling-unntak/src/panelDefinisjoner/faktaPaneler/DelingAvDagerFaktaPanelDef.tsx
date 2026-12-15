import { FaktaPanelDef } from '@k9-sak-web/behandling-felles';
import { faktaPanelCodes } from '@k9-sak-web/konstanter';
import DelingAvDagerFaktaIndex from '@k9-sak-web/gui/fakta/deling-av-dager/DelingAvDagerFaktaIndex.js';

class DelingAvDagerFaktaPanelDef extends FaktaPanelDef {
  getUrlKode = () => faktaPanelCodes.DELING_AV_DAGER;

  getTekstKode = () => 'FaktaRammevedtak.Title';

  getKomponent = props => <DelingAvDagerFaktaIndex behandlingUuid={props.behandling.uuid} />;

  getOverstyrVisningAvKomponent = ({ forbrukteDager }) => !!forbrukteDager;
}

export default DelingAvDagerFaktaPanelDef;
