import type { Decorator } from '@storybook/react-vite';
import { K9StatusApiContext } from '../../shared/statusstriper/K9StatusApiContext.js';
import type { K9StatusBackendApiType } from '../../shared/statusstriper/K9StatusBackendApiType.js';

const ingenMerknad = { aktiv: false };
const ingenMerknader = { hastesak: ingenMerknad, utenlandssak: ingenMerknad, direkteutbetaling: ingenMerknad };

// Standardsvarene gir tomme data, så stories bare trenger å overstyre metodene de tester.
const tomK9StatusApi: K9StatusBackendApiType = {
  backend: 'k9sak',
  getAndreSakerPåSøker: () => Promise.resolve([]),
  getUferdigePunsjoppgaver: () => Promise.resolve({}),
  getMerknader: () => Promise.resolve(ingenMerknader),
  getFagsakMerknader: () => Promise.resolve(ingenMerknader),
  getÅpneGosysOppgaver: () => Promise.resolve([]),
};

export const withFakeK9StatusApi =
  (overstyringer: Partial<K9StatusBackendApiType> = {}): Decorator =>
  Story => (
    <K9StatusApiContext value={{ ...tomK9StatusApi, ...overstyringer }}>
      <Story />
    </K9StatusApiContext>
  );
