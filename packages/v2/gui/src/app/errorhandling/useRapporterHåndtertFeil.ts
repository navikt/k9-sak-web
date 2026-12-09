import { useEffect } from 'react';
import { captureHandledException } from './apm.js';

// Ligger utenfor komponenten, så samme feil ikke rapporteres på nytt når komponenten mountes igjen
const rapporterteFeil = new WeakSet<Error>();

/**
 * Rapporterer en feil som komponenten viser selv (f.eks. fra useQuery med throwOnError: false) til apm som håndtert.
 * Hvert feilobjekt rapporteres bare én gang.
 */
export const useRapporterHåndtertFeil = (error: Error | null, handledBy: string): void => {
  useEffect(() => {
    if (error != null && !rapporterteFeil.has(error)) {
      rapporterteFeil.add(error);
      captureHandledException(error, { handledBy });
    }
  }, [error, handledBy]);
};
