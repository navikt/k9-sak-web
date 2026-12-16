import { ensureError } from './ensureError.js';

// Handlinger som utføres av komponenten som viser feilen, i stedet for en callback eller lenke.
// reload: kaller reset() i ErrorBoundary som fanget feilen. Når feilen ikke vises av en ErrorBoundary (f.eks. i
// TopErrorPanel), lastes hele siden på nytt i stedet.
// none: eksplisitt ingen fikseknapp, også når cause har en.
export type FixAction = 'reload' | 'none';

// Hva bruker kan gjøre for å løse feilen. info er tekster der hvert element vises som eget punkt. action gjøres om til
// knapp med fast tekst og ikon av resolveErrorViewProps. Når info eller action er null, utledes de fra cause.
export type FixIntent = Readonly<{
  info: readonly string[] | null;
  action: FixAction | null;
}>;

// Standard fiksinfo og fikseknapp for feil der det kan hjelpe å prøve igjen. Brukes når fix ikke er satt.
export const reloadIntent = {
  info: [
    'Last på nytt om en liten stund for å se om problemet er løst.',
    'Meld feil i porten hvis det ikke løser seg etter hvert.',
  ],
  action: 'reload',
} satisfies FixIntent;

// Returneres av UserFriendlyError.wrap(e). Tittel må settes før resten av builderen blir tilgjengelig.
export type UserFriendlyErrorWrapBuilder = Readonly<{
  withTitle: (title: string) => UserFriendlyErrorBuilder;
}>;

// Resten er valgfritt. errorInfo som ikke er satt utledes fra cause av resolveErrorViewProps. fix arves fra cause når den
// er en UserFriendlyError, ellers brukes reloadIntent.
// withInfo og withFixInfo kan kalles flere ganger. Hvert kall legger til avsnitt. Første kall til withFixInfo erstatter
// arvet info.
export type UserFriendlyErrorBuilder = Readonly<{
  withInfo: (errorInfo: string | readonly string[]) => UserFriendlyErrorBuilder;
  withFixInfo: (fixInfo: string | readonly string[]) => UserFriendlyErrorBuilder;
  withFixAction: (action: FixAction) => UserFriendlyErrorBuilder;
  // Erstatter fixInfo og fixAction satt tidligere.
  withFix: (fix: FixIntent) => UserFriendlyErrorBuilder;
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
 *   .withFix(reloadIntent)
 *   .build();
 * </pre>
 *
 * errorInfo og fix.info er tekster der hvert element vises som eget avsnitt eller punkt.
 * fix er reloadIntent hvis ikke annet er satt. Med wrap arves fix fra cause når den er en UserFriendlyError.
 * Når errorInfo, fix.info eller fix.action er null, utleder resolveErrorViewProps hver av dem fra cause. Uten cause
 * blir det ingen info og ingen fikseknapp.
 */
export class UserFriendlyError extends Error {
  #title: string;
  #errorInfo: readonly string[] | null;
  #fix: FixIntent;

  constructor(title: string, errorInfo: string | readonly string[] | null, fix: FixIntent | null, cause: Error | null) {
    const options = cause != null ? { cause } : undefined;
    super(title, options);
    this.#title = title;
    this.#errorInfo = errorInfo != null ? tilListe(errorInfo) : null;
    this.#fix = fix ?? reloadIntent;

    this.name = this.constructor.name;
  }

  // Pakker inn fanget verdi som cause. Tar unknown slik at den kan brukes direkte i catch.
  static wrap(cause: unknown): UserFriendlyErrorWrapBuilder {
    const error = ensureError(cause);
    return {
      withTitle: title => {
        let errorInfo: readonly string[] | null = null;
        const arvetFix: FixIntent = error instanceof UserFriendlyError ? error.fix : reloadIntent;
        let fixInfo = arvetFix.info;
        let fixAction = arvetFix.action;
        let fixInfoErSatt = false;
        const builder: UserFriendlyErrorBuilder = {
          withInfo: info => {
            errorInfo = leggTil(errorInfo, info);
            return builder;
          },
          withFixInfo: info => {
            fixInfo = leggTil(fixInfoErSatt ? fixInfo : null, info);
            fixInfoErSatt = true;
            return builder;
          },
          withFixAction: action => {
            fixAction = action;
            return builder;
          },
          withFix: fix => {
            fixInfo = fix.info;
            fixAction = fix.action;
            fixInfoErSatt = true;
            return builder;
          },
          build: () => new UserFriendlyError(title, errorInfo, { info: fixInfo, action: fixAction }, error),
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

  // info eller action som er null skal utledes fra cause, hvis den finnes.
  get fix(): FixIntent {
    return this.#fix;
  }
}
