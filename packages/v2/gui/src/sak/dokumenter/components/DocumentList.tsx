import { type DokumentfilterGruppeType } from '@k9-sak-web/backend/k9sak/kodeverk/dokument/DokumentfilterGruppe.js';
import {
  Kommunikasjonsretning,
  type KommunikasjonsretningType,
} from '@k9-sak-web/backend/k9sak/kodeverk/dokument/Kommunikasjonsretning.js';
import { type FagsakYtelsesType, fagsakYtelsesType } from '@k9-sak-web/backend/k9sak/kodeverk/FagsakYtelsesType.js';
import type { DokumentDto } from '@k9-sak-web/backend/k9sak/kontrakt/dokument/DokumentDto.js';
import { getBackendUrl } from '@k9-sak-web/lib/paths/paths.js';
import { ExternalLinkIcon, StarFillIcon, XMarkOctagonFillIcon } from '@navikt/aksel-icons';
import {
  BodyLong,
  BodyShort,
  Button,
  CopyButton,
  Dialog,
  HStack,
  InfoCard,
  Label,
  Link,
  Table,
  Tooltip,
  UNSAFE_Combobox,
} from '@navikt/ds-react';
import { useMutation, useQuery } from '@tanstack/react-query';
import { useContext, useRef, useState } from 'react';
import { K9KodeverkoppslagContext } from '../../../kodeverk/oppslag/K9KodeverkoppslagContext';
import DateTimeLabel from '../../../shared/dateTimeLabel/DateTimeLabel';
import type { DokumenterApi } from '../api/DokumenterApi.js';
import { DokumenterApiContext } from '../api/DokumenterApiContext.js';
import { inntektsmeldingerIBrukQueryOptions } from '../api/dokumenterQueryOptions.js';
import type { FagsakPerson } from '../types/FagsakPerson';
import styles from './documentList.module.css';
import { type ModiaFane, type ÅpneModiaFane, åpneNyFane } from './modiaFane.js';
import arrowLeftPurpleImageUrl from './icons/arrow_left_purple.svg';
import eksternLinkImageUrl from './icons/ekstern_link_pil_boks.svg';
import internDokumentImageUrl from './icons/intern_dokument.svg';
import mottaDokumentImageUrl from './icons/motta_dokument.svg';
import sendDokumentImageUrl from './icons/send_dokument.svg';

const headerTexts = ['Inn/ut', 'Dokument', 'Gjelder', 'Sendt/mottatt'];

const vedtaksdokumenter = ['INNVILGELSE', 'AVSLAG', 'FRITKS', 'ENDRING', 'MANUELL'];

const inntektsmeldingBrevkode = '4936';

const KUN_DENNE_BEHANDLINGEN = 'KUN_DENNE_BEHANDLINGEN';
const INNGAENDE_DOKUMENTER = 'INNGAENDE_DOKUMENTER';
const UTGAENDE_DOKUMENTER = 'UTGAENDE_DOKUMENTER';

const isVedtaksdokument = (document: DokumentDto) =>
  vedtaksdokumenter.some(vedtaksdokument => vedtaksdokument === document.brevkode);

const isTextMoreThan25char = (text?: string): boolean => !!text && text.length > 25;
const trimText = (text: string): string => `${text?.substring(0, 24)}...`;

const getDirectionImage = (document: DokumentDto): string => {
  if (isVedtaksdokument(document)) {
    return arrowLeftPurpleImageUrl;
  }
  if (document.kommunikasjonsretning === Kommunikasjonsretning.INN) {
    return mottaDokumentImageUrl;
  }
  if (document.kommunikasjonsretning === Kommunikasjonsretning.UT) {
    return sendDokumentImageUrl;
  }
  return internDokumentImageUrl;
};
const getDirectionText = (document: DokumentDto): string => {
  if (document.kommunikasjonsretning === Kommunikasjonsretning.INN) {
    return 'Inn';
  }
  if (document.kommunikasjonsretning === Kommunikasjonsretning.UT) {
    return 'Ut';
  }
  return 'Intern';
};

const modiaDevHosts = new Set(['k9.intern.dev.nav.no', 'ung.intern.dev.nav.no', 'aktivitetspenger.intern.dev.nav.no']);

const modiaProdHosts = new Set(['k9.intern.nav.no', 'ung.intern.nav.no', 'aktivitetspenger.intern.nav.no']);

const getModiaPath = () => {
  const { host } = window.location;
  if (modiaDevHosts.has(host)) {
    return `https://modiapersonoversikt.intern.dev.nav.no/new`;
  }
  if (modiaProdHosts.has(host)) {
    return `https://modiapersonoversikt.intern.nav.no/`;
  }
  return '#';
};

const erHttpsUrl = (url: string) => {
  try {
    return new URL(url).protocol === 'https:';
  } catch {
    return false;
  }
};

