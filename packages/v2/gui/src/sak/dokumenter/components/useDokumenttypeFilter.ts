import { type DokumentfilterGruppeType } from '@k9-sak-web/backend/k9sak/kodeverk/dokument/DokumentfilterGruppe.js';
import {
  Kommunikasjonsretning,
  type KommunikasjonsretningType,
} from '@k9-sak-web/backend/k9sak/kodeverk/dokument/Kommunikasjonsretning.js';
import type { DokumentDto } from '@k9-sak-web/backend/k9sak/kontrakt/dokument/DokumentDto.js';
import { useContext, useState } from 'react';
import { K9KodeverkoppslagContext } from '../../../kodeverk/oppslag/K9KodeverkoppslagContext.js';

const KUN_DENNE_BEHANDLINGEN = 'KUN_DENNE_BEHANDLINGEN';
const INNGAENDE_DOKUMENTER = 'INNGAENDE_DOKUMENTER';
const UTGAENDE_DOKUMENTER = 'UTGAENDE_DOKUMENTER';

export interface DokumentTypeOption {
  label: string;
  value:
    typeof KUN_DENNE_BEHANDLINGEN | typeof INNGAENDE_DOKUMENTER | typeof UTGAENDE_DOKUMENTER | DokumentfilterGruppeType;
}

const erKommunikasjonsretning = (value: string): value is typeof INNGAENDE_DOKUMENTER | typeof UTGAENDE_DOKUMENTER =>
  value === INNGAENDE_DOKUMENTER || value === UTGAENDE_DOKUMENTER;

const getKommunikasjonsretning = (
  value: typeof INNGAENDE_DOKUMENTER | typeof UTGAENDE_DOKUMENTER,
): KommunikasjonsretningType => {
  if (value === INNGAENDE_DOKUMENTER) {
    return Kommunikasjonsretning.INN;
  }
  return Kommunikasjonsretning.UT;
};

interface Options {
  visDokumentgrupper: boolean;
  // Den nye dokumentlisten har egen visning per behandling og trenger ikke dette valget
  medKunDenneBehandlingen: boolean;
  behandlingId?: number;
}

export const useDokumenttypeFilter = ({ visDokumentgrupper, medKunDenneBehandlingen, behandlingId }: Options) => {
  const kv = useContext(K9KodeverkoppslagContext);
  const dokumentFilterGrupper = visDokumentgrupper ? kv.k9sak.alleKodeverdierForKodeverk('dokumentFilterGrupper') : [];

  const alternativer: DokumentTypeOption[] = [
    ...(medKunDenneBehandlingen
      ? [{ label: 'Vis kun dokumenter fra denne behandlingen', value: KUN_DENNE_BEHANDLINGEN } as const]
      : []),
    { label: 'Inngående dokumenter', value: INNGAENDE_DOKUMENTER },
    { label: 'Utgående dokumenter', value: UTGAENDE_DOKUMENTER },
    ...dokumentFilterGrupper
      .sort((a, b) => a.navn.localeCompare(b.navn))
      .map(gruppe => ({
        label: gruppe.navn,
        value: gruppe.kilde,
      })),
  ];

  const [kunDenneBehandlingen, setKunDenneBehandlingen] = useState(false);
  const [valgteDokumentTyper, setValgteDokumentTyper] = useState<
    Set<DokumentfilterGruppeType | KommunikasjonsretningType>
  >(new Set());

  const erDokumentfilterGruppeType = (value: string): value is DokumentfilterGruppeType =>
    dokumentFilterGrupper.some(gruppe => gruppe.kilde === value);

  const oppdaterValgte = (type: DokumentfilterGruppeType | KommunikasjonsretningType, isSelected?: boolean) =>
    setValgteDokumentTyper(prev => {
      const newSet = new Set(prev);
      if (isSelected) {
        newSet.add(type);
      } else {
        newSet.delete(type);
      }
      return newSet;
    });

  const onToggleDokumentType = (option: string, isSelected?: boolean) => {
    if (option === KUN_DENNE_BEHANDLINGEN) {
      setKunDenneBehandlingen(prev => isSelected ?? !prev);
      return;
    }
    if (erKommunikasjonsretning(option)) {
      oppdaterValgte(getKommunikasjonsretning(option), isSelected);
      return;
    }
    if (!erDokumentfilterGruppeType(option)) {
      throw new Error(`Ugyldig dokumentfiltergruppe type: ${option}`);
    }
    oppdaterValgte(option, isSelected);
  };

  const valgteAlternativer = alternativer.filter(a => {
    if (a.value === KUN_DENNE_BEHANDLINGEN) {
      return kunDenneBehandlingen;
    }
    if (erKommunikasjonsretning(a.value)) {
      return valgteDokumentTyper.has(getKommunikasjonsretning(a.value));
    }
    return valgteDokumentTyper.has(a.value);
  });

  const visDokument = (document: DokumentDto) => {
    if (kunDenneBehandlingen && !document.behandlinger?.some(b => b === behandlingId)) {
      return false;
    }
    if (valgteDokumentTyper.size === 0) {
      return true;
    }
    const { dokumentgruppe } = document;
    return [...valgteDokumentTyper].some(
      type =>
        type === document.kommunikasjonsretning ||
        (dokumentgruppe != null && dokumentgruppe.some(gruppe => gruppe === type)),
    );
  };

  return { alternativer, valgteAlternativer, onToggleDokumentType, visDokument };
};
