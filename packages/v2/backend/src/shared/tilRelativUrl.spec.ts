import { tilRelativUrl } from './tilRelativUrl.js';

describe('tilRelativUrl', () => {
  it.each([
    [
      'https://k9-sak.prod-fss-pub.nais.io/k9/sak/api/behandling/status?uuid=1&gruppe=2',
      '/k9/sak/api/behandling/status?uuid=1&gruppe=2',
    ],
    ['http://localhost:8080/k9/sak/api/status#anker', '/k9/sak/api/status#anker'],
    ['HTTPS://K9-SAK.INTERN.NAV.NO/k9/sak/api', '/k9/sak/api'],
    ['https://k9-sak.intern.nav.no', '/'],
  ])('skal gjere %s om til %s', (url, forventa) => {
    expect(tilRelativUrl(url)).toEqual(forventa);
  });

  it.each(['/k9/sak/api/behandling/status?uuid=1', 'k9/sak/api', '?a=b', '', 'mailto:test@nav.no', '//anna.vert/sti'])(
    'skal returnere %s uendra',
    url => {
      expect(tilRelativUrl(url)).toEqual(url);
    },
  );

  it('skal returnere null og undefined uendra', () => {
    expect(tilRelativUrl(null)).toBeNull();
    expect(tilRelativUrl(undefined)).toBeUndefined();
  });
});