// Backend lager lenke med en kortlevd kode i stedet for fnr. Feiler det, viser vi advarselen, siden lenken uten kode
// åpner personen som allerede er aktiv i Modia.
const ModiaLenke = ({
  saksnummer,
  fødselsnummer,
  åpneFane,
}: {
  saksnummer: number;
  fødselsnummer?: string;
  åpneFane: ÅpneModiaFane;
}) => {
  const api = useContext(DokumenterApiContext);
  const lenkeRef = useRef<HTMLButtonElement>(null);
  const [visAdvarsel, setVisAdvarsel] = useState(false);

  const { mutate: sendFanenTilModia, isPending } = useMutation({
    // Returnerer ingenting, så lenken med koden ikke blir liggende i mutation-cachen
    mutationFn: async ({
      dokumenterApi,
      saksnummerVedKlikk,
      fane,
    }: {
      dokumenterApi: DokumenterApi;
      saksnummerVedKlikk: number;
      fane: ModiaFane;
    }) => {
      const url = await dokumenterApi.hentModiaLenke(String(saksnummerVedKlikk));
      if (!erHttpsUrl(url)) {
        throw new Error('Ugyldig Modia-lenke');
      }
      fane.location.replace(url);
    },
    onError: (_feil, { fane }) => {
      fane.close();
      setVisAdvarsel(true);
    },
  });

  const åpneModia = () => {
    if (isPending) {
      return;
    }
    if (!api) {
      setVisAdvarsel(true);
      return;
    }
    // Fanen må åpnes synkront i klikket, ellers blokkeres den av nettleseren
    const fane = åpneFane();
    if (!fane) {
      setVisAdvarsel(true);
      return;
    }
    fane.opener = null;
    sendFanenTilModia({ dokumenterApi: api, saksnummerVedKlikk: saksnummer, fane });
  };

  return (
    <>
      <Link ref={lenkeRef} as="button" className={styles.modiaLink} onClick={åpneModia} aria-busy={isPending}>
        <span>Se Modia</span>
        <img alt="Ekstern lenke" className="ml-2 mb-1" src={eksternLinkImageUrl} />
      </Link>
      <Dialog open={visAdvarsel} onOpenChange={setVisAdvarsel}>
        <Dialog.Popup width="small" returnFocusTo={lenkeRef}>
          <Dialog.Header>
            <Dialog.Title>Modia kan vise feil person</Dialog.Title>
          </Dialog.Header>
          <Dialog.Body>
            <BodyLong spacing>
              Vi klarte ikke å åpne personen direkte. Modia åpner personen som allerede er valgt der, ikke nødvendigvis
              personen i denne saken. Søk opp personen på nytt i Modia før du går videre.
            </BodyLong>
            {fødselsnummer && <CopyButton copyText={fødselsnummer} text="Kopier søkers ID" size="small" />}
          </Dialog.Body>
          <Dialog.Footer>
            <Dialog.CloseTrigger>
              <Button variant="secondary">Avbryt</Button>
            </Dialog.CloseTrigger>
            <Button
              as="a"
              href={getModiaPath()}
              target="_blank"
              rel="noopener noreferrer"
              icon={<ExternalLinkIcon title="åpnes i ny fane" />}
              iconPosition="right"
              onClick={() => setVisAdvarsel(false)}
            >
              Gå til Modia
            </Button>
          </Dialog.Footer>
        </Dialog.Popup>
      </Dialog>
    </>
  );
};

interface OwnProps {
  documents: DokumentDto[];
  behandlingId?: number;
  behandlingVersjon?: number;
  fagsakPerson?: FagsakPerson;
  saksnummer: number;
  behandlingUuid?: string;
  sakstype: FagsakYtelsesType;
  // Ung har ikke tilgang til k9-sak-kodeverket, og dokumentene har ikke dokumentgruppe
  visDokumentgrupper?: boolean;
  // Brukes av stories, så de slipper å mocke window.open
  åpneModiaFane?: ÅpneModiaFane;
}

interface DokumentTypeOption {
  label: string;
  value:
    typeof KUN_DENNE_BEHANDLINGEN | typeof INNGAENDE_DOKUMENTER | typeof UTGAENDE_DOKUMENTER | DokumentfilterGruppeType;
}

/**
 * DocumentList
 *
 * Presentasjonskomponent. Viser dokumenter i en liste. Finnes ingen dokumenter blir det kun vist en label
 * som viser at ingen dokumenter finnes på fagsak.
 */
