import NotificationMapper from './NotificationMapper';
import RequestRunner, { REQUEST_POLLING_CANCELLED } from './RequestRunner';
import AsyncPollingStatus from './asyncPollingStatus';

class NotificationHelper {
  mapper: NotificationMapper;

  requestStartedCallback = vi.fn();

  requestFinishedCallback = vi.fn();

  requestErrorCallback = vi.fn();

  statusRequestStartedCallback = vi.fn();

  statusRequestFinishedCallback = vi.fn();

  updatePollingMessageCallback = vi.fn();

  addPollingTimeoutEventHandler = vi.fn();

  constructor() {
    const mapper = new NotificationMapper();
    mapper.addRequestStartedEventHandler(this.requestStartedCallback);
    mapper.addRequestFinishedEventHandler(this.requestFinishedCallback);
    mapper.addRequestErrorEventHandlers(this.requestErrorCallback);
    mapper.addStatusRequestStartedEventHandler(this.statusRequestStartedCallback);
    mapper.addStatusRequestFinishedEventHandler(this.statusRequestFinishedCallback);
    mapper.addUpdatePollingMessageEventHandler(this.updatePollingMessageCallback);
    this.mapper = mapper;
  }
}

import HttpClientApi from '../HttpClientApiTsType';

const httpClientGeneralMock: HttpClientApi = {
  get: () => Promise.reject(new Error('Ikkje implementert i mock')),
  post: () => Promise.reject(new Error('Ikkje implementert i mock')),
  put: () => Promise.reject(new Error('Ikkje implementert i mock')),
  getBlob: () => Promise.reject(new Error('Ikkje implementert i mock')),
  postBlob: () => Promise.reject(new Error('Ikkje implementert i mock')),
  getAsync: () => Promise.reject(new Error('Ikkje implementert i mock')),
  postAsync: () => Promise.reject(new Error('Ikkje implementert i mock')),
  putAsync: () => Promise.reject(new Error('Ikkje implementert i mock')),
};

