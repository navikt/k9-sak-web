import type { ÅrskvantumForbrukteDagerDto } from '@k9-sak-web/backend/k9sak/kontrakt/omsorgspenger/ÅrskvantumForbrukteDagerDto.js';

type Uttaksplan = NonNullable<ÅrskvantumForbrukteDagerDto['sisteUttaksplan']>;
export type AktivitetDto = NonNullable<Uttaksplan['aktiviteter']>[number];
type UttaksperiodeDto = NonNullable<AktivitetDto['uttaksperioder']>[number];
type ArbeidsforholdDto = NonNullable<AktivitetDto['arbeidsforhold']>;
type NøkkeltallDto = NonNullable<UttaksperiodeDto['nøkkeltall']>;

type Nøkkeltall = NøkkeltallDto &
  Required<
    Pick<
      NøkkeltallDto,
      | 'totaltAntallDager'
      | 'antallDagerArbeidsgiverDekker'
      | 'antallDagerFraværRapportertSomNyoppstartet'
      | 'migrertData'
    >
  >;

export type Uttaksperiode = Omit<UttaksperiodeDto, 'vurderteVilkår' | 'nøkkeltall'> &
  Required<Pick<UttaksperiodeDto, 'periode' | 'utfall' | 'hjemler' | 'fraværÅrsak'>> & {
    vurderteVilkår: Required<NonNullable<UttaksperiodeDto['vurderteVilkår']>>;
    nøkkeltall?: Nøkkeltall;
  };

export type Aktivitet = Omit<AktivitetDto, 'arbeidsforhold' | 'uttaksperioder'> & {
  arbeidsforhold: ArbeidsforholdDto & Required<Pick<ArbeidsforholdDto, 'type'>>;
  uttaksperioder: Uttaksperiode[];
};

function validerUttaksperiode(periode: UttaksperiodeDto): asserts periode is Uttaksperiode {
  if (
    periode.periode == null ||
    periode.utfall == null ||
    periode.hjemler == null ||
    periode.fraværÅrsak == null ||
    periode.vurderteVilkår?.vilkår == null
  ) {
    throw new Error(
      'Uttaksperiode mangler påkrevde felt: periode, utfall, hjemler, fraværÅrsak eller vurderteVilkår.vilkår',
    );
  }

  const { nøkkeltall } = periode;
  if (
    nøkkeltall != null &&
    (nøkkeltall.totaltAntallDager == null ||
      nøkkeltall.antallDagerArbeidsgiverDekker == null ||
      nøkkeltall.antallDagerFraværRapportertSomNyoppstartet == null ||
      nøkkeltall.migrertData == null)
  ) {
    throw new Error('Nøkkeltall mangler påkrevde felt for visning av uttaksperioden');
  }
}

export function validerAktiviteter(
  aktiviteter: AktivitetDto[] | undefined,
): asserts aktiviteter is Aktivitet[] | undefined {
  if (aktiviteter === undefined) {
    return;
  }

  for (const aktivitet of aktiviteter) {
    if (aktivitet.arbeidsforhold?.type == null || aktivitet.uttaksperioder == null) {
      throw new Error('Aktivitet mangler arbeidsforhold.type eller uttaksperioder');
    }
    aktivitet.uttaksperioder.forEach(validerUttaksperiode);
  }
}
