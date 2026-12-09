import { describe, expect, it } from 'vitest';
import { validerAktiviteter, type AktivitetDto } from './Aktivitet';

const lagAktivitet = () =>
  ({
    arbeidsforhold: { type: 'AT' },
    uttaksperioder: [
      {
        periode: '2024-01-01/2024-01-31',
        utfall: 'INNVILGET',
        fraværÅrsak: 'ORDINÆRT_FRAVÆR',
        hjemler: [],
        vurderteVilkår: { vilkår: {} },
      },
    ],
  }) satisfies AktivitetDto;

describe('validerAktiviteter', () => {
  it('godtar at en uttaksplan mangler aktiviteter', () => {
    expect(() => validerAktiviteter(undefined)).not.toThrow();
    expect(() => validerAktiviteter([])).not.toThrow();
  });

  it('godtar null dager og migrertData false i nøkkeltall', () => {
    const aktivitet = lagAktivitet();
    const aktiviteter: AktivitetDto[] = [
      {
        ...aktivitet,
        uttaksperioder: aktivitet.uttaksperioder.map(periode => ({
          ...periode,
          nøkkeltall: {
            totaltAntallDager: 0,
            antallDagerArbeidsgiverDekker: 0,
            antallDagerFraværRapportertSomNyoppstartet: 0,
            migrertData: false,
          },
        })),
      },
    ];

    expect(() => validerAktiviteter(aktiviteter)).not.toThrow();
  });

  it.each<AktivitetDto>([
    { ...lagAktivitet(), arbeidsforhold: undefined },
    { ...lagAktivitet(), arbeidsforhold: {} },
    { ...lagAktivitet(), uttaksperioder: undefined },
  ])('avviser aktiviteter som mangler felter visningen trenger', aktivitet => {
    expect(() => validerAktiviteter([aktivitet])).toThrow('Aktivitet mangler');
  });

  it('avviser uttaksperioder uten dato', () => {
    const aktivitet = lagAktivitet();
    const aktiviteter: AktivitetDto[] = [
      {
        ...aktivitet,
        uttaksperioder: aktivitet.uttaksperioder.map(periode => ({ ...periode, periode: undefined })),
      },
    ];

    expect(() => validerAktiviteter(aktiviteter)).toThrow('Uttaksperiode mangler påkrevde felt');
  });

  it('avviser ufullstendige nøkkeltall', () => {
    const aktivitet = lagAktivitet();
    const aktiviteter: AktivitetDto[] = [
      {
        ...aktivitet,
        uttaksperioder: aktivitet.uttaksperioder.map(periode => ({ ...periode, nøkkeltall: {} })),
      },
    ];

    expect(() => validerAktiviteter(aktiviteter)).toThrow('Nøkkeltall mangler påkrevde felt');
  });
});
