import { AksjonspunktDefinisjon } from '@k9-sak-web/backend/ungsak/kodeverk/behandling/aksjonspunkt/AksjonspunktDefinisjon.js';
import { AksjonspunktStatus } from '@k9-sak-web/backend/ungsak/kodeverk/behandling/aksjonspunkt/AksjonspunktStatus.js';
import type { AksjonspunktDto } from '@k9-sak-web/backend/ungsak/kontrakt/aksjonspunkt/AksjonspunktDto.js';
import { describe, expect, it } from 'vitest';
import { aksjonspunktErÅpent, aksjonspunktErLøst, erVurderingReadOnly, kanRedigereVurdering } from './utils.js';

const lagAksjonspunkt = (status: AksjonspunktStatus): AksjonspunktDto => ({
  definisjon: AksjonspunktDefinisjon.VURDER_FAKTA_OM_BOSTED,
  status,
  kanLoses: status === AksjonspunktStatus.OPPRETTET,
  erAktivt: status === AksjonspunktStatus.OPPRETTET,
});

describe('aksjonspunktErÅpent', () => {
  it('er bare åpent når status er OPPRETTET', () => {
    expect(aksjonspunktErÅpent(lagAksjonspunkt(AksjonspunktStatus.OPPRETTET))).toBe(true);
    expect(aksjonspunktErÅpent(lagAksjonspunkt(AksjonspunktStatus.UTFØRT))).toBe(false);
    expect(aksjonspunktErÅpent(lagAksjonspunkt(AksjonspunktStatus.AVBRUTT))).toBe(false);
    expect(aksjonspunktErÅpent()).toBe(false);
  });

  it('tolker manglende aksjonspunkt som løst', () => {
    expect(aksjonspunktErLøst()).toBe(true);
  });
});

describe('kanRedigereVurdering', () => {
  it('tillater OPPRETTET og UTFØRT aksjonspunkt', () => {
    expect(kanRedigereVurdering(lagAksjonspunkt(AksjonspunktStatus.OPPRETTET))).toBe(true);
    expect(kanRedigereVurdering(lagAksjonspunkt(AksjonspunktStatus.UTFØRT))).toBe(true);
  });

  describe('erVurderingReadOnly', () => {
    it.each([AksjonspunktStatus.OPPRETTET, AksjonspunktStatus.UTFØRT])(
      'respekterer eksterne sperrer og periodesperrer for %s',
      status => {
        const aksjonspunkt = lagAksjonspunkt(status);

        expect(erVurderingReadOnly({ readOnly: false, aksjonspunkt, periodeErReadOnly: false })).toBe(false);
        expect(erVurderingReadOnly({ readOnly: true, aksjonspunkt, periodeErReadOnly: false })).toBe(true);
        expect(erVurderingReadOnly({ readOnly: false, aksjonspunkt, periodeErReadOnly: true })).toBe(true);
      },
    );

    it('sperrer redigering uten aksjonspunkt eller med avbrutt aksjonspunkt', () => {
      expect(erVurderingReadOnly({ readOnly: false, aksjonspunkt: undefined, periodeErReadOnly: false })).toBe(true);
      expect(
        erVurderingReadOnly({
          readOnly: false,
          aksjonspunkt: lagAksjonspunkt(AksjonspunktStatus.AVBRUTT),
          periodeErReadOnly: false,
        }),
      ).toBe(true);
    });
  });

  it('avviser manglende, avbrutt og ukjent status', () => {
    expect(kanRedigereVurdering()).toBe(false);
    expect(kanRedigereVurdering(lagAksjonspunkt(AksjonspunktStatus.AVBRUTT))).toBe(false);

    const aksjonspunktMedUkjentStatus = lagAksjonspunkt(AksjonspunktStatus.OPPRETTET);
    Object.defineProperty(aksjonspunktMedUkjentStatus, 'status', { value: 'UKJENT' });
    expect(kanRedigereVurdering(aksjonspunktMedUkjentStatus)).toBe(false);
  });
});
