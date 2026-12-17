import { $AvklarUtvidetRettDto } from '@k9-sak-web/backend/k9sak/kontrakt/omsorgspenger/AvklarUtvidetRettDto.js';
import Datovelger from '@k9-sak-web/gui/shared/datovelger/Datovelger.js';
import { ExclamationmarkTriangleFillIcon } from '@navikt/aksel-icons';
import { Button, HStack, InfoCard, Radio, VStack } from '@navikt/ds-react';
import { RhfForm, RhfRadioGroup, RhfSelect, RhfTextarea } from '@navikt/ft-form-hooks';
import { maxLength, required } from '@navikt/ft-form-validators';
import { useForm } from 'react-hook-form';
import type { AleneOmOmsorgenProps } from '../../../types/AleneOmOmsorgenProps';
import { formatereDatoTilLesemodus, utledTilgjengeligeÅr } from '../../../util/stringUtils';
import useFormSessionStorage from '../../../util/useFormSessionStorageUtils';
import { opphørstekst } from './alene-om-omsorgen-tekst';

type FormValues = {
  resultat: '' | 'opphør' | 'endrePeriode';
  opphørTilDato: string;
  fraDato: string;
  tilDato: string;
  begrunnelse: string;
  åpenForRedigering: boolean;
};

const begrunnelseMaxLength = $AvklarUtvidetRettDto.properties.begrunnelse.maxLength;

