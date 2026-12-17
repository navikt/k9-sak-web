import { Suspense } from 'react';
import { MinimalErrorBoundary } from '../../app/errorhandling/boundary/MinimalErrorBoundary.js';
import { useK9StatusApi } from '../../shared/statusstriper/K9StatusApiContext.js';
import { useSuspenseQueryStrict } from '../../utils/useSuspenseQueryStrict.js';
import { behandlingMerknaderQueryOptions, fagsakMerknaderQueryOptions } from './api/merknaderQueryOptions.js';
import TagContainer from './TagContainer.js';
import tagStyles from './tagContainer.module.css';

// En utdatert merknad er misvisende, så feil fra ny henting vises i stedet for gamle data.
const FagsakMerknadTags = ({ saksnummer }: { saksnummer: string }) => {
  const { data } = useSuspenseQueryStrict(fagsakMerknaderQueryOptions(useK9StatusApi(), saksnummer));
  return data?.utenlandssak?.aktiv ? <TagContainer tagVariant="success">Utenlandssak</TagContainer> : null;
};

const BehandlingMerknadTags = ({ behandlingUuid }: { behandlingUuid: string }) => {
  const { data } = useSuspenseQueryStrict(behandlingMerknaderQueryOptions(useK9StatusApi(), behandlingUuid));
  return data?.hastesak?.aktiv ? <TagContainer tagVariant="error">Hastesak</TagContainer> : null;
};

export interface MerknadTagsProps {
  saksnummer: string;
  /** Settes bare for behandlinger som tilhører k9-sak. */
  behandlingUuid?: string;
}

const MerknadTags = ({ saksnummer, behandlingUuid }: MerknadTagsProps) => (
  <>
    <MinimalErrorBoundary
      key={saksnummer}
      title="Får ikke sjekket om saken er utenlandssak"
      prependFixInfo="Du kan fortsette å behandle saken så lenge du ikke er avhengig av eventuelt manglende merknad."
      className={tagStyles.feilmelding}
    >
      <Suspense fallback={null}>
        <FagsakMerknadTags saksnummer={saksnummer} />
      </Suspense>
    </MinimalErrorBoundary>
    {behandlingUuid && (
      <MinimalErrorBoundary
        key={behandlingUuid}
        title="Får ikke sjekket om behandlingen er hastesak"
        prependFixInfo="Du kan fortsette å behandle saken så lenge du ikke er avhengig av eventuelt manglende merknad."
        className={tagStyles.feilmelding}
      >
        <Suspense fallback={null}>
          <BehandlingMerknadTags behandlingUuid={behandlingUuid} />
        </Suspense>
      </MinimalErrorBoundary>
    )}
  </>
);

export default MerknadTags;
