import { ChevronDownIcon } from '@navikt/aksel-icons';
import { ActionMenu, Button } from '@navikt/ds-react';
import { useState } from 'react';
import MenyData from './MenyData';

interface OwnProps {
  data: MenyData[];
}

export const MenySakIndex = ({ data }: OwnProps) => {
  const filtrertData = data.filter(d => d.erSynlig);
  const [valgtModal, setValgtModal] = useState<string | undefined>(undefined);

  const behandlingsvalg = filtrertData.filter(d => !d.skalVisesUnderSkillelinje);
  const valgUnderSkillelinje = filtrertData.filter(d => d.skalVisesUnderSkillelinje);

  const renderItem = (d: MenyData) => (
    <ActionMenu.Item key={d.tekst} icon={d.ikon} onSelect={() => setValgtModal(d.tekst)}>
      {d.tekst}
    </ActionMenu.Item>
  );

  return (
    <>
      <ActionMenu>
        <ActionMenu.Trigger>
          <Button
            data-color="neutral"
            size="small"
            variant="secondary"
            icon={<ChevronDownIcon aria-hidden />}
            iconPosition="right"
          >
            Behandlingsmeny
          </Button>
        </ActionMenu.Trigger>
        <ActionMenu.Content>
          {behandlingsvalg.length > 0 && (
            <ActionMenu.Group label="Valg for behandling">{behandlingsvalg.map(renderItem)}</ActionMenu.Group>
          )}
          {behandlingsvalg.length > 0 && valgUnderSkillelinje.length > 0 && <ActionMenu.Divider />}
          {valgUnderSkillelinje.map(renderItem)}
        </ActionMenu.Content>
      </ActionMenu>
      {filtrertData.find(d => d.tekst === valgtModal)?.modal(() => setValgtModal(undefined))}
    </>
  );
};

export default MenySakIndex;
