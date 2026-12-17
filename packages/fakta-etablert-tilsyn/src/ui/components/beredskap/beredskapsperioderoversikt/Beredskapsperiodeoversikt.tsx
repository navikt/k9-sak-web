import { NavigationWithDetailView } from '@k9-sak-web/gui/shared/navigation-with-detail-view/NavigationWithDetailView.js';
import { VStack } from '@navikt/ds-react';
import * as React from 'react';
import { useEffect } from 'react';
import BeredskapType from '../../../../types/BeredskapType';
import Vurderingsperiode from '../../../../types/Vurderingsperiode';
import ContainerContext from '../../../context/ContainerContext';
import Periodenavigasjon from '../../periodenavigasjon/Periodenavigasjon';
import BeredskapsperiodeoversiktController from '../beredskapsperiodeoversikt-controller/BeredskapsperiodeoversiktController';
import BeredskapsperiodeoversiktMessages from '../beredskapsperiodeoversikt-messages/BeredskapsperiodeoversiktMessages';

interface BeredskapsperiodeoversiktProps {
  beredskapData: BeredskapType;
}

const Beredskapsperiodeoversikt = ({ beredskapData }: BeredskapsperiodeoversiktProps) => {
  const [valgtPeriode, setValgtPeriode] = React.useState<Vurderingsperiode | null>(null);
  const [editMode, setEditMode] = React.useState(false);
  const { beskrivelser } = beredskapData;
  const {
    lagreBeredskapvurdering = () => {},
    readOnly = false,
    harUløstAksjonspunktForBeredskap = false,
  } = React.useContext(ContainerContext) || {};

  const perioderTilVurdering = beredskapData.finnPerioderTilVurdering();

  const velgPeriode = (periode: Vurderingsperiode | null) => {
    setValgtPeriode(periode);
    setEditMode(false);
  };

  useEffect(() => {
    if (beredskapData.harPerioderTilVurdering()) {
      setValgtPeriode(perioderTilVurdering[0]);
    }
  }, []);

  return (
    <VStack gap="space-24">
      <BeredskapsperiodeoversiktMessages
        beredskapData={beredskapData}
        skalViseFortsettUtenEndring={!readOnly && harUløstAksjonspunktForBeredskap}
        fortsettUtenEndring={() =>
          lagreBeredskapvurdering({ vurderinger: beredskapData.vurderinger.filter(v => !v.ikkeRelevant) })
        }
      />
      <NavigationWithDetailView
        navigationSection={() => (
          <Periodenavigasjon
            perioderTilVurdering={perioderTilVurdering}
            perioderTilVisning={beredskapData.finnPerioderTilVisning()}
            onPeriodeValgt={velgPeriode}
            harValgtPeriode={valgtPeriode !== null}
          />
        )}
        showDetailSection={!!valgtPeriode}
        detailSection={() =>
          valgtPeriode && (
            <BeredskapsperiodeoversiktController
              valgtPeriode={valgtPeriode}
              editMode={editMode}
              onEditClick={() => setEditMode(true)}
              onCancelClick={() => velgPeriode(null)}
              beskrivelser={beskrivelser}
            />
          )
        }
      />
    </VStack>
  );
};

export default Beredskapsperiodeoversikt;
