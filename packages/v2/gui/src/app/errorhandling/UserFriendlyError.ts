import type { ReactNode } from 'react';
import type { ErrorFixAction } from './ui/ErrorFixAction.js';
import type { ErrorViewProps } from './ui/resolveErrorViewProps.js';

/**
 * Brukes for å kaste feil som spesifikt beskriver hva standardkomponentene for feilvisning skal vise når feilen blir fanget.
 *
 * <b>NB: Inkluder alltid evt original feil i cause parameter</b>, for å på korrekt teknisk info til feilsøking.
 */
export class UserFriendlyError extends Error {
  #title: string;
  #errorInfo: ReactNode;
  #fixAction: ErrorFixAction;

  constructor(title: string, errorInfo: ReactNode, fixAction: ErrorFixAction, cause?: Error) {
    const options = cause != null ? { cause } : undefined;
    super(title, options);
    this.#title = title;
    this.#errorInfo = errorInfo;
    this.#fixAction = fixAction;

    this.name = this.constructor.name;
  }

  get title(): string {
    return this.#title;
  }

  get errorInfo(): ReactNode {
    return this.#errorInfo;
  }

  get fixAction(): ErrorFixAction {
    return this.#fixAction;
  }

  toErrorViewProps(): ErrorViewProps {
    return {
      title: this.title,
      errorInfo: this.errorInfo,
      fixAction: this.fixAction,
      error: this.cause instanceof Error ? this.cause : this,
    };
  }
}
