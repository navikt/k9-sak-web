import { FormStateType } from '@fpsak-frontend/form/src/types/FormStateType';

export interface SaerligSmittevernhensynProps {
  behandlingsID: string;
  visSammendrag: boolean;
  readOnly: boolean;
  aksjonspunktLost: boolean;
  informasjonTilLesemodus?: {
    begrunnelse: string;
    vilkarOppfylt: boolean;
    antallDagerDelvisInnvilget: number;
  };
  konfliktMedArbeidsgiver: boolean;
  losAksjonspunkt: (fravaerGrunnetSmittevernhensynEllerStengt, begrunnelse, antallDagerDelvisInnvilget) => void;
  formState: FormStateType;
}
