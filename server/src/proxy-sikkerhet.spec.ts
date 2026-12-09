import { describe, expect, it } from 'vitest';
import {
  erInnenforPrefiks,
  fjernLegitimasjon,
  lagLoginLocation,
  normalisertSti,
  tilRelativLocation,
  velgForwardedHost,
} from './proxy-sikkerhet.js';

describe('erInnenforPrefiks', () => {
  it('godtar vanlig sti under prefikset', () => {
    expect(erInnenforPrefiks('/k9/sak/api/fagsak', '/k9/sak')).toBe(true);
  });

  it('godtar .. som blir værende under prefikset', () => {
    expect(erInnenforPrefiks('/k9/sak/api/a/%2e%2e/b', '/k9/sak')).toBe(true);
  });

  it.each([
    ['/k9/sak/%2e%2e/%2e%2e/internal/health', '/k9/sak'],
    ['/k9/sak/../../internal/health', '/k9/sak'],
    ['/k9/formidling/dokumentdata/%2e%2e/%2e%2e/sak/api/x', '/k9/formidling/dokumentdata'],
  ])('avviser %s som går ut av %s', (url, prefiks) => {
    expect(erInnenforPrefiks(url, prefiks)).toBe(false);
  });
});

describe('normalisertSti', () => {
  it('fjerner query', () => {
    expect(normalisertSti('/k9/sak/api/aktoer-info?aktoerId=123')).toBe('/k9/sak/api/aktoer-info');
  });
});

describe('lagLoginLocation', () => {
  it('koder originalUrl slik at den ikke kan legge til egne parametere', () => {
    const originalUrl = '/k9/sak/api/x?a=1&original=https://evil.example';
    const location = new URL(lagLoginLocation('/k9/sak/resource/login', originalUrl), 'http://localhost');
    expect(location.searchParams.getAll('original')).toEqual([originalUrl]);
  });
});

describe('fjernLegitimasjon', () => {
  it('fjerner cookie og authorization, men beholder andre headere', () => {
    const headers = { cookie: 'ID_token=x', authorization: 'Bearer x', 'content-type': 'application/json' };
    fjernLegitimasjon(headers);
    expect(headers).toEqual({ 'content-type': 'application/json' });
  });
});

describe('velgForwardedHost', () => {
  const publicHosts = ['k9.intern.dev.nav.no', 'k9-sak-web.intern.dev.nav.no'];

  it('bruker første kandidat som er en kjent vert', () => {
    expect(velgForwardedHost(['k9-sak-web.intern.dev.nav.no', 'k9.intern.dev.nav.no'], publicHosts)).toBe(
      'k9-sak-web.intern.dev.nav.no',
    );
  });

  it('hopper over ukjente verter og tar første verdi i en kommaliste', () => {
    expect(velgForwardedHost(['evil.example, k9.intern.dev.nav.no', 'K9.intern.dev.nav.no'], publicHosts)).toBe(
      'k9.intern.dev.nav.no',
    );
  });

  it('faller tilbake til første kjente vert', () => {
    expect(velgForwardedHost([undefined, 'localhost:9000'], publicHosts)).toBe('k9.intern.dev.nav.no');
  });
});

describe('tilRelativLocation', () => {
  const kjente = ['k9-sak.dev-fss-pub.nais.io', 'k9.intern.dev.nav.no'];

  it('gjør URL til backend relativ og beholder query og hash', () => {
    expect(
      tilRelativLocation('https://k9-sak.dev-fss-pub.nais.io/k9/sak/api/behandlinger/status?behandlingId=1#x', kjente),
    ).toBe('/k9/sak/api/behandlinger/status?behandlingId=1#x');
  });

  it('gjør URL til appens egen vert relativ', () => {
    expect(tilRelativLocation('https://k9.intern.dev.nav.no/k9/sak/api/x', kjente)).toBe('/k9/sak/api/x');
  });

  it('lar ukjente verter og relative URL-er være', () => {
    expect(tilRelativLocation('https://login.microsoftonline.com/x', kjente)).toBe(
      'https://login.microsoftonline.com/x',
    );
    expect(tilRelativLocation('/k9/sak/api/x', kjente)).toBe('/k9/sak/api/x');
  });
});
