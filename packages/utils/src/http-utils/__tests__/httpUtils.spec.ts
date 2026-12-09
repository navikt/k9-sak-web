import { authAbortedResult, authDeniedResult, authSuccessResult } from '@k9-sak-web/backend/shared/auth/AuthFixApi.js';
import type { AuthFixApi, AuthResult } from '@k9-sak-web/backend/shared/auth/AuthFixApi.js';
import { AuthAbortedError } from '@k9-sak-web/backend/shared/auth/AuthAbortedError.js';
import axios, { AxiosError, AxiosHeaders, CanceledError } from 'axios';
import * as httpUtils from '../axiosHttpUtils';

const lagAxiosError = (status: number, headers: Record<string, string> = {}) =>
  new AxiosError(`Request failed with status code ${status}`, `${status}`, undefined, undefined, {
    status,
    statusText: '',
    data: {},
    headers,
    config: { headers: new AxiosHeaders() },
  });

const lagAuthFixer = (result: AuthResult): AuthFixApi & { authenticate: ReturnType<typeof vi.fn> } => ({
  authenticate: vi.fn().mockResolvedValue(result),
  shouldWaitForAuthentication: false,
  authenticationDone: () => Promise.resolve(),
});

describe('httpUtils', () => {
  const errorNotifier = vi.fn();
  const opprinneligHref = window.location.href;

  afterEach(() => {
    httpUtils.configureAuthFixer(null);
    vi.restoreAllMocks();
    errorNotifier.mockReset();
  });

  it('skal returnere data frå get', async () => {
    vi.spyOn(axios, 'get').mockResolvedValue({ data: 'data' });
    await expect(httpUtils.get('/k9/sak/api/test', errorNotifier)).resolves.toEqual('data');
    expect(errorNotifier).not.toHaveBeenCalled();
  });

  it('skal kaste og varsle errorNotifier ved feil', async () => {
    const error = lagAxiosError(400);
    vi.spyOn(axios, 'post').mockRejectedValue(error);
    await expect(httpUtils.post('/k9/sak/api/test', {}, errorNotifier)).rejects.toBe(error);
    expect(errorNotifier).toHaveBeenCalledWith(error);
  });

  it('skal ikkje sende brukar vekk frå sida ved 401 utan authFixer', async () => {
    const error = lagAxiosError(401, { location: '/oauth2/login?redirect=%2Fk9%2Fweb' });
    vi.spyOn(axios, 'post').mockRejectedValue(error);
    await expect(httpUtils.post('/k9/sak/api/test', {}, errorNotifier)).rejects.toBe(error);
    expect(errorNotifier).toHaveBeenCalledWith(error);
    expect(window.location.href).toEqual(opprinneligHref);
  });

  it('skal logge inn med authFixer og prøve kallet på nytt ved 401', async () => {
    const authFixer = lagAuthFixer(authSuccessResult);
    httpUtils.configureAuthFixer(authFixer);
    const signal = new AbortController().signal;
    const post = vi
      .spyOn(axios, 'post')
      .mockRejectedValueOnce(lagAxiosError(401, { location: '/oauth2/login?redirect=%2Fk9%2Fweb' }))
      .mockResolvedValueOnce({ data: 'lagra' });

    await expect(httpUtils.post('/k9/sak/api/test', { a: 1 }, errorNotifier, { signal })).resolves.toEqual('lagra');

    expect(post).toHaveBeenCalledTimes(2);
    expect(post.mock.calls[1]![1]).toEqual({ a: 1 });
    expect(authFixer.authenticate).toHaveBeenCalledTimes(1);
    const [failedResponse, abortSignal] = authFixer.authenticate.mock.calls[0]!;
    expect(failedResponse.status).toEqual(401);
    expect(failedResponse.headers.get('Location')).toEqual('/oauth2/login?redirect=%2Fk9%2Fweb');
    expect(abortSignal).toBe(signal);
    expect(errorNotifier).not.toHaveBeenCalled();
    expect(window.location.href).toEqual(opprinneligHref);
  });

  it('skal varsle med AuthAbortedError når innlogging ikkje blir fullført', async () => {
    const authFixer = lagAuthFixer(authDeniedResult);
    httpUtils.configureAuthFixer(authFixer);
    const get = vi
      .spyOn(axios, 'get')
      .mockRejectedValue(lagAxiosError(401, { location: '/k9/sak/resource/login?original=x' }));

    await expect(httpUtils.get('/k9/sak/api/test', errorNotifier)).rejects.toBeInstanceOf(AuthAbortedError);

    expect(get).toHaveBeenCalledTimes(1);
    expect(errorNotifier).toHaveBeenCalledTimes(1);
    const error = errorNotifier.mock.calls[0]![0] as AuthAbortedError;
    expect(error).toBeInstanceOf(AuthAbortedError);
    expect(error.retryURL?.pathname).toEqual('/k9/sak/resource/login');
    expect(error.retryURL?.searchParams.get('redirectTo')).toEqual(window.location.pathname + window.location.search);
    expect(window.location.href).toEqual(opprinneligHref);
  });

  it('skal kaste CanceledError når kallet blir avbrote under innlogging', async () => {
    const authFixer = lagAuthFixer(authAbortedResult);
    httpUtils.configureAuthFixer(authFixer);
    const controller = new AbortController();
    controller.abort();
    vi.spyOn(axios, 'get').mockRejectedValue(lagAxiosError(401, { location: '/oauth2/login' }));

    await expect(
      httpUtils.get('/k9/sak/api/test', errorNotifier, { signal: controller.signal }),
    ).rejects.toBeInstanceOf(CanceledError);
  });

  it('skal ikkje starte innlogging ved 401 utan location', async () => {
    const authFixer = lagAuthFixer(authSuccessResult);
    httpUtils.configureAuthFixer(authFixer);
    const error = lagAxiosError(401);
    vi.spyOn(axios, 'get').mockRejectedValue(error);

    await expect(httpUtils.get('/k9/sak/api/test', errorNotifier)).rejects.toBe(error);
    expect(authFixer.authenticate).not.toHaveBeenCalled();
    expect(errorNotifier).toHaveBeenCalledWith(error);
  });
});
