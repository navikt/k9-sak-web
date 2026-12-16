import { fagsakYtelsesType } from '@k9-sak-web/backend/k9sak/kodeverk/FagsakYtelsesType.js';
import alleKodeverk from '@k9-sak-web/lib/kodeverk/mocks/alleKodeverkV2.json';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { K9sakApiKeys, requestApi } from '../data/k9sakApi';
import AktoerIndex from './AktoerIndex';

vi.mock('../app/useTrackRouteParam', () => ({
  default: () => ({ selected: '123' }),
}));

describe('<AktoerIndex>', () => {
  afterEach(() => {
    requestApi.clearAllMockData();
  });

  it('viser statusnavnet fra et kodeverkobjekt i API-responsen', async () => {
    const aktorInfo = {
      fagsaker: [
        {
          saksnummer: '35425245',
          sakstype: fagsakYtelsesType.PLEIEPENGER_SYKT_BARN,
          status: { kode: 'OPPR', kodeverk: 'FAGSAK_STATUS' },
        },
      ],
    };
    requestApi.mock(K9sakApiKeys.KODEVERK, alleKodeverk);
    requestApi.mock(K9sakApiKeys.AKTOER_INFO, aktorInfo);

    render(
      <MemoryRouter>
        <AktoerIndex />
      </MemoryRouter>,
    );

    expect(await screen.findByText('Pleiepenger sykt barn (35425245) Opprettet')).toBeInTheDocument();
    expect(aktorInfo.fagsaker[0].status).toEqual({ kode: 'OPPR', kodeverk: 'FAGSAK_STATUS' });
  });
});
