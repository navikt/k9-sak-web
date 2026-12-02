import aksjonspunktCodes from '@fpsak-frontend/kodeverk/src/aksjonspunktCodes';
import VedtakProsessIndex from '@fpsak-frontend/prosess-vedtak';
import findStatusForVedtak from '@fpsak-frontend/utils/src/findStatusForVedtak';
import { ProsessStegDef, ProsessStegPanelDef } from '@k9-sak-web/behandling-felles';
import { prosessStegCodes } from '@k9-sak-web/konstanter';
import { konverterKodeverkTilKode } from '@k9-sak-web/lib/kodeverk/konverterKodeverkTilKode.js';
import { VilkårUtfallMerknad } from '@k9-sak-web/backend/k9sak/kodeverk/vilkår/VilkårUtfallMerknad.js';
import { Fagsak } from '@k9-sak-web/types';
import { UtvidetRettBehandlingApiKeys } from '../../data/utvidetRettBehandlingApi';

class PanelDef extends ProsessStegPanelDef {
  getKomponent = props => {
    const deepCopyProps = JSON.parse(JSON.stringify(props));
    konverterKodeverkTilKode(deepCopyProps, false);
    return <VedtakProsessIndex {...props} {...deepCopyProps} />;
  };

  getAksjonspunktKoder = () => [
    aksjonspunktCodes.FORESLA_VEDTAK,
    aksjonspunktCodes.FATTER_VEDTAK,
    aksjonspunktCodes.SJEKK_TILBAKEKREVING,
  ];

  getEndepunkter = () => [
    UtvidetRettBehandlingApiKeys.TILBAKEKREVINGVALG,
    UtvidetRettBehandlingApiKeys.SEND_VARSEL_OM_REVURDERING,
    UtvidetRettBehandlingApiKeys.MEDLEMSKAP,
    UtvidetRettBehandlingApiKeys.TILGJENGELIGE_VEDTAKSBREV,
    UtvidetRettBehandlingApiKeys.INFORMASJONSBEHOV_VEDTAKSBREV,
    UtvidetRettBehandlingApiKeys.DOKUMENTDATA_HENTE,
  ];

  getOverstyrVisningAvKomponent = () => true;

  getOverstyrtStatus = ({ vilkar, aksjonspunkter, behandling, aksjonspunkterForSteg }) =>
    findStatusForVedtak(
      vilkar.map(v => ({
        ...v,
        perioder: v.perioder.filter(periode => periode.merknad?.kode !== VilkårUtfallMerknad.VM_9016),
      })),
      aksjonspunkter,
      aksjonspunkterForSteg,
      behandling.behandlingsresultat,
    );

  getData = ({
    previewCallback,
    hentFritekstbrevHtmlCallback,
    rettigheter,
    aksjonspunkter,
    vilkar,
    fagsak,
    personopplysninger,
    arbeidsgiverOpplysningerPerId,
    lagreDokumentdata,
  }: {
    previewCallback;
    hentFritekstbrevHtmlCallback;
    rettigheter;
    aksjonspunkter;
    vilkar;
    fagsak: Fagsak;
    personopplysninger;
    arbeidsgiverOpplysningerPerId;
    lagreDokumentdata;
  }) => ({
    previewCallback,
    hentFritekstbrevHtmlCallback,
    aksjonspunkter,
    vilkar,
    personopplysninger,
    ytelseTypeKode: fagsak.sakstype,
    employeeHasAccess: rettigheter.kanOverstyreAccess.isEnabled,
    arbeidsgiverOpplysningerPerId,
    lagreDokumentdata,
  });
}

class VedtakProsessStegPanelDef extends ProsessStegDef {
  getUrlKode = () => prosessStegCodes.VEDTAK;

  getTekstKode = () => 'Behandlingspunkt.Vedtak';

  getPanelDefinisjoner = () => [new PanelDef()];
}

export default VedtakProsessStegPanelDef;
