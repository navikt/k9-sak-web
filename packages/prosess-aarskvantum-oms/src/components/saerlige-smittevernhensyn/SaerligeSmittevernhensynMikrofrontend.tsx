import { FormState } from '@fpsak-frontend/form/index';
import { Omsorgsdager } from '@k9-sak-web/prosess-omsorgsdager';
import type { Aksjonspunkt, Behandling } from '@k9-sak-web/types';
import React from 'react';
import type { Aktivitet } from '../../dto/Aktivitet';
import KartleggePropertyTilSaerligeSmittevernhensynMikrofrontend from './KartleggePropertyTilSaerligeSmittevernhensynMikrofrontend';

interface Props {
  submitCallback: (values: unknown[]) => void;
  behandling: Behandling;
  saerligSmittevernAp: Aksjonspunkt;
  aktiviteter?: Aktivitet[];
  isReadOnly?: boolean;
}

export default ({ submitCallback, behandling, saerligSmittevernAp, aktiviteter = [], isReadOnly = false }: Props) => {
  const data = KartleggePropertyTilSaerligeSmittevernhensynMikrofrontend(
    submitCallback,
    behandling,
    saerligSmittevernAp,
    aktiviteter,
    FormState,
    isReadOnly,
  );
  if (!data) {
    return null;
  }
  return <Omsorgsdager containerData={data} />;
};
