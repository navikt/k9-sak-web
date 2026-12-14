import { ensureError } from './ensureError.js';

// Hensikter som utføres av komponenten som viser feilen, i stedet for en callback eller lenke.
// reset: kaller reset() i ErrorBoundary som fanget feilen. Når feilen ikke vises av en ErrorBoundary (f.eks. i
// TopErrorPanel), brukes reloadAction i stedet, som laster hele siden på nytt.
export type ErrorFixIntent = 'reset';

// Ikoner som kan brukes på fikseknapp. resolveErrorViewProps gjør navnet om til tilsvarende ikon fra @navikt/aksel-icons.
export type ErrorFixIcon =
  'ArrowCirclepath' | 'ArrowCirclepathReverse' | 'ArrowsCirclepath' | 'ArrowsSquarepath' | 'Enter';

// Fikseknapp som utfører en ErrorFixIntent. resolveErrorViewProps gjør den om til en vanlig ErrorFixButton med
// callback, eller erstatter fixAction med en annen hvis hensikten ikke kan utføres der feilen vises.
export type ErrorFixIntentButton = Readonly<{
  label: string;
  icon: ErrorFixIcon;
  intent: ErrorFixIntent;
}>;

// Fikseknapp på UserFriendlyError. 'none' betyr eksplisitt ingen knapp, også når cause har en.
export type UserFriendlyErrorFixButton = ErrorFixIntentButton | 'none';

// Standard fiksinfo og fikseknapp for feil der det kan hjelpe å prøve igjen.
export const resetIntent: Readonly<{ info: readonly string[]; button: ErrorFixIntentButton }> = {
  info: [
    'Prøv igjen om en liten stund for å se om problemet er løst.',
    'Meld feil i porten hvis det ikke løser seg etter hvert.',
  ],
  button: {
    label: 'Prøv igjen',
    icon: 'ArrowsSquarepath',
    intent: 'reset',
  },
};

// Returneres av UserFriendlyError.wrap(e). Tittel må settes før resten av builderen blir tilgjengelig.
export type UserFriendlyErrorWrapBuilder = Readonly<{
  withTitle: (title: string) => UserFriendlyErrorBuilder;
}>;

// Resten er valgfritt. Det som ikke er satt utledes fra cause av resolveErrorViewProps.
// withInfo og withFixInfo kan kalles flere ganger. Hvert kall legger til avsnitt.
export type UserFriendlyErrorBuilder = Readonly<{
  withInfo: (errorInfo: string | readonly string[]) => UserFriendlyErrorBuilder;
  withFixInfo: (fixInfo: string | readonly string[]) => UserFriendlyErrorBuilder;
  withFixButton: (fixButton: ErrorFixIntentButton) => UserFriendlyErrorBuilder;
  // Ingen fikseknapp, heller ikke fra cause.
  withoutFixButton: () => UserFriendlyErrorBuilder;
  build: () => UserFriendlyError;
}>;

const tilListe = (tekst: string | readonly string[]): readonly string[] =>
  typeof tekst === 'string' ? [tekst] : tekst;

const leggTil = (eksisterende: readonly string[] | null, tekst: string | readonly string[]): readonly string[] => [
  ...(eksisterende ?? []),
  ...tilListe(tekst),
];

/**
 * Brukes for å kaste feil som spesifikt beskriver hva standardkomponentene for feilvisning skal vise når feilen blir fanget.
 *
 * I catch brukes helst wrap, slik at original feil alltid blir med som cause:
 *
 * <pre>
 * throw UserFriendlyError.wrap(e)
 *   .withTitle('Henting feilet')
 *   .withInfo('...')
 *   .withFixInfo(resetIntent.info)
 *   .withFixButton(resetIntent.button)
 *   .build();
 * </pre>
 *
 * errorInfo og fixInfo er tekster der hvert element vises som eget avsnitt.
 * Når errorInfo, fixInfo eller fixButton er null, utleder resolveErrorViewProps hver av dem fra cause. Uten cause blir
 * det ingen info og ingen fikseknapp.
 */
export class UserFriendlyError extends Error {
  #title: string;
  #errorInfo: readonly string[] | null;
  #fixInfo: readonly string[] | null;
  #fixButton: UserFriendlyErrorFixButton | null;

  constructor(
    title: string,
    errorInfo: string | readonly string[] | null,
    fixInfo: string | readonly string[] | null,
    fixButton: UserFriendlyErrorFixButton | null,
    cause: Error | null,
  ) {
    const options = cause != null ? { cause } : undefined;
    super(title, options);
    this.#title = title;
    this.#errorInfo = errorInfo != null ? tilListe(errorInfo) : null;
    this.#fixInfo = fixInfo != null ? tilListe(fixInfo) : null;
    this.#fixButton = fixButton;

    this.name = this.constructor.name;
  }

  // Pakker inn fanget verdi som cause. Tar unknown slik at den kan brukes direkte i catch.
  static wrap(cause: unknown): UserFriendlyErrorWrapBuilder {
    const error = ensureError(cause);
    return {
      withTitle: title => {
        let errorInfo: readonly string[] | null = null;
        let fixInfo: readonly string[] | null = null;
        let fixButton: UserFriendlyErrorFixButton | null = null;
        const builder: UserFriendlyErrorBuilder = {
          withInfo: info => {
            errorInfo = leggTil(errorInfo, info);
            return builder;
          },
          withFixInfo: info => {
            fixInfo = leggTil(fixInfo, info);
            return builder;
          },
          withFixButton: button => {
            fixButton = button;
            return builder;
          },
          withoutFixButton: () => {
            fixButton = 'none';
            return builder;
          },
          build: () => new UserFriendlyError(title, errorInfo, fixInfo, fixButton, error),
        };
        return builder;
      },
    };
  }

  get title(): string {
    return this.#title;
  }

  // null betyr at info skal utledes fra cause, hvis den finnes.
  get errorInfo(): readonly string[] | null {
    return this.#errorInfo;
  }

  // null betyr at fixInfo skal utledes fra cause, hvis den finnes.
  get fixInfo(): readonly string[] | null {
    return this.#fixInfo;
  }

  // null betyr at fixButton skal utledes fra cause, hvis den finnes.
  get fixButton(): UserFriendlyErrorFixButton | null {
    return this.#fixButton;
  }
}
