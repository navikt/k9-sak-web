import BehandlingStatus from '@fpsak-frontend/kodeverk/src/behandlingStatus';
import BehandlingType, { erTilbakekrevingType } from '@fpsak-frontend/kodeverk/src/behandlingType';
import kodeverkTyper from '@fpsak-frontend/kodeverk/src/kodeverkTyper';
import { ung_kodeverk_varsel_EtterlysningStatus } from '@k9-sak-web/backend/ungsak/generated/types.js';
import { fagsakYtelsesType } from '@k9-sak-web/backend/ungsak/kodeverk/FagsakYtelsesType.js';
import KlagePart from '@k9-sak-web/behandling-klage/src/types/klagePartTsType';
import { ignore404Errors } from '@k9-sak-web/gui/app/errorhandling/ignore404Errors.js';
import FeatureTogglesContext from '@k9-sak-web/gui/featuretoggles/FeatureTogglesContext.js';
import MenyData from '@k9-sak-web/gui/sak/meny/MenyData.js';
import { MenySakIndex as MenySakIndexV2 } from '@k9-sak-web/gui/sak/meny/MenySakIndex.js';
import MenyEndreBehandlendeEnhetIndexV2 from '@k9-sak-web/gui/sak/meny/endre-enhet/MenyEndreBehandlendeEnhetIndex.js';
import { MenyEndreFristApiContext } from '@k9-sak-web/gui/sak/meny/endre-frist/MenyEndreFristApiContext.js';
import { MenyEndreFristIndex } from '@k9-sak-web/gui/sak/meny/endre-frist/MenyEndreFristIndex.js';
import MenyHenleggIndexV2 from '@k9-sak-web/gui/sak/meny/henlegg-behandling/MenyHenleggIndex.js';
import MenyNyBehandlingIndexV2 from '@k9-sak-web/gui/sak/meny/ny-behandling/MenyNyBehandlingIndex.js';
import MenySettPaVentIndexV2 from '@k9-sak-web/gui/sak/meny/sett-paa-vent/MenySettPaVentIndex.js';
import MenyTaAvVentIndexV2 from '@k9-sak-web/gui/sak/meny/ta-av-vent/MenyTaAvVentIndex.js';
import { initializeDate } from '@k9-sak-web/lib/dateUtils/initializeDate.js';
import { isProd } from '@k9-sak-web/lib/paths/paths.js';
import ApplicationContextPath from '@k9-sak-web/sak-app/src/app/ApplicationContextPath';
import BehandlingRettigheter from '@k9-sak-web/sak-app/src/behandling/behandlingRettigheterTsType';
import SakRettigheter from '@k9-sak-web/sak-app/src/fagsak/sakRettigheterTsType';
import {
  ArbeidsgiverOpplysningerPerId,
  BehandlingAppKontekst,
  Fagsak,
  FagsakPerson,
  KodeverkMedNavn,
  Personopplysninger,
} from '@k9-sak-web/types';
import { ChevronDownIcon } from '@navikt/aksel-icons';
import { Button } from '@navikt/ds-react';
import { useQuery } from '@tanstack/react-query';
import { use, useCallback, useContext, useEffect, useMemo, useRef } from 'react';
import { useLocation, useNavigate } from 'react-router';
import { getLocationWithDefaultProsessStegAndFakta, pathToBehandling } from '../app/paths';
import useGetEnabledApplikasjonContext from '../app/useGetEnabledApplikasjonContext';
import { UngSakApiKeys, restApiHooks } from '../data/ungsakApi';
import { useNavAnsattForYtelse } from '../data/useNavAnsattForYtelse.js';
import { useVisForhandsvisningAvMelding } from '../data/useVisForhandsvisningAvMelding';
import MenyKodeverk from './MenyKodeverk';
import VurderForutgaendeMedlemskapPaaNyttModal from './VurderForutgaendeMedlemskapPaaNyttModal';
import {
  nyBehandlendeEnhet,
  resumeBehandling,
  setBehandlingOnHold,
  shelveBehandling,
} from './behandlingMenuOperations';

const BEHANDLINGSTYPER_SOM_SKAL_KUNNE_OPPRETTES = [
  BehandlingType.FORSTEGANGSSOKNAD,
  BehandlingType.KLAGE,
  BehandlingType.REVURDERING,
  BehandlingType.TILBAKEKREVING,
  BehandlingType.TILBAKEKREVING_REVURDERING,
];

const findNewBehandlingId = (alleBehandlinger: BehandlingAppKontekst[]): number => {
  alleBehandlinger.sort((b1, b2) =>
    initializeDate(b2.opprettet, undefined, undefined, true).diff(
      initializeDate(b1.opprettet, undefined, undefined, true),
    ),
  );
  return alleBehandlinger[0].id;
};

