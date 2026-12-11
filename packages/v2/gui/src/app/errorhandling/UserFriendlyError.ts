import type { ReactNode } from 'react';
import type { ErrorFixButton } from './ui/ErrorFixAction.js';
import { ensureError } from './ensureError.js';

// Hensikter som utføres av komponenten som viser feilen, i stedet for en callback eller lenke.
// reset: kaller reset() i ErrorBoundary som fanget feilen. Når feilen ikke vises av en ErrorBoundary (f.eks. i
// TopErrorPanel), brukes reloadAction i stedet, som laster hele siden på nytt.
export type ErrorFixIntent = 'reset';

// Fikseknapp som utfører en ErrorFixIntent. resolveErrorViewProps gjør den om til en vanlig ErrorFixButton med
// callback, eller erstatter fixAction med en annen hvis hensikten ikke kan utføres der feilen vises.
export type ErrorFixIntentButton = Readonly<{
  label: string;
  icon: ReactNode;
  intent: ErrorFixIntent;
}>;

export type UserFriendlyErrorFixAction = Readonly<{
  info: ReactNode;
  button?: ErrorFixButton | ErrorFixIntentButton;
}>;

// Returneres av UserFriendlyError.wrap(e). Tittel må settes før resten av builderen blir tilgjengelig.
export type UserFriendlyErrorWrapBuilder = Readonly<{
  withTitle: (title: string) => UserFriendlyErrorBuilder;
}>;

// withInfo og withFixAction er valgfrie. Det som ikke er satt utledes fra cause av resolveErrorViewProps.
export type UserFriendlyErrorBuilder = Readonly<{
  withInfo: (errorInfo: ReactNode) => UserFriendlyErrorBuilder;
  withFixAction: (fixAction: UserFriendlyErrorFixAction) => UserFriendlyErrorBuilder;
  build: () => UserFriendlyError;
}>;

/**
 * Brukes for å kaste feil som spesifikt beskriver hva standardkomponentene for feilvisning skal vise når feilen blir fanget.
 *
 * I catch brukes helst wrap, slik at original feil alltid blir med som cause:
 *
 * <pre>
 * throw UserFriendlyError.wrap(e).withTitle('Henting feilet').withInfo('...').withFixAction(resetIntentAction).build();
 * </pre>
 *
 * Når errorInfo eller fixAction er null, utleder resolveErrorViewProps dem fra cause. Uten cause blir errorInfo null, og fixAction blir uten info og fikseknapp.
 */
export class UserFriendlyError extends Error {
  #title: string;
  #errorInfo: ReactNode | null;
  #fixAction: UserFriendlyErrorFixAction | null;

  constructor(
    title: string,
    errorInfo: ReactNode | null,
    fixAction: UserFriendlyErrorFixAction | null,
    cause: Error | null,
  ) {
    const options = cause != null ? { cause } : undefined;
    super(title, options);
    this.#title = title;
    this.#errorInfo = errorInfo;
    this.#fixAction = fixAction;

    this.name = this.constructor.name;
  }

  // Pakker inn fanget verdi som cause. Tar unknown slik at den kan brukes direkte i catch.
  static wrap(cause: unknown): UserFriendlyErrorWrapBuilder {
    const error = ensureError(cause);
    return {
      withTitle: title => {
        let errorInfo: ReactNode | null = null;
        let fixAction: UserFriendlyErrorFixAction | null = null;
        const builder: UserFriendlyErrorBuilder = {
          withInfo: info => {
            errorInfo = info;
            return builder;
          },
          withFixAction: action => {
            fixAction = action;
            return builder;
          },
          build: () => new UserFriendlyError(title, errorInfo, fixAction, error),
        };
        return builder;
      },
    };
  }

  get title(): string {
    return this.#title;
  }

  // null betyr at info skal utledes fra cause, hvis den finnes.
  get errorInfo(): ReactNode | null {
    return this.#errorInfo;
  }

  // null betyr at fixAction skal utledes fra cause, hvis den finnes.
  get fixAction(): UserFriendlyErrorFixAction | null {
    return this.#fixAction;
  }
}
