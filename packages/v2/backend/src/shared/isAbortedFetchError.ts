const isAbortError = (error: unknown): boolean =>
  error instanceof DOMException && (error.name === 'AbortError' || error.code === DOMException.ABORT_ERR);

// Begrenser hvor dypt cause-kjeden følges, slik at en sirkulær kjede ikke gir uendelig løkke.
const maxDepth = 10;

/**
 * Sjekker om feilen, eller en av feilene i cause-kjeden, kommer av at kallet ble avbrutt. Avbrutte kall gjenkjennes
 * derfor også når de er pakket inn, f.eks. i UserFriendlyError. Følger maks 10 nivåer med cause.
 */
export const isAbortedFetchError = (error: unknown): boolean => {
  let current = error;
  for (let depth = 0; depth <= maxDepth; depth++) {
    if (isAbortError(current)) {
      return true;
    }
    if (!(current instanceof Error)) {
      return false;
    }
    current = current.cause;
  }
  return false;
};