describe('RequestRunner', () => {
  const HTTP_ACCEPTED = 202;
  const defaultConfig = {
    maxPollingLimit: undefined,
  };

  it('skal hente data via get-kall', async () => {
    const response = {
      data: 'data',
      status: 200,
      headers: {
        location: '',
      },
    };
    const httpClientMock = {
      ...httpClientGeneralMock,
      get: () => Promise.resolve(response),
    };

    const process = new RequestRunner(httpClientMock, httpClientMock.get, 'behandling', defaultConfig);
    const notificationHelper = new NotificationHelper();
    process.setNotificationEmitter(notificationHelper.mapper.getNotificationEmitter());
    const params = {
      behandlingId: 1,
    };

    const result = await process.start(params);

    expect(result).toStrictEqual({ payload: 'data' });
    expect(notificationHelper.requestStartedCallback.mock.calls.length).toBe(1);
    expect(notificationHelper.requestFinishedCallback.mock.calls.length).toBe(1);
    expect(notificationHelper.requestFinishedCallback.mock.calls[0][0]).toBe('data');
    expect(notificationHelper.requestErrorCallback.mock.calls.length).toBe(0);
  });

  it('skal utføre long-polling request som når maks polling-forsøk', async () => {
    const response = {
      data: 'data',
      status: 200,
      headers: {
        location: '',
      },
    };

    const allGetResults = [
      {
        ...response,
        data: {
          status: AsyncPollingStatus.PENDING,
          message: 'Polling continues',
          pollIntervalMillis: 0,
        },
      },
      {
        ...response,
        data: {
          status: AsyncPollingStatus.PENDING,
          message: 'Polling reached the maximum wait time',
          pollIntervalMillis: 0,
        },
      },
    ];

    const httpClientMock = {
      ...httpClientGeneralMock,
      getAsync: () =>
        Promise.resolve({
          ...response,
          status: HTTP_ACCEPTED,
          headers: {
            location: 'http://polling.url',
          },
        }),
      get: () => Promise.resolve(allGetResults.shift()!),
    };

    const params = {
      behandlingId: 1,
    };

    const config = {
      ...defaultConfig,
      maxPollingLimit: 2,
    };

    const process = new RequestRunner(httpClientMock, httpClientMock.getAsync, 'behandling', config);
    const notificationHelper = new NotificationHelper();
    process.setNotificationEmitter(notificationHelper.mapper.getNotificationEmitter());

    await expect(process.start(params)).rejects.toMatchObject({
      message: 'Polling reached the maximum wait time',
    });

    expect(notificationHelper.requestStartedCallback.mock.calls.length).toBe(1);
    expect(notificationHelper.statusRequestStartedCallback.mock.calls.length).toBe(2);
    expect(notificationHelper.statusRequestFinishedCallback.mock.calls.length).toBe(2);
    expect(notificationHelper.updatePollingMessageCallback.mock.calls.length).toBe(2);
    expect(notificationHelper.updatePollingMessageCallback.mock.calls[1][0]).toBe(
      'Polling reached the maximum wait time',
    );
  });

  it('skal utføre long-polling request som en så avbryter manuelt', async () => {
    const response = {
      data: 'data',
      status: 200,
      headers: {
        location: '',
      },
    };

    const httpClientMock = {
      ...httpClientGeneralMock,
      getAsync: () =>
        Promise.resolve({
          ...response,
          status: HTTP_ACCEPTED,
          headers: {
            location: 'test',
          },
        }),
      get: () =>
        Promise.resolve({
          ...response,
          data: {
            status: AsyncPollingStatus.PENDING,
            message: 'Polling continues',
            pollIntervalMillis: 0,
          },
        }),
    };

    const params = {
      behandlingId: 1,
    };

    const process = new RequestRunner(httpClientMock, httpClientMock.getAsync, 'behandling', defaultConfig);
    const mapper = new NotificationMapper();
    // Etter en runde med polling vil en stoppe prosessen via event
    mapper.addUpdatePollingMessageEventHandler(() => {
      process.cancel();
      return Promise.resolve('');
    });
    process.setNotificationEmitter(mapper.getNotificationEmitter());

    const resResponse = await process.start(params);

    expect(resResponse).toStrictEqual({ payload: REQUEST_POLLING_CANCELLED });
  });

  it('skal hente data med nullverdi', async () => {
    const response = {
      data: null,
      status: 200,
      headers: {
        location: '',
      },
    };

    const httpClientMock = {
      ...httpClientGeneralMock,
      get: () => Promise.resolve(response),
    };

    const process = new RequestRunner(httpClientMock, httpClientMock.get, 'behandling', defaultConfig);
    const notificationHelper = new NotificationHelper();
    process.setNotificationEmitter(notificationHelper.mapper.getNotificationEmitter());
    const params = {
      behandlingId: 1,
    };

    const result = await process.start(params);

    expect(result).toStrictEqual({ payload: undefined });
    expect(notificationHelper.requestFinishedCallback.mock.calls[0][0]).toBe(null);
  });
  describe('polling location', () => {
    it('skal følgje absolutt polling location relativt til eigen origin', async () => {
      const get = vi.fn().mockResolvedValue({ data: 'resultat', status: 200, headers: {} });
      const httpClientMock = {
        ...httpClientGeneralMock,
        getAsync: () =>
          Promise.resolve({
            data: undefined,
            status: HTTP_ACCEPTED,
            headers: {
              location: 'https://k9-sak.prod-fss-pub.nais.io/k9/sak/api/behandling/status?uuid=1&gruppe=2',
            },
          }),
        get,
      };

      const process = new RequestRunner(httpClientMock, httpClientMock.getAsync, 'behandling', defaultConfig);
      process.setNotificationEmitter(new NotificationHelper().mapper.getNotificationEmitter());

      const result = await process.start({ behandlingId: 1 });

      expect(result).toStrictEqual({ payload: 'resultat' });
      expect(get).toHaveBeenCalledWith('/k9/sak/api/behandling/status?uuid=1&gruppe=2');
    });

    it('skal hente behandling frå relativ location i responskroppen når oppgåva er halted', async () => {
      const haltedError = {
        response: {
          status: 418,
          data: {
            status: AsyncPollingStatus.HALTED,
            location: 'https://k9-sak.prod-fss-pub.nais.io/k9/sak/api/behandlinger?behandlingUuid=1',
          },
        },
      };
      const get = vi
        .fn()
        .mockRejectedValueOnce(haltedError)
        .mockResolvedValueOnce({ data: { taskStatus: 'HALTED' }, status: 200, headers: {} });
      const httpClientMock = {
        ...httpClientGeneralMock,
        getAsync: () =>
          Promise.resolve({
            data: undefined,
            status: HTTP_ACCEPTED,
            headers: { location: '/k9/sak/api/behandling/status?uuid=1' },
          }),
        get,
      };
      const errorNotifier = vi.fn();

      const process = new RequestRunner(httpClientMock, httpClientMock.getAsync, 'behandling', defaultConfig);
      process.setNotificationEmitter(new NotificationHelper().mapper.getNotificationEmitter());
      process.setErrorNotifier(errorNotifier);

      const result = await process.start({ behandlingId: 1 });

      expect(result).toStrictEqual({ payload: { taskStatus: 'HALTED' } });
      expect(get).toHaveBeenNthCalledWith(1, '/k9/sak/api/behandling/status?uuid=1');
      expect(get).toHaveBeenNthCalledWith(2, '/k9/sak/api/behandlinger?behandlingUuid=1');
      expect(errorNotifier).toHaveBeenCalledWith(haltedError);
    });
  });

  describe('401 med location', () => {
    const openMock = vi.mocked(window.open);

    beforeEach(() => {
      vi.useFakeTimers();
      openMock.mockReset();
      openMock.mockReturnValue({ closed: true } as Window);
    });

    afterEach(() => {
      openMock.mockReset();
      vi.useRealTimers();
    });

    const startMed401 = async (location: string) => {
      const restMethod = vi
        .fn()
        .mockRejectedValueOnce({ response: { status: 401, headers: { location } } })
        .mockResolvedValueOnce({ data: 'data', status: 200, headers: {} });
      const process = new RequestRunner(httpClientGeneralMock, restMethod, 'behandling', defaultConfig);
      process.setNotificationEmitter(new NotificationHelper().mapper.getNotificationEmitter());
      const resultPromise = process.start({ behandlingId: 1 });
      await vi.advanceTimersByTimeAsync(500);
      const result = await resultPromise;
      return { result, restMethod };
    };

    it('skal opne popup med redirectTo for innlogging via backend', async () => {
      const { result, restMethod } = await startMed401('/k9/sak/resource/login?original=%2Fk9%2Fsak%2Fapi');

      expect(openMock).toHaveBeenCalledWith(
        '/k9/sak/resource/login?original=%2Fk9%2Fsak%2Fapi&redirectTo=/k9/web/close',
        undefined,
        'height=600,width=800',
      );
      expect(restMethod).toHaveBeenCalledTimes(2);
      expect(result).toStrictEqual({ payload: 'data' });
    });

    it('skal opne popup med overskriven redirect for Wonderwall', async () => {
      const { result } = await startMed401('/oauth2/login?redirect=%2Fk9%2Fweb%2Ffagsak%2F123');

      expect(openMock).toHaveBeenCalledTimes(1);
      const url = new URL(`${openMock.mock.calls[0]![0]}`);
      expect(url.origin).toEqual(window.location.origin);
      expect(url.pathname).toEqual('/oauth2/login');
      expect(url.searchParams.getAll('redirect')).toEqual(['/k9/web/close']);
      expect(url.searchParams.has('redirectTo')).toBe(false);
      expect(result).toStrictEqual({ payload: 'data' });
    });

    it('skal gjere absolutt login location frå backend relativ', async () => {
      await startMed401('https://k9-sak.prod-fss-pub.nais.io/k9/sak/resource/login?original=x');

      expect(openMock).toHaveBeenCalledWith(
        '/k9/sak/resource/login?original=x&redirectTo=/k9/web/close',
        undefined,
        'height=600,width=800',
      );
    });
  });
});
