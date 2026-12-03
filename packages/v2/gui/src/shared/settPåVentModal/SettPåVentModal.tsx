import { k9_kodeverk_behandling_aksjonspunkt_Venteårsak } from '@k9-sak-web/backend/k9sak/generated/types.js';
import { VenteÅrsakType } from '@k9-sak-web/backend/k9sak/kodeverk/VenteÅrsakType.js';
import { ung_kodeverk_behandling_aksjonspunkt_Venteårsak } from '@k9-sak-web/backend/ungsak/generated/types.js';
import type { FagsakYtelsesType } from '@k9-sak-web/backend/ungsak/kodeverk/FagsakYtelsesType.js';
import { useKodeverkContext } from '@k9-sak-web/gui/kodeverk/index.js';
import { formatDate } from '@k9-sak-web/gui/utils/formatters.js';
import { type KodeverkObject, KodeverkType } from '@k9-sak-web/lib/kodeverk/types.js';
import { CheckmarkCircleFillIcon } from '@navikt/aksel-icons';
import { BodyShort, Box, Button, Label, Modal, Select } from '@navikt/ds-react';
import { RhfForm, RhfSelect, RhfTextarea } from '@navikt/ft-form-hooks';
import {
  dateAfterOrEqualToToday,
  dateBeforeToday,
  hasValidDate,
  hasValidText,
  maxLength,
  required,
} from '@navikt/ft-form-validators';
import { useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import Datovelger from '../datovelger/Datovelger';
import styles from './settPåVentModal.module.css';

const initFrist = (): string => {
  const date = new Date();
  date.setDate(date.getDate() + 28);
  return date.toISOString().substr(0, 10);
};

const venterårsakerMedKommentarmulighet = [
  k9_kodeverk_behandling_aksjonspunkt_Venteårsak.ANNET,
  k9_kodeverk_behandling_aksjonspunkt_Venteårsak.VENTER_SVAR_PORTEN,
  k9_kodeverk_behandling_aksjonspunkt_Venteårsak.VENTER_SVAR_TEAMS,
  k9_kodeverk_behandling_aksjonspunkt_Venteårsak.VENT_MANGL_FUNKSJ_SAKSBEHANDLER,
];

const venteårsakerSomIkkeKanEndreFrist = [
  ung_kodeverk_behandling_aksjonspunkt_Venteårsak.VENT_INNTEKT_RAPPORTERINGSFRIST,
  ung_kodeverk_behandling_aksjonspunkt_Venteårsak.VENTER_PÅ_ETTERLYST_INNTEKT_UTTALELSE,
];

const venterEtterlysInntektsmeldingKode =
  k9_kodeverk_behandling_aksjonspunkt_Venteårsak.VENTER_PÅ_ETTERLYST_INNTEKTSMELDINGER;

const isButtonDisabled = (
  frist: string | undefined,
  showAvbryt: boolean,
  hasManualPaVent: boolean,
  erVenterEtterlysInntektsmelding: boolean,
  formHasChanges: boolean,
): boolean => {
  if (erVenterEtterlysInntektsmelding) {
    return false;
  }
  const dateNotValid = !frist || !!hasValidDate(frist) || !!dateAfterOrEqualToToday(frist);
  const defaultOptions = (!hasManualPaVent || showAvbryt) && !formHasChanges;
  return defaultOptions || dateNotValid;
};

const hovedKnappenType = (
  venteArsakHasChanged: boolean,
  fristHasChanged: boolean,
  ventearsakVariantHasChanged: boolean,
): boolean => venteArsakHasChanged || fristHasChanged || ventearsakVariantHasChanged;

const getPaVentText = (
  originalVentearsak: string | undefined,
  hasManualPaVent: boolean,
  frist: string | undefined,
  originalFrist: string | undefined,
  showEndreFrist: boolean,
) => {
  if (originalVentearsak) {
    if (originalVentearsak === venterEtterlysInntektsmeldingKode && originalFrist && !showEndreFrist) {
      return `Etterlysning av inntektsmelding er sendt og behandlingen er satt på vent til ${formatDate(originalFrist)}. Du kommer nå tilbake til LOS.`;
    }
    return hasManualPaVent || frist ? 'Behandlingen er satt på vent med frist:' : 'Behandlingen er satt på vent';
  }

  return hasManualPaVent || frist ? 'Behandlingen settes på vent med frist' : 'Behandlingen settes på vent';
};

const automatiskeVentearsakerForTilbakekreving = [
  VenteÅrsakType.VENT_PÅ_BRUKERTILBAKEMELDING,
  VenteÅrsakType.VENT_PÅ_TILBAKEKREVINGSGRUNNLAG,
];

const inkluderVentearsak = (ventearsak: KodeverkObject, valgtVentearsak?: string): boolean =>
  automatiskeVentearsakerForTilbakekreving.includes(ventearsak.kode) ? ventearsak.kode === valgtVentearsak : true;

const getKodeverkKilde = (erTilbakekreving: boolean, erKlage: boolean) => {
  if (erTilbakekreving) {
    return 'kodeverkTilbake';
  }
  if (erKlage) {
    return 'kodeverkKlage';
  }
  return 'kodeverk';
};

interface PureOwnProps {
  submitCallback: (formData: FormState) => void | Promise<void>;
  cancelEvent: () => void;
  showModal: boolean;
  erTilbakekreving: boolean;
  erKlage: boolean;
  visBrevErBestilt?: boolean;
  hasManualPaVent: boolean;
  frist?: string;
  fagsakYtelseType?: FagsakYtelsesType;
  ventearsak?: string;
  ventearsakVariant?: string;
  navigerEtterEndreFrist: () => void;
}

export interface FormState {
  ventearsak: string;
  frist: string;
  ventearsakVariant: string | undefined;
}

// Data fra det gamle /kodeverk-endepunktet: kanVelges kommer som streng, og bare ung-sak sender ytelseTyper.
interface UtvidetKodeverkObject extends KodeverkObject {
  kanVelges: string;
  ytelseTyper?: FagsakYtelsesType[];
}

const maxLength200 = maxLength(200);
export const SettPåVentModal = ({
  submitCallback,
  cancelEvent,
  showModal,
  erTilbakekreving,
  erKlage,
  fagsakYtelseType,
  frist: originalFrist,
  ventearsak: originalVentearsak,
  visBrevErBestilt = false,
  hasManualPaVent,
  ventearsakVariant: originalVentearsakVariant,
  navigerEtterEndreFrist,
}: PureOwnProps) => {
  const formMethods = useForm<FormState>({
    defaultValues: buildInitialValues(originalVentearsak, originalFrist, hasManualPaVent, originalVentearsakVariant),
  });
  const frist = useWatch({ control: formMethods.control, name: 'frist' });
  const ventearsak = useWatch({ control: formMethods.control, name: 'ventearsak' });
  const ventearsakVariant = useWatch({ control: formMethods.control, name: 'ventearsakVariant' });
  const { hentKodeverkForKode } = useKodeverkContext();
  const ventearsaker = hentKodeverkForKode(
    KodeverkType.VENT_AARSAK,
    getKodeverkKilde(erTilbakekreving, erKlage),
  ) as UtvidetKodeverkObject[];

  const venteArsakHasChanged = !(originalVentearsak === ventearsak || (!ventearsak && !originalVentearsak));
  const ventearsakVariantHasChanged =
    (!originalVentearsakVariant && !!ventearsakVariant) ||
    (!!originalVentearsakVariant && originalVentearsakVariant !== ventearsakVariant);

  const fristHasChanged = !(originalFrist === frist || (!frist && !originalFrist));
  const erVenterEtterlysInntektsmelding = originalVentearsak === venterEtterlysInntektsmeldingKode;
  const [showEndreFrist, setShowEndreFrist] = useState(
    erVenterEtterlysInntektsmelding ? false : hasManualPaVent || !!originalFrist,
  );

  const showAvbryt = !(originalFrist === frist && !venteArsakHasChanged && !ventearsakVariantHasChanged);
  const formHasChanges = fristHasChanged || venteArsakHasChanged || ventearsakVariantHasChanged;
  const erFristenUtløpt =
    erTilbakekreving &&
    ((frist !== undefined && dateBeforeToday(frist) === null) ||
      (originalFrist !== undefined && dateBeforeToday(originalFrist) === null));
  const erVenterPaKravgrunnlag = ventearsak === VenteÅrsakType.VENT_PÅ_TILBAKEKREVINGSGRUNNLAG;
  const showFristenTekst = erTilbakekreving && erFristenUtløpt && erVenterPaKravgrunnlag;
  const showSelect = erVenterEtterlysInntektsmelding ? !showEndreFrist : true;
  const showKommentarInput = venterårsakerMedKommentarmulighet.some(va => va === ventearsak);

  const venteArsakerSomKanVelges = [...ventearsaker.filter(va => va.kanVelges === 'true').map(va => va.kode)];

  const toggleEndreFrist = () => setShowEndreFrist(!showEndreFrist);

  const getHovedknappTekst = () => {
    if (erVenterEtterlysInntektsmelding && !showEndreFrist) {
      return 'OK';
    }

    if (erVenterEtterlysInntektsmelding && showEndreFrist) {
      return 'Endre frist';
    }

    return 'Sett på vent';
  };

  const getHovedknappOnClick = () => {
    if (erVenterEtterlysInntektsmelding && showEndreFrist) {
      toggleEndreFrist();
    } else if (!showAvbryt) {
      navigerEtterEndreFrist();
    }
  };

  const handleSubmit = async (data: FormState) => {
    await submitCallback(data);
  };

  const disableEndreFrist = venteårsakerSomIkkeKanEndreFrist.some(va => va === ventearsak);

  return (
    <Modal
      className={`${styles.modal} ${styles.settPaVentModal}`}
      open={showModal}
      aria-label={originalVentearsak ? 'Behandlingen er satt på vent' : 'Behandlingen settes på vent med frist'}
      onClose={cancelEvent}
      data-testid="SettPaVentModal"
    >
      <RhfForm<FormState> formMethods={formMethods} onSubmit={handleSubmit} data-testid="ventModalForm">
        <Modal.Header>
          <div className={styles.topContainer}>
            <div>
              <CheckmarkCircleFillIcon fontSize={30} style={{ color: 'var(--ax-bg-success-strong)' }} />
            </div>
            <div className={styles.divider} />
            <div className={styles.calendarContainer}>
              <BodyShort size="small" className={styles.label}>
                {getPaVentText(originalVentearsak, hasManualPaVent, frist, originalFrist, showEndreFrist)}
              </BodyShort>
              {showEndreFrist && (
                <div className={styles.datePicker}>
                  <Datovelger
                    name="frist"
                    validate={[required, hasValidDate, dateAfterOrEqualToToday]}
                    data-testid="datofelt"
                    label={getPaVentText(originalVentearsak, hasManualPaVent, frist, originalFrist, showEndreFrist)}
                    readOnly={disableEndreFrist}
                  />
                </div>
              )}
            </div>
          </div>
        </Modal.Header>
        <Modal.Body>
          <div className={styles.contentContainer}>
            {showSelect && (
              <div className={styles.selectContainer}>
                {erVenterEtterlysInntektsmelding ? (
                  <Select
                    className={styles.disabledNavSelect}
                    disabled
                    label="Hva venter vi på?"
                    hideLabel
                    size="small"
                  >
                    <option value="">Inntektsmelding</option>
                  </Select>
                ) : (
                  <RhfSelect
                    control={formMethods.control}
                    name="ventearsak"
                    label={
                      <Label size="small" as="p">
                        Hva venter vi på?
                      </Label>
                    }
                    validate={[required]}
                    selectValues={
                      Array.isArray(ventearsaker)
                        ? ventearsaker
                            .filter(va =>
                              erTilbakekreving
                                ? inkluderVentearsak(va, ventearsak)
                                : venteArsakerSomKanVelges.includes(va.kode) &&
                                  // Modalen brukes av både k9 og ung. k9 sender ikke fagsakYtelseType, og
                                  // venteårsakene fra k9-sak og klage har ikke ytelseTyper. Da vises alle.
                                  (!fagsakYtelseType || !va.ytelseTyper || va.ytelseTyper.includes(fagsakYtelseType)),
                            )
                            .sort((v1, v2) => v1.navn.localeCompare(v2.navn))
                            .map(va => (
                              <option key={va.kode} value={va.kode}>
                                {va.navn}
                              </option>
                            ))
                        : []
                    }
                    readOnly={!hasManualPaVent}
                  />
                )}
              </div>
            )}
            {showKommentarInput && (
              <RhfTextarea
                control={formMethods.control}
                name="ventearsakVariant"
                maxLength={200}
                readOnly={!hasManualPaVent}
                validate={[hasValidText, maxLength200]}
                label={
                  <div className={styles.commentInputLabel}>
                    <Label size="small" as="p">
                      Kommentar
                    </Label>
                    <span>(valgfritt)</span>
                  </div>
                }
              />
            )}
            {visBrevErBestilt && <BodyShort size="small">Brevet blir bestilt</BodyShort>}
            <div className={styles.flexContainer}>
              {!hasManualPaVent && showFristenTekst && (
                <BodyShort size="small">
                  OBS! Fristen på denne behandlingen er utløpt!
                  <Box marginBlock={'space-8 space-0'}>
                    {`Kontroller hvorfor Økonomi ikke har dannet et kravgrunnlag.
                    Dersom det feilutbetalte beløpet er bortfalt skal saken henlegges.
                    For mer informasjon, se rutine under tilbakekreving.`}
                  </Box>
                </BodyShort>
              )}
            </div>
            <div className={showSelect ? `${styles.buttonContainer} mt-8` : styles.buttonContainer}>
              <Button
                variant="primary"
                size="small"
                type={
                  hovedKnappenType(venteArsakHasChanged, fristHasChanged, ventearsakVariantHasChanged)
                    ? 'submit'
                    : 'button'
                }
                className={styles.button}
                onClick={getHovedknappOnClick}
                loading={formMethods.formState.isSubmitting}
                disabled={
                  formMethods.formState.isSubmitting ||
                  isButtonDisabled(frist, showAvbryt, hasManualPaVent, erVenterEtterlysInntektsmelding, formHasChanges)
                }
              >
                {getHovedknappTekst()}
              </Button>
              {(!hasManualPaVent || showAvbryt || !visBrevErBestilt) && (
                <Button
                  variant="secondary"
                  type="button"
                  size="small"
                  onClick={!showEndreFrist ? toggleEndreFrist : cancelEvent}
                >
                  {showEndreFrist ? 'Lukk' : 'Endre frist'}
                </Button>
              )}
            </div>
          </div>
        </Modal.Body>
      </RhfForm>
    </Modal>
  );
};

const buildInitialValues = (
  ventearsak: string | undefined,
  frist: string | undefined,
  hasManualPaVent: boolean,
  ventearsakVariant: string | undefined,
): FormState => ({
  ventearsak: ventearsak ?? '',
  frist: frist ? frist : hasManualPaVent === false ? '' : initFrist(),
  ventearsakVariant: ventearsakVariant ?? undefined,
});

export default SettPåVentModal;
