import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AuthFixer } from './AuthFixer.js';
import { authRedirectDoneWindowPath } from './AuthRedirectDoneWindow.js';
import { SessionWarning } from './SessionWarning.js';

const jsonRespons = (body: unknown, status = 200) =>
  ({
    ok: status >= 200 && status < 300,
    status,
    headers: new Headers({ 'content-type': 'application/json; charset=utf-8' }),
    json: () => Promise.resolve(body),
  }) as Response;

const sesjonRespons = (endsInSeconds: number) =>
  jsonRespons({
    session: { ends_in_seconds: endsInSeconds, active: true, timeout_in_seconds: -1 },
    tokens: { expire_in_seconds: 3600 },
  });

const htmlRespons = () =>
  ({
    ok: true,
    status: 200,
    headers: new Headers({ 'content-type': 'text/html; charset=utf-8' }),
    json: () => Promise.reject(new SyntaxError('Unexpected token <')),
  }) as Response;

const uautorisertRespons = () =>
  ({
    ok: false,
    status: 401,
    headers: new Headers({ Location: '/oauth2/login?redirect=/k9/web' }),
    json: () => Promise.reject(new SyntaxError('Unexpected end of JSON input')),
  }) as Response;

const feilRespons = (status: number) =>
  ({
    ok: false,
    status,
    headers: new Headers({ 'content-type': 'text/plain' }),
    json: () => Promise.reject(new SyntaxError('Unexpected token')),
  }) as Response;

const ugyldigJsonRespons = () =>
  ({
    ok: true,
    status: 200,
    headers: new Headers({ 'content-type': 'application/json' }),
    json: () => Promise.reject(new SyntaxError('Unexpected end of JSON input')),
  }) as Response;

const flush = () => act(() => vi.advanceTimersByTimeAsync(0));
const vent = (sekunder: number) => act(() => vi.advanceTimersByTimeAsync(sekunder * 1000));

