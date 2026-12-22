import { DokumentfilterGruppe } from '@k9-sak-web/backend/k9sak/kodeverk/dokument/DokumentfilterGruppe.js';
import { Kommunikasjonsretning } from '@k9-sak-web/backend/k9sak/kodeverk/dokument/Kommunikasjonsretning.js';
import { type FagsakYtelsesType, fagsakYtelsesType } from '@k9-sak-web/backend/k9sak/kodeverk/FagsakYtelsesType.js';
import type { DokumentDto } from '@k9-sak-web/backend/k9sak/kontrakt/dokument/DokumentDto.js';
import { UtsattSøknadStatus } from '@k9-sak-web/backend/k9sak/kontrakt/dokument/UtsattSøknadStatus.js';
import type { BehandlingVisningsnavnType } from '@k9-sak-web/backend/ungsak/kontrakt/behandling/BehandlingVisningsnavn.js';
import {
  ArrowForwardIcon,
  FileTextIcon,
  HourglassTopFilledIcon,
  InboxDownIcon,
  InboxUpIcon,
  InformationSquareIcon,
  PencilIcon,
  StarFillIcon,
} from '@navikt/aksel-icons';
import {
  BodyShort,
  Button,
  Dialog,
  ExpansionCard,
  HStack,
  Label,
  Link,
  Switch,
  Table,
  Tag,
  ToggleGroup,
  UNSAFE_Combobox,
  VStack,
} from '@navikt/ds-react';
import { useQuery } from '@tanstack/react-query';
import { Fragment, type ReactNode, useContext, useState } from 'react';
import { ErrorInfoCard } from '../../../app/errorhandling/ui/ErrorInfoCard.js';
import { useKodeverkContext } from '../../../kodeverk/index.js';
import DateTimeLabel from '../../../shared/dateTimeLabel/DateTimeLabel.js';
import { finnKodeverkTypeForBehandlingType, getBehandlingNavn } from '../../../utils/behandlingUtils.js';
import { formaterVisningsnavn } from '../../../utils/formaterVisningsnavn.js';
import { DokumenterApiContext } from '../api/DokumenterApiContext.js';
import { inntektsmeldingerIBrukQueryOptions } from '../api/dokumenterQueryOptions.js';
import type { FagsakPerson } from '../types/FagsakPerson.js';
import { erInntektsmeldingIBruk, isVedtaksdokument, makeDocumentURL } from './dokumentUtils.js';
import { FinnSøkerAndreSteder } from './FinnSøkerAndreSteder.js';
import { type ÅpneModiaFane, åpneNyFane } from './modiaFane.js';
import styles from './nyDocumentList.module.css';
import { useDokumenttypeFilter } from './useDokumenttypeFilter.js';

export interface DokumentlisteBehandling {
  id: number;
  opprettet: string;
  /** Behandlingstypekode */
  type: string;
  visningsnavn?: BehandlingVisningsnavnType;
}

type Visning = 'kronologisk' | 'perBehandling';

const erVisning = (value: string): value is Visning => value === 'kronologisk' || value === 'perBehandling';

const UTEN_BEHANDLING = 'uten-behandling';
const UTSATT_SØKNAD = 'utsatt-soknad';

interface Journalpostgruppe {
  hoveddokument: DokumentDto;
  vedlegg: DokumentDto[];
}

// Vi har ikke informasjon om hvilket dokument som er hoveddokumentet, så det første i journalposten brukes
const grupperPåJournalpost = (dokumenter: DokumentDto[]): Journalpostgruppe[] => {
  const grupper: Journalpostgruppe[] = [];
  const grupperPåId = new Map<string, Journalpostgruppe>();
  dokumenter.forEach(dokument => {
    const eksisterende = dokument.journalpostId ? grupperPåId.get(dokument.journalpostId) : undefined;
    if (eksisterende) {
      eksisterende.vedlegg.push(dokument);
      return;
    }
    const gruppe = { hoveddokument: dokument, vedlegg: [] };
    grupper.push(gruppe);
    if (dokument.journalpostId) {
      grupperPåId.set(dokument.journalpostId, gruppe);
    }
  });
  return grupper;
};

const erPunsjet = (dokument: DokumentDto) =>
  dokument.dokumentgruppe?.some(gruppe => gruppe === DokumentfilterGruppe.PUNSJ) ?? false;

