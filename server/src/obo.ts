import type { OutgoingHttpHeaders } from 'node:http';

// Modulen skal ikke ha runtime-imports, slik at testene kan kjøres fra rot-vitest uten server/node_modules.
// @navikt/oasis sendes derfor inn som TokenKlient.

export type OboFeil = 'mangler-token' | 'ugyldig-token' | 'obo-feilet';

export type OboResultat = { ok: true; token: string } | { ok: false; feil: OboFeil };

/** Delen av @navikt/oasis vi bruker. */
export interface TokenKlient {
  validateToken(token: string): Promise<{ ok: true } | { ok: false; error: Error }>;
  requestOboToken(token: string, scope: string): Promise<{ ok: true; token: string } | { ok: false; error: Error }>;
}

export interface FeilSvar {
  status: number;
  location?: string;
}

/**
 * Henter OBO-token til backenden med `scope`, på vegne av brukeren i Authorization-headeren fra Wonderwall.
 *
 * TODO rød sone: implementer. Krav står i obo.spec.ts.
 */
export const hentOboToken = async (
  _authorization: string | undefined,
  _scope: string,
  _klient: TokenKlient,
): Promise<OboResultat> => {
  throw new Error('hentOboToken er ikke implementert');
};

/**
 * Gjør headerne klare for kall til backend med OBO-token.
 *
 * TODO rød sone: implementer. Krav står i obo.spec.ts.
 */
export const settOboLegitimasjon = (_headers: OutgoingHttpHeaders, _oboToken: string): void => {
  throw new Error('settOboLegitimasjon er ikke implementert');
};

/**
 * Svaret proxyen gir når den ikke får OBO-token.
 *
 * TODO rød sone: implementer. Krav står i obo.spec.ts.
 */
export const feilSvar = (_feil: OboFeil, _loginPath: string): FeilSvar => {
  throw new Error('feilSvar er ikke implementert');
};