export default function AleneOmOmsorgenOpphør({
  behandlingsID,
  fraDatoFraVilkar,
  tilDatoFraVilkar,
  informasjonTilLesemodus,
  informasjonOmVilkar,
  aksjonspunktLost,
  aksjonspunktÅpent = true,
  lesemodus = false,
  readOnly = false,
  vedtakFattetVilkarOppfylt,
  losAksjonspunkt,
  formState,
}: AleneOmOmsorgenProps) {
  const lagretFraDato = informasjonTilLesemodus?.fraDato || fraDatoFraVilkar;
  const lagretTilDato = informasjonTilLesemodus?.tilDato || tilDatoFraVilkar;
  const formStateKey = `${behandlingsID}-aleneomsorg-endre-periode-${fraDatoFraVilkar}-${tilDatoFraVilkar}`;
  const methods = useForm<FormValues>({
    defaultValues: {
      resultat: '',
      opphørTilDato: '',
      fraDato: lagretFraDato,
      tilDato: lagretTilDato ?? '',
      begrunnelse: informasjonTilLesemodus?.begrunnelse ?? '',
      åpenForRedigering: false,
    },
  });
  const {
    control,
    watch,
    getValues,
    formState: { isSubmitting },
    reset,
  } = methods;
  const resultat = watch('resultat');
  const redigerer = watch('åpenForRedigering');
  const setRedigerer = (verdi: boolean) => methods.setValue('åpenForRedigering', verdi);
  const mellomlagring = useFormSessionStorage(
    formStateKey,
    formState,
    watch,
    methods.setValue,
    lesemodus || readOnly,
    redigerer,
    getValues,
  );

  const varsel = (melding: string) => (
    <InfoCard data-color="warning" size="small">
      <InfoCard.Message
        icon={<ExclamationmarkTriangleFillIcon aria-hidden color="var(--ax-text-warning-decoration)" />}
      >
        {melding}
      </InfoCard.Message>
    </InfoCard>
  );

  if (vedtakFattetVilkarOppfylt || (!aksjonspunktÅpent && (!redigerer || readOnly))) {
    return (
      <div>
        <h4>Vurdering av perioden</h4>
        <p>{informasjonTilLesemodus?.begrunnelse || informasjonOmVilkar?.begrunnelse}</p>
        {lagretTilDato && (
          <p>
            Periode med rett til ekstra omsorgsdager: {formatereDatoTilLesemodus(lagretFraDato)}
            {' – '}
            {formatereDatoTilLesemodus(lagretTilDato)}
          </p>
        )}
        {aksjonspunktLost && !readOnly && !vedtakFattetVilkarOppfylt && (
          <Button size="small" variant="secondary" onClick={() => setRedigerer(true)}>
            Rediger vurdering
          </Button>
        )}
      </div>
    );
  }

  if (readOnly || (lesemodus && !redigerer)) {
    return varsel(opphørstekst.aksjonspunkt);
  }

  if (!tilDatoFraVilkar) {
    return varsel('Mangler sluttdato for vilkårsperioden. Perioden må avklares før vurderingen kan lagres.');
  }

  const opphørsdatoer = utledTilgjengeligeÅr(fraDatoFraVilkar, undefined, undefined, 3)
    .filter(år => !år.disabled)
    .map(år => ({ value: `${år.value}-12-31`, label: år.title }));
  const validerTilDato = (value: string) =>
    opphørsdatoer.some(dato => dato.value === value) ? undefined : 'Velg til-og-med-dato';

  return (
    <>
      {varsel(opphørstekst.aksjonspunkt)}
      <p>
        Periode i behandlingen: {formatereDatoTilLesemodus(fraDatoFraVilkar)}
        {' – '}
        {formatereDatoTilLesemodus(tilDatoFraVilkar)}
      </p>
      <RhfForm
        formMethods={methods}
        onSubmit={async values => {
          if (!losAksjonspunkt) {
            throw new Error('Mangler innsending for vurdering av opphør');
          }
          await losAksjonspunkt({
            begrunnelse: values.begrunnelse.trim(),
            vilkarOppfylt: true,
            avslagsårsakKode: '',
            fraDato: values.resultat === 'opphør' ? fraDatoFraVilkar : values.fraDato,
            tilDato: values.resultat === 'opphør' ? values.opphørTilDato : values.tilDato,
          });
          mellomlagring.fjerneState();
          setRedigerer(false);
        }}
      >
        <VStack gap="space-16">
          <RhfRadioGroup control={control} name="resultat" legend={opphørstekst.spørsmål} validate={[required]}>
            <Radio value="opphør">{opphørstekst.opphør}</Radio>
            <Radio value="endrePeriode">{opphørstekst.endrePeriode}</Radio>
          </RhfRadioGroup>
          {resultat === 'opphør' && (
            <VStack gap="space-8">
              <RhfSelect
                control={control}
                name="opphørTilDato"
                label={opphørstekst.opphørsdato}
                size="small"
                validate={[validerTilDato]}
                selectValues={opphørsdatoer.map(dato => (
                  <option key={dato.value} value={dato.value}>
                    {dato.label}
                  </option>
                ))}
              />
            </VStack>
          )}
          {resultat === 'endrePeriode' && (
            <HStack gap="space-16">
              <Datovelger
                name="fraDato"
                label="Fra og med"
                size="small"
                validate={[required]}
                onChange={() => {
                  void methods.trigger('tilDato');
                }}
              />
              <RhfSelect
                control={control}
                name="tilDato"
                label="Til og med"
                size="small"
                validate={[
                  validerTilDato,
                  value =>
                    value && getValues('fraDato') && value < getValues('fraDato')
                      ? 'Kan ikke være før "Fra og med"'
                      : undefined,
                ]}
                selectValues={opphørsdatoer.map(dato => (
                  <option key={dato.value} value={dato.value}>
                    {dato.label}
                  </option>
                ))}
              />
            </HStack>
          )}
          <RhfTextarea
            control={control}
            name="begrunnelse"
            label={opphørstekst.begrunnelse}
            validate={[required, maxLength(begrunnelseMaxLength)]}
            maxLength={begrunnelseMaxLength}
          />
          <HStack gap="space-8">
            <Button type="submit" size="small" loading={isSubmitting}>
              Bekreft og fortsett
            </Button>
            {redigerer && (
              <Button
                type="button"
                size="small"
                variant="secondary"
                disabled={isSubmitting}
                onClick={() => {
                  reset();
                  formState.deleteState(formStateKey);
                  setRedigerer(false);
                }}
              >
                Avbryt
              </Button>
            )}
          </HStack>
        </VStack>
      </RhfForm>
    </>
  );
}