const ikoner = {
  vedtak: { tekst: 'Melding om vedtak', Ikon: InboxUpIcon, className: styles.ikonVedtak },
  punsjet: { tekst: 'Punsjet', Ikon: PencilIcon, className: styles.ikonPunsjet },
  inn: { tekst: 'Inngående dokument', Ikon: InboxDownIcon, className: styles.ikonInn },
  ut: { tekst: 'Utgående dokument', Ikon: InboxUpIcon, className: styles.ikonUt },
  internt: { tekst: 'Internt dokument', Ikon: FileTextIcon, className: styles.ikonInternt },
};

const finnIkon = (dokument: DokumentDto) => {
  if (isVedtaksdokument(dokument)) {
    return ikoner.vedtak;
  }
  if (erPunsjet(dokument)) {
    return ikoner.punsjet;
  }
  if (dokument.kommunikasjonsretning === Kommunikasjonsretning.INN) {
    return ikoner.inn;
  }
  if (dokument.kommunikasjonsretning === Kommunikasjonsretning.UT) {
    return ikoner.ut;
  }
  return ikoner.internt;
};

const DokumentIkon = ({ dokument }: { dokument: DokumentDto }) => {
  const { tekst, Ikon, className } = finnIkon(dokument);
  return <Ikon title={tekst} className={`${styles.ikon} ${className}`} fontSize="1.5rem" />;
};

const UtsattTag = ({ status }: { status: UtsattSøknadStatus }) => {
  switch (status) {
    case UtsattSøknadStatus.UTSATT:
      return (
        <Tag size="xsmall" variant="moderate" data-color="warning" icon={<HourglassTopFilledIcon aria-hidden />}>
          Utsatt
        </Tag>
      );
    case UtsattSøknadStatus.GJENOPPTATT:
      return (
        <Tag size="xsmall" variant="moderate" data-color="neutral" icon={<ArrowForwardIcon aria-hidden />}>
          Tidligere utsatt
        </Tag>
      );
  }
};

const Ikonforklaring = () => {
  const tagforklaringer = [
    { tekst: 'Søknad utsatt og venter på behandling', status: UtsattSøknadStatus.UTSATT },
    { tekst: 'Søknad har vært utsatt og er tatt opp i en senere behandling', status: UtsattSøknadStatus.GJENOPPTATT },
  ];
  const forklaringer: { tekst: string; ikon: ReactNode }[] = [
    ...[ikoner.inn, ikoner.vedtak, ikoner.ut, ikoner.punsjet, ikoner.internt].map(({ tekst, Ikon, className }) => ({
      tekst,
      ikon: <Ikon aria-hidden className={`${styles.ikon} ${className}`} fontSize="1.5rem" />,
    })),
    {
      tekst: 'Inntektsmelding brukt i behandlingen',
      ikon: <StarFillIcon aria-hidden className={`${styles.ikon} ${styles.stjerne}`} fontSize="1.5rem" />,
    },
  ];
  return (
    <Dialog>
      <Dialog.Trigger>
        <Button variant="tertiary" size="small" icon={<InformationSquareIcon aria-hidden />}>
          Forklaring av ikoner
        </Button>
      </Dialog.Trigger>
      <Dialog.Popup position="right" width="small">
        <Dialog.Header>
          <Dialog.Title>Forklaring av ikoner og tagger</Dialog.Title>
        </Dialog.Header>
        <Dialog.Body>
          <VStack as="ul" gap="space-16" className={styles.forklaringsliste}>
            {forklaringer.map(({ tekst, ikon }) => (
              <HStack as="li" key={tekst} gap="space-12" align="center" wrap={false}>
                {ikon}
                <BodyShort>{tekst}</BodyShort>
              </HStack>
            ))}
            {tagforklaringer.map(({ tekst, status }) => (
              <HStack as="li" key={status} gap="space-12" align="center" wrap={false}>
                <UtsattTag status={status} />
                <BodyShort>– {tekst}</BodyShort>
              </HStack>
            ))}
          </VStack>
        </Dialog.Body>
        <Dialog.Footer>
          <Dialog.CloseTrigger>
            <Button variant="secondary">Lukk</Button>
          </Dialog.CloseTrigger>
        </Dialog.Footer>
      </Dialog.Popup>
    </Dialog>
  );
};

interface DokumenttabellProps {
  grupper: Journalpostgruppe[];
  saksnummer: number;
  erIBruk: (dokument: DokumentDto) => boolean;
  medTabellhode: boolean;
  tittel: string;
}

