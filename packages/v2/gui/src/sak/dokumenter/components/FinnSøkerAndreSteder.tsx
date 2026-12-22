import { getBackendUrl, getGosysUrl } from '@k9-sak-web/lib/paths/paths.js';
import { BodyShort, Box, Button, HStack } from '@navikt/ds-react';
import { ModiaLenke } from './ModiaLenke.js';
import type { ÅpneModiaFane } from './modiaFane.js';

const registerlenke = (register: 'a-inntekt' | 'aa-reg', saksnummer: number) =>
  `/${getBackendUrl()}/sak/api/register/redirect-to/${register}?saksnummer=${saksnummer}`;

const EksternLenke = ({ href, children }: { href: string; children: string }) => (
  <Button as="a" href={href} target="_blank" rel="noopener noreferrer" size="small" data-color="neutral">
    {children}
  </Button>
);

interface Props {
  saksnummer: number;
  fødselsnummer?: string;
  åpneModiaFane: ÅpneModiaFane;
}

export const FinnSøkerAndreSteder = ({ saksnummer, fødselsnummer, åpneModiaFane }: Props) => {
  // Ung har ikke A-inntekt i dekoratøren, så vi viser den bare for k9
  const visAInntekt = getBackendUrl() === 'k9';
  return (
    <Box background="neutral-soft" padding="space-12" borderWidth="1" borderColor="neutral-subtle" borderRadius="8">
      <HStack gap="space-16" justify="space-between" align="center" wrap>
        <BodyShort weight="semibold">Finn søker andre steder</BodyShort>
        <HStack gap="space-8" wrap>
          <ModiaLenke saksnummer={saksnummer} fødselsnummer={fødselsnummer} åpneFane={åpneModiaFane} somKnapp />
          <EksternLenke href={getGosysUrl()}>Gosys</EksternLenke>
          {visAInntekt && <EksternLenke href={registerlenke('a-inntekt', saksnummer)}>A-inntekt</EksternLenke>}
          <EksternLenke href={registerlenke('aa-reg', saksnummer)}>AA-reg</EksternLenke>
        </HStack>
      </HStack>
    </Box>
  );
};
