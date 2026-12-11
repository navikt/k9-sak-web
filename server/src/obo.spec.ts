import { describe, expect, it, vi } from 'vitest';
import { feilSvar, hentOboToken, settOboLegitimasjon, type TokenKlient } from './obo.js';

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
  it('gir mangler-token når Authorization-headeren mangler', async () => {
    const klient = lagKlient();
    expect(await hentOboToken(undefined, scope, klient)).toEqual({ ok: false, feil: 'mangler-token' });
    expect(klient.validateToken).not.toHaveBeenCalled();
    expect(klient.requestOboToken).not.toHaveBeenCalled();
  });

  it('gir mangler-token når headeren ikke er et Bearer-token', async () => {
    const klient = lagKlient();
    expect(await hentOboToken('Basic dXNlcjpwYXNz', scope, klient)).toEqual({ ok: false, feil: 'mangler-token' });
    expect(klient.requestOboToken).not.toHaveBeenCalled();
  });

  it('validerer tokenet før OBO, og gir ugyldig-token når valideringen feiler', async () => {
    const klient = lagKlient({
      validateToken: vi.fn<TokenKlient['validateToken']>().mockResolvedValue({ ok: false, error: new Error('utløpt') }),
    });
    expect(await hentOboToken('Bearer brukertoken', scope, klient)).toEqual({
      ok: false,
      feil: 'ugyldig-token',
      årsak: expect.objectContaining({ message: 'utløpt' }),
    });
    expect(klient.validateToken).toHaveBeenCalledWith('brukertoken');
    expect(klient.requestOboToken).not.toHaveBeenCalled();
  });

  it('sender tokenet uten Bearer-prefiks og med riktig scope til OBO', async () => {
    const klient = lagKlient();
    await hentOboToken('Bearer brukertoken', scope, klient);
    expect(klient.requestOboToken).toHaveBeenCalledWith('brukertoken', scope);
  });

  it('gir obo-feilet når OBO-vekslingen feiler', async () => {
    const klient = lagKlient({
      requestOboToken: vi
        .fn<TokenKlient['requestOboToken']>()
        .mockResolvedValue({ ok: false, error: new Error('AADSTS') }),
    });
    expect(await hentOboToken('Bearer brukertoken', scope, klient)).toEqual({
      ok: false,
      feil: 'obo-feilet',
      årsak: expect.objectContaining({ message: 'AADSTS' }),
    });
  });

  it.each([['bearer brukertoken'], ['BEARER   brukertoken'], ['  Bearer brukertoken  ']])(
    'godtar %j uavhengig av store og små bokstaver og mellomrom',
    async authorization => {
      const klient = lagKlient();
      expect(await hentOboToken(authorization, scope, klient)).toEqual({ ok: true, token: 'obotoken' });
      expect(klient.validateToken).toHaveBeenCalledWith('brukertoken');
    },
  );

  it.each([['Bearer'], ['Bearer '], ['Bearer a b'], ['Bearer a\r\nX: y'], ['Bearerbrukertoken']])(
    'gir mangler-token for %j',
    async authorization => {
      const klient = lagKlient();
      expect(await hentOboToken(authorization, scope, klient)).toEqual({ ok: false, feil: 'mangler-token' });
      expect(klient.validateToken).not.toHaveBeenCalled();
    },
  );

  it('gir ugyldig-token når valideringen kaster', async () => {
    const klient = lagKlient({
      validateToken: vi.fn<TokenKlient['validateToken']>().mockImplementation(() => {
        throw new Error('mangler AZURE_*');
      }),
    });
    expect(await hentOboToken('Bearer brukertoken', scope, klient)).toEqual({
      ok: false,
      feil: 'ugyldig-token',
      årsak: expect.objectContaining({ message: 'mangler AZURE_*' }),
    });
    expect(klient.requestOboToken).not.toHaveBeenCalled();
  });

  it('gir obo-feilet når OBO-vekslingen kaster', async () => {
    const klient = lagKlient({
      requestOboToken: vi.fn<TokenKlient['requestOboToken']>().mockRejectedValue('Texas nede'),
    });
    expect(await hentOboToken('Bearer brukertoken', scope, klient)).toEqual({
      ok: false,
      feil: 'obo-feilet',
      årsak: expect.objectContaining({ message: 'Texas nede' }),
    });
  });

  it('gir OBO-tokenet når validering og veksling går bra', async () => {
    expect(await hentOboToken('Bearer brukertoken', scope, lagKlient())).toEqual({ ok: true, token: 'obotoken' });
  });
});

describe('settOboLegitimasjon', () => {
  it('fjerner cookie og bytter Authorization til OBO-tokenet, men beholder andre headere', () => {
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

  it('fjerner legitimasjon uansett store og små bokstaver i headernavnet', () => {
    const headers: Record<string, string> = { Cookie: 'x', Authorization: 'Bearer brukertoken', Accept: '*/*' };
    settOboLegitimasjon(headers, 'obotoken');
    expect(headers).toEqual({ authorization: 'Bearer obotoken', Accept: '*/*' });
  });
});

describe('feilSvar', () => {
  it('gir 401 med Location til innlogging når tokenet mangler eller er ugyldig', () => {
    expect(feilSvar('mangler-token', '/oauth2/login')).toEqual({ status: 401, location: '/oauth2/login' });
    expect(feilSvar('ugyldig-token', '/oauth2/login')).toEqual({ status: 401, location: '/oauth2/login' });
  });

  it('gir 502 uten Location når OBO feiler, slik at frontend ikke åpner innlogging om og om igjen', () => {
    expect(feilSvar('obo-feilet', '/oauth2/login')).toEqual({ status: 502 });
  });
});