const Dokumenttabell = ({ grupper, saksnummer, erIBruk, medTabellhode, tittel }: DokumenttabellProps) => (
  <Table className={styles.tabell}>
    <caption className={styles.skjult}>{tittel}</caption>
    <colgroup>
      <col className={styles.ikonKolonne} />
      <col />
      <col className={styles.datoKolonne} />
    </colgroup>
    {medTabellhode && (
      <Table.Header className={styles.tabellhode}>
        <Table.Row>
          <Table.HeaderCell scope="col">Inn/ut</Table.HeaderCell>
          <Table.HeaderCell scope="col">Dokument</Table.HeaderCell>
          <Table.HeaderCell scope="col">Sendt/mottatt</Table.HeaderCell>
        </Table.Row>
      </Table.Header>
    )}
    <Table.Body>
      {grupper.map(({ hoveddokument, vedlegg }) => {
        const erVedtak = isVedtaksdokument(hoveddokument);
        return (
          <Fragment key={hoveddokument.dokumentId ?? hoveddokument.journalpostId}>
            <Table.Row>
              <Table.DataCell>
                <DokumentIkon dokument={hoveddokument} />
              </Table.DataCell>
              <Table.DataCell>
                <HStack gap="space-8" align="center" wrap={false}>
                  <Link href={makeDocumentURL(saksnummer, hoveddokument)} target="_blank" rel="noopener noreferrer">
                    {erVedtak ? (
                      <Label size="small" as="span">
                        {hoveddokument.tittel}
                      </Label>
                    ) : (
                      <BodyShort size="small" as="span">
                        {hoveddokument.tittel}
                      </BodyShort>
                    )}
                  </Link>
                  {hoveddokument.utsattSøknadStatus && <UtsattTag status={hoveddokument.utsattSøknadStatus} />}
                  {erIBruk(hoveddokument) && (
                    <StarFillIcon
                      className={`${styles.ikon} ${styles.stjerne}`}
                      fontSize="1.5rem"
                      title="Brukt i behandlingen"
                    />
                  )}
                </HStack>
              </Table.DataCell>
              <Table.DataCell className={styles.datoCelle}>
                {hoveddokument.tidspunkt ? (
                  <DateTimeLabel dateTimeString={hoveddokument.tidspunkt} />
                ) : (
                  <BodyShort size="small" data-testid="missing-timestamp">
                    I bestilling
                  </BodyShort>
                )}
              </Table.DataCell>
            </Table.Row>
            {vedlegg.map(dokument => (
              <Table.Row key={dokument.dokumentId} className={styles.vedleggRad}>
                <Table.DataCell />
                <Table.DataCell>
                  <div className={styles.vedlegg}>
                    <span className={styles.vedleggslinje} aria-hidden />
                    <Link href={makeDocumentURL(saksnummer, dokument)} target="_blank" rel="noopener noreferrer">
                      <span className={styles.skjult}>Vedlegg: </span>
                      <BodyShort size="small" as="span">
                        {dokument.tittel}
                      </BodyShort>
                    </Link>
                  </div>
                </Table.DataCell>
                <Table.DataCell />
              </Table.Row>
            ))}
          </Fragment>
        );
      })}
    </Table.Body>
  </Table>
);

interface Behandlingsgruppe {
  key: string;
  tittel: string;
  tabelltittel: string;
  beskrivelse?: string;
  grupper: Journalpostgruppe[];
}

const erUtsatt = (dokument: DokumentDto) => dokument.utsattSøknadStatus === UtsattSøknadStatus.UTSATT;

