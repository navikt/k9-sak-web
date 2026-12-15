import { getPathToK9Los, getPathToK9Punsj } from './paths';

describe('paths', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('skal hente url til Fplos gitt Fpsak url', () => {
    expect(getPathToK9Los()).toEqual(null);
  });

  it.each([
    ['k9.intern.dev.nav.no', 'https://k9-punsj-frontend.intern.dev.nav.no/'],
    ['k9-sak-web.intern.dev.nav.no', 'https://k9-punsj-frontend.intern.dev.nav.no/'],
    ['k9.intern.nav.no', 'https://k9-punsj-frontend.intern.nav.no/'],
    ['k9-sak-web.intern.nav.no', 'https://k9-punsj-frontend.intern.nav.no/'],
    ['app.adeo.no', 'https://k9-punsj-frontend.intern.nav.no/'],
    ['localhost', null],
  ])('skal hente url til punsj for %s', (host, forventa) => {
    vi.stubGlobal('location', new URL(`https://${host}/k9/web`));

    expect(getPathToK9Punsj()).toEqual(forventa);
  });
});
