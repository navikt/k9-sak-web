import type { ReactNode } from 'react';
import { type ErrorFixAction, type ErrorFixButton, reloadAction } from './ErrorFixAction.js';
import { BodyLong, BodyShort, List } from '@navikt/ds-react';
import { ExtendedApiError } from '@k9-sak-web/backend/shared/errorhandling/ExtendedApiError.js';
import { resolveApiErrorViewProps } from './resolveApiErrorViewProps.js';
import { AuthAbortedError } from '@k9-sak-web/backend/shared/auth/AuthAbortedError.js';
import { ArrowsCirclepathIcon, EnterIcon } from '@navikt/aksel-icons';
import { AxiosError } from 'axios';
import { resolveAxiosErrorView } from './resolveAxiosErrorView.js';
import TimeoutError from '../legacycompat/TimeoutError.js';
import { resolveTimeoutErrorView } from './resolveTimeoutErrorView.js';
import { AppError } from '../AppError.js';
import { type FixAction, type FixIntent, UserFriendlyError } from '../UserFriendlyError.js';

export type ErrorViewProps = Readonly<{
  error: Error;
  title: string;
  errorInfo: ReactNode; // Element returnert her må ikkje vere for avansert. (Skal passe inn i LocalAlert, etc)
  fixAction: ErrorFixAction;
}>;

const authAbortedViewProps = (error: AuthAbortedError): ErrorViewProps => {
  return {
    error,
    title: 'Innlogging avbrutt',
    errorInfo: (
      <>
        <BodyLong>Automatisk innlogging ble avbrutt før den var fullført.</BodyLong>
        <BodyShort>Mulige årsaker:</BodyShort>
        <ul>
          <li>Du lukket popupvinduet før innlogging var ferdig</li>
          <li>Nettleser blokkerte automatisk åpning av popup vinduet for innlogging</li>
          <li>Teknisk feil i autentiseringsflyt</li>
        </ul>
      </>
    ),
    fixAction: {
      info: (
        <BodyShort>
          Hvis du ønsker å logge inn, prøv på nytt med <i>Logg inn</i> knappen.
        </BodyShort>
      ),
      button: {
        label: 'Logg inn',
        icon: <EnterIcon />,
        href: `${error.retryURL ?? '/'}`,
      },
    },
  };
};

// Viser hver tekst som eget avsnitt.
const tilAvsnitt = (tekster: readonly string[]): ReactNode => (
  <>
    {tekster.map((tekst, index) => (
      <BodyLong key={index}>{tekst}</BodyLong>
    ))}
  </>
);

// Viser hver tekst som punkt i en punktliste.
const tilPunktliste = (tekster: readonly string[]): ReactNode => (
  <List as="ul">
    {tekster.map((tekst, index) => (
      <List.Item key={index}>{tekst}</List.Item>
    ))}
  </List>
);

// Gjør action om til knapp med callback. reload kaller reset() i ErrorBoundary, eller laster hele siden på nytt når
// feilen ikke vises av en ErrorBoundary.
const resolveActionButton = (action: Exclude<FixAction, 'none'>, reset: (() => void) | null): ErrorFixButton => {
  switch (action) {
    case 'reload':
      return {
        label: 'Prøv igjen',
        icon: <ArrowsCirclepathIcon />,
        callback: reset ?? (() => window.location.reload()),
      };
  }
};

// Setter sammen fixAction fra FixIntent. Det som er null hentes fra fixAction utledet fra cause.
const resolveFixAction = (
  fix: FixIntent,
  fraCause: ErrorFixAction | null,
  reset: (() => void) | null,
): ErrorFixAction => {
  const info = fix.info != null ? tilPunktliste(fix.info) : (fraCause?.info ?? null);
  if (fix.action === 'none') {
    return { info };
  }
  const button = fix.action == null ? fraCause?.button : resolveActionButton(fix.action, reset);
  return button != null ? { info, button } : { info };
};

// Bruker errorInfo og fix fra feilen. Det som er null utledes fra cause, ellers blir det ingen info og
// ingen fikseknapp.
const resolveUserFriendlyErrorViewProps = (error: UserFriendlyError, reset: (() => void) | null): ErrorViewProps => {
  const { errorInfo, fix } = error;
  const cause = error.cause instanceof Error ? error.cause : null;
  const fraCause =
    cause != null && (errorInfo == null || fix.info == null || fix.action == null)
      ? resolveErrorViewProps(cause, reset)
      : null;
  return {
    title: error.title,
    errorInfo: errorInfo != null ? tilAvsnitt(errorInfo) : (fraCause?.errorInfo ?? null),
    fixAction: resolveFixAction(fix, fraCause?.fixAction ?? null, reset),
    error: cause ?? error,
  };
};

// Utleder tekst og handling for å hjelpe bruker handtere ulike feil som kan oppstå.
// Returverdi passer inn i diverse gui komponenter for visning av feil.
// reset er reset() fra ErrorBoundary som viser feilen, eller null hvis feilen ikke vises av en ErrorBoundary.
export const resolveErrorViewProps = (error: Error, reset: (() => void) | null): ErrorViewProps => {
  if (error instanceof UserFriendlyError) {
    return resolveUserFriendlyErrorViewProps(error, reset);
  }
  if (error instanceof ExtendedApiError) {
    return resolveApiErrorViewProps(error);
  }

  const apiError = ExtendedApiError.findInError(error);
  if (apiError != null) {
    return { ...resolveApiErrorViewProps(apiError), error };
  }

  if (error instanceof AxiosError) {
    return resolveAxiosErrorView(error);
  }
  if (error instanceof TimeoutError) {
    return resolveTimeoutErrorView(error);
  }
  if (error instanceof AuthAbortedError) {
    return authAbortedViewProps(error);
  }
  let title = 'Uventet feil';
  if (error instanceof AppError && error.title != null) {
    title = error.title;
  } else if (error.message.length < 40) {
    title = error.message;
  }

  return {
    error,
    title,
    errorInfo: <BodyLong>{error.message}</BodyLong>,
    fixAction: reloadAction,
  };
};
