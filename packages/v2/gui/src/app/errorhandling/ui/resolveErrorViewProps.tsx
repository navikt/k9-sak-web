import type { ReactNode } from 'react';
import { type ErrorFixAction, type ErrorFixButton, reloadAction } from './ErrorFixAction.js';
import { BodyLong, BodyShort, List } from '@navikt/ds-react';
import { ExtendedApiError } from '@k9-sak-web/backend/shared/errorhandling/ExtendedApiError.js';
import { resolveApiErrorViewProps } from './resolveApiErrorViewProps.js';
import { AuthAbortedError } from '@k9-sak-web/backend/shared/auth/AuthAbortedError.js';
import {
  ArrowCirclepathIcon,
  ArrowCirclepathReverseIcon,
  ArrowsCirclepathIcon,
  ArrowsSquarepathIcon,
  EnterIcon,
} from '@navikt/aksel-icons';
import { AxiosError } from 'axios';
import { resolveAxiosErrorView } from './resolveAxiosErrorView.js';
import TimeoutError from '../legacycompat/TimeoutError.js';
import { resolveTimeoutErrorView } from './resolveTimeoutErrorView.js';
import { AppError } from '../AppError.js';
import {
  type ErrorFixIcon,
  type ErrorFixIntentButton,
  UserFriendlyError,
  type UserFriendlyErrorFixButton,
} from '../UserFriendlyError.js';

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

const errorFixIcons: Readonly<Record<ErrorFixIcon, ReactNode>> = {
  ArrowCirclepath: <ArrowCirclepathIcon />,
  ArrowCirclepathReverse: <ArrowCirclepathReverseIcon />,
  ArrowsCirclepath: <ArrowsCirclepathIcon />,
  ArrowsSquarepath: <ArrowsSquarepathIcon />,
  Enter: <EnterIcon />,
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

// Gjør fikseknapp med intent om til vanlig knapp med callback. Gir null hvis hensikten ikke kan utføres der feilen vises.
const resolveIntentButton = (button: ErrorFixIntentButton, reset: (() => void) | null): ErrorFixButton | null => {
  const label = button.label;
  const icon = errorFixIcons[button.icon];
  switch (button.intent) {
    case 'reset':
      return reset != null ? { label, icon, callback: reset } : null;
  }
};

// Setter sammen fixAction fra fixInfo og fixButton. Det som er null hentes fra fixAction utledet fra cause.
// Kan fikseknappen ikke utføres der feilen vises, brukes reloadAction i stedet for både info og knapp.
const resolveFixAction = (
  fixInfo: readonly string[] | null,
  fixButton: UserFriendlyErrorFixButton | null,
  fraCause: ErrorFixAction | null,
  reset: (() => void) | null,
): ErrorFixAction => {
  const info = fixInfo != null ? tilPunktliste(fixInfo) : (fraCause?.info ?? null);
  if (fixButton === 'none') {
    return { info };
  }
  const button = fixButton == null ? fraCause?.button : resolveIntentButton(fixButton, reset);
  if (button != null) {
    return { info, button };
  }
  return fixButton == null ? { info } : reloadAction;
};

// Bruker errorInfo, fixInfo og fixButton fra feilen. Det som er null utledes fra cause, ellers blir det ingen info og
// ingen fikseknapp.
const resolveUserFriendlyErrorViewProps = (error: UserFriendlyError, reset: (() => void) | null): ErrorViewProps => {
  const { errorInfo, fixInfo, fixButton } = error;
  const cause = error.cause instanceof Error ? error.cause : null;
  const fraCause =
    cause != null && (errorInfo == null || fixInfo == null || fixButton == null)
      ? resolveErrorViewProps(cause, reset)
      : null;
  return {
    title: error.title,
    errorInfo: errorInfo != null ? tilAvsnitt(errorInfo) : (fraCause?.errorInfo ?? null),
    fixAction: resolveFixAction(fixInfo, fixButton, fraCause?.fixAction ?? null, reset),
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
