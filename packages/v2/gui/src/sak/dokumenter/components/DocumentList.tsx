import { Kommunikasjonsretning } from '@k9-sak-web/backend/k9sak/kodeverk/dokument/Kommunikasjonsretning.js';
import { type FagsakYtelsesType, fagsakYtelsesType } from '@k9-sak-web/backend/k9sak/kodeverk/FagsakYtelsesType.js';
import type { DokumentDto } from '@k9-sak-web/backend/k9sak/kontrakt/dokument/DokumentDto.js';
import { StarFillIcon } from '@navikt/aksel-icons';
import { BodyShort, HStack, Label, Link, Table, Tooltip, UNSAFE_Combobox } from '@navikt/ds-react';
import { useQuery } from '@tanstack/react-query';
import { useContext } from 'react';
import { ErrorInfoCard } from '../../../app/errorhandling/ui/ErrorInfoCard.js';
import DateTimeLabel from '../../../shared/dateTimeLabel/DateTimeLabel';
import { DokumenterApiContext } from '../api/DokumenterApiContext.js';
import { inntektsmeldingerIBrukQueryOptions } from '../api/dokumenterQueryOptions.js';
import type { FagsakPerson } from '../types/FagsakPerson';
import styles from './documentList.module.css';
import { erInntektsmeldingIBruk, isVedtaksdokument, makeDocumentURL as lagDokumentUrl } from './dokumentUtils.js';
import { ModiaLenke } from './ModiaLenke.js';
import { type ÅpneModiaFane, åpneNyFane } from './modiaFane.js';
import arrowLeftPurpleImageUrl from './icons/arrow_left_purple.svg';
import internDokumentImageUrl from './icons/intern_dokument.svg';
import mottaDokumentImageUrl from './icons/motta_dokument.svg';
import sendDokumentImageUrl from './icons/send_dokument.svg';
import { useDokumenttypeFilter } from './useDokumenttypeFilter.js';

const headerTexts = ['Inn/ut', 'Dokument', 'Gjelder', 'Sendt/mottatt'];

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
  const api = useContext(DokumenterApiContext);
  const { alternativer, valgteAlternativer, onToggleDokumentType, visDokument } = useDokumenttypeFilter({
    visDokumentgrupper,
    medKunDenneBehandlingen: true,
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

  const makeDocumentURL = (document: DokumentDto) => lagDokumentUrl(saksnummer, document);

  const erInntektsmeldingOgBruktIDenneBehandlingen = (document: DokumentDto) =>
    erInntektsmeldingIBruk(document, inntektsmeldingerIBruk);

  return (
    <>
      <div className={styles.controlsContainer}>
        <HStack gap="space-16" align="end" className={styles.dokumenttypeContainer}>
          <UNSAFE_Combobox
            size="small"
            label="Dokumenttype"
            hideLabel
            className={styles.dokumenttypeFilter}
            options={alternativer}
            selectedOptions={valgteAlternativer}
            onToggleSelected={onToggleDokumentType}
            isMultiSelect
            shouldAutocomplete
            placeholder="Alle dokumenttyper"
          />
        </HStack>
        <ModiaLenke saksnummer={saksnummer} fødselsnummer={fagsakPerson?.personnummer} åpneFane={åpneModiaFane} />
      </div>
      <div role="status">
        {inntektsmeldingerIBrukFeil && (
          <ErrorInfoCard
            error={inntektsmeldingerIBrukFeil}
            reset={() => void hentInntektsmeldingerIBrukPåNytt()}
            className={styles.feilmelding}
          />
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
          {documents.filter(visDokument).map(document => {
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
