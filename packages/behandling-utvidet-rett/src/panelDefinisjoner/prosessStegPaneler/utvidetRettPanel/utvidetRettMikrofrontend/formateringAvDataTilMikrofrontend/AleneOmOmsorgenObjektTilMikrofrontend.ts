import type { Aksjonspunkt, Behandling, Vilkar, Vilkarperiode } from '@k9-sak-web/types';
import { FormState } from '@fpsak-frontend/form/index';
import vilkarUtfallType from '@fpsak-frontend/kodeverk/src/vilkarUtfallType';
import { KomponenterEnum } from '@k9-sak-web/prosess-omsorgsdager';
import BehandlingType from '@fpsak-frontend/kodeverk/src/behandlingType';
import aksjonspunktCodes from '@fpsak-frontend/kodeverk/src/aksjonspunktCodes';
import { VilkårUtfallMerknad } from '@k9-sak-web/backend/k9sak/kodeverk/vilkår/VilkårUtfallMerknad.js';
import { BehandlingÅrsakType } from '@k9-sak-web/backend/k9sak/kodeverk/behandling/BehandlingÅrsakType.js';
import { generereInfoForVurdertVilkar } from '../../../UtvidetRettOmsorgenForMikrofrontendFelles';
import UtvidetRettSoknad from '../../../../../types/UtvidetRettSoknad';
import {
  AleneOmOmsorgenAksjonspunktObjekt,
  AleneOmOmsorgenLosAksjonspunktK9Format,
  AleneOmOmsorgenProps,
} from '../../../../../types/utvidetRettMikrofrontend/VilkarAleneOmOmsorgenProps';
import AvslagskoderAleneOmOmsorgen from '../../../../../types/utvidetRettMikrofrontend/AvslagskoderAleneOmOmsorgen';

interface OwnProps {
  behandling: Behandling;
  aksjonspunktLost: boolean;
  lesemodus: boolean;
  vilkar: Vilkar;
  aksjonspunkt?: Aksjonspunkt;
  skalVilkarsUtfallVises: boolean;
  submitCallback;
  soknad: UtvidetRettSoknad;
  redigerFraDatoVedRevurdering: boolean;
  readOnly: boolean;
  aksjonspunktÅpent: boolean;
}

const finnRelevantVilkarperiode = (vilkar: Vilkar, visOpphørsskjema: boolean): Vilkarperiode | undefined => {
  const perioder = vilkar?.perioder.filter(p => p.merknad?.kode !== VilkårUtfallMerknad.VM_9016);
  const perioderForBehandlingen = perioder?.filter(p => p.vurderesIBehandlingen);
  const relevantePerioder = perioderForBehandlingen?.length ? perioderForBehandlingen : perioder;
  const uvurdertPeriode = relevantePerioder?.find(p => p.vilkarStatus.kode === vilkarUtfallType.IKKE_VURDERT);
  const sistePeriode = relevantePerioder?.at(-1);
  const oppfyltePerioder = relevantePerioder?.filter(p => p.vilkarStatus.kode === vilkarUtfallType.OPPFYLT);
  const oppfyltPeriode = visOpphørsskjema && oppfyltePerioder?.length === 1 ? oppfyltePerioder[0] : undefined;

  return uvurdertPeriode ?? oppfyltPeriode ?? sistePeriode;
};

const formatereLesemodusObjekt = (
  periode: Vilkarperiode,
  aksjonspunkt: Aksjonspunkt,
): AleneOmOmsorgenAksjonspunktObjekt => {
  if (periode.vilkarStatus.kode !== vilkarUtfallType.IKKE_VURDERT) {
    return {
      begrunnelse: aksjonspunkt.begrunnelse ?? '',
      vilkarOppfylt: periode.vilkarStatus.kode === vilkarUtfallType.OPPFYLT,
      avslagsårsakKode: periode.avslagKode ?? '',
      fraDato: periode.periode.fom,
      tilDato: periode.periode.tom,
    };
  }
  return {
    begrunnelse: '',
    avslagsårsakKode: '',
    vilkarOppfylt: false,
    fraDato: '',
    tilDato: '',
  };
};

const formatereLosAksjonspunktObjekt = (
  aksjonspunktKode: string,
  begrunnelse: string,
  erVilkarOk: boolean,
  avslagsårsakKode: string,
  fraDato: string,
  tilDato: string,
) => {
  const losAksjonspunktObjekt: AleneOmOmsorgenLosAksjonspunktK9Format = {
    kode: aksjonspunktKode,
    begrunnelse,
    erVilkarOk,
    avslagsårsak: erVilkarOk ? null : avslagsårsakKode,
    periode: {
      fom: fraDato,
    },
  };

  if (erVilkarOk) {
    losAksjonspunktObjekt.periode.tom = tilDato;
  }

  return losAksjonspunktObjekt;
};

