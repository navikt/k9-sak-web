import type { AuthFixApi } from '@k9-sak-web/backend/shared/auth/AuthFixApi.js';
import { BodyShort, Button, GlobalAlert, HStack } from '@navikt/ds-react';
import { useEffect, useRef, useState } from 'react';
import css from './sessionWarning.module.css';

const sessionPath = '/oauth2/session';
const wonderwallLoginPath = '/oauth2/login';
const varselgrenseSekunder = 600;
const sjekkintervallSekunder = 60;

/** Les `session.ends_in_seconds` frå svaret til Wonderwall. Gir null viss feltet manglar eller ikkje er gyldig. */
const lesSekunderIgjen = (body: unknown): number | null => {
  if (typeof body !== 'object' || body == null || !('session' in body)) {
    return null;
  }
  const { session } = body;
  if (typeof session !== 'object' || session == null || !('ends_in_seconds' in session)) {
    return null;
  }
  const sekunder = session.ends_in_seconds;
  return typeof sekunder === 'number' && Number.isFinite(sekunder) && sekunder > 0 ? sekunder : null;
};

/**
 * Hentar sekund som er igjen av Wonderwall-sesjonen. Gir null viss vi ikkje får gyldig svar, til dømes fordi appen
 * ikkje køyrer bak Wonderwall (då svarer serveren med index.html), eller fordi sesjonen er ute (401).
 */
const hentSekunderIgjen = async (signal: AbortSignal): Promise<number | null> => {
  try {
    const response = await fetch(sessionPath, {
      headers: { Accept: 'application/json' },
      credentials: 'same-origin',
      signal,
    });
    if (!response.ok || !response.headers.get('content-type')?.includes('application/json')) {
      return null;
    }
    return lesSekunderIgjen(await response.json());
  } catch {
    return null;
  }
};

// Fast tekst i live region. Nedteljinga endrar seg kvart minutt, og då ville skjermlesar lese ho opp kvar gong.
const kunngjering = 'Du blir snart logget ut. Logg inn på nytt for å beholde det du har skrevet.';

const varseltekst = (sekunder: number) => {
  const minutter = Math.max(1, Math.ceil(sekunder / 60));
  return `Du blir logget ut om ${minutter} ${minutter === 1 ? 'minutt' : 'minutter'}.`;
};

interface SessionWarningProps {
  /**
   * Same instans som API-klientane bruker. Då blir innlogging frå varselet og innlogging etter 401 éin felles flyt,
   * i staden for to flytar som overtek same popup.
   */
  readonly authFixer: AuthFixApi;
}

/**
 * Varslar brukaren før Wonderwall-sesjonen går ut (WCAG 2.2.1), og lar brukaren logge inn på nytt i popup utan å
 * miste det som er skrive. Viser ingenting når appen ikkje køyrer bak Wonderwall.
 */
export const SessionWarning = ({ authFixer }: SessionWarningProps) => {
  const [sekunderIgjen, setSekunderIgjen] = useState<number | null>(null);
  const [bakWonderwall, setBakWonderwall] = useState(false);
  const [sjekkNr, setSjekkNr] = useState(0);
  const loggInnAborter = useRef<AbortController | null>(null);

  useEffect(() => {
    const aborter = new AbortController();
    let timeoutId: ReturnType<typeof setTimeout> | undefined;
    const sjekk = async () => {
      const sekunder = await hentSekunderIgjen(aborter.signal);
      if (aborter.signal.aborted) {
        return;
      }
      if (sekunder == null) {
        setSekunderIgjen(null);
        return;
      }
      setBakWonderwall(true);
      if (sekunder > varselgrenseSekunder) {
        setSekunderIgjen(null);
        timeoutId = setTimeout(() => void sjekk(), (sekunder - varselgrenseSekunder) * 1000);
      } else {
        setSekunderIgjen(sekunder);
        // Sjekk jamleg medan varselet visast, i tilfelle brukaren har logga inn på nytt i ei anna fane.
        timeoutId = setTimeout(() => void sjekk(), Math.min(sekunder, sjekkintervallSekunder) * 1000);
      }
    };
    void sjekk();
    return () => {
      aborter.abort();
      clearTimeout(timeoutId);
    };
  }, [sjekkNr]);

  // Popup (frå knappen her eller frå AuthFixer ved 401) sender "auth done" når innlogging er ferdig. Sjekk sesjonen på nytt då.
  useEffect(() => {
    if (!bakWonderwall) {
      return;
    }
    const aborter = new AbortController();
    window.addEventListener(
      'message',
      event => {
        if (event.origin === window.origin && event.data === 'auth done') {
          setSjekkNr(nr => nr + 1);
        }
      },
      { signal: aborter.signal },
    );
    return () => aborter.abort();
  }, [bakWonderwall]);

  useEffect(() => {
    const aborter = new AbortController();
    loggInnAborter.current = aborter;
    return () => aborter.abort();
  }, []);

  const loggInn = () => {
    const signal = loggInnAborter.current?.signal ?? new AbortController().signal;
    void authFixer.authenticate(
      new Response(null, { status: 401, headers: { Location: wonderwallLoginPath } }),
      signal,
    );
  };

  return (
    <div className={css.sessionWarning}>
      <div role="status" className="sr-only">
        {sekunderIgjen != null ? kunngjering : ''}
      </div>
      {sekunderIgjen != null && (
        // role="none" fjernar role="alert" frå GlobalAlert, slik at varselet blir lese opp éin gong via live region over.
        <GlobalAlert status="warning" size="small" centered={false} role="none">
          <GlobalAlert.Header>
            <GlobalAlert.Title>{varseltekst(sekunderIgjen)}</GlobalAlert.Title>
          </GlobalAlert.Header>
          <GlobalAlert.Content>
            <HStack gap="space-16" align="center">
              <BodyShort>Logg inn på nytt for å beholde det du har skrevet.</BodyShort>
              <Button size="small" variant="secondary" onClick={loggInn}>
                Logg inn på nytt
              </Button>
            </HStack>
          </GlobalAlert.Content>
        </GlobalAlert>
      )}
    </div>
  );
};
