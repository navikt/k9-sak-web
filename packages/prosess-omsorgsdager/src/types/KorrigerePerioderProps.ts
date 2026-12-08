import { FormState } from './FormState';

export interface KorrigerePerioderProps {
  behandlingsID: string;
  visSammendrag: boolean;
  readOnly?: boolean;
  aksjonspunktLost: boolean;
  informasjonTilLesemodus?: KorrigerePerioderLesemodus;
  losAksjonspunkt: (fravaerGrunnetSmittevernhensynEllerStengt, begrunnelse, antallDagerDelvisInnvilget) => void;
  konfliktMedArbeidsgiver: boolean;
  formState: FormState;
}

export interface KorrigerePerioderLesemodus {
  begrunnelse: string;
  vilkarOppfylt: boolean;
  antallDagerDelvisInnvilget: number;
}
