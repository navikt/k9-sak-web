import { FormStateType } from '@fpsak-frontend/form/src/types/FormStateType';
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
  tomDato: string;
  informasjonTilLesemodus?: AleneOmOmsorgenAksjonspunktObjekt;
  vedtakFattetVilkarOppfylt: boolean;
  erBehandlingstypeRevurdering: boolean;
  behandlingÅrsakTyper?: readonly string[];
  redigerFraDatoVedRevurdering?: boolean;
  informasjonOmVilkar?: InformasjonOmVurdertVilkar;
  losAksjonspunkt?: (data: AleneOmOmsorgenAksjonspunktObjekt) => void | Promise<void>;
  formState: FormStateType;
}

export interface AleneOmOmsorgenAksjonspunktObjekt {
  begrunnelse: string;
  avslagsårsakKode: string;
  vilkarOppfylt: boolean;
  fraDato: string;
  tilDato: string;
}

export interface AleneOmOmsorgenLosAksjonspunktK9Format {
  kode: string;
  begrunnelse: string;
  erVilkarOk: boolean;
  periode: {
    fom: string;
    tom?: string;
  };
  avslagsårsak?: string;
}
