import axios, { AxiosError, AxiosRequestConfig, AxiosResponse, CanceledError } from 'axios';
import { addLegacySerializerOption } from '@k9-sak-web/gui/utils/axios/axiosUtils.js';
import { blobToText, isOfTypeBlob } from '@k9-sak-web/gui/app/errorhandling/legacycompat/blobResponseHelper.js';
import { BlobResponseAxiosError } from '@k9-sak-web/gui/app/errorhandling/legacycompat/BlobResponseAxiosError.js';
import { generateNavCallidHeader } from '@k9-sak-web/backend/shared/instrumentation/navCallid.js';
import type { AuthFixApi } from '@k9-sak-web/backend/shared/auth/AuthFixApi.js';
import { AuthAbortedError } from '@k9-sak-web/backend/shared/auth/AuthAbortedError.js';
import { resolveLoginURL, withRedirectToCurrentLocation } from '@k9-sak-web/backend/shared/auth/resolveLoginURL.js';

// Legg til Nav-Callid-header (i tillegg til legacy serializer-option) slik at forespørslar herifrå
// kan sporast på tvers av tenester på lik linje med forespørslar via rest-api-klienten.
const buildRequestConfig = (requestConfig?: AxiosRequestConfig): AxiosRequestConfig => {
  const { headerName, headerValue } = generateNavCallidHeader();
  const config = addLegacySerializerOption(requestConfig);
  return { ...config, headers: { ...config.headers, [headerName]: headerValue } };
};

let authFixer: AuthFixApi | null = null;

/**
 * Når authFixer er satt blir 401 med Location-header handtert med innlogging i popup, og kallet blir prøvd på nytt
 * etter vellukka innlogging. Brukaren blir då verande på sida, så skjemadata ikkje går tapt.
 */
export const configureAuthFixer = (fixer: AuthFixApi | null): void => {
  authFixer = fixer;
};

const resolveUnauthorizedLocation = (error: unknown): string | null => {
  if (error instanceof AxiosError && error.response?.status === 401) {
    const location = error.response.headers?.location;
    if (typeof location === 'string' && location.length > 0) {
      return location;
    }
  }
  return null;
};

async function requestWithAuthRetry<R>(request: () => Promise<R>, requestConfig?: AxiosRequestConfig): Promise<R> {
  try {
    return await request();
  } catch (error) {
    const fixer = authFixer;
    const location = resolveUnauthorizedLocation(error);
    if (fixer == null || location == null) {
      throw error;
    }
    const signal = requestConfig?.signal instanceof AbortSignal ? requestConfig.signal : undefined;
    const failedResponse = new Response(null, { status: 401, headers: { Location: location } });
    const authResult = await fixer.authenticate(failedResponse, signal ?? new AbortController().signal);
    if (authResult.isAuthenticated) {
      return request();
    }
    if (signal?.aborted) {
      throw new CanceledError();
    }
    throw new AuthAbortedError(withRedirectToCurrentLocation(resolveLoginURL(location)), fixer);
  }
}

async function resolveErrorType(error: unknown): Promise<Error> {
  if (error instanceof AxiosError && isOfTypeBlob(error)) {
    const responseData = error.response?.data;
    if (responseData instanceof Blob) {
      const text = await blobToText(responseData);
      return new BlobResponseAxiosError(error, text);
    }
  }
  return error instanceof Error ? error : new Error(String(error));
}

export async function get<T>(
  url: string,
  errorNotifier: (error: Error) => void,
  requestConfig?: AxiosRequestConfig,
): Promise<T> {
  try {
    const response: AxiosResponse<T> = await requestWithAuthRetry(
      () => axios.get<T>(url, buildRequestConfig(requestConfig)),
      requestConfig,
    );
    return response.data;
  } catch (error) {
    const resolved = await resolveErrorType(error);
    errorNotifier(resolved);
    throw resolved;
  }
}

export async function post<T>(
  url: string,
  body: T,
  errorNotifier: (error: Error) => void,
  requestConfig?: AxiosRequestConfig,
): Promise<any> {
  try {
    const response: AxiosResponse = await requestWithAuthRetry(
      () => axios.post(url, body, buildRequestConfig(requestConfig)),
      requestConfig,
    );
    return response.data;
  } catch (error) {
    const resolved = await resolveErrorType(error);
    errorNotifier(resolved);
    throw resolved;
  }
}
