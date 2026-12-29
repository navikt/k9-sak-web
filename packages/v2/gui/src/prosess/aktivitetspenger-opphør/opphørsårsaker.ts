import { AktivitetsvilkåretIkkeOppfyltÅrsak } from '@k9-sak-web/backend/ungsak/kodeverk/vilkår/AktivitetsvilkåretIkkeOppfyltÅrsak.js';
import { BistandsvilkårIkkeOppfyltÅrsak } from '@k9-sak-web/backend/ungsak/kodeverk/vilkår/BistandsvilkårIkkeOppfyltÅrsak.js';
import { BostedsvilkårIkkeOppfyltÅrsak } from '@k9-sak-web/backend/ungsak/kodeverk/vilkår/BostedsvilkårIkkeOppfyltÅrsak.js';
import { andreLivsoppholdsytelserIkkeOppfyltÅrsaker } from '../aktivitetspenger-felles/andreLivsoppholdsytelserIkkeOppfyltÅrsaker.js';
import { opphørsårsakLabels } from '../aktivitetspenger-prosess/types.js';

export const bistandOpphørsårsaker = [
  {
    value: BistandsvilkårIkkeOppfyltÅrsak.KOMMET_I_ARBEID,
    label: 'Har kommet i jobb, og har ikke lenger behov for bistand',
  },
  {
    value: BistandsvilkårIkkeOppfyltÅrsak.KOMMET_I_UTDANNING,
    label: 'Har startet i utdanning, og har ikke lenger behov for bistand',
  },
  {
    value: BistandsvilkårIkkeOppfyltÅrsak.ANNET,
    label: 'Annen årsak',
  },
] satisfies { value: BistandsvilkårIkkeOppfyltÅrsak; label: string }[];

export const aktivitetOpphørsårsaker = [
  {
    value: AktivitetsvilkåretIkkeOppfyltÅrsak.FRAVÆR_FRA_PLANLAGT_AKTIVITET,
    label: 'Fravær fra planlagt aktivitet',
  },
  {
    value: AktivitetsvilkåretIkkeOppfyltÅrsak.AVSTÅR_FRA_TILBUD_OM_ARBEID_UTEN_RIMELIG_GRUNN,
    label: 'Avstår fra tilbud om arbeid uten rimelig grunn',
  },
  {
    value: AktivitetsvilkåretIkkeOppfyltÅrsak.ANNET,
    label: 'Annen årsak',
  },
] satisfies { value: AktivitetsvilkåretIkkeOppfyltÅrsak; label: string }[];

const opphørsårsaker = new Map<string, string>([
  ...Object.entries(opphørsårsakLabels).filter(([årsak]) => årsak !== BostedsvilkårIkkeOppfyltÅrsak.UDEFINERT),
  ...[...bistandOpphørsårsaker, ...aktivitetOpphørsårsaker, ...andreLivsoppholdsytelserIkkeOppfyltÅrsaker].map(
    ({ value, label }) => [value, label] as const,
  ),
]);

export const finnOpphørsårsak = (årsak: string) => opphørsårsaker.get(årsak);
