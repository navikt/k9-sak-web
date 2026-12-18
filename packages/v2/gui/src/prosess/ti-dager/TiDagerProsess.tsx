import { AksjonspunktDefinisjon } from '@k9-sak-web/backend/combined/kodeverk/behandling/aksjonspunkt/AksjonspunktDefinisjon.js';
import { aksjonspunktStatus } from '@k9-sak-web/backend/k9sak/kodeverk/AksjonspunktStatus.js';
import type { AksjonspunktDto } from '@k9-sak-web/backend/k9sak/kontrakt/aksjonspunkt/AksjonspunktDto.js';
import type { AvklarRettFraDagEnDto_JournalpostVurderingDto as JournalpostVurderingDto } from '@k9-sak-web/backend/k9sak/kontrakt/inngangsvilkår/AvklarRettFraDagEnDto.js';
import type {
  RettFraDagEnVisningDto_JournalpostVisningDto as JournalpostVisningDto,
  RettFraDagEnVisningDto,
} from '@k9-sak-web/backend/k9sak/kontrakt/inngangsvilkår/RettFraDagEnVisningDto.js';
import { KravDokumentType } from '@k9-sak-web/backend/k9sak/kontrakt/krav/KravDokumentType.js';
import { CheckmarkCircleFillIcon, FileIcon, PencilIcon, XMarkOctagonFillIcon } from '@navikt/aksel-icons';
import {
  Bleed,
  BodyLong,
  BodyShort,
  Box,
  Button,
  Detail,
  Heading,
  HStack,
  Label,
  Link,
  Radio,
  RadioGroup,
  ReadMore,
  Textarea,
  VStack,
} from '@navikt/ds-react';
import { RhfForm } from '@navikt/ft-form-hooks';
import { useEffect, useState } from 'react';
import { Controller, useFieldArray, useForm } from 'react-hook-form';
import { Lovreferanse } from '../../shared/lovreferanse/Lovreferanse';
import styles from './tiDagerProsessIndex.module.css';

interface TiDagerVurderingFormData {
  journalpostId: string;
  harUtbetaltPliktigeDager?: 'ja' | 'nei';
}

interface TiDagerFormData {
  vurderinger: TiDagerVurderingFormData[];
  begrunnelse: string;
}

const lagDefaultValues = (opplysninger: RettFraDagEnVisningDto): TiDagerFormData => ({
  vurderinger:
    opplysninger?.journalposter?.map(jp => ({
      journalpostId: jp.journalpostId,
      harUtbetaltPliktigeDager: booleanTilJaNei(jp.harUtbetaltPliktigeDager),
    })) ?? [],
  begrunnelse: opplysninger?.begrunnelse ?? '',
});

export interface TiDagerSubmitModel {
  kode: string;
  begrunnelse: string;
  avklarRettFraDagEn: {
    vurderinger: JournalpostVurderingDto[];
  };
}

interface TiDagerProsessProps {
  submitCallback: (data: TiDagerSubmitModel[]) => Promise<void>;
  aksjonspunkter: Pick<AksjonspunktDto, 'definisjon' | 'begrunnelse' | 'status'>[];
  isReadOnly: boolean;
  saksnummer: string;
  arbeidsgiverOpplysningerPerId?: { [key: string]: { navn: string } };
  opplysninger: RettFraDagEnVisningDto;
  vilkårErOppfylt: boolean;
  vilkårErFerdigVurdert: boolean;
}

function formatArbeidsgiverNavn(
  journalpost: JournalpostVisningDto,
  arbeidsgiverOpplysningerPerId?: { [key: string]: { navn: string } },
): string {
  const identifikator = journalpost.arbeidsgiver?.arbeidsgiverOrgnr ?? journalpost.arbeidsgiver?.arbeidsgiverAktørId;
  if (identifikator) {
    const navn = arbeidsgiverOpplysningerPerId?.[identifikator]?.navn;
    if (navn) return navn;
  }
  return identifikator ?? journalpost.journalpostId;
}

function booleanTilJaNei(value: boolean | null | undefined): 'ja' | 'nei' | undefined {
  if (value == null) return undefined;
  return value ? 'ja' : 'nei';
}