const useBehandlingsgrupper = (
  dokumenter: DokumentDto[],
  behandlinger: DokumentlisteBehandling[],
): Behandlingsgruppe[] => {
  const { kodeverkNavnFraKode } = useKodeverkContext();

  // Dokumentene er knyttet til behandlinger i k9-sak/ung-sak, så klage og tilbakekreving tas ikke med
  const nummererte = behandlinger
    .filter(b => finnKodeverkTypeForBehandlingType(b.type) === 'kodeverk')
    .toSorted((a, b) => a.opprettet.localeCompare(b.opprettet))
    .map((behandling, index) => ({ behandling, nummer: index + 1 }));

  const behandlingsnavn = (behandling: DokumentlisteBehandling) => {
    const navn =
      formaterVisningsnavn(behandling.visningsnavn) || getBehandlingNavn(behandling.type, kodeverkNavnFraKode);
    return navn.charAt(0).toLowerCase() + navn.slice(1);
  };

  const kjenteIder = new Set(nummererte.map(({ behandling }) => behandling.id));

  // Utsatte søknader vises bare i egen gruppe, siden de ikke behandles nå
  const utsatte = dokumenter.filter(erUtsatt);
  const øvrige = dokumenter.filter(d => !erUtsatt(d));

  const utsattSøknad: Behandlingsgruppe = {
    key: UTSATT_SØKNAD,
    tittel: 'Utsatt søknad',
    tabelltittel: 'Utsatte søknader',
    beskrivelse: 'Søknad er utsatt til senere behandling og behandles ikke nå',
    grupper: grupperPåJournalpost(utsatte),
  };

  const behandlingsgrupper = nummererte.toReversed().map(({ behandling, nummer }) => ({
    key: String(behandling.id),
    tittel: `Behandling ${nummer} – ${behandlingsnavn(behandling)}`,
    tabelltittel: `Dokumenter i behandling ${nummer} – ${behandlingsnavn(behandling)}`,
    grupper: grupperPåJournalpost(øvrige.filter(d => d.behandlinger?.includes(behandling.id))),
  }));

  const utenBehandling = {
    key: UTEN_BEHANDLING,
    tittel: 'Ikke knyttet til en behandling',
    tabelltittel: 'Dokumenter som ikke er knyttet til en behandling',
    grupper: grupperPåJournalpost(øvrige.filter(d => !d.behandlinger?.some(id => kjenteIder.has(id)))),
  };

  return [utsattSøknad, ...behandlingsgrupper, utenBehandling].filter(gruppe => gruppe.grupper.length > 0);
};

interface PerBehandlingProps {
  dokumenter: DokumentDto[];
  behandlinger: DokumentlisteBehandling[];
  behandlingId?: number;
  saksnummer: number;
  erIBruk: (dokument: DokumentDto) => boolean;
  ikonforklaring: ReactNode;
}

const DokumenterPerBehandling = ({
  dokumenter,
  behandlinger,
  behandlingId,
  saksnummer,
  erIBruk,
  ikonforklaring,
}: PerBehandlingProps) => {
  const behandlingsgrupper = useBehandlingsgrupper(dokumenter, behandlinger);
  const standardÅpne = () => new Set(behandlingId === undefined ? [] : [String(behandlingId)]);
  const [åpneKort, setÅpneKort] = useState<Set<string>>(standardÅpne);
  const alleErÅpne = behandlingsgrupper.length > 0 && behandlingsgrupper.every(({ key }) => åpneKort.has(key));

  const settÅpen = (key: string, åpen: boolean) =>
    setÅpneKort(prev => {
      const neste = new Set(prev);
      if (åpen) {
        neste.add(key);
      } else {
        neste.delete(key);
      }
      return neste;
    });

  return (
    <>
      <HStack justify="space-between" align="center" className={styles.verktøyrad}>
        {ikonforklaring}
        <Switch
          size="small"
          checked={alleErÅpne}
          onChange={event =>
            setÅpneKort(event.target.checked ? new Set(behandlingsgrupper.map(({ key }) => key)) : standardÅpne())
          }
        >
          Åpne alle
        </Switch>
      </HStack>
      <VStack gap="space-8">
        {behandlingsgrupper.map(({ key, tittel, tabelltittel, beskrivelse, grupper }) => (
          <ExpansionCard
            key={key}
            size="small"
            aria-label={tittel}
            open={åpneKort.has(key)}
            onToggle={åpen => settÅpen(key, åpen)}
            className={key === UTSATT_SØKNAD ? styles.utsattKort : undefined}
          >
            <ExpansionCard.Header>
              <ExpansionCard.Title as="h3" size="small">
                {tittel}
              </ExpansionCard.Title>
              {beskrivelse && <ExpansionCard.Description>{beskrivelse}</ExpansionCard.Description>}
            </ExpansionCard.Header>
            <ExpansionCard.Content>
              <Dokumenttabell
                grupper={grupper}
                saksnummer={saksnummer}
                erIBruk={erIBruk}
                medTabellhode={false}
                tittel={tabelltittel}
              />
            </ExpansionCard.Content>
          </ExpansionCard>
        ))}
      </VStack>
    </>
  );
};