const DocumentList = ({
  documents,
  behandlingId,
  behandlingVersjon,
  saksnummer,
  behandlingUuid,
  sakstype,
  visDokumentgrupper = true,
  fagsakPerson,
  åpneModiaFane = åpneNyFane,
}: OwnProps) => {
  const kv = useContext(K9KodeverkoppslagContext);
  const api = useContext(DokumenterApiContext);
  const dokumentFilterGrupper = visDokumentgrupper ? kv.k9sak.alleKodeverdierForKodeverk('dokumentFilterGrupper') : [];

  const dokumentTypeAlternativer: DokumentTypeOption[] = [
    { label: 'Vis kun dokumenter fra denne behandlingen', value: KUN_DENNE_BEHANDLINGEN },
    { label: 'Inngående dokumenter', value: INNGAENDE_DOKUMENTER },
    { label: 'Utgående dokumenter', value: UTGAENDE_DOKUMENTER },
    ...dokumentFilterGrupper
      .sort((a, b) => a.navn.localeCompare(b.navn))
      .map(gruppe => ({
        label: gruppe.navn,
        value: gruppe.kilde,
      })),
  ];

  const [kunDenneBehandlingen, setKunDenneBehandlingen] = useState(false);
  const [valgteDokumentTyper, setValgteDokumentTyper] = useState<
    Set<DokumentfilterGruppeType | KommunikasjonsretningType>
  >(new Set());

  const erDokumentfilterGruppeType = (value: string): value is DokumentfilterGruppeType =>
    dokumentFilterGrupper.some(gruppe => gruppe.kilde === value);

  const erKommunikasjonsretning = (value: string): value is typeof INNGAENDE_DOKUMENTER | typeof UTGAENDE_DOKUMENTER =>
    value === INNGAENDE_DOKUMENTER || value === UTGAENDE_DOKUMENTER;

  const getKommunikasjonsretning = (
    value: typeof INNGAENDE_DOKUMENTER | typeof UTGAENDE_DOKUMENTER,
  ): KommunikasjonsretningType => {
    if (value === INNGAENDE_DOKUMENTER) {
      return Kommunikasjonsretning.INN;
    }
    return Kommunikasjonsretning.UT;
  };

  const onToggleDokumentType = (option: string, isSelected?: boolean) => {
    if (option === KUN_DENNE_BEHANDLINGEN) {
      setKunDenneBehandlingen(prev => isSelected ?? !prev);
      return;
    }
    if (erKommunikasjonsretning(option)) {
      const retning = getKommunikasjonsretning(option);
      setValgteDokumentTyper(prev => {
        const newSet = new Set(prev);
        if (isSelected) {
          newSet.add(retning);
        } else {
          newSet.delete(retning);
        }
        return newSet;
      });
      return;
    }
    if (!erDokumentfilterGruppeType(option)) {
      throw new Error(`Ugyldig dokumentfiltergruppe type: ${option}`);
    }
    setValgteDokumentTyper(prev => {
      const newSet = new Set(prev);
      if (isSelected) {
        newSet.add(option);
      } else {
        newSet.delete(option);
      }
      return newSet;
    });
  };

  const erStøttetFagsakYtelseType = [
    fagsakYtelsesType.PLEIEPENGER_SYKT_BARN,
    fagsakYtelsesType.OMSORGSPENGER,
    fagsakYtelsesType.PLEIEPENGER_NÆRSTÅENDE,
    fagsakYtelsesType.OPPLÆRINGSPENGER,
  ].some(t => t === sakstype);

  const { data: vurderinger, isError: inntektsmeldingerIBrukFeilet } = useQuery(
    inntektsmeldingerIBrukQueryOptions(api, behandlingUuid, behandlingVersjon, erStøttetFagsakYtelseType),
  );
  const inntektsmeldingerIBruk = inntektsmeldingerIBrukFeilet ? undefined : vurderinger;

  if (documents.length === 0) {
    return (
      <>
        <div className={styles.controlsContainer}>
          <ModiaLenke saksnummer={saksnummer} fødselsnummer={fagsakPerson?.personnummer} åpneFane={åpneModiaFane} />
        </div>
        <BodyShort size="small" className={styles.noDocuments} data-testid="no-documents">
          Det finnes ingen dokumenter på saken
        </BodyShort>
      </>
    );
  }

  const makeDocumentURL = (document: DokumentDto) =>
    `/${getBackendUrl()}/sak/api/dokument/hent-dokument?saksnummer=${saksnummer}&journalpostId=${document.journalpostId}&dokumentId=${document.dokumentId}`;

  const erInntektsmeldingOgBruktIDenneBehandlingen = (document: DokumentDto) =>
    document.brevkode === inntektsmeldingBrevkode &&
    inntektsmeldingerIBruk &&
    inntektsmeldingerIBruk.length > 0 &&
    inntektsmeldingerIBruk.some(inntektsmelding => inntektsmelding.journalpostId === document.journalpostId);

  return (
    <>
      <div className={styles.controlsContainer}>
        <HStack gap="space-16" align="end" className={styles.dokumenttypeContainer}>
          <UNSAFE_Combobox
            size="small"
            label="Dokumenttype"
            hideLabel
            className={styles.dokumenttypeFilter}
            options={dokumentTypeAlternativer}
            selectedOptions={dokumentTypeAlternativer.filter(a => {
              if (a.value === KUN_DENNE_BEHANDLINGEN) {
                return kunDenneBehandlingen;
              }
              if (erKommunikasjonsretning(a.value)) {
                return valgteDokumentTyper.has(getKommunikasjonsretning(a.value));
              }
              return valgteDokumentTyper.has(a.value);
            })}
            onToggleSelected={onToggleDokumentType}
            isMultiSelect
            shouldAutocomplete
            placeholder="Alle dokumenttyper"
          />
        </HStack>
        <ModiaLenke saksnummer={saksnummer} fødselsnummer={fagsakPerson?.personnummer} åpneFane={åpneModiaFane} />
      </div>
      <div role="status">
        {inntektsmeldingerIBrukFeilet && (
          <InfoCard data-color="danger" size="small" className={styles.feilmelding}>
            <InfoCard.Message icon={<XMarkOctagonFillIcon aria-hidden color="var(--ax-text-danger-decoration)" />}>
              Får ikke markert hvilke inntektsmeldinger som brukes i behandlingen
            </InfoCard.Message>
          </InfoCard>
        )}
      </div>
      <Table className="w-full">
        <Table.Header>
          <Table.Row>
            {headerTexts.map(text => (
              <Table.HeaderCell key={text} scope="col">
                {text}
              </Table.HeaderCell>
            ))}
          </Table.Row>
        </Table.Header>
        <Table.Body>
          {documents
            .filter(document => {
              if (kunDenneBehandlingen && !document.behandlinger?.some(b => b === behandlingId)) {
                return false;
              }
              if (valgteDokumentTyper.size === 0) {
                return true;
              }
              const { dokumentgruppe } = document;
              return [...valgteDokumentTyper].some(
                type =>
                  type === document.kommunikasjonsretning ||
                  (dokumentgruppe != null && dokumentgruppe.some(gruppe => gruppe === type)),
              );
            })
            .map(document => {
              const directionImage = getDirectionImage(document);
              const directionText = getDirectionText(document);
              return (
                <Table.Row
                  key={document.dokumentId}
                  id={document.dokumentId}
                  className={isVedtaksdokument(document) ? styles.borderTop : ''}
                >
                  <Table.DataCell>
                    <Tooltip content={directionText}>
                      <Link
                        className={styles.documentAnchorPlain}
                        href={makeDocumentURL(document)}
                        target="_blank"
                        rel="noopener noreferrer"
                        tabIndex={-1}
                      >
                        <img className="h-5 w-[25px]" src={directionImage} alt={directionText} />
                      </Link>
                    </Tooltip>
                  </Table.DataCell>
                  <Table.DataCell>
                    <Link
                      onClick={event => {
                        event.stopPropagation();
                      }}
                      href={makeDocumentURL(document)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={styles.documentAnchor}
                    >
                      {isVedtaksdokument(document) ? (
                        <Label size="small" as="span">
                          {document.tittel}
                        </Label>
                      ) : (
                        <BodyShort size="small" as="span">
                          {document.tittel}
                        </BodyShort>
                      )}
                      {erInntektsmeldingOgBruktIDenneBehandlingen(document) && (
                        <StarFillIcon className={styles.starIcon} title="Brukes i behandlingen" />
                      )}
                    </Link>
                  </Table.DataCell>
                  <Table.DataCell>
                    <Link
                      className={styles.documentAnchorPlain}
                      href={makeDocumentURL(document)}
                      target="_blank"
                      rel="noopener noreferrer"
                      tabIndex={-1}
                    >
                      {document?.gjelderFor && isTextMoreThan25char(document.gjelderFor) && (
                        <Tooltip content={document.gjelderFor} placement="left">
                          <BodyShort>{trimText(document.gjelderFor)}</BodyShort>
                        </Tooltip>
                      )}
                      {!isTextMoreThan25char(document?.gjelderFor) && document.gjelderFor}
                    </Link>
                  </Table.DataCell>
                  <Table.DataCell>
                    <Link
                      className={styles.documentAnchorPlain}
                      href={makeDocumentURL(document)}
                      target="_blank"
                      rel="noopener noreferrer"
                      tabIndex={-1}
                    >
                      {document.tidspunkt ? (
                        <DateTimeLabel dateTimeString={document.tidspunkt} />
                      ) : (
                        <BodyShort size="small" data-testid="missing-timestamp">
                          I bestilling
                        </BodyShort>
                      )}
                    </Link>
                  </Table.DataCell>
                </Table.Row>
              );
            })}
        </Table.Body>
      </Table>
    </>
  );
};

export default DocumentList;
