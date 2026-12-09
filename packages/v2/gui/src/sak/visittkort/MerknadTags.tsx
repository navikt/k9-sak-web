import { XMarkOctagonFillIcon } from '@navikt/aksel-icons';
import { useQuery } from '@tanstack/react-query';
import { useEffect } from 'react';
import { captureHandledException } from '../../app/errorhandling/apm.js';
import { useK9StatusApi } from '../../shared/statusstriper/K9StatusApiContext.js';
import { behandlingMerknaderQueryOptions, fagsakMerknaderQueryOptions } from './api/merknaderQueryOptions.js';
import TagContainer from './TagContainer.js';

type MerknadNivå = 'fagsak' | 'behandling';

const useRapporterHåndtertFeil = (error: Error | null, merknadNivå: MerknadNivå) => {
  useEffect(() => {
    if (error != null) {
      captureHandledException(error, { handledBy: 'MerknadTags', merknadNivå });
    }
  }, [error, merknadNivå]);
};

const FeilTag = ({ children }: { children: string }) => (
  <TagContainer
    tagVariant="neutral"
    icon={<XMarkOctagonFillIcon aria-hidden color="var(--ax-text-danger-decoration)" />}
  >
    {children}
  </TagContainer>
);

export interface MerknadTagsProps {
  saksnummer: string;
  /** Settes bare for behandlinger som tilhører k9-sak. */
  behandlingUuid?: string;
}

const MerknadTags = ({ saksnummer, behandlingUuid }: MerknadTagsProps) => {
  const api = useK9StatusApi();
  const fagsakMerknader = useQuery(fagsakMerknaderQueryOptions(api, saksnummer));
  const behandlingMerknader = useQuery(behandlingMerknaderQueryOptions(api, behandlingUuid));

  useRapporterHåndtertFeil(fagsakMerknader.error, 'fagsak');
  useRapporterHåndtertFeil(behandlingMerknader.error, 'behandling');

  const erUtenlandssak = fagsakMerknader.data?.utenlandssak?.aktiv;
  const erHastesak = behandlingMerknader.data?.hastesak?.aktiv;

  return (
    <>
      {erUtenlandssak && <TagContainer tagVariant="success">Utenlandssak</TagContainer>}
      {erHastesak && <TagContainer tagVariant="error">Hastesak</TagContainer>}
      {fagsakMerknader.isError && <FeilTag>Får ikke sjekket om saken er utenlandssak</FeilTag>}
      {behandlingMerknader.isError && <FeilTag>Får ikke sjekket om behandlingen er hastesak</FeilTag>}
    </>
  );
};

export default MerknadTags;
