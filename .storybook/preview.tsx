import '@fpsak-frontend/assets/styles/global.css';
import { configureK9KlageClient } from '@k9-sak-web/backend/k9klage/configureK9KlageClient.js';
import { configureK9SakClient } from '@k9-sak-web/backend/k9sak/configureK9SakClient.js';
import { configureK9TilbakeClient } from '@k9-sak-web/backend/k9tilbake/configureK9TilbakeClient.js';
import { withQueryClientProvider } from '@k9-sak-web/gui/storybook/decorators/withQueryClientProvider.js';
import { switchOnTestMode } from '@k9-sak-web/rest-api';
import configureStore from '@k9-sak-web/sak-app/src/configureStore';
import { Theme } from '@navikt/ds-react/Theme';
import '@navikt/ft-plattform-komponenter/dist/style.css';
import { Preview } from '@storybook/react-vite';
import { setupWorker } from 'msw/browser';
import { mswLoader } from 'msw-storybook-addon/csf3';
import { Provider } from 'react-redux';
import { MemoryRouter } from 'react-router';

const { VITE_LOCAL_STORYBOOK } = import.meta.env;

switchOnTestMode();

// Mock AuthFixApi for Storybook
const mockAuthFixer = {
  authenticate: async () => ({ isAuthenticated: true, popupClosed: true, aborted: false as const }),
  shouldWaitForAuthentication: false,
  authenticationDone: async () => {},
};

// Configure backend clients for Storybook
configureK9SakClient(mockAuthFixer as any);
configureK9KlageClient(mockAuthFixer as any);
configureK9TilbakeClient(mockAuthFixer as any);

const loadMsw = mswLoader(async () => {
  const worker = setupWorker();
  await worker.start({
    onUnhandledFrame: 'bypass',
    quiet: true,
    serviceWorker: {
      url: VITE_LOCAL_STORYBOOK ? '/mockServiceWorker.js' : '/k9-sak-web/mockServiceWorker.js',
    },
  });
  return worker;
});

const preview: Preview = {
  parameters: {
    margin: '40px',
    options: {
      storySort: (a, b) => {
        if (a.title === b.title && a.type !== b.type) return a.type === 'docs' ? -1 : 1;
        return `${a.title}/${a.name}`.localeCompare(`${b.title}/${b.name}`, 'nb', {
          numeric: true,
          sensitivity: 'base',
        });
      },
    },
    docs: {
      autodocs: true,
    },
    a11y: {
      test: 'off',
    },
  },
  decorators: [
    withQueryClientProvider(),
    Story => {
      const store = configureStore();
      return (
        <Provider store={store}>
          <MemoryRouter>
            <Theme theme="light">
              <Story />
            </Theme>
          </MemoryRouter>
        </Provider>
      );
    },
    // Decorator som legger på ekstra margin. Kan overstyrast med parameter på komponentnivå/enkeltstories ved behov.
    // Feks viss ein lager stories for komponenter som skal vise på toppnivå på sida kan det vere lurt å sette parameter
    // layout: "fullscreen", som også fjerner margin her.
    (Story, { parameters }) => {
      return parameters.margin !== null && parameters.layout !== 'fullscreen' ? (
        <div style={{ margin: parameters.margin }}>
          <Story />
        </div>
      ) : (
        <Story />
      );
    },
  ],

  loaders: [
    async context => {
      await loadMsw(context);
      await waitForActivatedServiceWorker();
    },
  ],

  tags: ['autodocs'],
};

const waitForActivatedServiceWorker = async () => {
  // Wait for the worker to be loaded
  const serviceWorker =
    navigator.serviceWorker.controller ||
    (await new Promise((resolve, reject) => {
      let triesLeft = 10;

      const fn = () => {
        if (navigator.serviceWorker.controller) {
          resolve(navigator.serviceWorker.controller);
        } else {
          triesLeft -= 1;

          if (triesLeft === 0) {
            reject(new Error('Timed out waiting for service worker'));
          } else {
            setTimeout(fn, 100);
          }
        }
      };

      setTimeout(fn, 100);
    }));

  if (!serviceWorker) {
    throw new Error('No service worker found');
  }

  // Make sure the worker is actually ready to go
  if (serviceWorker.state !== 'activated') {
    await new Promise<void>(resolve => {
      const fn = (e: Event) => {
        if (e.target && 'state' in e.target && e.target.state === 'activated') {
          serviceWorker.removeEventListener('statechange', fn);
          resolve();
        }
      };

      serviceWorker.addEventListener('statechange', fn);
    });
  }
};

export default preview;
