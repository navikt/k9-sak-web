import { ExternalLinkIcon } from '@navikt/aksel-icons';
import { BodyLong, Button, CopyButton, Dialog, Link } from '@navikt/ds-react';
import { useMutation } from '@tanstack/react-query';
import { useContext, useRef, useState } from 'react';
import type { DokumenterApi } from '../api/DokumenterApi.js';
import { DokumenterApiContext } from '../api/DokumenterApiContext.js';
import styles from './documentList.module.css';
import eksternLinkImageUrl from './icons/ekstern_link_pil_boks.svg';
import type { ModiaFane, ÅpneModiaFane } from './modiaFane.js';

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
export const ModiaLenke = ({
  saksnummer,
  fødselsnummer,
  åpneFane,
  somKnapp = false,
}: {
  saksnummer: number;
  fødselsnummer?: string;
  åpneFane: ÅpneModiaFane;
  somKnapp?: boolean;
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
      {somKnapp ? (
        <Button ref={lenkeRef} size="small" data-color="neutral" onClick={åpneModia} aria-busy={isPending}>
          Modia
        </Button>
      ) : (
        <Link ref={lenkeRef} as="button" className={styles.modiaLink} onClick={åpneModia} aria-busy={isPending}>
          <span>Se Modia</span>
          <img alt="Ekstern lenke" className="ml-2 mb-1" src={eksternLinkImageUrl} />
        </Link>
      )}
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
