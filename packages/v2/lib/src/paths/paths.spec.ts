import { afterEach, describe, expect, it, vi } from 'vitest';
import { getGosysUrl, getPathToK9Los, isProd, isQ } from './paths.js';

describe('paths', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it.each([
    ['k9.intern.dev.nav.no', 'https://k9-los-web.intern.dev.nav.no'],
    ['ung.intern.dev.nav.no', 'https://k9-los-web.intern.dev.nav.no'],
    ['aktivitetspenger.intern.dev.nav.no', 'https://k9-los-web.intern.dev.nav.no/avp'],
    ['k9.intern.nav.no', 'https://k9-los-web.intern.nav.no'],
    ['ung.intern.nav.no', 'https://k9-los-web.intern.nav.no'],
    ['aktivitetspenger.intern.nav.no', 'https://k9-los-web.intern.nav.no/avp'],
    ['k9-sak-web.intern.dev.nav.no', 'https://k9-los-web.intern.dev.nav.no'],
    ['k9-sak-web.intern.nav.no', 'https://k9-los-web.intern.nav.no'],
  ])('returns the correct LOS URL for %s', (host, expectedUrl) => {
    vi.stubGlobal('location', new URL(`https://${host}/ung/web`));

    expect(getPathToK9Los()).toEqual(expectedUrl);
  });

  it.each(['localhost', 'unknown.nav.no'])('returns null for %s', host => {
    vi.stubGlobal('location', new URL(`https://${host}/ung/web`));

    expect(getPathToK9Los()).toEqual(null);
  });

  describe('isProd', () => {
    it.each(['k9.intern.nav.no', 'ung.intern.nav.no', 'aktivitetspenger.intern.nav.no', 'k9-sak-web.intern.nav.no'])(
      'returnerer true for %s',
      host => {
        vi.stubGlobal('location', new URL(`https://${host}/ung/web`));

        expect(isProd()).toBe(true);
      },
    );

    it.each([
      'k9.intern.dev.nav.no',
      'ung.intern.dev.nav.no',
      'aktivitetspenger.intern.dev.nav.no',
      'k9-sak-web.intern.dev.nav.no',
      'localhost',
      'localhost:3000',
      '127.0.0.1',
      '[::1]',
      'unknown.nav.no',
      'k9.intern.nav.no.example.com',
      'k9.intern.nav.no:8080',
    ])('returnerer false for %s', host => {
      vi.stubGlobal('location', new URL(`https://${host}/ung/web`));

      expect(isProd()).toBe(false);
    });
  });
  describe('midlertidig vertsnavn', () => {
    it('k9-sak-web.intern.dev.nav.no skal oppføre seg som k9.intern.dev.nav.no', () => {
      vi.stubGlobal('location', new URL('https://k9-sak-web.intern.dev.nav.no/k9/web'));

      expect(isQ()).toBe(true);
      expect(isProd()).toBe(false);
      expect(getGosysUrl()).toEqual('https://gosys-q2.dev.intern.nav.no/gosys/oppgavebehandling/oppgaver/mine');
    });

    it('k9-sak-web.intern.nav.no skal oppføre seg som k9.intern.nav.no', () => {
      vi.stubGlobal('location', new URL('https://k9-sak-web.intern.nav.no/k9/web'));

      expect(isQ()).toBe(false);
      expect(isProd()).toBe(true);
      expect(getGosysUrl()).toEqual('https://gosys.intern.nav.no/gosys/oppgavebehandling/oppgaver/mine');
    });
  });
});