interface OwnProps {
  documents: DokumentDto[];
  behandlinger: DokumentlisteBehandling[];
  behandlingId?: number;
  behandlingVersjon?: number;
  fagsakPerson?: FagsakPerson;
  saksnummer: number;
  behandlingUuid?: string;
  sakstype: FagsakYtelsesType;
  visDokumentgrupper?: boolean;
  åpneModiaFane?: ÅpneModiaFane;
}

const NyDocumentList = ({
  documents,
  behandlinger,
  behandlingId,
  behandlingVersjon,
  saksnummer,
  behandlingUuid,
  sakstype,
  visDokumentgrupper = true,
  fagsakPerson,
  åpneModiaFane = åpneNyFane,
}: OwnProps) => {
  const api = useContext(DokumenterApiContext);
  const [visning, setVisning] = useState<Visning>('kronologisk');
  const { alternativer, valgteAlternativer, onToggleDokumentType, visDokument } = useDokumenttypeFilter({
    visDokumentgrupper,
    medKunDenneBehandlingen: false,
    behandlingId,
  });

  const erStøttetFagsakYtelseType = [
    fagsakYtelsesType.PLEIEPENGER_SYKT_BARN,
    fagsakYtelsesType.OMSORGSPENGER,
    fagsakYtelsesType.PLEIEPENGER_NÆRSTÅENDE,
    fagsakYtelsesType.OPPLÆRINGSPENGER,
  ].some(t => t === sakstype);

  const {
    data: vurderinger,
    error: inntektsmeldingerIBrukFeil,
    refetch: hentInntektsmeldingerIBrukPåNytt,
  } = useQuery(inntektsmeldingerIBrukQueryOptions(api, behandlingUuid, behandlingVersjon, erStøttetFagsakYtelseType));
  const inntektsmeldingerIBruk = inntektsmeldingerIBrukFeil ? undefined : vurderinger;
  const erIBruk = (dokument: DokumentDto) => erInntektsmeldingIBruk(dokument, inntektsmeldingerIBruk);

  const finnSøkerAndreSteder = (
    <div className={styles.finnSøkerAndreSteder}>
      <FinnSøkerAndreSteder
        saksnummer={saksnummer}
        fødselsnummer={fagsakPerson?.personnummer}
        åpneModiaFane={åpneModiaFane}
      />
    </div>
  );

  if (documents.length === 0) {
    return (
      <>
        {finnSøkerAndreSteder}
        <BodyShort size="small" className={styles.ingenDokumenter} data-testid="no-documents">
          Det finnes ingen dokumenter på saken
        </BodyShort>
      </>
    );
  }

  const filtrerteDokumenter = documents.filter(visDokument);
  const ikonforklaring = <Ikonforklaring />;

  return (
    <>
      {finnSøkerAndreSteder}
      <HStack gap="space-16" justify="space-between" align="end" className={styles.filterrad}>
        <UNSAFE_Combobox
          size="small"
          label="Dokumenttype"
          className={styles.dokumenttypeFilter}
          options={alternativer}
          selectedOptions={valgteAlternativer}
          onToggleSelected={onToggleDokumentType}
          isMultiSelect
          shouldAutocomplete
          placeholder="Alle dokumenttyper"
        />
        <ToggleGroup
          size="small"
          label="Visning"
          value={visning}
          onChange={value => {
            if (erVisning(value)) {
              setVisning(value);
            }
          }}
        >
          <ToggleGroup.Item value="kronologisk" label="Kronologisk" />
          <ToggleGroup.Item value="perBehandling" label="Per behandling" />
        </ToggleGroup>
      </HStack>
      <div role="status">
        {inntektsmeldingerIBrukFeil && (
          <ErrorInfoCard
            error={inntektsmeldingerIBrukFeil}
            reset={() => void hentInntektsmeldingerIBrukPåNytt()}
            className={styles.feilmelding}
          />
        )}
      </div>
      {visning === 'kronologisk' ? (
        <>
          <div className={styles.verktøyrad}>{ikonforklaring}</div>
          <Dokumenttabell
            grupper={grupperPåJournalpost(filtrerteDokumenter)}
            saksnummer={saksnummer}
            erIBruk={erIBruk}
            medTabellhode
            tittel="Dokumenter på saken"
          />
        </>
      ) : (
        <DokumenterPerBehandling
          dokumenter={filtrerteDokumenter}
          behandlinger={behandlinger}
          behandlingId={behandlingId}
          saksnummer={saksnummer}
          erIBruk={erIBruk}
          ikonforklaring={ikonforklaring}
        />
      )}
    </>
  );
};

export default NyDocumentList;
