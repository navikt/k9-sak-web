import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import UnntakProsessStegPanelDef from './UnntakProsessStegPanelDef';

const periode = { fom: '2025-01-01', tom: '2025-12-31' };
const annenPeriode = { fom: '2026-01-01', tom: '2026-12-31' };

interface PropsOpsjoner {
  resultatKode?: string;
  begrunnelse?: string;
  perioder?: { fom: string; tom: string }[];
  isReadOnly?: boolean;
  readOnlySubmitButton?: boolean;
  submitCallback?: () => Promise<void>;
  aksjonspunkter?: object[];
  erOverstyrer?: boolean;
}

const lagProps = ({
  resultatKode = 'IKKE_FASTSATT',
  begrunnelse = 'Lagret begrunnelse',
  perioder = [periode],
  isReadOnly = false,
  readOnlySubmitButton = false,
  submitCallback = vi.fn().mockResolvedValue(undefined),
  aksjonspunkter = [],
  erOverstyrer = false,
}: PropsOpsjoner = {}) => ({
  behandling: {
    behandlingsresultat: {
      type: { kode: resultatKode },
      vilkårResultat: { K9_VILKÅRET: perioder.map(p => ({ periode: p, utfall: 'OPPFYLT' })) },
    },
  },
  aksjonspunkter,
  erOverstyrer,
  vilkar: [{ vilkarType: { kode: 'FP_VK_0' }, perioder: [{ periode: perioder[0], begrunnelse }] }],
  isReadOnly,
  readOnlySubmitButton,
  submitCallback,
});

type Props = ReturnType<typeof lagProps>;

const hentKomponent = (props: Props) => {
  const [panelDef] = new UnntakProsessStegPanelDef().getPanelDefinisjoner();
  if (panelDef === undefined) {
    throw new Error('Forventet et panel');
  }
  return panelDef.getKomponent(props);
};

const renderPanel = (props: Props) => {
  const result = render(hentKomponent(props));
  return { ...result, rerenderPanel: (p: Props) => result.rerender(hentKomponent(p)) };
};

const lagreKnapp = () => screen.getByRole('button', { name: 'Bekreft og fortsett' });
const innvilget = () => screen.getByRole('radio', { name: 'Innvilget eller endring' });
const avslått = () => screen.getByRole('radio', { name: 'Avslå eller ingen endring' });
const notat = () => screen.getByRole('textbox', { name: 'Notat' });

