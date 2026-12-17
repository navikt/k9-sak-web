import { createContext, useContext } from 'react';
import type { K9StatusBackendApiType } from './K9StatusBackendApiType.js';

export const K9StatusApiContext = createContext<K9StatusBackendApiType | null>(null);

export const useK9StatusApi = (): K9StatusBackendApiType => {
  const context = useContext(K9StatusApiContext);
  if (!context) {
    throw new Error('useK9StatusApi må brukes innenfor en K9StatusApiContext');
  }
  return context;
};
