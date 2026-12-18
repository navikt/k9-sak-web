import { ExtendedApiError } from '@k9-sak-web/backend/shared/errorhandling/ExtendedApiError.js';
import { isAbortedFetchError } from '@k9-sak-web/backend/shared/isAbortedFetchError.js';
import { init, type InitOptions } from '@nais/apm';
import { AxiosError } from 'axios';

// Sidan vi legger til preserveOriginalError i initApm skal feilhendelser rapportert ha originalError satt.
type WithOriginalError = {
  originalError: Error;
};

/** Typen på innslaget beforeSend får inn frå faro. */
type BeforeSendItem = Parameters<NonNullable<InitOptions['beforeSend']>>[0];

export const maskerAktørIdITelemetri = <T extends object>(telemetri: T): T => {
  const kopi = structuredClone(telemetri);
  const besøkt = new WeakSet<object>();
  const masker = (objekt: object) => {
    if (besøkt.has(objekt)) return;
    besøkt.add(objekt);

    for (const [nøkkel, verdi] of Object.entries(objekt)) {
      if (typeof verdi === 'string') {
        const maskert = verdi
          .replace(/(\/k9\/web\/aktoer\/)[^/?#\s"'<>[\]\\]+/g, '$1[redacted]')
          .replace(/([?&]aktoerId=)[^&#\s"'<>[\]\\]+/gi, '$1[redacted]');
        if (maskert !== verdi) Reflect.set(objekt, nøkkel, maskert);
      } else if (verdi !== null && typeof verdi === 'object') {
        masker(verdi);
      }
    }
  };

  masker(kopi);
  return kopi;
};

/**
 * Sjekkar om payload på eit beforeSend innslag har originalError satt, slik at vi kan bruke den opphavlege Error
 * instansen (feks for å sjekke om feilen skal rapporterast).
 */
export const hasOriginalError = (
  item: BeforeSendItem,
): item is BeforeSendItem & { payload: BeforeSendItem['payload'] & WithOriginalError } => {
  if (item.payload == null || typeof item.payload !== 'object') {
    return false;
  }
  const { originalError } = item.payload as { originalError?: unknown };
  return originalError instanceof Error;
};

// Vi ønsker ikkje å rapportere alle feil til apm, feks viss har utgått sesjon eller kallet vart avbrote (feks ved
// bytte av fane). Legg til fleire her ved behov.
export const shouldNotReportToApm = (error: Error | null): boolean => {
  if (isAbortedFetchError(error)) {
    return true;
  }
  const apiError = ExtendedApiError.findInError(error);
  if (apiError != null) {
    return apiError.isUnauthorized;
  }
  return false;
};

const randomErrorId = (): string =>
  typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
    ? crypto.randomUUID()
    : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;

/**
 * Unik id for denne sidelastinga. Blir lagt på alle feil rapportert til apm, slik at vi kan søke opp alle feil ein
 * bruker har fått sidan sist reload ved oppslag på denne id i nais apm.
 */
export const loadedErrorId = randomErrorId();

// Følger cause-kjeden, siden feilen kan være pakket inn (f.eks. med React-komponentstakk fra ErrorBoundary).
const findAxiosError = (error: unknown): AxiosError | null => {
  if (error instanceof AxiosError) {
    return error;
  }
  if (error instanceof Error && error.cause != null) {
    return findAxiosError(error.cause);
  }
  return null;
};

/**
 * Lagar ein ny context med ekstra informasjon lagt til. Alle exception innslag får loadedErrorId, og viss
 * vi har originalError hentar vi i tillegg ut nyttig informasjon frå den (status og navCallid frå api-kall).
 *
 * Legg gjerne til meir her seinare, men pass på at ikkje sensitiv info blir sendt til apm.
 */
export const enrichApmErrorContext = (
  context: Record<string, string> | undefined,
  error: Error | null,
): Record<string, string> => {
  const enriched: Record<string, string> = { ...context, loadedErrorId };
  const extendedApiError = ExtendedApiError.findInError(error);
  const axiosError = findAxiosError(error);
  if (extendedApiError != null) {
    if (extendedApiError.navCallid != null) {
      enriched['navCallid'] = extendedApiError.navCallid;
    }
    if (extendedApiError.status !== undefined) {
      enriched['status'] = `${extendedApiError.status}`;
    }
  } else if (axiosError != null) {
    if (axiosError.response?.status != null) {
      enriched['status'] = `${axiosError.response.status}`;
    }
  }
  return enriched;
};

const beforeSend: NonNullable<InitOptions['beforeSend']> = item => {
  let payload = item.payload;
  if (item.type === 'exception') {
    let originalError: Error | null = null;
    if (hasOriginalError(item)) {
      const { originalError: feil, ...feilpayload } = item.payload;
      originalError = feil;
      payload = feilpayload;
    }
    if (shouldNotReportToApm(originalError)) {
      return null;
    }
    const context = 'context' in payload ? payload.context : undefined;
    payload = { ...payload, context: enrichApmErrorContext(context, originalError) };
  }
  return maskerAktørIdITelemetri({ ...item, payload });
};

/** Nais app namn for frontend appane våre */
export type ApmApp = 'k9-sak-web' | 'ung-sak-web' | 'aktivitetspenger-sak-web';

interface InitApmOptions {
  app: ApmApp;
}

/**
 * Bruk denne funksjon istadenfor init funksjon frå @nais/apm direkte, for å få loadedErrorId med på exceptions.
 */
export function initApm({ app }: InitApmOptions) {
  const namespace = 'k9saksbehandling';
  init({
    namespace,
    app,
    tracing: true,
    devConsoleEcho: false,
    beforeSend,
    faro: {
      preserveOriginalError: true,
    },
  });
}