const getUuidForSisteLukkedeForsteEllerRevurd = (behandlinger: BehandlingAppKontekst[] = []): string => {
  const behandling = behandlinger.find(
    b =>
      b.gjeldendeVedtak &&
      b.status.kode === BehandlingStatus.AVSLUTTET &&
      (b.type.kode === BehandlingType.FORSTEGANGSSOKNAD || b.type.kode === BehandlingType.REVURDERING),
  );
  return behandling ? behandling.uuid : undefined;
};

const EMPTY_ARRAY = [];

export type BehandlendeEnheter = {
  enhetId: string;
  enhetNavn: string;
}[];

interface OwnProps {
  fagsak: Fagsak;
  alleBehandlinger: BehandlingAppKontekst[];
  behandlingId?: number;
  behandlingVersjon?: number;
  behandlingRettigheter: BehandlingRettigheter | undefined;
  sakRettigheter: SakRettigheter;
  oppfriskBehandlinger: () => void;
  behandlendeEnheter: BehandlendeEnheter;
  personopplysninger?: Personopplysninger;
  arbeidsgiverOpplysningerPerId?: ArbeidsgiverOpplysningerPerId;
  showAsDisabled?: boolean;
}

export const BehandlingMenuIndex = ({
  fagsak,
  alleBehandlinger = EMPTY_ARRAY,
  behandlingId,
  behandlingVersjon,
  sakRettigheter,
  behandlingRettigheter,
  oppfriskBehandlinger,
  behandlendeEnheter,
  personopplysninger,
  arbeidsgiverOpplysningerPerId,
  showAsDisabled,
}: OwnProps) => {
  const behandling = alleBehandlinger.find(b => b.id === behandlingId);

  const navigate = useNavigate();
  const location = useLocation();

  const ref = useRef<number>(undefined);
  useEffect(() => {
    const asyncEffect = async () => {
      // Når antallet har endret seg er det laget en ny behandling og denne må da velges
      if (ref.current > 0) {
        const pathname = pathToBehandling(fagsak.saksnummer, findNewBehandlingId(alleBehandlinger));
        await navigate(getLocationWithDefaultProsessStegAndFakta({ ...location, pathname }));
      }

      ref.current = alleBehandlinger.length;
    };
    void asyncEffect();
  }, [alleBehandlinger.length]);

  const { startRequest: sjekkTilbakeKanOpprettes, data: kanBehandlingOpprettes = false } =
    restApiHooks.useRestApiRunner<boolean>(UngSakApiKeys.KAN_TILBAKEKREVING_OPPRETTES);
  const { startRequest: sjekkTilbakeRevurdKanOpprettes, data: kanRevurderingOpprettes = false } =
    restApiHooks.useRestApiRunner<boolean>(UngSakApiKeys.KAN_TILBAKEKREVING_REVURDERING_OPPRETTES);

  const navAnsatt = useNavAnsattForYtelse(fagsak.sakstype);

  const erTilbakekrevingAktivert = useGetEnabledApplikasjonContext().includes(ApplicationContextPath.TILBAKE);

  const alleUngSakKodeverk = restApiHooks.useGlobalStateRestApiData<{ [key: string]: KodeverkMedNavn[] }>(
    UngSakApiKeys.KODEVERK,
  );

  const alleTilbakeKodeverk = restApiHooks.useGlobalStateRestApiData<{ [key: string]: KodeverkMedNavn[] }>(
    UngSakApiKeys.KODEVERK_TILBAKE,
  );

  const menyKodeverk = new MenyKodeverk(behandling?.type)
    .medK9SakKodeverk(alleUngSakKodeverk)
    .medTilbakeKodeverk(alleTilbakeKodeverk)
    .medKlageKodeverk(alleUngSakKodeverk);

  const gaaTilSokeside = useCallback(() => {
    window.location.assign('/');
  }, []);

  const { startRequest: lagNyBehandlingUngSak } = restApiHooks.useRestApiRunner<boolean>(
    UngSakApiKeys.NEW_BEHANDLING_UNGSAK,
  );
  const { startRequest: lagNyBehandlingTilbake } = restApiHooks.useRestApiRunner<boolean>(
    UngSakApiKeys.NEW_BEHANDLING_TILBAKE,
  );
  const { startRequest: lagNyBehandlingKlage } = restApiHooks.useRestApiRunner<boolean>(
    UngSakApiKeys.NEW_BEHANDLING_KLAGE,
  );
  const { startRequest: hentMottakere } = restApiHooks.useRestApiRunner<KlagePart[] | undefined | null>(
    UngSakApiKeys.PARTER_MED_KLAGERETT,
  );
  const { startRequest: vurderForutgaendeMedlemskapPaaNytt } = restApiHooks.useRestApiRunner<boolean>(
    UngSakApiKeys.VURDER_FORUTGAENDE_MEDLEMSKAP_PA_NYTT,
  );
  const menyEndreFristClient = use(MenyEndreFristApiContext);
  const { data: etterlysninger = [] } = useQuery({
    queryKey: ['etterlysninger', behandling?.uuid],
    throwOnError: ignore404Errors,
    queryFn: () => menyEndreFristClient.hentEtterlysninger(behandling?.uuid ?? ''),
    enabled: !!behandling?.uuid,
    select: etterlysninger =>
      etterlysninger.filter(etterlysning => etterlysning.status === ung_kodeverk_varsel_EtterlysningStatus.VENTER),
  });
  const harEtterlysningerMedFrist = etterlysninger.length > 0;

  const featureToggles = useContext(FeatureTogglesContext);

  const fagsakPerson = restApiHooks.useGlobalStateRestApiData<FagsakPerson>(UngSakApiKeys.SAK_BRUKER);

  const lagNyBehandling = useCallback(
    async (bTypeKode: string, params: any) => {
      let lagNy = lagNyBehandlingUngSak;
      if (bTypeKode === BehandlingType.TILBAKEKREVING_REVURDERING || bTypeKode === BehandlingType.TILBAKEKREVING) {
        lagNy = lagNyBehandlingTilbake;
      }
      if (bTypeKode === BehandlingType.KLAGE) {
        lagNy = lagNyBehandlingKlage;
      }
      await lagNy(params);
      oppfriskBehandlinger();
    },
    [lagNyBehandlingTilbake, lagNyBehandlingUngSak, oppfriskBehandlinger],
  );

  const uuidForSistLukkede = useMemo(
    () => getUuidForSisteLukkedeForsteEllerRevurd(alleBehandlinger),
    [alleBehandlinger],
  );
  const previewHenleggBehandling = useVisForhandsvisningAvMelding(behandling, fagsak);

  if (navAnsatt.kanVeilede) {
    return null;
  }

  const behandlingTypeKode = behandling ? behandling.type.kode : undefined;

  if (showAsDisabled) {
    return (
      <Button
        data-color="neutral"
        size="small"
        variant="secondary"
        icon={<ChevronDownIcon title="Ekspander" fontSize="1.5rem" />}
        iconPosition="right"
        disabled
      >
        Behandlingsmeny
      </Button>
    );
  }

  const skalKunneOppretteNyBehandling = () => {
    if (fagsak.sakstype === fagsakYtelsesType.AKTIVITETSPENGER && isProd()) {
      return false;
    }
    return true;
  };

  return (
    <MenySakIndexV2
      data={[
        new MenyData(behandlingRettigheter?.behandlingKanGjenopptas, 'Fortsett behandlingen').medModal(lukkModal => (
          <MenyTaAvVentIndexV2
            behandlingUuid={behandling?.uuid ?? ''}
            behandlingId={behandlingId}
            behandlingVersjon={behandlingVersjon}
            taBehandlingAvVent={resumeBehandling}
            lukkModal={lukkModal}
          />
        )),
        new MenyData(
          behandlingRettigheter?.behandlingKanVurdereForutgaendeMedlemskapPaaNytt,
          'Vurder forutgående medlemskap på nytt',
        ).medModal(lukkModal => (
          <VurderForutgaendeMedlemskapPaaNyttModal
            behandlingUuid={behandling?.uuid ?? ''}
            leggTilAarsak={vurderForutgaendeMedlemskapPaaNytt}
            oppfriskBehandlinger={oppfriskBehandlinger}
            lukkModal={lukkModal}
          />
        )),
        new MenyData(behandlingRettigheter?.behandlingKanSettesPaVent, 'Sett behandlingen på vent').medModal(
          lukkModal => (
            <MenySettPaVentIndexV2
              behandlingUuid={behandling?.uuid}
              behandlingId={behandlingId}
              behandlingVersjon={behandlingVersjon}
              settBehandlingPaVent={setBehandlingOnHold}
              lukkModal={lukkModal}
              erTilbakekreving={erTilbakekrevingType(behandlingTypeKode)}
              erKlage={behandlingTypeKode === BehandlingType.KLAGE}
              navigerEtterSattPåVent={gaaTilSokeside}
              fagsakYtelseType={fagsak.sakstype}
            />
          ),
        ),
        new MenyData(behandlingRettigheter?.behandlingKanHenlegges, 'Henlegg behandlingen og avslutt').medModal(
          lukkModal => (
            <MenyHenleggIndexV2
              behandlingId={behandlingId}
              behandlingVersjon={behandlingVersjon}
              forhandsvisHenleggBehandling={previewHenleggBehandling}
              henleggBehandling={shelveBehandling}
              ytelseType={fagsak.sakstype}
              behandlingType={behandling?.type.kode}
              behandlingResultatTyper={menyKodeverk
                .getKodeverkForValgtBehandling(kodeverkTyper.BEHANDLING_RESULTAT_TYPE)
                .map(kodeverk => kodeverk.kode)}
              lukkModal={lukkModal}
              gaaTilSokeside={gaaTilSokeside}
              personopplysninger={personopplysninger}
              arbeidsgiverOpplysningerPerId={arbeidsgiverOpplysningerPerId}
              hentMottakere={hentMottakere}
            />
          ),
        ),
        new MenyData(behandlingRettigheter?.behandlingKanBytteEnhet, 'Endre behandlende enhet').medModal(lukkModal => (
          <MenyEndreBehandlendeEnhetIndexV2
            behandlingId={behandlingId}
            behandlingVersjon={behandlingVersjon}
            behandlendeEnhetId={behandling?.behandlendeEnhetId}
            behandlendeEnhetNavn={behandling?.behandlendeEnhetNavn}
            nyBehandlendeEnhet={nyBehandlendeEnhet}
            behandlendeEnheter={behandlendeEnheter}
            lukkModal={lukkModal}
          />
        )),
        new MenyData(
          !sakRettigheter.sakSkalTilInfotrygd && skalKunneOppretteNyBehandling(),
          'Opprett ny behandling',
        ).medModal(lukkModal => (
          <MenyNyBehandlingIndexV2
            saksnummer={fagsak.saksnummer}
            behandlingId={behandlingId}
            behandlingUuid={behandling?.uuid}
            behandlingVersjon={behandlingVersjon}
            behandlingType={behandling?.type.kode}
            uuidForSistLukkede={uuidForSistLukkede}
            behandlingOppretting={sakRettigheter.behandlingTypeKanOpprettes.map(b => ({
              behandlingType: b.behandlingType.kode,
              kanOppretteBehandling: b.kanOppretteBehandling,
              gyldigePerioderPerÅrsak: b.gyldigePerioderPerÅrsak?.map(gpa => ({
                årsak: gpa.årsak.kode,
                perioder: gpa.perioder,
              })),
            }))}
            kanTilbakekrevingOpprettes={{
              kanBehandlingOpprettes,
              kanRevurderingOpprettes,
            }}
            erTilbakekrevingAktivert={erTilbakekrevingAktivert}
            behandlingstyper={menyKodeverk.getKodeverkForBehandlingstyper(
              BEHANDLINGSTYPER_SOM_SKAL_KUNNE_OPPRETTES,
              kodeverkTyper.BEHANDLING_TYPE,
            )}
            tilbakekrevingRevurderingArsaker={menyKodeverk.getKodeverkForBehandlingstype(
              BehandlingType.TILBAKEKREVING_REVURDERING,
              kodeverkTyper.BEHANDLING_AARSAK,
            )}
            revurderingArsaker={menyKodeverk.getKodeverkForBehandlingstype(
              BehandlingType.REVURDERING,
              kodeverkTyper.BEHANDLING_AARSAK,
            )}
            ytelseType={fagsak.sakstype}
            lagNyBehandling={lagNyBehandling}
            sjekkOmTilbakekrevingKanOpprettes={sjekkTilbakeKanOpprettes}
            sjekkOmTilbakekrevingRevurderingKanOpprettes={sjekkTilbakeRevurdKanOpprettes}
            lukkModal={lukkModal}
            aktorId={fagsakPerson.aktørId}
            gjeldendeVedtakBehandlendeEnhetId={alleBehandlinger.find(b => b.gjeldendeVedtak)?.behandlendeEnhetId}
          />
        )),
        new MenyData(featureToggles.ENDRE_FRIST && harEtterlysningerMedFrist, 'Utsett frist').medModal(lukkModal => {
          if (behandling && behandling.id && behandling.uuid) {
            return (
              <MenyEndreFristIndex
                lukkModal={lukkModal}
                behandlingId={behandling.id}
                behandlingUuid={behandling?.uuid}
                behandlingVersjon={behandling.versjon}
              />
            );
          }
        }),
      ]}
    />
  );
};

export default BehandlingMenuIndex;
