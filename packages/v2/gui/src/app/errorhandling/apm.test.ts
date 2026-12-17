import { captureException } from '@nais/apm';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { makeFakeExtendedApiError } from '../../storybook/mocks/fakeExtendedApiError.js';
import { captureHandledException, loadedErrorId } from './apm.js';

vi.mock('@nais/apm', () => ({ captureException: vi.fn(), init: vi.fn() }));

describe('captureHandledException', () => {
  beforeEach(() => vi.clearAllMocks());

  it('rapporterer bare en fast feilmelding og trygg informasjon fra API-feilen', () => {
    const error = makeFakeExtendedApiError({
      status: 404,
      url: 'https://example.test/?behandlingUuid=secret',
      body: { feilmelding: 'sensitiv feilmelding' },
      navCallid: 'CallId_123',
    });

    captureHandledException(error, { handledBy: 'DocumentList' });

    expect(captureException).toHaveBeenCalledExactlyOnceWith(new Error('En håndtert feil oppstod'), {
      context: { handledBy: 'DocumentList', handled: 'true', loadedErrorId, status: '404', navCallid: 'CallId_123' },
    });
  });

  it('rapporterer ikke 401-feil', () => {
    captureHandledException(makeFakeExtendedApiError({ status: 401, url: 'https://example.test/' }));

    expect(captureException).not.toHaveBeenCalled();
  });

  it('rapporterer ikke avbrutte kall', () => {
    captureHandledException(new DOMException('The operation was aborted.', 'AbortError'));

    expect(captureException).not.toHaveBeenCalled();
  });
});
