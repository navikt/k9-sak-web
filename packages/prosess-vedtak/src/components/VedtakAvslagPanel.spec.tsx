import behandlingType from '@fpsak-frontend/kodeverk/src/behandlingType';
import { renderWithIntl } from '@fpsak-frontend/utils-test/test-utils';
import { VilkårType } from '@k9-sak-web/backend/k9sak/kodeverk/behandling/VilkårType.js';
import { fagsakYtelsesType } from '@k9-sak-web/backend/k9sak/kodeverk/FagsakYtelsesType.js';
import {
  k9_kodeverk_behandling_BehandlingResultatType as BehandlingResultatType,
  k9_kodeverk_vilkår_Utfall as VilkårUtfall,
} from '@k9-sak-web/backend/k9sak/generated/types.js';
import { screen } from '@testing-library/react';
import messages from '../../i18n/nb_NO.json';
import { VedtakAvslagPanel } from './VedtakAvslagPanel';

const pleiepenger = fagsakYtelsesType.PLEIEPENGER_SYKT_BARN;
const omsorgspenger = fagsakYtelsesType.OMSORGSPENGER;
const kroniskSyktBarn = fagsakYtelsesType.OMSORGSPENGER_KS;
const midlertidigAlene = fagsakYtelsesType.OMSORGSPENGER_MA;

describe('<VedtakAvslagPanel>', () => {
  const vilkarUtenSoknadsfrist = [
    {
      vilkarType: VilkårType.MEDLEMSKAPSVILKÅRET,
      lovReferanse: '§ 22-13, 2. ledd',
      relevanteInnvilgetMerknader: [],
      perioder: [
        {
          vilkarStatus: VilkårUtfall.IKKE_OPPFYLT,
          periode: { fom: '', tom: '' },
        },
      ],
    },
  ];

  const behandlingsresultat = {
    id: 1,
    type: BehandlingResultatType.IKKE_FASTSATT,
  };

  it('skal rendre avslagspanel for pleiepenger', () => {
    renderWithIntl(
      <VedtakAvslagPanel
        vilkar={vilkarUtenSoknadsfrist}
        behandlingsresultat={behandlingsresultat}
        ytelseTypeKode={pleiepenger}
        simuleringResultat={{}}
        kodeverkNavnFraKode={vi.fn()}
        tilbakekrevingvalg={{ erTilbakekrevingVilkårOppfylt: false }}
        behandlingType={behandlingType.FORSTEGANGSSOKNAD}
      />,
      { messages },
    );

    expect(screen.getByText('Resultat')).toBeInTheDocument();
    expect(screen.getByText('Pleiepenger er avslått')).toBeInTheDocument();
    expect(screen.queryByRole('textbox')).not.toBeInTheDocument();
  });

  it('skal rendre avslagspanel for omsorgspenger', () => {
    renderWithIntl(
      <VedtakAvslagPanel
        vilkar={vilkarUtenSoknadsfrist}
        behandlingsresultat={behandlingsresultat}
        ytelseTypeKode={omsorgspenger}
        simuleringResultat={{}}
        kodeverkNavnFraKode={vi.fn()}
        tilbakekrevingvalg={{ erTilbakekrevingVilkårOppfylt: false }}
        behandlingType={behandlingType.FORSTEGANGSSOKNAD}
      />,
      { messages },
    );

    expect(screen.getByText('Resultat')).toBeInTheDocument();
    expect(screen.getByText('Omsorgspenger er avslått')).toBeInTheDocument();
    expect(screen.queryByRole('textbox')).not.toBeInTheDocument();
  });

  it('skal rendre avslagspanel for utvidet rett kronisk sykt barn', () => {
    renderWithIntl(
      <VedtakAvslagPanel
        vilkar={vilkarUtenSoknadsfrist}
        behandlingsresultat={behandlingsresultat}
        ytelseTypeKode={kroniskSyktBarn}
        simuleringResultat={{}}
        kodeverkNavnFraKode={vi.fn()}
        tilbakekrevingvalg={{ erTilbakekrevingVilkårOppfylt: false }}
        behandlingType={behandlingType.FORSTEGANGSSOKNAD}
      />,
      { messages },
    );

    expect(screen.getByText('Resultat')).toBeInTheDocument();
    expect(screen.getByText('Ekstra omsorgsdager er avslått')).toBeInTheDocument();
    expect(screen.queryByRole('textbox')).not.toBeInTheDocument();
  });

  it('skal rendre avslagspanel for midlertidig alene', () => {
    renderWithIntl(
      <VedtakAvslagPanel
        vilkar={vilkarUtenSoknadsfrist}
        behandlingsresultat={behandlingsresultat}
        ytelseTypeKode={midlertidigAlene}
        simuleringResultat={{}}
        kodeverkNavnFraKode={vi.fn()}
        tilbakekrevingvalg={{ erTilbakekrevingVilkårOppfylt: false }}
        behandlingType={behandlingType.FORSTEGANGSSOKNAD}
      />,
      { messages },
    );

    expect(screen.getByText('Resultat')).toBeInTheDocument();
    expect(screen.getByText('Ekstra omsorgsdager er avslått')).toBeInTheDocument();
    expect(screen.queryByRole('textbox')).not.toBeInTheDocument();
  });
});