function kravDokumentTypeTilNavn(type: JournalpostVisningDto['kravDokumentType']): string {
  if (type === undefined) return 'Dokument';

  switch (type) {
    case KravDokumentType.INNTEKTSMELDING:
      return 'Inntektsmelding';
    case KravDokumentType.SØKNAD:
      return 'Søknad';
    default: {
      const exhaustiveCheck: never = type;
      throw new Error(`Ukjent kravdokumenttype: ${exhaustiveCheck}`);
    }
  }
}

export const TiDagerProsess = ({
  aksjonspunkter,
  submitCallback,
  isReadOnly,
  saksnummer,
  arbeidsgiverOpplysningerPerId,
  opplysninger,
  vilkårErOppfylt,
  vilkårErFerdigVurdert,
}: TiDagerProsessProps) => {
  const hasSolvedAksjonspunkt = aksjonspunkter[0] && aksjonspunkter[0].status === aksjonspunktStatus.UTFØRT;
  const readOnly = isReadOnly || aksjonspunkter.length === 0;
  const [isFormLocked, setIsFormLocked] = useState(hasSolvedAksjonspunkt);

  useEffect(() => {
    if (hasSolvedAksjonspunkt) {
      setIsFormLocked(true);
    }
  }, [hasSolvedAksjonspunkt]);

  const formIsLockedOrReadOnly = isFormLocked || readOnly;

  const formMethods = useForm<TiDagerFormData>({
    defaultValues: lagDefaultValues(opplysninger),
  });

  useEffect(() => {
    formMethods.reset(lagDefaultValues(opplysninger));
  }, [formMethods, opplysninger]);

  const { fields } = useFieldArray({ control: formMethods.control, name: 'vurderinger' });

  const onSubmit = async (data: TiDagerFormData) => {
    const payload = [
      {
        kode: AksjonspunktDefinisjon.VURDER_RETT_FRA_DAG_EN,
        begrunnelse: data.begrunnelse,
        avklarRettFraDagEn: {
          vurderinger: data.vurderinger.map(v => {
            const journalpost = opplysninger.journalposter.find(jp => jp.journalpostId === v.journalpostId);
            return {
              journalpostId: v.journalpostId,
              harUtbetaltPliktigeDager: v.harUtbetaltPliktigeDager === 'ja',
              arbeidsgiver: journalpost?.arbeidsgiver,
            };
          }),
        },
      },
    ];
    await submitCallback(payload);
  };

  return (
    <Box paddingInline="space-8" paddingBlock="space-8" width="fit-content">
      <HStack gap="space-16">
        {vilkårErFerdigVurdert ? (
          vilkårErOppfylt ? (
            <CheckmarkCircleFillIcon fontSize={24} style={{ color: 'var(--ax-bg-success-strong)' }} />
          ) : (
            <XMarkOctagonFillIcon fontSize={24} style={{ color: 'var(--ax-bg-danger-strong)' }} />
          )
        ) : null}
        <Heading size="small" level="2" spacing>
          Ti dager
        </Heading>
        <Detail className={styles.vilkar}>
          <Lovreferanse>§ 9-8 tredje ledd</Lovreferanse>
        </Detail>
      </HStack>
      <ReadMore header="Hvordan går jeg frem?" size="small">
        <BodyLong size="small">
          Arbeidsgiver må dekke de første 10 omsorgsdagene hvert kalenderår for ansatte som har barn under 12 år, eller
          som fyller 12 år det gjeldende året. De kan søke om refusjon fra Nav fra og med 11. dagen hvis den ansatte har
          rett på flere enn 10 omsorgsdager.
        </BodyLong>
        <BodyLong size="small">
          Vurder om den ansatte fyller vilkår for å få omsorgspenger fra første dag Kronisk sykt barn: Ved kronisk sykt
          barn over 12, og ingen andre barn under 13 år, kan arbeidsgiver søke om refusjon fra første fraværsdag.
        </BodyLong>
        <BodyLong size="small">
          Avbrudd i arbeidsforholdet: Dette kan være når arbeidstaker har vært i arbeid eller likestilte situasjoner i
          fire uker, men hele perioden er ikke opptjent hos nåværende arbeidsgiver. For eksempel kan det være ved bytte
          av arbeidsforhold, eller når en har mottatt ytelser til livsopphold etter kapittel 4, 8, 9 eller 14 i mer enn
          14 dager, og er tilbake i arbeid.
        </BodyLong>
      </ReadMore>
      <Box
        marginBlock="space-16 space-8"
        borderRadius="8"
        padding={formIsLockedOrReadOnly ? 'space-16' : 'space-0'}
        background={formIsLockedOrReadOnly ? 'info-softA' : undefined}
      >
        <RhfForm formMethods={formMethods} onSubmit={onSubmit}>
          <VStack gap="space-16">
            <Controller
              control={formMethods.control}
              name="begrunnelse"
              rules={{ required: true }}
              render={({ field, fieldState }) => (
                <Textarea
                  {...field}
                  label="Vurder om den ansatte fyller vilkår for å få omsorgspenger fra første dag"
                  size="small"
                  error={fieldState.error ? 'Feltet er påkrevd' : undefined}
                  readOnly={formIsLockedOrReadOnly}
                />
              )}
            />
            {fields.map((field, index) => {
              const journalpost = opplysninger.journalposter.find(jp => jp.journalpostId === field.journalpostId);
              const dokumentTypeNavn = journalpost ? kravDokumentTypeTilNavn(journalpost.kravDokumentType) : 'Dokument';
              return (
                <Box key={field.id} borderWidth="1" borderRadius="8" padding="space-12">
                  <VStack gap="space-8">
                    <VStack gap="space-4">
                      <Label size="small">Arbeidsgiver</Label>
                      <BodyShort size="small">
                        {journalpost
                          ? formatArbeidsgiverNavn(journalpost, arbeidsgiverOpplysningerPerId)
                          : field.journalpostId}
                      </BodyShort>
                    </VStack>
                    {journalpost?.dokumentId && (
                      <Link
                        target="_blank"
                        rel="noopener noreferrer"
                        href={`/k9/sak/api/dokument/hent-dokument?saksnummer=${saksnummer}&journalpostId=${journalpost.journalpostId}&dokumentId=${journalpost.dokumentId}`}
                        data-color="accent"
                      >
                        <HStack align="center" gap="space-4">
                          <FileIcon title={dokumentTypeNavn} width={24} height={24} />
                          {`${dokumentTypeNavn} (${journalpost.journalpostId})`}
                        </HStack>
                      </Link>
                    )}
                    <Controller
                      control={formMethods.control}
                      name={`vurderinger.${index}.harUtbetaltPliktigeDager`}
                      rules={{ required: true }}
                      render={({ field: radioField, fieldState }) => (
                        <RadioGroup
                          legend={`Har arbeidsgiveren rett fra første dag selv om pliktige dager ikke er dekket? (${journalpost ? formatArbeidsgiverNavn(journalpost, arbeidsgiverOpplysningerPerId) : 'Ukjent arbeidsgiver'})`}
                          onChange={radioField.onChange}
                          value={radioField.value ?? ''}
                          error={fieldState.error ? 'Feltet er påkrevd' : undefined}
                          size="small"
                          readOnly={formIsLockedOrReadOnly}
                        >
                          <Radio value="ja">Ja</Radio>
                          <Radio value="nei">Nei</Radio>
                        </RadioGroup>
                      )}
                    />
                  </VStack>
                </Box>
              );
            })}
            {isFormLocked && !readOnly && (
              <Bleed marginInline="space-8">
                <Button
                  size="small"
                  variant="tertiary"
                  icon={<PencilIcon aria-hidden="true" fontSize="1.5rem" />}
                  onClick={() => setIsFormLocked(false)}
                >
                  Rediger vurdering
                </Button>
              </Bleed>
            )}
          </VStack>
          {!formIsLockedOrReadOnly && (
            <Box marginBlock="space-16 space-0">
              <Button size="small" type="submit" loading={formMethods.formState.isSubmitting}>
                Bekreft
              </Button>
            </Box>
          )}
        </RhfForm>
      </Box>
    </Box>
  );
};
