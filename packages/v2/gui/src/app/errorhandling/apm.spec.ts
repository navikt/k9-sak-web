import { AxiosError, AxiosHeaders } from 'axios';
import { describe, expect, it } from 'vitest';
import { enrichApmErrorContext, maskerAktørIdITelemetri, shouldNotReportToApm } from './apm.js';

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
});

describe('shouldNotReportToApm', () => {
  it('rapporterer ikke avbrutte kall', () => {
    expect(shouldNotReportToApm(new DOMException('The operation was aborted.', 'AbortError'))).toBe(true);
  });
});
