import { InformationSquareFillIcon } from '@navikt/aksel-icons';
import { InfoCard } from '@navikt/ds-react';

export const PeriodeIkkeVurdert = () => (
  <InfoCard size="small" data-color="info">
    <InfoCard.Message icon={<InformationSquareFillIcon aria-hidden color="var(--ax-text-info-decoration)" />}>
      Perioden er ikke vurdert fordi den er avslått på grunn av andre vilkår.
    </InfoCard.Message>
  </InfoCard>
);
