import { FormStateType } from '@fpsak-frontend/form/src/types/FormStateType';
import aksjonspunktCodes from '@fpsak-frontend/kodeverk/src/aksjonspunktCodes';
import aksjonspunktStatus from '@fpsak-frontend/kodeverk/src/aksjonspunktStatus';
import behandlingStatus from '@fpsak-frontend/kodeverk/src/behandlingStatus';
import { KomponenterEnum } from '@k9-sak-web/prosess-omsorgsdager';
import { Aksjonspunkt, Behandling, UtfallEnum } from '@k9-sak-web/types';
import { isAfter, parse } from 'date-fns';
import type { Aktivitet, Uttaksperiode } from '../../dto/Aktivitet';
import PeriodeBekreftetStatus from '../../dto/PeriodeBekreftetStatus';
import Soknadsårsak from '../../dto/Soknadsårsak';
import { antallDager } from '../AktivitetTabell';
import { SaerligSmittevernhensynProps } from './types/SaerligSmittevernhensynProps';

interface LosAksjonspunktSaerligSmittevern {
  kode: string;
  innvilgePeriodene: boolean;
  begrunnelse: string;
  antallDager?: number;
  fortsettBehandling: boolean;
}

const formatereLosAksjonspunktObjekt = (
  aksjonspunktKode: string,
  fravaerGrunnetSmittevernhensynEllerStengt: boolean,
  begrunnelse: string,
  antallDagerDelvisInnvilget: number,
) => {
  const losAksjonspunktObjekt = {
    kode: aksjonspunktKode,
    innvilgePeriodene: fravaerGrunnetSmittevernhensynEllerStengt,
    begrunnelse,
    fortsettBehandling: true,
  } as LosAksjonspunktSaerligSmittevern;

  if (antallDagerDelvisInnvilget !== null && fravaerGrunnetSmittevernhensynEllerStengt) {
    losAksjonspunktObjekt.antallDager = antallDagerDelvisInnvilget;
  }

  return losAksjonspunktObjekt;
};

