import type { DokumentDto } from '@k9-sak-web/backend/k9sak/kontrakt/dokument/DokumentDto.js';
import { getBackendUrl } from '@k9-sak-web/lib/paths/paths.js';

const vedtaksdokumenter = ['INNVILGELSE', 'AVSLAG', 'FRITKS', 'ENDRING', 'MANUELL'];

export const inntektsmeldingBrevkode = '4936';

export const isVedtaksdokument = (document: DokumentDto) =>
  vedtaksdokumenter.some(vedtaksdokument => vedtaksdokument === document.brevkode);

export const makeDocumentURL = (saksnummer: number, document: DokumentDto) =>
  `/${getBackendUrl()}/sak/api/dokument/hent-dokument?saksnummer=${saksnummer}&journalpostId=${document.journalpostId}&dokumentId=${document.dokumentId}`;

export const erInntektsmeldingIBruk = (
  document: DokumentDto,
  inntektsmeldingerIBruk: ReadonlyArray<{ journalpostId?: string }> | undefined,
) =>
  document.brevkode === inntektsmeldingBrevkode &&
  inntektsmeldingerIBruk !== undefined &&
  inntektsmeldingerIBruk.some(inntektsmelding => inntektsmelding.journalpostId === document.journalpostId);
