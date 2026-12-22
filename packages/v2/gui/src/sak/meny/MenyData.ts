import { type ReactNode } from 'react';

class MenyData {
  erSynlig: boolean;

  tekst: string;

  ikon: ReactNode = null;

  skalVisesUnderSkillelinje = false;

  modal: (lukkModal: () => void) => ReactNode = () => null;

  constructor(erSynlig: boolean | undefined, tekst: string) {
    this.erSynlig = !!erSynlig;
    this.tekst = tekst;
  }

  medModal = (modal: (lukkModal: () => void) => ReactNode) => {
    this.modal = modal;
    return this;
  };

  medIkon = (ikon: ReactNode) => {
    this.ikon = ikon;
    return this;
  };

  // Plasserer valget under skillelinjen, utenfor gruppen «Valg for behandling». Brukes for valg som gjelder hele saken.
  visUnderSkillelinje = () => {
    this.skalVisesUnderSkillelinje = true;
    return this;
  };

  getErSynlig = () => this.erSynlig;

  getTekst = () => this.tekst;

  getModal = () => this.modal;
}

export default MenyData;
