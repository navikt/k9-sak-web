import type { OutgoingHttpHeaders } from 'node:http';

// Modulen skal ikke ha runtime-imports, slik at testene kan kjøres fra rot-vitest uten server/node_modules.
// @navikt/oasis sendes derfor inn som TokenKlient.

export type OboFeil = 'mangler-token' | 'ugyldig-token' | 'obo-feilet';

/** `årsak` er feilen fra oasis, til logging. Den inneholder aldri tokenet. */
export type OboResultat = { ok: true; token: string } | { ok: false; feil: OboFeil; årsak?: Error };

const somError = (e: unknown): Error => (e instanceof Error ? e : new Error(String(e)));

/** Delen av @navikt/oasis vi bruker. */
export interface TokenKlient {
  validateToken(token: string): Promise<{ ok: true } | { ok: false; error: Error }>;
  requestOboToken(token: string, scope: string): Promise<{ ok: true; token: string } | { ok: false; error: Error }>;
}

export interface FeilSvar {
  status: number;
  location?: string;
}

// RFC 6750: skjemaet skiller ikke mellom store og små bokstaver, og tokenet er token68.
const bearerToken = /^Bearer +([A-Za-z0-9\-._~+/]+=*)$/i;

const legitimasjonsheadere = new Set(['authorization', 'cookie']);

/**
 * Henter OBO-token til backenden med `scope`, på vegne av brukeren i Authorization-headeren fra Wonderwall.
 *
 * Nais anbefaler at appen alltid validerer tokenet selv, så proxyen stoler ikke på at Wonderwall har gjort det.
 * Kaster klienten et unntak, blir det et vanlig feilresultat.
 */
export const hentOboToken = async (
  authorization: string | undefined,
  scope: string,
  klient: TokenKlient,
): Promise<OboResultat> => {
  const token = authorization?.trim().match(bearerToken)?.[1];
  if (token === undefined) {
    return { ok: false, feil: 'mangler-token' };
  }

  try {
    const validering = await klient.validateToken(token);
    if (!validering.ok) {
      return { ok: false, feil: 'ugyldig-token', årsak: validering.error };
    }
  } catch (e) {
    return { ok: false, feil: 'ugyldig-token', årsak: somError(e) };
  }

  try {
    const obo = await klient.requestOboToken(token, scope);
    return obo.ok ? { ok: true, token: obo.token } : { ok: false, feil: 'obo-feilet', årsak: obo.error };
  } catch (e) {
    return { ok: false, feil: 'obo-feilet', årsak: somError(e) };
  }
};

/**
 * Gjør headerne klare for kall til backend med OBO-token.
 *
 * Brukerens token og Wonderwall-cookien skal aldri nå backend. Headernavn sammenlignes uten hensyn til store og små
 * bokstaver, så ingen variant slipper gjennom.
 */
export const settOboLegitimasjon = (headers: OutgoingHttpHeaders, oboToken: string): void => {
  for (const navn of Object.keys(headers)) {
    if (legitimasjonsheadere.has(navn.toLowerCase())) {
      delete headers[navn];
    }
  }
  headers['authorization'] = `Bearer ${oboToken}`;
};

/**
 * Svaret proxyen gir når den ikke får OBO-token.
 *
 * Bare mangler-token og ugyldig-token kan løses med ny innlogging. Feiler OBO, hjelper ikke ny innlogging, og
 * Location ville bare gitt en løkke med innloggingsvinduer.
 */
export const feilSvar = (feil: OboFeil, loginPath: string): FeilSvar => {
  switch (feil) {
    case 'mangler-token':
    case 'ugyldig-token':
      return { status: 401, location: loginPath };
    case 'obo-feilet':
      return { status: 502 };
    default:
      return feil satisfies never;
  }
};
