import { ExtendedApiError } from '@k9-sak-web/backend/shared/errorhandling/ExtendedApiError.js';
import { AxiosError, AxiosHeaders } from 'axios';
import { describe, expect, it } from 'vitest';
import { enrichApmErrorContext, findTraceContext, maskerAktørIdITelemetri, shouldNotReportToApm } from './apm.js';

describe('maskerAktørIdITelemetri', () => {
  it('maskerer aktørruten i sidemetadata og aktørparameteren i nøstede spor', () => {
    const telemetri = {
      meta: { page: { url: 'https://k9.example/k9/web/aktoer/1234567890123?vis=liste#saker' } },
      payload: {
        resourceSpans: [
          {
            attributes: [
              { key: 'url.full', value: { stringValue: '/k9/sak/api/aktoer-info?aktoerId=1234567890123&x=1' } },
            ],
          },
        ],
      },
    };

    const maskert = maskerAktørIdITelemetri(telemetri);

    expect(maskert.meta.page.url).toBe('https://k9.example/k9/web/aktoer/[redacted]?vis=liste#saker');
    expect(maskert.payload.resourceSpans).toEqual([
      { attributes: [{ key: 'url.full', value: { stringValue: '/k9/sak/api/aktoer-info?aktoerId=[redacted]&x=1' } }] },
    ]);
    expect(telemetri.meta.page.url).toContain('1234567890123');
  });

  it('beholder annen informasjon i feilmeldingen', () => {
    const maskert = maskerAktørIdITelemetri({
      message: 'GET "/k9/web/aktoer/1234567890123" feilet; tilbake til /k9/web/fagsak/ABC123',
    });

    expect(maskert.message).toBe('GET "/k9/web/aktoer/[redacted]" feilet; tilbake til /k9/web/fagsak/ABC123');
  });
});

describe('enrichApmErrorContext', () => {
  it('finner status fra AxiosError som er pakket inn som cause', () => {
    const axiosError = new AxiosError('Feil', 'ERR_BAD_RESPONSE', undefined, undefined, {
      status: 500,
      statusText: 'Internal Server Error',
      data: null,
      headers: {},
      config: { headers: new AxiosHeaders() },
    });
    const innpakket = new Error(axiosError.message, { cause: axiosError });

    expect(enrichApmErrorContext(undefined, innpakket)).toMatchObject({ status: '500' });
  });

  it('henter navCallid og url fra AxiosError', () => {
    const axiosError = new AxiosError('Feil', 'ERR_BAD_REQUEST', {
      url: '/k9/sak/api/behandlinger',
      headers: new AxiosHeaders({ 'Nav-Callid': 'CallId_123_456' }),
    });

    expect(enrichApmErrorContext(undefined, axiosError)).toMatchObject({
      navCallid: 'CallId_123_456',
      url: '/k9/sak/api/behandlinger',
    });
  });

  it('henter url fra ExtendedApiError', () => {
    const request = new Request('https://k9.example/k9/formidling/api/brev/maler?sakstype=PSB');
    const feil = new ExtendedApiError(request, new Response(null, { status: 500 }), '', null);

    expect(enrichApmErrorContext(undefined, feil)).toMatchObject({
      url: 'https://k9.example/k9/formidling/api/brev/maler?sakstype=PSB',
      status: '500',
    });
  });
});

describe('findTraceContext', () => {
  const traceId = '4182df54fb68a9644651e7ac6dc1acaf';
  const spanId = '00f067aa0ba902b7';

  it('henter trace-kontekst fra traceparent på requesten til api-feilen', () => {
    const request = new Request('https://k9.example/k9/sak/api/noe', {
      headers: { traceparent: `00-${traceId}-${spanId}-01` },
    });
    const feil = new ExtendedApiError(request, new Response(null, { status: 500 }), '', null);

    expect(findTraceContext(new Error('Innpakket', { cause: feil }))).toEqual({ trace_id: traceId, span_id: spanId });
  });

  it('gir ingen trace-kontekst når requesten mangler gyldig traceparent', () => {
    const request = new Request('https://k9.example/k9/sak/api/noe', { headers: { traceparent: 'ugyldig' } });
    const feil = new ExtendedApiError(request, new Response(null, { status: 500 }), '', null);

    expect(findTraceContext(feil)).toBeUndefined();
  });
});

describe('shouldNotReportToApm', () => {
  it('rapporterer ikke avbrutte kall', () => {
    expect(shouldNotReportToApm(new DOMException('The operation was aborted.', 'AbortError'))).toBe(true);
  });
});
