import type { OutgoingHttpHeaders } from 'node:http';

// Modulen skal ikke ha runtime-imports, slik at testene kan kjøres fra rot-vitest uten server/node_modules.

/** Stien slik backend mottar den: uten query, og med `..` og `%2e%2e` løst opp. */
export const normalisertSti = (originalUrl: string): string => new URL(originalUrl, 'http://localhost').pathname;

/** Hindrer at `..` eller `%2e%2e` sender en forespørsel ut av prefikset til proxy-ruten. */
export const erInnenforPrefiks = (originalUrl: string, prefiks: string): boolean =>
  normalisertSti(originalUrl).startsWith(`${prefiks}/`);

export const lagLoginLocation = (loginPath: string, originalUrl: string): string =>
  `${loginPath}?original=${encodeURIComponent(originalUrl)}`;

export const fjernLegitimasjon = (headers: OutgoingHttpHeaders): void => {
  delete headers['cookie'];
  delete headers['authorization'];
};

/**
 * Velger X-Forwarded-Host mot backend. Bare vertsnavn i `publicHosts` slipper gjennom, ellers brukes det første.
 * Backend bygger absolutte URL-er, for eksempel Location ved polling, ut fra denne headeren.
 */
export const velgForwardedHost = (kandidater: (string | undefined)[], publicHosts: string[]): string | undefined => {
  for (const kandidat of kandidater) {
    const host = kandidat?.split(',')[0]?.trim().toLowerCase();
    if (host && publicHosts.includes(host)) {
      return host;
    }
  }
  return publicHosts[0];
};

/**
 * Gjør en absolutt URL relativ når verten er backend selv eller en av appens egne verter.
 * Da går neste kall via proxyen og får OBO-token, i stedet for at nettleseren kaller backend direkte.
 */
export const tilRelativLocation = (location: string, kjenteHoster: string[]): string => {
  if (!/^https?:\/\//i.test(location)) {
    return location;
  }
  try {
    const url = new URL(location);
    return kjenteHoster.includes(url.host.toLowerCase()) ? `${url.pathname}${url.search}${url.hash}` : location;
  } catch {
    return location;
  }
};

/**
 * Location fra backend på en OBO-rute. Ved 401 fjernes den, fordi frontend ellers ville åpnet innlogging på nytt
 * i en løkke. Brukeren har gyldig token siden vi fikk OBO-token. Ved andre statuser gjøres den relativ.
 */
export const oboLocation = (
  location: string | undefined,
  status: number,
  kjenteHoster: string[],
): string | undefined => {
  if (location === undefined || status === 401) {
    return undefined;
  }
  return tilRelativLocation(location, kjenteHoster);
};

/**
 * Lager URL til Wonderwall-innlogging med en trygg `redirect`. Godtar bare stier på egne verter.
 * `//` og `/\` avvises, fordi nettleseren tolker dem som en annen vert.
 */
export const lagWonderwallLogin = (
  oboLoginPath: string,
  redirectTo: unknown,
  kjenteHoster: string[],
  fallback: string,
): string => {
  const kandidat = typeof redirectTo === 'string' ? tilRelativLocation(redirectTo, kjenteHoster) : '';
  const trygg = /^\/(?![/\\])/.test(kandidat) && !/[\u0000-\u001f]/.test(kandidat) ? kandidat : fallback;
  return `${oboLoginPath}?redirect=${encodeURIComponent(trygg)}`;
};
