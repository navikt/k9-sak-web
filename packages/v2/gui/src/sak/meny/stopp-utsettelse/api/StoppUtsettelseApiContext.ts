import { createContext, useContext } from 'react';
import type { StoppUtsettelseBackendApiType } from './StoppUtsettelseBackendApiType.js';

export const StoppUtsettelseApiContext = createContext<StoppUtsettelseBackendApiType | null>(null);

export const useStoppUtsettelseApi = (): StoppUtsettelseBackendApiType => {
  const context = useContext(StoppUtsettelseApiContext);
  if (!context) {
    throw new Error('useStoppUtsettelseApi må brukes innenfor en StoppUtsettelseApiContext');
  }
  return context;
};
