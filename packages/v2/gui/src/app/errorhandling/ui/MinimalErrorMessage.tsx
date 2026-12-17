import { InlineMessage, Tooltip } from '@navikt/ds-react';
import { type FC, useState } from 'react';
import { ErrorModal } from './ErrorModal.js';
import { type ErrorMessageProps, resolveErrorMessageViewProps } from './ErrorMessageProps.js';
import styles from './minimalErrorMessage.module.css';

/**
 * Kort feilmelding som tar lite plass. Hele meldingen er en knapp som åpner ErrorModal med detaljer, mulighet for å
 * melde feil og prøve på nytt.
 */
export const MinimalErrorMessage: FC<ErrorMessageProps> = props => {
  const [visDetaljer, setVisDetaljer] = useState(false);
  const { className } = props;
  const errorViewProps = resolveErrorMessageViewProps(props);
  return (
    <>
      <Tooltip content="Vis detaljer om feilen" describesChild>
        <InlineMessage
          as="button"
          type="button"
          status="error"
          size="small"
          className={className ? `${styles.notbutton} ${className}` : styles.notbutton}
          onClick={() => setVisDetaljer(true)}
        >
          {errorViewProps.title}
        </InlineMessage>
      </Tooltip>
      <ErrorModal errorProps={visDetaljer ? errorViewProps : undefined} onClose={() => setVisDetaljer(false)} />
    </>
  );
};
