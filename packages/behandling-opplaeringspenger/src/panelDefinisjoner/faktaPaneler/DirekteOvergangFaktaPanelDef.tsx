import aksjonspunktCodes from '@fpsak-frontend/kodeverk/src/aksjonspunktCodes';
import { FaktaPanelDef } from '@k9-sak-web/behandling-felles';
import { DirekteOvergangFaktaIndex } from '@k9-sak-web/gui/fakta/direkte-overgang/DirekteOvergangFaktaIndex.js';
import { faktaPanelCodes } from '@k9-sak-web/konstanter';
import { konverterKodeverkTilKode } from '@k9-sak-web/lib/kodeverk/konverterKodeverkTilKode.js';

class DirekteOvergangFaktaPanelDef extends FaktaPanelDef {
  getUrlKode = () => faktaPanelCodes.INFOTRYGDMIGRERING;

  getTekstKode = () => 'InfotrygdmigreringPanel.Infotrygdmigrering';

  getAksjonspunktKoder = () => [
    aksjonspunktCodes.MANGLER_KOMPLETT_SØKNAD,
    aksjonspunktCodes.MANGLER_KOMPLETT_SØKNAD_ANNEN_PART,
  ];

  getKomponent = props => {
    const aksjonspunkter = JSON.parse(JSON.stringify(props.aksjonspunkter));
    konverterKodeverkTilKode(aksjonspunkter, false);

    return (
      <DirekteOvergangFaktaIndex
        submitCallback={props.submitCallback}
        readOnly={props.readOnly}
        submittable={props.submittable}
        aksjonspunkter={aksjonspunkter}
      />
    );
  };
}

export default DirekteOvergangFaktaPanelDef;
