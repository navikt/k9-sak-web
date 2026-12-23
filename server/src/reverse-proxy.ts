import { requestAzureOboToken, validateAzureToken } from '@navikt/oasis';
import type { Express, NextFunction, Request, Response } from 'express';
import proxy, { type ProxyOptions } from 'express-http-proxy';
import type { ProxyApi } from './config.js';
import config from './config.js';
import log from './log.js';
import { oboTeller, proxySvarTeller } from './metrikker.js';
import { feilSvar, hentOboToken, settOboLegitimasjon, type TokenKlient } from './obo.js';
import {
  erInnenforPrefiks,
  fjernLegitimasjon,
  lagLoginLocation,
  normalisertSti,
  oboLocation,
  velgForwardedHost,
} from './proxy-sikkerhet.js';

const oboTokens = new WeakMap<Request, string>();

// Appen bruker bare Azure. De eksplisitte funksjonene feiler i stedet for å velge en annen leverandør hvis
// manifestet en gang får TokenX eller ID-porten.
const tokenKlient: TokenKlient = { validateToken: validateAzureToken, requestOboToken: requestAzureOboToken };

const hentOboTokenForRute =
  (api: ProxyApi, scope: string) =>
  async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    const resultat = await hentOboToken(req.headers.authorization, scope, tokenKlient);
    oboTeller.inc({ backend: api.path, resultat: resultat.ok ? 'ok' : resultat.feil });
    if (resultat.ok) {
      oboTokens.set(req, resultat.token);
      next();
      return;
    }
    log.info('fikk ikke OBO-token', {
      backend: api.path,
      feil: resultat.feil,
      // ASCII-navn, fordi Loki gjør om «å» i feltnavn ved JSON-parsing.
      aarsak: resultat.årsak?.message,
      navCallid: req.header('Nav-Callid'),
    });
    const svar = feilSvar(resultat.feil, config.oboLoginPath);
    if (svar.location) {
      res.setHeader('Location', svar.location);
    }
    res.status(svar.status).send();
  };

const tellSvar =
  (api: ProxyApi) =>
  (_req: Request, res: Response, next: NextFunction): void => {
    res.on('finish', () => proxySvarTeller.inc({ backend: api.path, status: String(res.statusCode) }));
    next();
  };

const errorStatusMap: Record<string, number> = { ENOTFOUND: 502, ECONNREFUSED: 502, ECONNRESET: 504, ETIMEDOUT: 504 };


function makeOptions(api: ProxyApi): ProxyOptions {
  const kjenteHoster = [new URL(api.url).host.toLowerCase(), ...config.publicHosts];
  return {
    // Venter 60 sekunder på svar fra backend før timeout.
    // Default i express-http-proxy er ingen timeout.
    timeout: 60_000,
    // Øker body size limit fra default 1mb for å takle enkelte dokument queries.
    limit: '20mb',
    // Med OBO går kallet til backendens pub-ingress, og den ruter på Host.
    preserveHostHdr: api.preserveHostHeader ?? !api.scopes,

    proxyReqOptDecorator: (options, req) => {
      if (api.stripCredentials) {
        fjernLegitimasjon(options.headers);
      }
      if (api.scopes) {
        const oboToken = oboTokens.get(req);
        if (oboToken === undefined) {
          throw new Error(`OBO-token mangler for ${api.path}`);
        }
        settOboLegitimasjon(options.headers, oboToken);
        const forwardedHost = velgForwardedHost([req.header('x-forwarded-host'), req.header('host')], config.publicHosts);
        if (forwardedHost) {
          options.headers['x-forwarded-host'] = forwardedHost;
        }
        options.headers['x-forwarded-proto'] = 'https';
      }
      return options;
    },

    proxyReqPathResolver: (req: Request): string => {
      const { search } = new URL(req.originalUrl, 'http://localhost');
      const pathname = normalisertSti(req.originalUrl);
      const resolved = api.stripPrefix ? pathname.replace(api.path, '') || '/' : pathname;
      return resolved + (search ?? '');
    },

    userResHeaderDecorator: (headers, _userReq, userRes) => {
      // Med OBO må polling og redirect gå via proxyen, ikke direkte til backend.
      if (api.scopes) {
        const location = oboLocation(headers.location, userRes.statusCode, kjenteHoster);
        if (location === undefined) {
          delete headers.location;
        } else {
          headers.location = location;
        }
      }
      return headers;
    },

    userResDecorator: (_proxyRes, _proxyResData, userReq, userRes) => {
      if (userRes.statusCode === 401) {
        if (api.scopes) {
          // Brukeren har gyldig token siden vi fikk OBO-token. Ny innlogging hjelper ikke, og kunne gitt en løkke
          // med innloggingsvinduer. userResHeaderDecorator har fjernet Location, så frontend viser en feilmelding.
          log.info('backend avviste OBO-token', { backend: api.path, navCallid: userReq.header('Nav-Callid') });
        } else {
          // On 401: inject Location header so the frontend knows where to redirect for login.
          userRes.setHeader('Location', lagLoginLocation(config.loginPath, userReq.originalUrl));
        }
      }
      return _proxyResData;
    },

    proxyErrorHandler: (err: NodeJS.ErrnoException, res: Response, next: (err?: unknown) => void): void => {
      const navCallid = res.req.header("Nav-Callid")
      const status = err.code ? errorStatusMap[err.code] : undefined;
      log.error('proxy request failed', {
        error: {
          message: err.message,
          code: err.code,
          errno: err.errno,
          cause: err.cause,
          path: err.path,
          syscall: err.syscall,
          url: normalisertSti(res.req.originalUrl),
          responseStatusCode: status,
          navCallid,
        }
      });
      if (status != null) {
        res.status(status).send();
      } else {
        next(err);
      }
    },
  }
}

export default function setupProxy(app: Express, apis: ProxyApi[]): void {
  for (const api of apis) {
    const avvisStiUtenforPrefiks = (req: Request, res: Response, next: NextFunction): void => {
      if (erInnenforPrefiks(req.originalUrl, api.path)) {
        next();
        return;
      }
      log.warn('avviste sti utenfor prefiks', { prefiks: api.path, sti: normalisertSti(req.originalUrl) });
      res.status(400).send();
    };
    const obo = api.scopes ? [hentOboTokenForRute(api, api.scopes)] : [];
    app.use(api.path + '/{*path}', tellSvar(api), avvisStiUtenforPrefiks, ...obo, proxy(api.url, makeOptions(api)));
    log.info('proxy setup', { fromPath: `${api.path}/*`, toPath: api.url, obo: Boolean(api.scopes) });
  }
}
