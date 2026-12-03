import { Avslagsårsak } from '@k9-sak-web/backend/ungsak/kodeverk/vilkår/Avslagsårsak.js';
import { BistandsvilkårIkkeOppfyltÅrsak } from '@k9-sak-web/backend/ungsak/kodeverk/vilkår/BistandsvilkårIkkeOppfyltÅrsak.js';
import { Utfall } from '@k9-sak-web/backend/ungsak/kodeverk/vilkår/Utfall.js';
import type { VilkårPeriodeVisning } from '../../aktivitetspenger-felles/utils/visningsperioder.js';
import { describe, expect, it } from 'vitest';
import { buildInitialValues } from './behovForBistandFormData.js';

const lagPeriode = (overrides: Partial<VilkårPeriodeVisning>): VilkårPeriodeVisning => ({
  periode: { fom: '2024-01-01', tom: '2024-12-31' },
  vilkarStatus: Utfall.IKKE_OPPFYLT,
  ...overrides,
});

describe('buildInitialValues', () => {
  it.each([
    BistandsvilkårIkkeOppfyltÅrsak.KOMMET_I_ARBEID,
    BistandsvilkårIkkeOppfyltÅrsak.KOMMET_I_UTDANNING,
    BistandsvilkårIkkeOppfyltÅrsak.ANNET,
  ])('gjenoppretter lagret årsak %s med generisk avslagKode', årsak => {
    const result = buildInitialValues([lagPeriode({ ikkeOppfyltÅrsak: årsak, avslagKode: 'GENERISK_AVSLAG' })]);

    expect(result.vurderinger['2024-01-01']?.avslagsårsak).toBe(årsak);
  });

  it('prioriterer ikkeOppfyltÅrsak fremfor avslagKode', () => {
    const result = buildInitialValues([
      lagPeriode({
        ikkeOppfyltÅrsak: BistandsvilkårIkkeOppfyltÅrsak.KOMMET_I_ARBEID,
        avslagKode: Avslagsårsak.AVKORTET,
      }),
    ]);

    expect(result.vurderinger['2024-01-01']?.avslagsårsak).toBe(BistandsvilkårIkkeOppfyltÅrsak.KOMMET_I_ARBEID);
  });

  it('bruker ikke avslagKode som skjemaets avslagsårsak når ikkeOppfyltÅrsak mangler', () => {
    const result = buildInitialValues([lagPeriode({ avslagKode: Avslagsårsak.AVKORTET })]);

    expect(result.vurderinger['2024-01-01']?.avslagsårsak).toBeUndefined();
  });

  it('kaster feil for en ukjent angitt ikkeOppfyltÅrsak', () => {
    expect(() => buildInitialValues([lagPeriode({ ikkeOppfyltÅrsak: 'UKJENT' })])).toThrow(
      'Ukjent ikkeOppfyltÅrsak: UKJENT',
    );
  });
});
