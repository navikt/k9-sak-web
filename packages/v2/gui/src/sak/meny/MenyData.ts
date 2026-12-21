import { type ReactNode } from 'react';

class MenyData {
  erSynlig: boolean;

  tekst: string;

  ikon: ReactNode = null;

  erSakshandling = false;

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

  // Valg som gjelder hele saken vises under en skillelinje, utenfor gruppen "Valg for behandling"
  somSakshandling = () => {
    this.erSakshandling = true;
    return this;
  };

  getErSynlig = () => this.erSynlig;

  getTekst = () => this.tekst;

  getModal = () => this.modal;
}

export default MenyData;
