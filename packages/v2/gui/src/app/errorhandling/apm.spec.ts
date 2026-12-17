import { AxiosError, AxiosHeaders } from 'axios';
import { enrichApmErrorContext, shouldNotReportToApm } from './apm.js';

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
