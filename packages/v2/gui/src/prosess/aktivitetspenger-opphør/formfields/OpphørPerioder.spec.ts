import { AksjonspunktDefinisjon } from '@k9-sak-web/backend/ungsak/kodeverk/behandling/aksjonspunkt/AksjonspunktDefinisjon.js';
import { AksjonspunktStatus } from '@k9-sak-web/backend/ungsak/kodeverk/behandling/aksjonspunkt/AksjonspunktStatus.js';
import { Avklaringtype } from '@k9-sak-web/backend/ungsak/kodeverk/bosatt/Avklaringtype.js';
import type { AksjonspunktDto } from '@k9-sak-web/backend/ungsak/kontrakt/aksjonspunkt/AksjonspunktDto.js';
import { describe, expect, it } from 'vitest';
import { getDefaultSelectedPeriodId, sortPeriods } from '../../../shared/vilkårSplittPanel/VilkårSplittPanel.js';
import { getOpphørPeriods, type OpphørPeriodInput } from './OpphørPerioder.js';

const lagAksjonspunkt = (status: AksjonspunktStatus, toTrinnsBehandlingGodkjent?: boolean): AksjonspunktDto => ({
  definisjon: AksjonspunktDefinisjon.VURDER_FAKTA_OM_BOSTED,
  status,
  kanLoses: status === AksjonspunktStatus.OPPRETTET,
  erAktivt: status === AksjonspunktStatus.OPPRETTET,
  toTrinnsBehandlingGodkjent,
});

const perioder: OpphørPeriodInput[] = [
  { fom: '2026-01-01', tom: '2026-12-31', status: 'success' },
  { fom: '2027-01-01', status: 'warning' },
];

describe('getOpphørPeriods', () => {
  it('legger til en Ikke satt-periode for et åpent aksjonspunkt', () => {
    expect(
      getOpphørPeriods({
        aksjonspunkt: lagAksjonspunkt(AksjonspunktStatus.OPPRETTET),
        perioder,
      }),
    ).toEqual([
      { id: 'ikke-satt', status: 'warning', label: 'Ikke satt' },
      {
        id: '2027-01-01',
        status: 'warning',
        label: '01.01.2027',
        periode: { fom: '2027-01-01', tom: undefined },
      },
      {
        id: '2026-01-01',
        status: 'success',
        label: '01.01.2026',
        periode: { fom: '2026-01-01', tom: '2026-12-31' },
      },
    ]);
  });

  it('utelater Ikke satt når aksjonspunktet er utført', () => {
    const result = getOpphørPeriods({
      aksjonspunkt: lagAksjonspunkt(AksjonspunktStatus.UTFØRT),
      perioder,
    });

    expect(result[0]?.id).toBe('2027-01-01');
  });

  it('utelater Ikke satt når aksjonspunktet er avbrutt', () => {
    const result = getOpphørPeriods({
      aksjonspunkt: lagAksjonspunkt(AksjonspunktStatus.AVBRUTT),
      perioder,
    });

    expect(result.map(period => period.id)).toEqual(['2027-01-01', '2026-01-01']);
  });

  it('utelater Ikke satt når saken er sendt tilbake fra beslutter', () => {
    const result = getOpphørPeriods({
      aksjonspunkt: lagAksjonspunkt(AksjonspunktStatus.OPPRETTET, false),
      perioder,
    });

    expect(result[0]?.id).toBe('2027-01-01');
  });

  it('returnerer periodene uten Ikke satt når aksjonspunkt mangler', () => {
    const result = getOpphørPeriods({ perioder });

    expect(result).toHaveLength(2);
    expect(result.map(period => period.id)).toEqual(['2027-01-01', '2026-01-01']);
  });

  it('bruker avklaringens referanse som periode-ID når den finnes', () => {
    const result = getOpphørPeriods({
      perioder: [{ fom: '2026-01-01', tom: '2026-12-31', status: 'success', id: 'avklaring-1' }],
    });

    expect(result[0]?.id).toBe('avklaring-1');
  });

  it('sorterer og velger en åpen nyere suksessperiode før en eldre lukket periode', () => {
    const perioderMedÅpenPeriode: OpphørPeriodInput[] = [
      { id: 'åpen-referanse', fom: '2027-01-01', status: 'success' },
      { id: 'lukket-referanse', fom: '2026-01-01', tom: '2026-12-31', status: 'success' },
    ];

    const sortertePerioder = sortPeriods(getOpphørPeriods({ perioder: perioderMedÅpenPeriode }));
    const sortertePerioderMedReversertInput = sortPeriods(
      getOpphørPeriods({ perioder: [...perioderMedÅpenPeriode].reverse() }),
    );

    expect(sortertePerioder.map(period => period.id)).toEqual(['åpen-referanse', 'lukket-referanse']);
    expect(sortertePerioderMedReversertInput.map(period => period.id)).toEqual(['åpen-referanse', 'lukket-referanse']);
    expect(sortertePerioder[0]?.periode).toEqual({ fom: '2027-01-01', tom: undefined });
    expect(getDefaultSelectedPeriodId(sortertePerioder)).toBe('åpen-referanse');
  });

  it('prioriterer Ikke satt som default foran åpne perioder med success', () => {
    const sortertePerioder = sortPeriods(
      getOpphørPeriods({
        aksjonspunkt: lagAksjonspunkt(AksjonspunktStatus.OPPRETTET),
        perioder: [{ id: 'åpen-referanse', fom: '2027-01-01', status: 'success' }],
      }),
    );

    expect(getDefaultSelectedPeriodId(sortertePerioder)).toBe('ikke-satt');
  });

  it('prioriterer Ikke satt som default foran daterte perioder med warning', () => {
    const resultat = getOpphørPeriods({
      aksjonspunkt: lagAksjonspunkt(AksjonspunktStatus.OPPRETTET),
      perioder: [{ id: 'ikke-vurdert', fom: '2027-01-01', status: 'warning' }],
    });

    expect(getDefaultSelectedPeriodId(resultat)).toBe('ikke-satt');
    expect(sortPeriods(resultat).map(period => period.id)).toEqual(['ikke-satt', 'ikke-vurdert']);
  });

  it('sender med foreslåttIBehandlingen slik at foreslått periode velges foran nyere periode', () => {
    const resultat = getOpphørPeriods({
      perioder: [
        { id: 'nyere', fom: '2027-01-01', status: 'success' },
        { id: 'foreslått', fom: '2026-01-01', tom: '2026-12-31', status: 'success', foreslåttIBehandlingen: true },
      ],
    });

    expect(resultat.find(period => period.id === 'foreslått')?.foreslåttIBehandlingen).toBe(true);
    expect(getDefaultSelectedPeriodId(resultat)).toBe('foreslått');
  });

  it('viser hele perioden for avslag og bare fom-dato for opphør', () => {
    const resultat = getOpphørPeriods({
      perioder: [
        { id: 'avslag', fom: '2026-01-01', tom: '2026-12-31', status: 'error', avklaringtype: Avklaringtype.AVSLAG },
        { id: 'opphør', fom: '2027-01-01', tom: '2027-12-31', status: 'error', avklaringtype: Avklaringtype.OPPHØR },
      ],
    });

    expect(resultat.find(period => period.id === 'avslag')?.label).toBe('01.01.2026 - 31.12.2026');
    expect(resultat.find(period => period.id === 'opphør')?.label).toBe('01.01.2027');
  });
});
