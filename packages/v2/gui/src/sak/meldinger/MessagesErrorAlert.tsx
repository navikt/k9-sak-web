import { Alert, Button } from '@navikt/ds-react';
import type { ErrorBoundaryFallbackProps } from '../../app/errorhandling/boundary/ErrorBoundary.js';
import { loadedErrorId } from '../../app/errorhandling/apm.js';

export const MessagesErrorAlert = ({ reset }: ErrorBoundaryFallbackProps) => {
  return (
    <Alert variant="error">
      Feil ved henting av maler. Brevsending ikke mulig
      <br />
      <small>(loadedErrorId: {loadedErrorId})</small>
      <br />
      <Button variant="tertiary" size="small" onClick={reset}>
        Prøv igjen
      </Button>
    </Alert>
  );
};
