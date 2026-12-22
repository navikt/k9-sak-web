import type { DokumentDto } from '@k9-sak-web/backend/k9sak/kontrakt/dokument/DokumentDto.js';
import { useContext } from 'react';
import FeatureTogglesContext from '../../featuretoggles/FeatureTogglesContext.js';
import DocumentList from './components/DocumentList';
import type { ÅpneModiaFane } from './components/modiaFane.js';
import NyDocumentList, { type DokumentlisteBehandling } from './components/NyDocumentList.js';
import type { Fagsak } from './types/Fagsak';

interface OwnProps {
  documents: DokumentDto[];
  behandlingId?: number;
  behandlingVersjon?: number;
  fagsak: Fagsak;
  saksnummer: number;
  /** Settes bare for behandlinger som tilhører k9-sak. */
  behandlingUuid?: string;
  behandlinger?: DokumentlisteBehandling[];
  visDokumentgrupper?: boolean;
  åpneModiaFane?: ÅpneModiaFane;
}

const DokumenterSakIndex = ({
  documents,
  behandlingId,
  behandlingVersjon,
  fagsak,
  saksnummer,
  behandlingUuid,
  behandlinger = [],
  visDokumentgrupper,
  åpneModiaFane,
}: OwnProps) => {
  const featureToggles = useContext(FeatureTogglesContext);

  if (featureToggles.BRUK_NY_DOKUMENTLISTE) {
    return (
      <NyDocumentList
        documents={documents}
        behandlinger={behandlinger}
        behandlingId={behandlingId}
        behandlingVersjon={behandlingVersjon}
        fagsakPerson={fagsak.person}
        saksnummer={saksnummer}
        behandlingUuid={behandlingUuid}
        sakstype={fagsak?.sakstype}
        visDokumentgrupper={visDokumentgrupper}
        åpneModiaFane={åpneModiaFane}
      />
    );
  }

  return (
    <DocumentList
      documents={documents}
      behandlingId={behandlingId}
      behandlingVersjon={behandlingVersjon}
      fagsakPerson={fagsak.person}
      saksnummer={saksnummer}
      behandlingUuid={behandlingUuid}
      sakstype={fagsak?.sakstype}
      visDokumentgrupper={visDokumentgrupper}
      åpneModiaFane={åpneModiaFane}
    />
  );
};

export default DokumenterSakIndex;
