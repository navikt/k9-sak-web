import kodeverkTyper from '@fpsak-frontend/kodeverk/src/kodeverkTyper';
import type { ÅrskvantumForbrukteDagerDto } from '@k9-sak-web/backend/k9sak/kontrakt/omsorgspenger/ÅrskvantumForbrukteDagerDto.js';
import {
  Aksjonspunkt,
  ArbeidsforholdV2,
  ArbeidsgiverOpplysningerPerId,
  Behandling,
  KodeverkMedNavn,
} from '@k9-sak-web/types';
import React from 'react';
import { RawIntlProvider, createIntl, createIntlCache } from 'react-intl';

import aksjonspunktCodes from '@fpsak-frontend/kodeverk/src/aksjonspunktCodes';
import aksjonspunktStatus from '@fpsak-frontend/kodeverk/src/aksjonspunktStatus';
import messages from '../i18n/nb_NO.json';
import AksjonspunktForm9014, { finnÅrskvantumAksjonspunkt } from './components/AksjonspunktForm9014';
import Uttaksplan from './components/Uttaksplan';
import SaerligeSmittevernhensynMikrofrontend from './components/saerlige-smittevernhensyn/SaerligeSmittevernhensynMikrofrontend';
import { validerAktiviteter, type AktivitetDto } from './dto/Aktivitet';
import { fosterbarnDto } from './dto/FosterbarnDto';

const cache = createIntlCache();

const årskvantumIntl = createIntl(
  {
    locale: 'nb-NO',
    messages,
  },
  cache,
);

interface ÅrsakvantumIndexProps {
  fullUttaksplan: {
    aktiviteter?: AktivitetDto[];
  };
  årskvantum: ÅrskvantumForbrukteDagerDto;
  alleKodeverk: { [key: string]: KodeverkMedNavn[] };
  isReadOnly?: boolean;
  behandling: Behandling;
  submitCallback: (values: any[]) => void;
  aksjonspunkterForSteg?: Aksjonspunkt[];
  arbeidsforhold: ArbeidsforholdV2[];
  arbeidsgiverOpplysningerPerId: Record<string, Partial<Pick<ArbeidsgiverOpplysningerPerId[string], 'navn'>>>;
  fosterbarn?: fosterbarnDto[];
}

const ÅrskvantumIndex = ({
  fullUttaksplan,
  årskvantum,
  alleKodeverk,
  isReadOnly = false,
  behandling,
  submitCallback,
  aksjonspunkterForSteg = [],
  arbeidsforhold = [],
  arbeidsgiverOpplysningerPerId,
  fosterbarn = [],
}: ÅrsakvantumIndexProps) => {
  const { sisteUttaksplan } = årskvantum;
  const aktiviteterBehandling = sisteUttaksplan?.aktiviteter;
  const aktiviteterHittilIÅr = fullUttaksplan?.aktiviteter;
  validerAktiviteter(aktiviteterBehandling);
  validerAktiviteter(aktiviteterHittilIÅr);
  const aktivitetsstatuser = alleKodeverk[kodeverkTyper.AKTIVITET_STATUS];

  const årskvantumDok = aksjonspunkt => aksjonspunkt.definisjon.kode === aksjonspunktCodes.VURDER_ÅRSKVANTUM_DOK;

  const apForVurderÅrskvantum: Aksjonspunkt = aksjonspunkterForSteg.find(ap => årskvantumDok(ap));
  const aksjonspunkter: Aksjonspunkt[] = aksjonspunkterForSteg.filter(ap => !årskvantumDok(ap));
  const åpenAksjonspunkt = aksjonspunkter.some(ap => ap.status.kode === aksjonspunktStatus.OPPRETTET);

  const visAPVurderÅrskvantumDokIOmsorgsdagerFrontend =
    apForVurderÅrskvantum !== undefined &&
    (!åpenAksjonspunkt || apForVurderÅrskvantum.status.kode === aksjonspunktStatus.UTFORT);

  const skjemaAksjonspunkt = finnÅrskvantumAksjonspunkt(aksjonspunkter);
  const erBehandlingReadOnly = isReadOnly || behandling.behandlingPåVent || behandling.taskStatus?.readOnly;
  const skjemaReadOnly = !!erBehandlingReadOnly || !skjemaAksjonspunkt?.kanLoses || !skjemaAksjonspunkt?.erAktivt;

  const propsTilMikrofrontend = {
    submitCallback,
    behandling,
    saerligSmittevernAp: apForVurderÅrskvantum,
    aktiviteter: aktiviteterBehandling,
    isReadOnly: !!erBehandlingReadOnly,
  };

  return (
    <RawIntlProvider value={årskvantumIntl}>
      {skjemaAksjonspunkt !== undefined && (
        <AksjonspunktForm9014
          key={`${behandling.id}-${behandling.versjon}`}
          aktiviteter={aktiviteterBehandling}
          behandlingId={behandling.id}
          behandlingVersjon={behandling.versjon}
          submitCallback={submitCallback}
          aksjonspunkterForSteg={aksjonspunkter}
          aksjonspunktKode={skjemaAksjonspunkt.definisjon.kode}
          isAksjonspunktOpen={skjemaAksjonspunkt?.status.kode === aksjonspunktStatus.OPPRETTET}
          isReadOnly={skjemaReadOnly}
          fosterbarn={fosterbarn}
        />
      )}

      {visAPVurderÅrskvantumDokIOmsorgsdagerFrontend && (
        <SaerligeSmittevernhensynMikrofrontend
          key={`${behandling.id}-${behandling.versjon}`}
          {...propsTilMikrofrontend}
        />
      )}

      <Uttaksplan
        behandlingUuid={behandling.uuid}
        aktiviteterBehandling={aktiviteterBehandling}
        aktiviteterHittilIÅr={aktiviteterHittilIÅr}
        aktivitetsstatuser={aktivitetsstatuser}
        aktiv={sisteUttaksplan?.aktiv}
        arbeidsforhold={arbeidsforhold}
        arbeidsgiverOpplysningerPerId={arbeidsgiverOpplysningerPerId}
      />
    </RawIntlProvider>
  );
};

export default ÅrskvantumIndex;
