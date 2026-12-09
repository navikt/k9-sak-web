import { describe, expect, it, vi } from 'vitest';
import { feilSvar, hentOboToken, settOboLegitimasjon, type TokenKlient } from './obo.js';

// Rød sone: testene er skrevet, men hoppes over til implementasjonen i obo.ts er på plass. Fjern .skip da.

const scope = 'api://dev-fss.k9saksbehandling.k9-sak/.default';

const lagKlient = (overstyr: Partial<TokenKlient> = {}) => {
  const klient = {
    validateToken: vi.fn<TokenKlient['validateToken']>().mockResolvedValue({ ok: true }),
    requestOboToken: vi.fn<TokenKlient['requestOboToken']>().mockResolvedValue({ ok: true, token: 'obotoken' }),
    ...overstyr,
  };
  return klient;
};

describe('hentOboToken', () => {
  it.skip('gir mangler-token når Authorization-headeren mangler', async () => {
    const klient = lagKlient();
    expect(await hentOboToken(undefined, scope, klient)).toEqual({ ok: false, feil: 'mangler-token' });
    expect(klient.validateToken).not.toHaveBeenCalled();
    expect(klient.requestOboToken).not.toHaveBeenCalled();
  });

  it.skip('gir mangler-token når headeren ikke er et Bearer-token', async () => {
    const klient = lagKlient();
    expect(await hentOboToken('Basic dXNlcjpwYXNz', scope, klient)).toEqual({ ok: false, feil: 'mangler-token' });
    expect(klient.requestOboToken).not.toHaveBeenCalled();
  });

  it.skip('validerer tokenet før OBO, og gir ugyldig-token når valideringen feiler', async () => {
    const klient = lagKlient({
      validateToken: vi.fn<TokenKlient['validateToken']>().mockResolvedValue({ ok: false, error: new Error('utløpt') }),
    });
    expect(await hentOboToken('Bearer brukertoken', scope, klient)).toEqual({ ok: false, feil: 'ugyldig-token' });
    expect(klient.validateToken).toHaveBeenCalledWith('brukertoken');
    expect(klient.requestOboToken).not.toHaveBeenCalled();
  });

  it.skip('sender tokenet uten Bearer-prefiks og med riktig scope til OBO', async () => {
    const klient = lagKlient();
    await hentOboToken('Bearer brukertoken', scope, klient);
    expect(klient.requestOboToken).toHaveBeenCalledWith('brukertoken', scope);
  });

  it.skip('gir obo-feilet når OBO-vekslingen feiler', async () => {
    const klient = lagKlient({
      requestOboToken: vi
        .fn<TokenKlient['requestOboToken']>()
        .mockResolvedValue({ ok: false, error: new Error('AADSTS') }),
    });
    expect(await hentOboToken('Bearer brukertoken', scope, klient)).toEqual({ ok: false, feil: 'obo-feilet' });
  });

  it.skip('gir OBO-tokenet når validering og veksling går bra', async () => {
    expect(await hentOboToken('Bearer brukertoken', scope, lagKlient())).toEqual({ ok: true, token: 'obotoken' });
  });
});

describe('settOboLegitimasjon', () => {
  it.skip('fjerner cookie og bytter Authorization til OBO-tokenet, men beholder andre headere', () => {
    const headers = {
      cookie: 'ID_token=x; io.nais.wonderwall.session=y',
      authorization: 'Bearer brukertoken',
      'content-type': 'application/json',
      'nav-callid': 'abc',
    };
    settOboLegitimasjon(headers, 'obotoken');
    expect(headers).toEqual({
      authorization: 'Bearer obotoken',
      'content-type': 'application/json',
      'nav-callid': 'abc',
    });
  });
});

describe('feilSvar', () => {
  it.skip('gir 401 med Location til innlogging når tokenet mangler eller er ugyldig', () => {
    expect(feilSvar('mangler-token', '/oauth2/login')).toEqual({ status: 401, location: '/oauth2/login' });
    expect(feilSvar('ugyldig-token', '/oauth2/login')).toEqual({ status: 401, location: '/oauth2/login' });
  });

  it.skip('gir 502 uten Location når OBO feiler, slik at frontend ikke åpner innlogging om og om igjen', () => {
    expect(feilSvar('obo-feilet', '/oauth2/login')).toEqual({ status: 502 });
  });
});
