import { FormState } from './FormState';
import { InformasjonOmVurdertVilkar } from './InformasjonOmVurdertVilkar';

export interface AleneOmOmsorgenProps {
  behandlingsID: string;
  lesemodus?: boolean;
  readOnly?: boolean;
  aksjonspunktLost: boolean;
  aksjonspunktÅpent?: boolean;
  fraDatoFraVilkar: string;
  tilDatoFraVilkar?: string;
  fraDatoFraSoknad?: string;
  informasjonTilLesemodus?: AleneOmOmsorgenAksjonspunktObjekt;
  vedtakFattetVilkarOppfylt: boolean;
  erBehandlingstypeRevurdering: boolean;
  behandlingÅrsakTyper?: readonly string[];
  redigerFraDatoVedRevurdering?: boolean;
  informasjonOmVilkar?: InformasjonOmVurdertVilkar;
  losAksjonspunkt?: (data: AleneOmOmsorgenAksjonspunktObjekt) => void | Promise<void>;
  formState: FormState;
}

export interface AleneOmOmsorgenAksjonspunktObjekt {
  begrunnelse: string;
  vilkarOppfylt: boolean;
  avslagsårsakKode: string;
  fraDato: string;
  tilDato: string;
}
