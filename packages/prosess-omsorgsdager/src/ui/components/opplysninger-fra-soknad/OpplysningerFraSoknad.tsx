import React from 'react';
import styles from './opplysningerFraSoknad.module.css';

interface Props {
  årsak?: string;
  beskrivelse?: string;
  periodeTekst: string;
  periode?: string;
  fraDatoFraSoknad?: string;
}

const OpplysningerFraSoknad: React.FunctionComponent<Props> = ({
  årsak,
  beskrivelse,
  periode,
  periodeTekst,
  fraDatoFraSoknad,
}) => (
  <div className={styles.opplysningerFraSoknad}>
    <div>Opplysninger fra søknaden:</div>
    {typeof årsak !== 'undefined' && årsak.length > 0 && (
      <>
        <h4>Oppgitt årsak</h4>
        <p>{årsak}</p>
      </>
    )}

    {typeof beskrivelse !== 'undefined' && beskrivelse.length > 0 && (
      <>
        <h4>Beskrivelse</h4>
        <p className={styles.begrunnelseContainer}>{beskrivelse}</p>
      </>
    )}

    {typeof periode !== 'undefined' && periode.length > 0 && (
      <>
        <h4>{periodeTekst}</h4>
        <p>{periode}</p>
      </>
    )}
    {typeof fraDatoFraSoknad !== 'undefined' && (
      <>
        <h4>Fra dato i søknaden</h4>
        <p>{fraDatoFraSoknad}</p>
      </>
    )}
  </div>
);
export default OpplysningerFraSoknad;