const AleneOmOmsorgenObjektTilMikrofrontend = ({
  behandling,
  aksjonspunktLost,
  lesemodus,
  vilkar,
  aksjonspunkt,
  skalVilkarsUtfallVises,
  submitCallback,
  soknad,
  redigerFraDatoVedRevurdering,
  readOnly,
  aksjonspunktÅpent,
}: OwnProps): {
  visKomponent: KomponenterEnum.ALENE_OM_OMSORGEN;
  props: AleneOmOmsorgenProps;
} => {
  const erBehandlingRevurdering: boolean = behandling.type.kode === BehandlingType.REVURDERING;
  const behandlingÅrsakTyper = behandling.behandlingÅrsaker?.map(årsak => årsak.behandlingArsakType.kode);
  const angittBarn = soknad.angittePersoner.filter(person => person.rolle === 'BARN');
  const barnetsFodselsdato = new Date(angittBarn[0].fødselsdato);
  const åretBarnetFyller18 = `${barnetsFodselsdato.getFullYear() + 18}-12-31`;
  const visOpphørsskjema =
    redigerFraDatoVedRevurdering &&
    erBehandlingRevurdering &&
    !!behandlingÅrsakTyper?.includes(BehandlingÅrsakType.RE_OPPLYSNINGER_OM_ALENE_OMSORG);
  const periode = finnRelevantVilkarperiode(vilkar, visOpphørsskjema);

  const vilkaretVurderesManuelltMedAksjonspunkt =
    aksjonspunkt && vilkar && aksjonspunkt.definisjon.kode === aksjonspunktCodes.UTVIDET_RETT;
  // Vilkåret kan kun bli automatisk innvilget. Dersom det blir automatiskt avslått resulterer det i manuell vurdering via aksjonspunkt.
  const vilkaretErAutomatiskInnvilget = !aksjonspunkt && periode?.vilkarStatus.kode === vilkarUtfallType.OPPFYLT;

  if (vilkaretVurderesManuelltMedAksjonspunkt) {
    if (!periode) {
      throw new Error('Forventet en periode for vilkåret om alene om omsorgen');
    }

    return {
      visKomponent: KomponenterEnum.ALENE_OM_OMSORGEN,
      props: {
        behandlingsID: behandling.id.toString(),
        lesemodus,
        readOnly,
        aksjonspunktÅpent,
        aksjonspunktLost,
        fraDatoFraVilkar: periode.periode.fom,
        tilDatoFraVilkar: periode.periode.tom,
        fraDatoFraSoknad: soknad.søknadsperiode?.fom,
        vedtakFattetVilkarOppfylt: skalVilkarsUtfallVises,
        erBehandlingstypeRevurdering: erBehandlingRevurdering,
        behandlingÅrsakTyper,
        redigerFraDatoVedRevurdering,
        informasjonOmVilkar: generereInfoForVurdertVilkar(
          skalVilkarsUtfallVises,
          vilkar,
          aksjonspunkt.begrunnelse ?? '',
          'Utvidet Rett',
          periode,
        ),
        informasjonTilLesemodus: formatereLesemodusObjekt(periode, aksjonspunkt),
        losAksjonspunkt: ({ begrunnelse, vilkarOppfylt, avslagsårsakKode, fraDato, tilDato }) => {
          return submitCallback([
            formatereLosAksjonspunktObjekt(
              aksjonspunkt.definisjon.kode,
              begrunnelse,
              vilkarOppfylt,
              avslagsårsakKode ?? AvslagskoderAleneOmOmsorgen.IKKE_GRUNNLAG_ALENE_OMSORG,
              fraDato,
              erBehandlingRevurdering && !!tilDato ? tilDato : åretBarnetFyller18,
            ),
          ]);
        },
        formState: FormState,
      } as AleneOmOmsorgenProps,
    };
  }

  if (vilkaretErAutomatiskInnvilget) {
    return {
      visKomponent: KomponenterEnum.ALENE_OM_OMSORGEN,
      props: {
        behandlingsID: behandling.id.toString(),
        aksjonspunktLost: false,
        fraDatoFraVilkar: periode.periode.fom,
        tilDatoFraVilkar: periode.periode.tom,
        fraDatoFraSoknad: soknad.søknadsperiode?.fom,
        vedtakFattetVilkarOppfylt: true,
        erBehandlingstypeRevurdering: erBehandlingRevurdering,
        behandlingÅrsakTyper,
        redigerFraDatoVedRevurdering,
        informasjonOmVilkar: generereInfoForVurdertVilkar(true, vilkar, '', 'Utvidet Rett', periode),
        formState: FormState,
      } as AleneOmOmsorgenProps,
    };
  }

  return null;
};
export default AleneOmOmsorgenObjektTilMikrofrontend;
