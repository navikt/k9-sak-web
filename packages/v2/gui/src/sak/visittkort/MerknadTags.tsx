import { XMarkOctagonIcon } from '@navikt/aksel-icons';
import { useSuspenseQuery } from '@tanstack/react-query';
import { Suspense } from 'react';
import { ErrorBoundary } from '../../app/errorhandling/boundary/ErrorBoundary.js';
import { useK9StatusApi } from '../../shared/statusstriper/K9StatusApiContext.js';
import { behandlingMerknaderQueryOptions, fagsakMerknaderQueryOptions } from './api/merknaderQueryOptions.js';
import TagContainer from './TagContainer.js';

const FagsakMerknadTags = ({ saksnummer }: { saksnummer: string }) => {
  const { data } = useSuspenseQuery(fagsakMerknaderQueryOptions(useK9StatusApi(), saksnummer));
  return data?.utenlandssak?.aktiv ? <TagContainer tagVariant="success">Utenlandssak</TagContainer> : null;
};

const BehandlingMerknadTags = ({ behandlingUuid }: { behandlingUuid: string }) => {
  const { data } = useSuspenseQuery(behandlingMerknaderQueryOptions(useK9StatusApi(), behandlingUuid));
  return data?.hastesak?.aktiv ? <TagContainer tagVariant="error">Hastesak</TagContainer> : null;
};

const MerknadFeilTag = () => (
  <TagContainer tagVariant="error" icon={<XMarkOctagonIcon aria-hidden />}>
    Henting av merknad feilet
  </TagContainer>
);

export interface MerknadTagsProps {
  saksnummer: string;
  /** Settes bare for behandlinger som tilhører k9-sak. */
  behandlingUuid?: string;
}

const MerknadTags = ({ saksnummer, behandlingUuid }: MerknadTagsProps) => (
  <>
    <ErrorBoundary key={saksnummer} errorFallback={MerknadFeilTag} handledBy="FagsakMerknadTags">
      <Suspense fallback={null}>
        <FagsakMerknadTags saksnummer={saksnummer} />
      </Suspense>
    </ErrorBoundary>
    {behandlingUuid && (
      <ErrorBoundary key={behandlingUuid} errorFallback={MerknadFeilTag} handledBy="BehandlingMerknadTags">
        <Suspense fallback={null}>
          <BehandlingMerknadTags behandlingUuid={behandlingUuid} />
        </Suspense>
      </ErrorBoundary>
    )}
  </>
);

export default MerknadTags;
