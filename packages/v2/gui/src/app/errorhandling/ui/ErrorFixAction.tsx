import { ArrowCirclepathIcon, ArrowCirclepathReverseIcon, ArrowsCirclepathIcon } from '@navikt/aksel-icons';
import type { ReactNode } from 'react';

export type ErrorFixButton = Readonly<
  {
    // Tekst på "fikseknapp" i wizard
    label: string;
    // Ikon på "fikseknapp" i wizard
    icon: ReactNode;
  } & (
    | {
        callback: () => void; // Onclick på "fikseknapp" kaller denne
        href?: never;
      }
    | {
        callback?: never;
        href: string; // Klikk på "fikseknapp" (link) navigerer til denne.
      }
  )
>;

export type ErrorFixAction = Readonly<{
  // Tekster til bruker om hva som kan gjøres for å fikse problemet, evt. melde det. Hver tekst vises som et listepunkt.
  info: readonly string[];
  // Valgfri knapp. Viss ikkje sett, visast ingen "fikseknapp" i feilvisninga.
  button?: ErrorFixButton;
}>;

// Genererer fixAction verdi for standard Prøv på nytt knapp i Error
export const retryAction = (callback: () => void): ErrorFixAction => {
  return {
    info: ['Prøv på nytt for å få feilfri visning.', 'Meld feil i porten hvis du ikke får løst den selv.'],
    button: {
      label: 'Prøv på nytt',
      icon: <ArrowsCirclepathIcon />,
      callback,
    },
  };
};

export const reloadAction: ErrorFixAction = {
  info: ['Prøv å laste siden på nytt.', 'Meld feil i porten hvis den ikke løser seg etter hvert.'],
  button: {
    label: 'Last siden på nytt',
    icon: <ArrowCirclepathIcon />,
    callback: () => window.location.reload(),
  },
};

export const reloadActionWithFormResetWarning: ErrorFixAction = {
  info: [
    'Prøv å laste siden på nytt.',
    'Obs! Hvis du trykker på "Last siden på nytt", forsvinner teksten du har skrevet inn i feltene. Du kan kopiere teksten før du laster inn på nytt.',
    'Meld feilen i Porten hvis du ikke får løst den selv.',
  ],
  button: {
    label: 'Last siden på nytt',
    icon: <ArrowCirclepathIcon />,
    callback: () => window.location.reload(),
  },
};

export const restartAction: ErrorFixAction = {
  info: ['Prøv å starte på nytt fra forsiden.', 'Meld feil i Porten hvis du ikke får løst den selv.'],
  button: {
    label: 'Tilbake til forsiden',
    icon: <ArrowCirclepathReverseIcon />,
    href: '/',
  },
};
