import { describe, expect, it } from 'vitest';
import { maskerAktørIdITelemetri } from './apm.js';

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
