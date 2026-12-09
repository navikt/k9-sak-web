export interface ProxyApi {
  path: string;
  url: string;
  stripPrefix?: boolean;
  preserveHostHeader?: boolean;
  /** Fjerner cookie og authorization før kallet sendes videre. Brukes mot tjenester som ikke skal ha brukerens legitimasjon. */
  stripCredentials?: boolean;
  /** Scope for OBO-token til backend. Når satt, bytter proxyen brukerens token med et OBO-token for backend. */
  scopes?: string;
}

const APP_VARIANTS = {
  K9: 'k9',
  UNG: 'ung',
} as const;

function env(name: string, fallback?: string): string {
  const value = process.env[name];
  if (value) return value;
  if (fallback !== undefined) return fallback;
  console.error(`Missing required environment variable: ${name}`);
  process.exit(1);
}

// APP_VARIANT is set via Dockerfile ARG (k9 or ung).
const appVariant = env('APP_VARIANT');
const erEntenK9EllerUng = appVariant === APP_VARIANTS.K9 || appVariant === APP_VARIANTS.UNG;

if (!erEntenK9EllerUng) {
  console.error(`APP_VARIANT: ${appVariant}. Kan kun være '${APP_VARIANTS.K9}' eller '${APP_VARIANTS.UNG}'.`);
  process.exit(1);
}

// Proxy backend entries. Order matters — more specific paths first.
// Add `scopes` per entry when OBO token exchange is needed.
// Login path used for Location header on intercepted 401 responses (matches nginx error_page 401 behaviour).
const loginPath = appVariant === APP_VARIANTS.UNG ? '/ung/sak/resource/login' : '/k9/sak/resource/login';

const proxyApis: ProxyApi[] =
  appVariant === APP_VARIANTS.UNG
    ? [
        { path: '/ung/sak', url: env('APP_URL') },
        { path: '/ung/tilbake', url: env('APP_URL_UNG_TILBAKE') },
      ]
    : [
        { path: '/k9/formidling/dokumentdata', url: env('APP_URL_K9FORMIDLING_DD'), scopes: env('APP_SCOPE_K9FORMIDLING_DD', '') },
        { path: '/k9/formidling', url: env('APP_URL_K9FORMIDLING'), scopes: env('APP_SCOPE_K9FORMIDLING', '') },
        { path: '/k9/sak', url: env('APP_URL'), scopes: env('APP_SCOPE', '') },
        { path: '/k9/oppdrag', url: env('APP_URL_K9OPPDRAG'), scopes: env('APP_SCOPE_K9OPPDRAG', '') },
        { path: '/k9/klage', url: env('APP_URL_KLAGE'), scopes: env('APP_SCOPE_KLAGE', '') },
        { path: '/k9/tilbake', url: env('APP_URL_K9TILBAKE'), scopes: env('APP_SCOPE_K9TILBAKE', '') },
        { path: '/k9/fordel', url: env('APP_URL_K9FORDEL'), scopes: env('APP_SCOPE_K9FORDEL', '') },
        { path: '/k9/endringslogg', url: env('ENDRINGSLOGG_URL'), stripPrefix: true, preserveHostHeader: false, stripCredentials: true },
      ];

const aktiveProxyApis = proxyApis.filter(e => e.url.length > 0);

// I GCP står Wonderwall foran appen, og proxyen henter OBO-token per backend.
const oboAktivert = aktiveProxyApis.some(e => e.scopes);

// Vertsnavnene appen nås på, for eksempel «k9.intern.dev.nav.no». Brukes i X-Forwarded-Host mot backend
// og for å gjøre absolutte Location-URL-er relative.
const publicHosts = env('PUBLIC_HOSTS', '')
  .split(',')
  .map(h => h.trim().toLowerCase())
  .filter(h => h.length > 0);

if (oboAktivert) {
  if (publicHosts.length === 0) {
    console.error('PUBLIC_HOSTS må være satt når OBO er slått på.');
    process.exit(1);
  }
  // Nais setter disse når Azure er slått på. Uten dem feiler hver forespørsel, så appen bør heller ikke starte.
  const manglerMiljø = [
    'AZURE_APP_CLIENT_ID',
    'AZURE_OPENID_CONFIG_ISSUER',
    'AZURE_OPENID_CONFIG_JWKS_URI',
    'NAIS_TOKEN_ENDPOINT',
    'NAIS_TOKEN_EXCHANGE_ENDPOINT',
    'NAIS_TOKEN_INTROSPECTION_ENDPOINT',
  ].filter(navn => !process.env[navn]);
  if (manglerMiljø.length > 0) {
    console.error(`OBO er slått på, men disse miljøvariablene mangler: ${manglerMiljø.join(', ')}`);
    process.exit(1);
  }
  // Uten scope ville proxyen sendt brukerens token og Wonderwall-cookie rett til backend.
  const uten = aktiveProxyApis.filter(e => !e.scopes && !e.stripCredentials).map(e => e.path);
  if (uten.length > 0) {
    console.error(`Når OBO er slått på, må alle ruter ha scope eller stripCredentials. Mangler: ${uten.join(', ')}`);
    process.exit(1);
  }
}

export default {
  appVariant,
  loginPath,
  /** Wonderwall sin innlogging. Brukes som Location på 401 når OBO er slått på. */
  oboLoginPath: '/oauth2/login',
  oboAktivert,
  publicHosts,
  port: Number(env('PORT', '9000')),
  staticDir: `./dist/${appVariant}/web`,
  basePath: `/${appVariant}/web`,
  proxyApis: aktiveProxyApis,
};
