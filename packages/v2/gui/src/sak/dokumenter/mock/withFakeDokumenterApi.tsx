import type { Decorator } from '@storybook/react';
import type { DokumenterApi } from '../api/DokumenterApi.js';
import { DokumenterApiContext } from '../api/DokumenterApiContext.js';
import { backendNavn } from '@k9-sak-web/gui/utils/BackendTilhørighet.js';

export const withFakeDokumenterApi =
  (
    hentVurderingerAvMottatteInntektsmeldinger: DokumenterApi['hentVurderingerAvMottatteInntektsmeldinger'] = () =>
      Promise.resolve({ vurderinger: [] }),
    hentModiaLenke: DokumenterApi['hentModiaLenke'] = () =>
      Promise.resolve('https://modiapersonoversikt.intern.dev.nav.no/?sokFnrCode=fake-kode'),
  ): Decorator =>
  Story => {
    const fakeDokumenterApi: DokumenterApi = {
      backend: backendNavn.k9sak,
      hentVurderingerAvMottatteInntektsmeldinger,
      hentModiaLenke,
    };

    return (
      <DokumenterApiContext value={fakeDokumenterApi}>
        <Story />
      </DokumenterApiContext>
    );
  };
