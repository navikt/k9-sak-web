import type { ReactNode } from 'react';
import { type ErrorFixAction, type ErrorFixButton, reloadAction } from './ui/ErrorFixAction.js';
import type { ErrorViewProps } from './ui/resolveErrorViewProps.js';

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

// Gjør fikseknapp med intent om til vanlig knapp med callback. Bruker reloadAction hvis reset ikke er tilgjengelig.
const resolveFixAction = (fixAction: UserFriendlyErrorFixAction, reset: (() => void) | null): ErrorFixAction => {
  const { info, button } = fixAction;
  if (button == null || !('intent' in button)) {
    return { info, button };
  }
  const { label, icon, intent } = button;
  switch (intent) {
    case 'reset':
      return reset != null ? { info, button: { label, icon, callback: reset } } : reloadAction;
  }
};

/**
 * Brukes for å kaste feil som spesifikt beskriver hva standardkomponentene for feilvisning skal vise når feilen blir fanget.
 *
 * <b>NB: Inkluder alltid evt original feil i cause parameter</b>, for å på korrekt teknisk info til feilsøking.
 */
export class UserFriendlyError extends Error {
  #title: string;
  #errorInfo: ReactNode;
  #fixAction: UserFriendlyErrorFixAction;

  constructor(title: string, errorInfo: ReactNode, fixAction: UserFriendlyErrorFixAction, cause?: Error) {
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

  get fixAction(): UserFriendlyErrorFixAction {
    return this.#fixAction;
  }

  // reset er reset() fra ErrorBoundary som viser feilen, eller null hvis feilen ikke vises av en ErrorBoundary.
  toErrorViewProps(reset: (() => void) | null): ErrorViewProps {
    return {
      title: this.title,
      errorInfo: this.errorInfo,
      fixAction: resolveFixAction(this.fixAction, reset),
      error: this.cause instanceof Error ? this.cause : this,
    };
  }
}
