import { describe, expect, it } from 'vitest';
import { authSuccessResult, type AuthFixApi } from '../auth/AuthFixApi.js';
import { ClientConfigHelper } from './ClientConfigHelper.js';

const authFixer: AuthFixApi = {
  authenticate: async () => authSuccessResult,
  shouldWaitForAuthentication: false,
  authenticationDone: async () => {},
};

describe('ClientConfigHelper.latestRequest', () => {
  it('gir requesten som ble sendt på nytt etter 401 for POST med body', async () => {
    const helper = new ClientConfigHelper(authFixer);
    const original = await helper.requestInterceptor(
      new Request('https://k9.example/k9/sak/api/noe', { method: 'POST', body: '{}' }),
    );
    // Body er brukt av første forsøk
    await original.text();
    const sendteRequester: Request[] = [];
    const fetcher = async (request: Request) => {
      request.headers.set('traceparent', `00-${'a'.repeat(32)}-${'b'.repeat(16)}-01`);
      sendteRequester.push(request);
      return new Response(null, { status: 500 });
    };

    const response = await helper.responseInterceptor(new Response(null, { status: 401 }), original, fetcher);

    expect(response.status).toBe(500);
    expect(sendteRequester).toHaveLength(1);
    const siste = helper.latestRequest(original);
    expect(siste).toBe(sendteRequester[0]);
    expect(siste).not.toBe(original);
    expect(siste.headers.get('traceparent')).toBe(`00-${'a'.repeat(32)}-${'b'.repeat(16)}-01`);
    expect(original.headers.get('traceparent')).toBeNull();
  });

  it('gir original request når den ikke er sendt på nytt', () => {
    const helper = new ClientConfigHelper(authFixer);
    const request = new Request('https://k9.example/k9/sak/api/noe');
    expect(helper.latestRequest(request)).toBe(request);
  });
});
