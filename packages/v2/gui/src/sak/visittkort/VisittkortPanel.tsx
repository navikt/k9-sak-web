import {
  k9_kodeverk_person_NavBrukerKjønn as navBrukerKjonn,
  type k9_sak_kontrakt_infotrygd_DirekteOvergangDto as DirekteOvergangDto,
  type k9_sak_kontrakt_fagsak_RelatertSakDto as RelatertSakDto,
} from '@k9-sak-web/backend/k9sak/generated/types.js';
import { fagsakYtelsesType } from '@k9-sak-web/backend/k9sak/kodeverk/FagsakYtelsesType.js';
import FeatureTogglesContext from '@k9-sak-web/gui/featuretoggles/FeatureTogglesContext.js';
import { prettifyDateString } from '@k9-sak-web/lib/dateUtils/dateUtils.js';
import { dateToday, initializeDate } from '@k9-sak-web/lib/dateUtils/initializeDate.js';
import { HStack } from '@navikt/ds-react';
import { Gender, PersonCard } from '@navikt/ft-plattform-komponenter';
import { useContext } from 'react';
import type { Fagsak } from '../Fagsak.js';
import { ErrorBoundary } from '../../app/errorhandling/boundary/ErrorBoundary.js';
import { isUngdomsprogramytelsen } from '../../utils/urlUtils';
import MerknadTags from './MerknadTags.js';
import RelatertFagsak from './relatert-fagsak/RelatertFagsak';
import TagContainer from './TagContainer';
import type { FagsakPerson } from './types/FagsakPerson';
import type { Personopplysninger } from './types/Personopplysninger';
import VisittkortDetaljerPopup from './VisittkortDetaljerPopup';
import VisittkortLabels from './VisittkortLabels';
import styles from './visittkortPanel.module.css';

const utledKjonn = (kjonn: string): Gender => {
  if (kjonn === navBrukerKjonn.KVINNE) {
    return Gender.female;
  }
  return kjonn === navBrukerKjonn.MANN ? Gender.male : Gender.unknown;
};

export interface VisittkortPanelProps {
  fagsakPerson: FagsakPerson;
  språkkode?: string;
  personopplysninger?: Personopplysninger;
  harTilbakekrevingVerge?: boolean;
  relaterteFagsaker?: RelatertSakDto;
  direkteOvergangFraInfotrygd?: DirekteOvergangDto;
  erPbSak?: boolean;
  hideVisittkortDetaljerPopup?: boolean;
  ungdomsytelseDeltakerStatus?: {
    deltakerErUtmeldt: boolean;
    deltakerErIProgrammet: boolean;
  };
  erIkkeDigitalBruker?: boolean;
  /**
   * Når satt hentes merknader for saken (utenlandssak), og det vises om søkeren kan bruke endringsmeldingen for
   * pleiepenger. Krever K9StatusApiContext.
   */
  saksnummer?: string;
  /** Når satt sammen med saksnummer hentes merknader for behandlingen (hastesak). Bare for k9-sak-behandlinger. */
  behandlingUuid?: string;
  sakstype?: Fagsak['sakstype'];
}

