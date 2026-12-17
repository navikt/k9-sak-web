import { resolveErrorViewProps, type ErrorViewProps } from './resolveErrorViewProps.js';

/**
 * Felles API for komponenter som viser en feil på stedet og åpner ErrorModal med detaljer, f.eks. MinimalErrorMessage og
 * ErrorInfoCard. Komponentene skal kunne byttes med hverandre uten andre endringer enn plassen de tar.
 */
export interface ErrorMessageProps {
  readonly error: Error;
  /** Kalles fra "Last på nytt" i modalen, f.eks. reset() fra ErrorBoundary eller refetch() fra en query. */
  readonly reset: () => void;
  /**
   * Feilmeldingen som vises, f.eks. hva som ikke kunne hentes. Erstatter tittelen fra resolveErrorViewProps, også i
   * modalen med detaljer. Hvis ikke satt, brukes tittelen fra resolveErrorViewProps.
   */
  readonly title?: string;
  /** Tekst som vises først under "Hva kan du gjøre?" i modalen, før tekstene fra resolveErrorViewProps. */
  readonly prependFixInfo?: string;
  /** Settes på feilmeldingen, f.eks. for å justere plassering i forhold til elementene rundt. */
  readonly className?: string;
}

/** resolveErrorViewProps med title og prependFixInfo fra ErrorMessageProps lagt på. */
export const resolveErrorMessageViewProps = ({
  error,
  reset,
  title,
  prependFixInfo,
}: ErrorMessageProps): ErrorViewProps => {
  const resolved = resolveErrorViewProps(error, reset);
  return {
    ...resolved,
    title: title ?? resolved.title,
    fixAction:
      prependFixInfo != null
        ? { ...resolved.fixAction, info: [prependFixInfo, ...resolved.fixAction.info] }
        : resolved.fixAction,
  };
};
