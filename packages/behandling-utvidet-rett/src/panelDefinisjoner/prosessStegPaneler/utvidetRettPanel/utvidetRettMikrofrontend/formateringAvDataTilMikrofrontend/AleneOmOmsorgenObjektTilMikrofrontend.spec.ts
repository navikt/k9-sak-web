import { behandlingType } from '@k9-sak-web/backend/k9sak/kodeverk/behandling/BehandlingType.js';
import { BehandlingÅrsakType } from '@k9-sak-web/backend/k9sak/kodeverk/behandling/BehandlingÅrsakType.js';
import type { Vilkarperiode } from '@k9-sak-web/types';
import utvidetRettTestData from '../../../../../components/tester/utvidetRettTestData';
import AleneOmOmsorgenObjektTilMikrofrontend from './AleneOmOmsorgenObjektTilMikrofrontend';

it('bruker den oppfylte perioden etter lagret opphør og sender endret periode', () => {
  const submitCallback = vi.fn();
  const oppfyltPeriode: Vilkarperiode = {
    merknadParametere: {},
    vurderesIBehandlingen: true,
    vilkarStatus: { kode: 'OPPFYLT', kodeverk: 'VILKAR_UTFALL_TYPE' },
    periode: { fom: '2024-01-01', tom: '2026-12-31' },
  };
  const { props } = AleneOmOmsorgenObjektTilMikrofrontend({
    behandling: {
      ...utvidetRettTestData.behandling,
      type: { kode: behandlingType.REVURDERING, kodeverk: 'BEHANDLING_TYPE' },
      behandlingÅrsaker: [
        {
          behandlingArsakType: {
            kode: BehandlingÅrsakType.RE_OPPLYSNINGER_OM_ALENE_OMSORG,
            kodeverk: 'BEHANDLING_AARSAK',
          },
          manueltOpprettet: true,
          erAutomatiskRevurdering: false,
        },
      ],
    },
    aksjonspunktLost: true,
    aksjonspunktÅpent: false,
    lesemodus: true,
    readOnly: false,
    vilkar: {
      vilkarType: { kode: 'UTVIDET_RETT', kodeverk: 'VILKAR_TYPE' },
      overstyrbar: false,
      relevanteInnvilgetMerknader: [],
      perioder: [
        oppfyltPeriode,
        {
          ...oppfyltPeriode,
          vilkarStatus: { kode: 'IKKE_OPPFYLT', kodeverk: 'VILKAR_UTFALL_TYPE' },
          periode: { fom: '2027-01-01', tom: '2032-12-31' },
        },
      ],
    },
    aksjonspunkt: {
      definisjon: { kode: '9013', kodeverk: 'AKSJONSPUNKT_DEF' },
      status: { kode: 'UTFO', kodeverk: 'AKSJONSPUNKT_STATUS' },
      begrunnelse: 'Retten opphører.',
      kanLoses: true,
      erAktivt: true,
    },
    skalVilkarsUtfallVises: false,
    submitCallback,
    soknad: {
      ...utvidetRettTestData.soknad,
      angittePersoner: utvidetRettTestData.soknad.angittePersoner.map(person => ({
        ...person,
        personIdent: '01012012345',
        fødselsdato: '2020-01-01',
      })),
    },
    redigerFraDatoVedRevurdering: true,
  });
  expect(props.informasjonTilLesemodus).toMatchObject({ vilkarOppfylt: true, tilDato: '2026-12-31' });
  expect(props.fraDatoFraVilkar).toBe('2024-01-01');
  expect(props.tilDatoFraVilkar).toBe('2026-12-31');
  if (!props.losAksjonspunkt) {
    throw new Error('Forventet innsending');
  }
  props.losAksjonspunkt({
    begrunnelse: 'Perioden endres.',
    vilkarOppfylt: true,
    avslagsårsakKode: '',
    fraDato: '2024-02-01',
    tilDato: '2026-10-15',
  });
  expect(submitCallback).toHaveBeenCalledWith([
    {
      kode: '9013',
      begrunnelse: 'Perioden endres.',
      erVilkarOk: true,
      avslagsårsak: null,
      periode: { fom: '2024-02-01', tom: '2026-10-15' },
    },
  ]);
});
