import { RETTSKILDE_URL, SHAREPOINT_URL } from '@k9-sak-web/konstanter';
import { ExternalLinkIcon, MenuGridIcon } from '@navikt/aksel-icons';
import { Dropdown, InternalHeader, Spacer, Theme } from '@navikt/ds-react';
import Endringslogg from '@navikt/endringslogg';
import { useLocation } from 'react-router';
import { isUngdomsprogramytelsen } from '../../utils/urlUtils';
import styles from './headerPanel.module.css';

const isRunningOnLocalhost = () => window.location.hostname === 'localhost';
const testHosts = [
  'k9.intern.dev.nav.no',
  'ung.intern.dev.nav.no',
  'aktivitetspenger.intern.dev.nav.no',
  // Midlertidig vertsnavn under flytting til GCP. Fjernes etter byttet.
  'k9-sak-web.intern.dev.nav.no',
];
const isInDevelopmentModeOrTestEnvironment = () =>
  isRunningOnLocalhost() || testHosts.includes(window.location.hostname);

const getHeaderTitleHref = (getPathToLos: (() => string | null) | undefined, headerTitleHref: string) => {
  if (!isRunningOnLocalhost()) {
    return getPathToLos?.() || headerTitleHref;
  }
  return headerTitleHref;
};

interface OwnProps {
  navAnsattName?: string;
  navBrukernavn?: string;
  getPathToLos?: () => string | null;
  getPathToK9Punsj?: () => string | null;
  ainntektPath?: string;
  aaregPath: string;
  ytelse: string;
  headerTitleHref: string;
  showEndringslogg?: boolean;
}

/**
 * HeaderWithErrorPanel
 *
 * Presentasjonskomponent. Definerer header-linjen som alltid vises øverst nettleservinduet.
 * Denne viser lenke tilbake til hovedsiden, nettside-navnet, NAV-ansatt navn og lenke til rettskildene.
 */
export const HeaderPanel = ({
  navAnsattName = '',
  navBrukernavn,
  getPathToLos,
  getPathToK9Punsj,
  ainntektPath,
  aaregPath,
  ytelse,
  headerTitleHref,
  showEndringslogg = true,
}: OwnProps) => {
  const location = useLocation();

  const skalViseEndringslogg = !location.pathname.includes('/close') && !!navBrukernavn && showEndringslogg;
  const skalBrukeLos = !isUngdomsprogramytelsen();
  const pathToPunsj = getPathToK9Punsj?.();
  return (
    <div>
      <InternalHeader className={isInDevelopmentModeOrTestEnvironment() ? styles.containerDev : ''}>
        <InternalHeader.Title
          className={isInDevelopmentModeOrTestEnvironment() ? styles.containerDev : ''}
          href={skalBrukeLos ? getHeaderTitleHref(getPathToLos, headerTitleHref) : headerTitleHref}
        >
          {ytelse}
        </InternalHeader.Title>
        <Spacer />
        {skalViseEndringslogg && (
          <Theme theme="light">
            <div className={styles['endringsloggContainer']}>
              <Endringslogg
                userId={navBrukernavn}
                appId="K9_SAK"
                appName="K9 Sak"
                backendUrl="/k9/endringslogg"
                stil="lys"
                alignLeft
                maxEntries={150}
              />
            </div>
          </Theme>
        )}
        <Dropdown>
          <InternalHeader.Button
            as={Dropdown.Toggle}
            className={isInDevelopmentModeOrTestEnvironment() ? styles.containerDev : ''}
          >
            <MenuGridIcon style={{ fontSize: '1.5rem' }} title="Systemer og oppslagsverk" />
          </InternalHeader.Button>
          <Dropdown.Menu>
            <Dropdown.Menu.GroupedList>
              <Dropdown.Menu.GroupedList.Heading>Systemer og oppslagsverk</Dropdown.Menu.GroupedList.Heading>
              {ainntektPath && (
                <Dropdown.Menu.GroupedList.Item as="a" target="_blank" href={ainntektPath}>
                  A-inntekt <ExternalLinkIcon aria-hidden />
                </Dropdown.Menu.GroupedList.Item>
              )}
              <Dropdown.Menu.GroupedList.Item as="a" target="_blank" href={aaregPath}>
                Aa-registeret <ExternalLinkIcon aria-hidden />
              </Dropdown.Menu.GroupedList.Item>
              <Dropdown.Menu.GroupedList.Item as="a" target="_blank" href={RETTSKILDE_URL}>
                Rettskildene <ExternalLinkIcon aria-hidden />
              </Dropdown.Menu.GroupedList.Item>
              <Dropdown.Menu.GroupedList.Item as="a" target="_blank" href={SHAREPOINT_URL}>
                Sharepoint <ExternalLinkIcon aria-hidden />
              </Dropdown.Menu.GroupedList.Item>
              {pathToPunsj != null ? (
                <Dropdown.Menu.GroupedList.Item as="a" target="_blank" href={pathToPunsj}>
                  Punsj <ExternalLinkIcon aria-hidden />
                </Dropdown.Menu.GroupedList.Item>
              ) : null}
            </Dropdown.Menu.GroupedList>
          </Dropdown.Menu>
        </Dropdown>
        <InternalHeader.User name={navAnsattName} />
      </InternalHeader>
    </div>
  );
};
