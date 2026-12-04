import { Omsorgsdager } from '@k9-sak-web/prosess-omsorgsdager';
import KartleggePropertyTilUtvidetRettMikrofrontendKomponent from './KartleggePropertyTilUtvidetRettMikrofrontendKomponent';

export const UtvidetRettMikrofrontend = props => {
  const {
    saksInformasjon,
    isReadOnly,
    aksjonspunkter,
    submitCallback,
    isAksjonspunktOpen,
    behandling,
    status,
    vilkar,
    featureToggles,
  } = props;
  const containerData = KartleggePropertyTilUtvidetRettMikrofrontendKomponent(
    saksInformasjon,
    isReadOnly,
    submitCallback,
    behandling,
    { aksjonspunkter, isAksjonspunktOpen },
    { vilkar, status },
    featureToggles?.ALENEOMSORG_REDIGER_FOM_REVURDERING ?? false,
  );
  if (!containerData) {
    return null;
  }
  return <Omsorgsdager containerData={containerData} />;
};