const KartleggePropertyTilSaerligeSmittevernhensynMikrofrontend = (
  submitCallback,
  behandling: Behandling,
  aksjonspunkt: Aksjonspunkt,
  aktiviteter: Aktivitet[],
  FormState: FormStateType,
  isReadOnly = false,
): {
  visKomponent: KomponenterEnum.KORRIGERE_PERIODER;
  props: SaerligSmittevernhensynProps;
} => {
  let objektTilMikrofrontend;

  const harAktivitetPeriodeMedSoknadsarsakKonflikt: boolean[] = aktiviteter.map(aktivitet =>
    aktivitet.uttaksperioder.some(
      periode =>
        typeof periode.søknadÅrsak !== 'undefined' && periode.søknadÅrsak === Soknadsårsak.KONFLIKT_MED_ARBEIDSGIVER,
    ),
  );

  const visKonfliktMedArbeidsgiverAksjonspunkt: boolean = harAktivitetPeriodeMedSoknadsarsakKonflikt.find(
    harAktivitetEnPeriodeMedSoknadsårsakKonflikt => harAktivitetEnPeriodeMedSoknadsårsakKonflikt,
  );

  const harVilkårsPeriodeI2023EllerSenere: boolean = aktiviteter.some(aktivitet =>
    aktivitet.uttaksperioder.some(uttaksperiode =>
      isAfter(parse(uttaksperiode.periode.split('/')[0], 'yyyy-MM-dd', new Date()), new Date(2023, 0, 0)),
    ),
  );

  const perioderFilterFn = (period: Uttaksperiode, vilkarsUtfall: string): boolean => {
    const { vilkår } = period.vurderteVilkår;
    if (harVilkårsPeriodeI2023EllerSenere) {
      return (
        vilkår.NOK_DAGER === vilkarsUtfall &&
        !!period.bekreftet &&
        period.bekreftet === PeriodeBekreftetStatus.MANUELTBEKREFTET
      );
    }
    return (
      vilkår[visKonfliktMedArbeidsgiverAksjonspunkt ? 'NOK_DAGER' : 'SMITTEVERN'] === vilkarsUtfall &&
      !!period.bekreftet &&
      period.bekreftet === PeriodeBekreftetStatus.MANUELTBEKREFTET
    );
  };

  let perioderInnvilget: Uttaksperiode[] = [];
  let perioderAvslått: Uttaksperiode[] = [];

  aktiviteter.forEach(aktivitet => {
    perioderInnvilget = perioderInnvilget.concat(
      aktivitet.uttaksperioder.filter(p => perioderFilterFn(p, UtfallEnum.INNVILGET)),
    );
    perioderAvslått = perioderAvslått.concat(
      aktivitet.uttaksperioder.filter(p => perioderFilterFn(p, UtfallEnum.AVSLÅTT)),
    );
  });

  const eksistererInnvilgetPeriode: boolean = perioderInnvilget.length > 0;
  let dagerDelvisInnvilget = 0;

  if (eksistererInnvilgetPeriode && perioderAvslått.length > 0) {
    perioderInnvilget.forEach(period => {
      const daysToAdd = antallDager(period.periode);
      if (typeof daysToAdd === 'string') {
        dagerDelvisInnvilget += parseInt(daysToAdd, 10);
      } else {
        dagerDelvisInnvilget += daysToAdd;
      }
    });
  }

  const behandlingsID: string = behandling.id.toString();

  const erÅrskvantumDok = aksjonspunkt => aksjonspunkt.definisjon.kode === aksjonspunktCodes.VURDER_ÅRSKVANTUM_DOK;

  if (typeof aksjonspunkt !== 'undefined' && erÅrskvantumDok(aksjonspunkt)) {
    const isAksjonspunktOpen = aksjonspunkt.status.kode === aksjonspunktStatus.OPPRETTET;
    const aksjonspunktLost = aksjonspunkt.status.kode === aksjonspunktStatus.UTFORT;
    const readOnly =
      isReadOnly ||
      behandling.behandlingPåVent ||
      behandling.taskStatus?.readOnly ||
      behandling.status.kode !== behandlingStatus.BEHANDLING_UTREDES ||
      !aksjonspunkt.kanLoses ||
      !aksjonspunkt.erAktivt;

    objektTilMikrofrontend = {
      visKomponent: KomponenterEnum.KORRIGERE_PERIODER,
      props: {
        behandlingsID,
        aksjonspunktLost,
        visSammendrag: !isAksjonspunktOpen || readOnly,
        readOnly,
        informasjonTilLesemodus: {
          begrunnelse: aksjonspunkt.begrunnelse ? aksjonspunkt.begrunnelse : '',
          vilkarOppfylt: eksistererInnvilgetPeriode,
          antallDagerDelvisInnvilget: dagerDelvisInnvilget > 0 ? dagerDelvisInnvilget : null,
        },
        konfliktMedArbeidsgiver: visKonfliktMedArbeidsgiverAksjonspunkt,
        losAksjonspunkt: (fravaerGrunnetSmittevernhensynEllerStengt, begrunnelse, antallDagerDelvisInnvilget) => {
          if (readOnly) {
            throw new Error('Kan ikke sende inn dokumentasjonsvurdering i lesemodus');
          }
          submitCallback([
            formatereLosAksjonspunktObjekt(
              aksjonspunkt.definisjon.kode,
              fravaerGrunnetSmittevernhensynEllerStengt,
              begrunnelse,
              antallDagerDelvisInnvilget,
            ),
          ]);
        },
        formState: FormState,
      } as SaerligSmittevernhensynProps,
    };
  }
  return objektTilMikrofrontend;
};

export default KartleggePropertyTilSaerligeSmittevernhensynMikrofrontend;