describe('UnntakProsessStegPanelDef', () => {
  it('sender innvilget resultat, lagret begrunnelse og eneste periode', async () => {
    const submitCallback = vi.fn().mockResolvedValue(undefined);
    renderPanel(lagProps({ submitCallback }));

    expect(notat()).toHaveValue('Lagret begrunnelse');
    await userEvent.click(innvilget());
    await userEvent.click(lagreKnapp());

    await waitFor(() =>
      expect(submitCallback).toHaveBeenCalledWith([
        { kode: '6016', periode, behandlingResultatType: 'INNVILGET', begrunnelse: 'Lagret begrunnelse' },
      ]),
    );
    expect(submitCallback).toHaveBeenCalledTimes(1);
  });

  it('sender avslått resultat', async () => {
    const submitCallback = vi.fn().mockResolvedValue(undefined);
    renderPanel(lagProps({ submitCallback }));

    await userEvent.click(avslått());
    await userEvent.click(lagreKnapp());

    await waitFor(() =>
      expect(submitCallback).toHaveBeenCalledWith([
        { kode: '6016', periode, behandlingResultatType: 'AVSLÅTT', begrunnelse: 'Lagret begrunnelse' },
      ]),
    );
  });

  it('forhåndsvelger lagret resultat og sender det uendret', async () => {
    const submitCallback = vi.fn().mockResolvedValue(undefined);
    renderPanel(lagProps({ resultatKode: 'AVSLÅTT', submitCallback }));

    expect(avslått()).toBeChecked();
    expect(innvilget()).not.toBeChecked();
    await userEvent.click(lagreKnapp());

    await waitFor(() =>
      expect(submitCallback).toHaveBeenCalledWith([
        { kode: '6016', periode, behandlingResultatType: 'AVSLÅTT', begrunnelse: 'Lagret begrunnelse' },
      ]),
    );
  });

  it('kan ikke sendes inn uten begrunnelse eller resultat', async () => {
    renderPanel(lagProps({ begrunnelse: '' }));
    expect(lagreKnapp()).toBeDisabled();

    await userEvent.type(notat(), 'Ny begrunnelse');
    expect(lagreKnapp()).toBeDisabled();

    await userEvent.click(innvilget());
    expect(lagreKnapp()).toBeEnabled();
  });

  it('viser skrivebeskyttet uten lagreknapp', () => {
    renderPanel(lagProps({ isReadOnly: true, resultatKode: 'INNVILGET' }));
    expect(screen.queryByRole('button', { name: 'Bekreft og fortsett' })).not.toBeInTheDocument();
    expect(screen.queryByRole('textbox', { name: 'Notat' })).not.toBeInTheDocument();
    expect(screen.getByText('Lagret begrunnelse')).toBeInTheDocument();
    expect(innvilget()).toBeChecked();
  });

  it('deaktiverer lagreknappen når den ikke kan sendes inn og skjemaet er urørt, og aktiverer den etter endring', async () => {
    renderPanel(lagProps({ readOnlySubmitButton: true, resultatKode: 'INNVILGET' }));
    expect(lagreKnapp()).toBeDisabled();

    await userEvent.click(avslått());
    expect(lagreKnapp()).toBeEnabled();
  });

  it('sender ikke inn på nytt mens en innsending pågår', async () => {
    let fullfør: () => void = () => {};
    const submitCallback = vi.fn().mockReturnValue(
      new Promise<void>(resolve => {
        fullfør = resolve;
      }),
    );
    renderPanel(lagProps({ resultatKode: 'INNVILGET', submitCallback }));

    const knapp = lagreKnapp();
    await userEvent.click(knapp);
    await userEvent.click(knapp);
    fullfør();

    await waitFor(() => expect(submitCallback).toHaveBeenCalledTimes(1));
  });

  it('viser ikke skjema uten periode', () => {
    renderPanel(lagProps({ perioder: [] }));

    expect(screen.getByText(/Fant ikke én entydig og gyldig periode/)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Bekreft og fortsett' })).not.toBeInTheDocument();
  });

  it('viser ikke skjema når det finnes flere perioder', () => {
    renderPanel(lagProps({ perioder: [periode, annenPeriode] }));

    expect(screen.getByText(/Fant ikke én entydig og gyldig periode/)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Bekreft og fortsett' })).not.toBeInTheDocument();
  });

  describe('etter oppdatering av behandlingen', () => {
    it('viser og sender nye lagrede verdier og ny periode', async () => {
      const submitCallback = vi.fn().mockResolvedValue(undefined);
      const { rerenderPanel } = renderPanel(lagProps({ submitCallback }));
      expect(notat()).toHaveValue('Lagret begrunnelse');

      rerenderPanel(
        lagProps({
          begrunnelse: 'Oppdatert begrunnelse',
          resultatKode: 'AVSLÅTT',
          perioder: [annenPeriode],
          submitCallback,
        }),
      );

      expect(notat()).toHaveValue('Oppdatert begrunnelse');
      expect(avslått()).toBeChecked();
      await userEvent.click(lagreKnapp());
      await waitFor(() =>
        expect(submitCallback).toHaveBeenCalledWith([
          {
            kode: '6016',
            periode: annenPeriode,
            behandlingResultatType: 'AVSLÅTT',
            begrunnelse: 'Oppdatert begrunnelse',
          },
        ]),
      );
    });

    it('beholder pågående endringer når de lagrede verdiene er uendret', async () => {
      const { rerenderPanel } = renderPanel(lagProps({ resultatKode: 'INNVILGET' }));
      await userEvent.clear(notat());
      await userEvent.type(notat(), 'Pågående endring');

      rerenderPanel(lagProps({ resultatKode: 'INNVILGET' }));

      expect(notat()).toHaveValue('Pågående endring');
    });

    it('fjerner lagreknappen når behandlingen blir skrivebeskyttet, uten å miste verdiene', () => {
      const { rerenderPanel } = renderPanel(lagProps({ resultatKode: 'INNVILGET' }));
      expect(lagreKnapp()).toBeEnabled();

      rerenderPanel(lagProps({ resultatKode: 'INNVILGET', isReadOnly: true }));

      expect(screen.queryByRole('button', { name: 'Bekreft og fortsett' })).not.toBeInTheDocument();
      expect(innvilget()).toBeChecked();
    });

    it('viser advarsel når perioden blir flertydig og skjema igjen når den blir entydig', () => {
      const { rerenderPanel } = renderPanel(lagProps());
      rerenderPanel(lagProps({ perioder: [periode, annenPeriode] }));
      expect(screen.getByText(/Fant ikke én entydig og gyldig periode/)).toBeInTheDocument();

      rerenderPanel(lagProps({ begrunnelse: 'Tilbake' }));
      expect(notat()).toHaveValue('Tilbake');
    });
  });
});

describe('UnntakProsessStegPanelDef varsel om overstyrerrolle', () => {
  const lagAksjonspunkt = (aksjonspunktType: string, status: string) => ({
    definisjon: { kode: '6016', kodeverk: 'AKSJONSPUNKT_DEF' },
    aksjonspunktType: { kode: aksjonspunktType, kodeverk: 'AKSJONSPUNKT_TYPE' },
    status: { kode: status, kodeverk: 'AKSJONSPUNKT_STATUS' },
  });

  const hentData = (employeeHasAccess: boolean) => {
    const [panelDef] = new UnntakProsessStegPanelDef().getPanelDefinisjoner();
    if (panelDef === undefined) {
      throw new Error('Forventet et panel');
    }
    return panelDef.getData({ vilkar: [], kanOverstyreAccess: { isEnabled: false, employeeHasAccess } });
  };

  it('henter overstyrerrollen fra employeeHasAccess', () => {
    expect(hentData(true).erOverstyrer).toBe(true);
    expect(hentData(false).erOverstyrer).toBe(false);
  });

  const varseltekst = /^Overstyring av .* må vurderes\.$/;

  it('viser varsel under overskriften for saksbehandler uten overstyrerrolle når aksjonspunktet er overstyring', () => {
    renderPanel(lagProps({ aksjonspunkter: [lagAksjonspunkt('OVST', 'OPPR')], erOverstyrer: false }));
    const overskrift = screen.getByRole('heading', { name: /Vurder vilkår/i });
    const varsel = screen.getByText(varseltekst);
    expect(overskrift.compareDocumentPosition(varsel) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it('viser ikke varsel for overstyrer', () => {
    renderPanel(lagProps({ aksjonspunkter: [lagAksjonspunkt('OVST', 'OPPR')], erOverstyrer: true }));
    expect(screen.queryByText(varseltekst)).not.toBeInTheDocument();
  });

  it('viser ikke varsel når aksjonspunktet ikke er overstyring', () => {
    renderPanel(lagProps({ aksjonspunkter: [lagAksjonspunkt('MANU', 'OPPR')], erOverstyrer: false }));
    expect(screen.queryByText(varseltekst)).not.toBeInTheDocument();
  });
});
