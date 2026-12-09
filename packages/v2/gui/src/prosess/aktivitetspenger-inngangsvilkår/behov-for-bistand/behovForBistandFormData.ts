import { BistandsvilkårIkkeOppfyltÅrsak } from '@k9-sak-web/backend/ungsak/kodeverk/vilkår/BistandsvilkårIkkeOppfyltÅrsak.js';
import { Utfall } from '@k9-sak-web/backend/ungsak/kodeverk/vilkår/Utfall.js';
import type { MuligAvkortingPeriode } from '@k9-sak-web/backend/ungsak/kontrakt/aktivitetspenger/MuligAvkortingPeriode.js';
import type { VilkårPeriodeVisning } from '../../aktivitetspenger-felles/utils/visningsperioder.js';

export type Vurdering = 'oppfylt' | 'ikkeOppfylt' | '';

export interface BehovForBistandFormData {
  vurderinger: Record<
    string,
    {
      begrunnelse: string;
      behovForBistand: Vurdering;
      avslagsårsak?: BistandsvilkårIkkeOppfyltÅrsak;
      fritekst?: string;
      fom: string;
      tom: string;
      muligAvkortingPeriode?: MuligAvkortingPeriode;
      redigerMaksdato: boolean;
      begrunnelseKortereMaksdato?: string;
    }
  >;
}

const utfallTilVurdering = (utfall: string): Vurdering => {
  if (utfall === Utfall.OPPFYLT) return 'oppfylt';
  if (utfall === Utfall.IKKE_OPPFYLT) return 'ikkeOppfylt';
  return '';
};

const gyldigeIkkeOppfyltÅrsaker: BistandsvilkårIkkeOppfyltÅrsak[] = [
  BistandsvilkårIkkeOppfyltÅrsak.KOMMET_I_ARBEID,
  BistandsvilkårIkkeOppfyltÅrsak.KOMMET_I_UTDANNING,
  BistandsvilkårIkkeOppfyltÅrsak.ANNET,
];

export const buildInitialValues = (vilkår: VilkårPeriodeVisning[]): BehovForBistandFormData => ({
  vurderinger: Object.fromEntries(
    vilkår.map(p => {
      const avslagsårsak = gyldigeIkkeOppfyltÅrsaker.find(årsak => årsak === p.ikkeOppfyltÅrsak);

      if (p.ikkeOppfyltÅrsak !== undefined && avslagsårsak === undefined) {
        throw new Error(`Ukjent ikkeOppfyltÅrsak: ${p.ikkeOppfyltÅrsak}`);
      }

      return [
        p.periode.fom,
        {
          begrunnelse: p.begrunnelse ?? '',
          behovForBistand: utfallTilVurdering(p.vilkarStatus),
          avslagsårsak,
          fritekst: p.fritekstVurderingBrev,
          fom: p.periode.fom,
          tom: p.periode.tom,
          redigerMaksdato: p.avkortetPeriodeInfo ? true : false,
          begrunnelseKortereMaksdato: p.avkortetPeriodeInfo?.begrunnelse ?? '',
          muligAvkortingPeriode: p.muligAvkortingPeriode,
        },
      ] as const;
    }),
  ),
});
