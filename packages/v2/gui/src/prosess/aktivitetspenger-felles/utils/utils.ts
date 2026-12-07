import { AksjonspunktStatus } from '@k9-sak-web/backend/ungsak/kodeverk/behandling/aksjonspunkt/AksjonspunktStatus.js';
import type { AksjonspunktDto } from '@k9-sak-web/backend/ungsak/kontrakt/aksjonspunkt/AksjonspunktDto.js';

/**
 * Bare OPPRETTET regnes som åpent. UTFØRT, AVBRUTT, manglende aksjonspunkt og ukjent status gir false.
 * {@link aksjonspunktErLøst} er negasjonen og betyr «ikke åpent», ikke nødvendigvis UTFØRT.
 * {@link kanRedigereVurdering} tillater likevel UTFØRT for å støtte gjenredigering av løste aksjonspunkter.
 * Øvrige redigeringssperrer håndteres av {@link erVurderingReadOnly}.
 */
export const aksjonspunktErÅpent = (ap?: AksjonspunktDto) => ap?.status === AksjonspunktStatus.OPPRETTET;

export const kanRedigereVurdering = (ap?: AksjonspunktDto): boolean =>
  ap?.status === AksjonspunktStatus.OPPRETTET || ap?.status === AksjonspunktStatus.UTFØRT;

export const erVurderingReadOnly = ({
  readOnly,
  aksjonspunkt,
  periodeErReadOnly,
}: {
  readOnly: boolean;
  aksjonspunkt: AksjonspunktDto | undefined;
  periodeErReadOnly: boolean;
}): boolean => readOnly || !kanRedigereVurdering(aksjonspunkt) || periodeErReadOnly;

/**
 * Returnerer true når aksjonspunktet ikke krever handling.
 * Udefinert aksjonspunkt tolkes som at steget ikke har aksjonspunkt og dermed er løst.
 */
export const aksjonspunktErLøst = (ap?: AksjonspunktDto) => !aksjonspunktErÅpent(ap);
