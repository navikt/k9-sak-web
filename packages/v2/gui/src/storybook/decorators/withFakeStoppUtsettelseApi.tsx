import type { Decorator } from '@storybook/react-vite';
import type { StoppUtsettelseBackendApiType } from '../../sak/meny/stopp-utsettelse/api/StoppUtsettelseBackendApiType.js';
import { StoppUtsettelseApiContext } from '../../sak/meny/stopp-utsettelse/api/StoppUtsettelseApiContext.js';

export const withFakeStoppUtsettelseApi =
  (api: StoppUtsettelseBackendApiType): Decorator =>
  Story => (
    <StoppUtsettelseApiContext value={api}>
      <Story />
    </StoppUtsettelseApiContext>
  );
