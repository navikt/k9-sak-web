import { resolveLoginURL, withRedirectToCurrentLocation } from '@k9-sak-web/backend/shared/auth/resolveLoginURL.js';
import type { ExtendedApiError } from '@k9-sak-web/backend/shared/errorhandling/ExtendedApiError.js';
import { EnterIcon } from '@navikt/aksel-icons';
import { BodyLong, List } from '@navikt/ds-react';
import type { ReactNode } from 'react';
import { formatDate, timeFormat } from '../../../utils/formatters.js';
import { reloadAction, reloadActionWithFormResetWarning, restartAction } from './ErrorFixAction.js';
import type { ErrorViewProps } from './resolveErrorViewProps.js';

// Utleder feilmelding og anbefalt handling som blir vist for ulike ExtendedApiError varianter.
// Slik at bruker forhåpentlegvis kan forstå kva som har gått gale og korrigere viss mulig.
export const resolveApiErrorViewProps = (error: ExtendedApiError): ErrorViewProps => {
  let title = 'Oi! Noe gikk galt';
  let errorInfo: ReactNode = <BodyLong>Det oppsto en feil i systemet.</BodyLong>;
  let fixAction = reloadAction;

  if (error.isUnauthorized) {
    const loginUrl = withRedirectToCurrentLocation(resolveLoginURL(error.location))?.toString() ?? '/';
    fixAction = {
      info: ['Prøv å logge inn på nytt.', 'Meld feil i Porten hvis du ikke får løst den selv.'],
      button: {
        label: 'Logg inn',
        icon: <EnterIcon />,
        href: loginUrl,
      },
    };
    title = 'Ikke innlogget';
    errorInfo = <BodyLong>Du er ikke innlogget.</BodyLong>;
  } else if (error.isForbidden) {
    const årsakstekster = error.resolveÅrsakIkkeTilgangTekster();
    title = 'Ikke tilgang';
    errorInfo =
      årsakstekster.length > 0 ? (
        <List>
          {årsakstekster.map(tekst => (
            <List.Item key={tekst}>{tekst}</List.Item>
          ))}
        </List>
      ) : (
        <BodyLong>Du har ikke tilgang til å gjøre denne handlingen eller se denne informasjonen.</BodyLong>
      );
    fixAction = {
      ...restartAction,
      info: [
        'Hvis du mener at du skal ha rolle/rettighet til dette, tar du kontakt med din ident-ansvarlig.',
        'Hvis du vet at du har den nødvendige tilgangen, melder du feilen i Porten.',
      ],
    };
  } else if (error.isNotFound) {
    title = 'Finner ikke det du spør om';
    errorInfo = 'Systemet finner ikke det du ber om.';
    fixAction = {
      ...restartAction,
      info: ['Prøv å starte på nytt fra forsiden.', 'Meld feil i Porten hvis du ikke får løst den selv.'],
    };
  } else if (error.isBadRequest) {
    const feilmelding = error.bodyFeilmelding;
    const harFeilmelding = feilmelding != null && feilmelding.trim().length > 5;

    title = 'Innsendt forespørsel var ugyldig';
    errorInfo = harFeilmelding ? (
      <BodyLong weight="semibold">{feilmelding}</BodyLong>
    ) : (
      <BodyLong>Et eller flere av feltene er enten fylt inn feil eller mangler utfylling.</BodyLong>
    );
    fixAction = {
      info: harFeilmelding
        ? [
            'Korriger feil rapportert i feilmeldingen over. Prøv deretter å utføre handlingen som feilet på nytt.',
            'Meld feil i porten hvis du ikke får løst det.',
          ]
        : [
            'Se over feltene og vær sikker på at du har fylt dem inn riktig, før du prøver på nytt.',
            'Meld feil i porten hvis du ikke får løst det.',
          ],
    };
  } else if (error.isConflict) {
    title = 'Saksinformasjonen er utdatert';
    errorInfo = (
      <BodyLong>
        Saken har blitt oppdatert med ny informasjon av systemet eller av en annen saksbehandler mens du har jobbet med
        den.
      </BodyLong>
    );
    fixAction = reloadActionWithFormResetWarning;
  } else if (error.isGatewayTimeout) {
    title = 'Dette tok for lang tid';
    errorInfo = 'Systemet har brukt for lang tid på å svare deg.';
    fixAction = reloadAction;
  } else if (error.pollingStatus?.status === 'HALTED') {
    // Speiler 418-håndteringen i resolveAxiosErrorView
    title = 'Bakgrunnsprosess feilet';
    errorInfo = 'Noe gikk galt i bakgrunnsprosess knyttet til saken. Feilen kan være midlertidig.';
    fixAction = {
      ...reloadAction,
      info: [
        'Prøv å laste siden på nytt eller komme tilbake til saken litt senere.',
        'Meld feilen i Porten hvis du ikke får løst det.',
      ],
    };
  } else if (error.pollingStatus?.status === 'DELAYED') {
    const { eta } = error.pollingStatus;
    const tryAgainAfter = eta != null ? ` etter ${formatDate(eta)} kl. ${timeFormat(eta)}` : ` litt senere`;
    title = 'Venter fortsatt på svar';
    errorInfo = (
      <>
        <BodyLong>Saksbehandlingssystemet venter på et annet system som ikke svarer akkurat nå.</BodyLong>
        <BodyLong>Du trenger ikke melde inn en feil, men prøv igjen {tryAgainAfter}.</BodyLong>
      </>
    );
    fixAction = {
      ...reloadAction,
      info: [
        'Prøv å laste siden på nytt.',
        'Sjekk driftsmeldinger eller meld feil i Porten, hvis den ikke løser seg etter hvert.',
      ],
    };
  }

  return {
    error,
    title,
    errorInfo,
    fixAction,
  };
};
