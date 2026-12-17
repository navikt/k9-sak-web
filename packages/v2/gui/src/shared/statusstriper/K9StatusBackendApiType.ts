import type { BackendTilhørighet } from '../../utils/BackendTilhørighet.js';
import type { AndreSakerPåSøkerBackendApi } from './andreSakerPaSokerStripe/AndreSakerPåSøkerStripe.js';
import type { GosysoppgaverBackendApi } from './gosysstripe/Gosysstripe.js';
import type { MerknaderBackendApi } from './MerknaderBackendApi.js';
import type { PunsjoppgaverBackendApi } from './punsjstripe/Punsjstripe.js';

export type K9StatusBackendApiType = AndreSakerPåSøkerBackendApi &
  GosysoppgaverBackendApi &
  MerknaderBackendApi &
  PunsjoppgaverBackendApi &
  BackendTilhørighet;