const VisittkortPanelInnhold = ({
  fagsakPerson,
  personopplysninger,
  språkkode,
  harTilbakekrevingVerge,
  relaterteFagsaker,
  direkteOvergangFraInfotrygd,
  erPbSak,
  hideVisittkortDetaljerPopup,
  ungdomsytelseDeltakerStatus,
  erIkkeDigitalBruker,
  saksnummer,
  behandlingUuid,
  sakstype,
}: VisittkortPanelProps) => {
  const featureToggles = useContext(FeatureTogglesContext);
  const erDirekteOvergangFraInfotrygd =
    direkteOvergangFraInfotrygd && direkteOvergangFraInfotrygd?.skjæringstidspunkter?.length > 0;

  const tags = (
    <HStack gap="space-8" align="center">
      {erDirekteOvergangFraInfotrygd && <TagContainer tagVariant="info">Fra Infotrygd</TagContainer>}
      {erPbSak && <TagContainer tagVariant="warning">PB-sak</TagContainer>}
      {saksnummer && <MerknadTags saksnummer={saksnummer} behandlingUuid={behandlingUuid} />}
      {erIkkeDigitalBruker && <TagContainer tagVariant="warning">Ikke-digital bruker</TagContainer>}
    </HStack>
  );

  if (!personopplysninger && !harTilbakekrevingVerge) {
    return (
      <div className={styles.container}>
        <HStack gap="space-16">
          <PersonCard
            name={fagsakPerson.navn}
            fodselsnummer={fagsakPerson.personnummer}
            gender={fagsakPerson.erKvinne ? Gender.female : Gender.male}
            showPersonAge={isUngdomsprogramytelsen()}
            age={fagsakPerson.alder}
          />
          <div className={styles.pushRight}>
            <div className={styles.tags}>{tags}</div>
          </div>
        </HStack>
      </div>
    );
  }
  if (harTilbakekrevingVerge) {
    return (
      <div className={styles.container}>
        <HStack gap="space-16">
          <PersonCard
            name={fagsakPerson.navn}
            fodselsnummer={fagsakPerson.personnummer}
            gender={fagsakPerson.erKvinne ? Gender.female : Gender.male}
            showPersonAge={isUngdomsprogramytelsen()}
            age={fagsakPerson.alder}
            renderLabelContent={() => (
              <VisittkortLabels
                personopplysninger={personopplysninger}
                harTilbakekrevingVerge={harTilbakekrevingVerge}
              />
            )}
          />
          <div className={styles.pushRight}>
            <div className={styles.tags}>{tags}</div>
          </div>
        </HStack>
      </div>
    );
  }
  if (!personopplysninger) {
    return (
      <div className={styles.container}>
        <HStack gap="space-16">
          <PersonCard
            name={fagsakPerson.navn}
            fodselsnummer={fagsakPerson.personnummer}
            gender={fagsakPerson.erKvinne ? Gender.female : Gender.male}
          />
          <div className={styles.pushRight}>
            <div className={styles.tags}>{tags}</div>
          </div>
        </HStack>
      </div>
    );
  }

  const søker = personopplysninger;
  const annenPart = typeof personopplysninger?.annenPart !== 'undefined' ? personopplysninger.annenPart : null;
  const barnSoktFor =
    personopplysninger?.barnSoktFor && personopplysninger.barnSoktFor?.length > 0
      ? personopplysninger.barnSoktFor
      : null;
  const endringsmeldingPsbSaksnummer =
    featureToggles.VIS_ENDRINGSMELDING_PSB_TILGANG && sakstype === fagsakYtelsesType.PLEIEPENGER_SYKT_BARN
      ? saksnummer
      : undefined;

  const beregnAlderPåBarn = (fødselsdato: string) => {
    const iDag = dateToday();
    const formatertFødselsdato = initializeDate(fødselsdato);
    if (iDag.diff(formatertFødselsdato, 'year') > 0) {
      return `${iDag.diff(formatertFødselsdato, 'year')} år`;
    }
    return `${iDag.diff(formatertFødselsdato, 'months')} mnd`;
  };

  return (
    <div className={styles.container}>
      <HStack gap="space-16">
        <HStack>
          <PersonCard
            name={søker.navn}
            fodselsnummer={søker.fnr}
            gender={utledKjonn(søker.navBrukerKjonn)}
            renderMenuContent={
              hideVisittkortDetaljerPopup
                ? undefined
                : () => (
                    <VisittkortDetaljerPopup
                      personopplysninger={søker}
                      språkkode={språkkode}
                      endringsmeldingPsbSaksnummer={endringsmeldingPsbSaksnummer}
                    />
                  )
            }
            renderLabelContent={() => <VisittkortLabels personopplysninger={søker} />}
            showPersonAge={isUngdomsprogramytelsen()}
            age={fagsakPerson.alder}
          />
          <div>
            {ungdomsytelseDeltakerStatus?.deltakerErIProgrammet && (
              <TagContainer tagVariant="success">I programmet</TagContainer>
            )}
            {ungdomsytelseDeltakerStatus?.deltakerErUtmeldt && <TagContainer tagVariant="error">Utmeldt</TagContainer>}
          </div>
        </HStack>
        {annenPart?.aktoerId && (
          <PersonCard
            name={annenPart.navn}
            fodselsnummer={annenPart.fnr}
            gender={utledKjonn(annenPart.navBrukerKjonn)}
            renderMenuContent={() => <VisittkortDetaljerPopup personopplysninger={annenPart} språkkode={språkkode} />}
            isActive={false}
          />
        )}

        <RelatertFagsak relaterteFagsaker={relaterteFagsaker} />
        <div className={styles.pushRight}>
          <HStack gap="space-8">
            {barnSoktFor?.map(barn => (
              <div className={styles.flexContainer} key={barn.aktoerId}>
                <PersonCard
                  name={barn.navn}
                  fodselsnummer={barn.fnr}
                  gender={utledKjonn(barn.navBrukerKjonn)}
                  isChild
                  childAge={`Født ${prettifyDateString(barn.fodselsdato)}, ${beregnAlderPåBarn(barn.fodselsdato)}`}
                />
                {barn.dodsdato && <p className={styles.dødsdatoLabel}>{`Død ${prettifyDateString(barn.dodsdato)}`}</p>}
              </div>
            ))}
          </HStack>
          <div className={styles.tags}>{tags}</div>
        </div>
      </HStack>
    </div>
  );
};

// Uventede feil i visittkortet skal vises her, og ikke stoppe resten av fagsaken.
const VisittkortPanel = (props: VisittkortPanelProps) => (
  <ErrorBoundary>
    <VisittkortPanelInnhold {...props} />
  </ErrorBoundary>
);

export default VisittkortPanel;