describe('SessionWarning', () => {
  const fetchMock = vi.fn<typeof fetch>();
  let authFixer: AuthFixer;

  beforeEach(() => {
    vi.useFakeTimers();
    fetchMock.mockReset();
    vi.stubGlobal('fetch', fetchMock);
    vi.stubGlobal('open', vi.fn());
    // happy-dom manglar window.origin
    vi.stubGlobal('origin', window.location.origin);
    authFixer = new AuthFixer(`/k9/web${authRedirectDoneWindowPath}`, 'test');
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it('henter sesjonen med riktige parametre', async () => {
    fetchMock.mockResolvedValue(sesjonRespons(36000));
    render(<SessionWarning authFixer={authFixer} />);
    await flush();
    expect(fetchMock).toHaveBeenCalledWith(
      '/oauth2/session',
      expect.objectContaining({ headers: { Accept: 'application/json' }, credentials: 'same-origin' }),
    );
  });

  it.each([
    ['HTML', htmlRespons],
    ['404', () => feilRespons(404)],
  ])('viser ingenting og poller ikke videre når serveren svarer med %s', async (_navn, respons) => {
    fetchMock.mockResolvedValue(respons());
    render(<SessionWarning authFixer={authFixer} />);
    await flush();
    await vent(11 * 60 * 60);
    expect(screen.getByRole('status')).toBeEmptyDOMElement();
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('viser ingenting og poller ikke videre ved 401', async () => {
    fetchMock.mockResolvedValue(uautorisertRespons());
    render(<SessionWarning authFixer={authFixer} />);
    await flush();
    await vent(11 * 60 * 60);
    expect(screen.getByRole('status')).toBeEmptyDOMElement();
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it.each([
    [{ noe: 'annet' }],
    [{ session: null }],
    [{ session: {} }],
    [{ session: { ends_in_seconds: '600' } }],
    [{ session: { ends_in_seconds: 0 } }],
  ])('viser ingenting ved JSON uten gyldig sesjon: %j', async body => {
    fetchMock.mockResolvedValue(jsonRespons(body));
    render(<SessionWarning authFixer={authFixer} />);
    await flush();
    expect(screen.getByRole('status')).toBeEmptyDOMElement();
  });

  it.each([
    ['nettverksfeil', () => Promise.reject(new TypeError('Failed to fetch'))],
    ['503', () => Promise.resolve(feilRespons(503))],
    ['JSON som ikke kan leses', () => Promise.resolve(ugyldigJsonRespons())],
  ])('prøver igjen etter %s og viser varselet når neste sjekk lykkes', async (_navn, forsteSvar) => {
    fetchMock.mockImplementationOnce(forsteSvar).mockResolvedValueOnce(sesjonRespons(300));
    render(<SessionWarning authFixer={authFixer} />);
    await flush();
    expect(screen.getByRole('status')).toBeEmptyDOMElement();

    await vent(60);
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(screen.getByText('Du blir logget ut om 5 minutter.')).toBeInTheDocument();
  });

  it('beholder varselet ved midlertidig feil og oppdaterer det ved neste sjekk', async () => {
    fetchMock
      .mockResolvedValueOnce(sesjonRespons(300))
      .mockResolvedValueOnce(feilRespons(503))
      .mockResolvedValueOnce(sesjonRespons(180));
    render(<SessionWarning authFixer={authFixer} />);
    await flush();
    expect(screen.getByText('Du blir logget ut om 5 minutter.')).toBeInTheDocument();

    await vent(60);
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(screen.getByText('Du blir logget ut om 5 minutter.')).toBeInTheDocument();

    await vent(60);
    expect(fetchMock).toHaveBeenCalledTimes(3);
    expect(screen.getByText('Du blir logget ut om 3 minutter.')).toBeInTheDocument();
  });

  it('starter overvåkingen igjen etter "auth done" når første sjekk ga 401', async () => {
    fetchMock.mockResolvedValueOnce(uautorisertRespons()).mockResolvedValueOnce(sesjonRespons(300));
    render(<SessionWarning authFixer={authFixer} />);
    await flush();
    expect(fetchMock).toHaveBeenCalledTimes(1);

    await act(async () => {
      window.dispatchEvent(new MessageEvent('message', { data: 'auth done', origin: window.origin }));
    });
    await flush();

    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(screen.getByText('Du blir logget ut om 5 minutter.')).toBeInTheDocument();
  });

  it('viser varsel når det er 600 sekunder eller mindre igjen', async () => {
    fetchMock.mockResolvedValue(sesjonRespons(600));
    render(<SessionWarning authFixer={authFixer} />);
    await flush();
    expect(screen.getByRole('status')).toHaveTextContent(
      'Du blir snart logget ut. Logg inn på nytt for å beholde det du har skrevet.',
    );
    expect(screen.getByText('Du blir logget ut om 10 minutter.')).toBeInTheDocument();
    expect(screen.getByText('Logg inn på nytt for å beholde det du har skrevet.')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Logg inn på nytt' })).toBeInTheDocument();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('bruker entall når det er under ett minutt igjen', async () => {
    fetchMock.mockResolvedValue(sesjonRespons(45));
    render(<SessionWarning authFixer={authFixer} />);
    await flush();
    expect(screen.getByText('Du blir logget ut om 1 minutt.')).toBeInTheDocument();
  });

  it('endrer ikke teksten i live region når nedtellingen endrer seg', async () => {
    fetchMock.mockResolvedValueOnce(sesjonRespons(600)).mockResolvedValueOnce(sesjonRespons(540));
    render(<SessionWarning authFixer={authFixer} />);
    await flush();
    const status = screen.getByRole('status');
    const forTekst = status.textContent;

    await vent(60);
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(screen.getByText('Du blir logget ut om 9 minutter.')).toBeInTheDocument();
    expect(screen.getByRole('status')).toBe(status);
    expect(status.textContent).toEqual(forTekst);
  });

  it('viser ikke varsel når det er mer enn 600 sekunder igjen, men sjekker på nytt når varselet skal vises', async () => {
    fetchMock.mockResolvedValueOnce(sesjonRespons(3600)).mockResolvedValueOnce(sesjonRespons(590));
    render(<SessionWarning authFixer={authFixer} />);
    await flush();
    expect(screen.getByRole('status')).toBeEmptyDOMElement();

    await vent(2999);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    await vent(1);
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(screen.getByText('Du blir logget ut om 10 minutter.')).toBeInTheDocument();
  });

  it('skjuler varselet når ny sjekk viser at brukeren har logget inn i en annen fane', async () => {
    fetchMock.mockResolvedValueOnce(sesjonRespons(500)).mockResolvedValueOnce(sesjonRespons(36000));
    render(<SessionWarning authFixer={authFixer} />);
    await flush();
    expect(screen.getByRole('button', { name: 'Logg inn på nytt' })).toBeInTheDocument();

    await vent(60);
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(screen.queryByRole('button', { name: 'Logg inn på nytt' })).not.toBeInTheDocument();
  });

  it('åpner popup til Wonderwall-innlogging når knappen trykkes', async () => {
    fetchMock.mockResolvedValue(sesjonRespons(300));
    render(<SessionWarning authFixer={authFixer} />);
    await flush();

    fireEvent.click(screen.getByRole('button', { name: 'Logg inn på nytt' }));

    expect(window.open).toHaveBeenCalledTimes(1);
    const [url, target] = vi.mocked(window.open).mock.calls[0] ?? [];
    const popupUrl = new URL(String(url));
    expect(popupUrl.origin).toEqual(window.location.origin);
    expect(popupUrl.pathname).toEqual('/oauth2/login');
    expect(popupUrl.searchParams.get('redirect')).toEqual('/k9/web/auth/redirect');
    expect(popupUrl.searchParams.has('redirectTo')).toBe(false);
    expect(target).toEqual('k9-web-auth-redirect-flow');
  });

  it('blir med i innloggingen som et API-kall allerede har startet, i stedet for å starte en ny', async () => {
    fetchMock.mockResolvedValue(sesjonRespons(300));
    vi.mocked(window.open).mockReturnValue({ closed: false, close: vi.fn() } as unknown as WindowProxy);
    const apiKallAborter = new AbortController();
    render(<SessionWarning authFixer={authFixer} />);
    await flush();

    void authFixer.authenticate(
      new Response(null, { status: 401, headers: { Location: '/oauth2/login' } }),
      apiKallAborter.signal,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Logg inn på nytt' }));

    expect(window.open).toHaveBeenCalledTimes(1);
    apiKallAborter.abort();
  });

  it('skjuler varselet etter "auth done" når den nye sesjonen varer lenger enn 600 sekunder', async () => {
    fetchMock.mockResolvedValueOnce(sesjonRespons(300)).mockResolvedValueOnce(sesjonRespons(36000));
    const popup = { closed: false, close: vi.fn() };
    vi.mocked(window.open).mockReturnValue(popup as unknown as WindowProxy);
    render(<SessionWarning authFixer={authFixer} />);
    await flush();

    fireEvent.click(screen.getByRole('button', { name: 'Logg inn på nytt' }));
    await act(async () => {
      window.dispatchEvent(
        new MessageEvent('message', { data: 'auth done', origin: window.origin, source: popup as unknown as Window }),
      );
    });
    await flush();

    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(popup.close).toHaveBeenCalled();
    expect(screen.getByRole('status')).toBeEmptyDOMElement();
  });

  it('beholder varselet etter "auth done" når sesjonen fortsatt er kort', async () => {
    fetchMock.mockResolvedValueOnce(sesjonRespons(300)).mockResolvedValueOnce(sesjonRespons(290));
    render(<SessionWarning authFixer={authFixer} />);
    await flush();

    await act(async () => {
      window.dispatchEvent(new MessageEvent('message', { data: 'auth done', origin: window.origin }));
    });
    await flush();

    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(screen.getByText('Du blir logget ut om 5 minutter.')).toBeInTheDocument();
  });
});
