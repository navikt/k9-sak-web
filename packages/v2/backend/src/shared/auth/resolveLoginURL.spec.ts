import { resolveLoginURL, withRedirectTo, withRedirectToCurrentLocation } from './resolveLoginURL.js';

const currentLocation = {
  origin: 'https://k9-sak-web.intern.dev.nav.no',
  pathname: '/k9/web/fagsak/123/behandling/456',
  search: '?fakta=medisinsk',
};

describe('resolveLoginURL', () => {
  it('skal returnere null når location header manglar', () => {
    expect(resolveLoginURL(null, currentLocation)).toBeNull();
  });

  it('skal bruke origin frå currentLocation for relativ location', () => {
    expect(resolveLoginURL('/k9/sak/resource/login', currentLocation)?.href).toEqual(
      'https://k9-sak-web.intern.dev.nav.no/k9/sak/resource/login',
    );
  });

  it('skal behalde absolutt location', () => {
    expect(resolveLoginURL('https://login.example.com/login?a=b', currentLocation)?.href).toEqual(
      'https://login.example.com/login?a=b',
    );
  });
});

describe('withRedirectTo', () => {
  it('skal returnere null når loginURL er null', () => {
    expect(withRedirectTo(null, '/k9/web/auth/redirect')).toBeNull();
  });

  it('skal legge til redirectTo på eksisterande login url', () => {
    const loginURL = resolveLoginURL('/k9/sak/resource/login?original=%2Fk9%2Fsak%2Fapi', currentLocation);
    const result = withRedirectTo(loginURL, '/k9/web/auth/redirect');
    expect(result?.pathname).toEqual('/k9/sak/resource/login');
    expect(result?.searchParams.get('original')).toEqual('/k9/sak/api');
    expect(result?.searchParams.get('redirectTo')).toEqual('/k9/web/auth/redirect');
    expect(result?.searchParams.has('redirect')).toBe(false);
  });

  it('skal ikkje overskrive redirectTo som allereie er satt', () => {
    const loginURL = resolveLoginURL('/k9/sak/resource/login?redirectTo=%2Fanna', currentLocation);
    expect(withRedirectTo(loginURL, '/k9/web/auth/redirect')?.searchParams.get('redirectTo')).toEqual('/anna');
  });

  it('skal ikkje mutere loginURL', () => {
    const loginURL = resolveLoginURL('/k9/sak/resource/login', currentLocation);
    withRedirectTo(loginURL, '/k9/web/auth/redirect');
    expect(loginURL?.searchParams.has('redirectTo')).toBe(false);
  });

  it('skal overskrive redirect frå Wonderwall og ikkje legge til redirectTo', () => {
    const loginURL = resolveLoginURL('/oauth2/login?redirect=%2Fk9%2Fweb%2Ffagsak%2F123', currentLocation);
    const result = withRedirectTo(loginURL, '/k9/web/auth/redirect');
    expect(result?.href).toEqual(
      'https://k9-sak-web.intern.dev.nav.no/oauth2/login?redirect=%2Fk9%2Fweb%2Fauth%2Fredirect',
    );
    expect(result?.searchParams.getAll('redirect')).toEqual(['/k9/web/auth/redirect']);
    expect(result?.searchParams.has('redirectTo')).toBe(false);
  });

  it('skal legge til redirect på Wonderwall login url utan parameter', () => {
    const loginURL = resolveLoginURL('/oauth2/login', currentLocation);
    expect(withRedirectTo(loginURL, '/k9/web/auth/redirect')?.searchParams.get('redirect')).toEqual(
      '/k9/web/auth/redirect',
    );
  });
});

describe('withRedirectToCurrentLocation', () => {
  it('skal sette redirectTo til gjeldande side for gammal login url', () => {
    const loginURL = resolveLoginURL('/k9/sak/resource/login', currentLocation);
    expect(withRedirectToCurrentLocation(loginURL, currentLocation)?.searchParams.get('redirectTo')).toEqual(
      '/k9/web/fagsak/123/behandling/456?fakta=medisinsk',
    );
  });

  it('skal sette redirect til gjeldande side for Wonderwall login url', () => {
    const loginURL = resolveLoginURL('/oauth2/login?redirect=https%3A%2F%2Fanna.nav.no%2F', currentLocation);
    const result = withRedirectToCurrentLocation(loginURL, currentLocation);
    expect(result?.searchParams.get('redirect')).toEqual('/k9/web/fagsak/123/behandling/456?fakta=medisinsk');
    expect(result?.searchParams.has('redirectTo')).toBe(false);
  });
});
