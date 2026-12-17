import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { AleneOmOmsorgenProps } from '../../../types/AleneOmOmsorgenProps';
import AleneOmOmsorgenOpphør from './AleneOmOmsorgenOpphør';

const begrunnelse = 'Retten er vurdert etter nye opplysninger.';
const inneværendeÅr = new Date().getFullYear();
const opphørTilDato = `${inneværendeÅr}-12-31`;
const lagProps = (): AleneOmOmsorgenProps => ({
  behandlingsID: '123',
  aksjonspunktLost: false,
  aksjonspunktÅpent: true,
  fraDatoFraVilkar: '2024-01-01',
  tilDatoFraVilkar: '2032-12-31',
  vedtakFattetVilkarOppfylt: false,
  erBehandlingstypeRevurdering: true,
  losAksjonspunkt: vi.fn(),
  formState: { getState: () => '', setState: vi.fn(), deleteState: vi.fn() },
});

const fyllDato = async (user: ReturnType<typeof userEvent.setup>, label: string, dato: string) => {
  const input = screen.getByRole('textbox', { name: label });
  await user.clear(input);
  await user.type(input, dato);
  await user.tab();
};

it.each([Math.max(2024, inneværendeÅr - 3), inneværendeÅr, inneværendeÅr + 19])(
  'sender valgt 31.12.%s som tom og beholder fom',
  async år => {
    const props = lagProps();
    const user = userEvent.setup();
    render(<AleneOmOmsorgenOpphør {...props} />);
    expect(screen.queryByRole('radio', { checked: true })).not.toBeInTheDocument();
    await user.click(screen.getByRole('radio', { name: 'Opphør' }));
    expect(screen.queryByRole('textbox', { name: 'Fra og med' })).not.toBeInTheDocument();
    await user.selectOptions(screen.getByRole('combobox', { name: 'Til og med' }), `${år}-12-31`);
    await user.type(screen.getByRole('textbox', { name: 'Begrunn vurderingen' }), begrunnelse);
    await user.click(screen.getByRole('button', { name: 'Bekreft og fortsett' }));
    await waitFor(() =>
      expect(props.losAksjonspunkt).toHaveBeenCalledWith({
        begrunnelse,
        vilkarOppfylt: true,
        avslagsårsakKode: '',
        fraDato: '2024-01-01',
        tilDato: `${år}-12-31`,
      }),
    );
  },
);

it.each(['Opphør', 'Endre hele perioden'])(
  'tilbyr bare årssluttdatoene i det samme årsintervallet som før for %s',
  async valg => {
    const user = userEvent.setup();
    render(<AleneOmOmsorgenOpphør {...lagProps()} />);
    await user.click(screen.getByRole('radio', { name: valg }));
    const datoalternativer = screen.getAllByRole('option').filter(option => option.getAttribute('value'));
    expect(datoalternativer).toHaveLength(inneværendeÅr + 19 - Math.max(2024, inneværendeÅr - 3) + 1);
    for (const option of datoalternativer) {
      expect(option).toHaveTextContent(/^31\.12\.\d{4}$/);
      expect(option.getAttribute('value')).toMatch(/^\d{4}-12-31$/);
    }
  },
);

it('forhåndsutfyller begge datoer fra vilkåret og sender den endrede perioden', async () => {
  const props = lagProps();
  const user = userEvent.setup();
  render(<AleneOmOmsorgenOpphør {...props} />);
  await user.click(screen.getByRole('radio', { name: 'Endre hele perioden' }));
  expect(screen.getByRole('textbox', { name: 'Fra og med' })).toHaveValue('01.01.2024');
  expect(screen.getByRole('combobox', { name: 'Til og med' })).toHaveValue('2032-12-31');
  await fyllDato(user, 'Fra og med', '15.02.2025');
  await user.selectOptions(screen.getByRole('combobox', { name: 'Til og med' }), '2027-12-31');
  await user.type(screen.getByRole('textbox', { name: 'Begrunn vurderingen' }), begrunnelse);
  await user.click(screen.getByRole('button', { name: 'Bekreft og fortsett' }));
  await waitFor(() =>
    expect(props.losAksjonspunkt).toHaveBeenCalledWith({
      begrunnelse,
      vilkarOppfylt: true,
      avslagsårsakKode: '',
      fraDato: '2025-02-15',
      tilDato: '2027-12-31',
    }),
  );
});

it('bevarer skjulte felt uten å validere eller sende dem', async () => {
  const props = lagProps();
  const user = userEvent.setup();
  render(<AleneOmOmsorgenOpphør {...props} />);
  await user.click(screen.getByRole('radio', { name: 'Endre hele perioden' }));
  await fyllDato(user, 'Fra og med', '15.02.2025');
  await user.selectOptions(screen.getByRole('combobox', { name: 'Til og med' }), '2024-12-31');
  await user.type(screen.getByRole('textbox', { name: 'Begrunn vurderingen' }), begrunnelse);
  await user.click(screen.getByRole('button', { name: 'Bekreft og fortsett' }));
  expect(props.losAksjonspunkt).not.toHaveBeenCalled();
  await user.click(screen.getByRole('radio', { name: 'Opphør' }));
  await user.selectOptions(screen.getByRole('combobox', { name: 'Til og med' }), opphørTilDato);
  await user.click(screen.getByRole('radio', { name: 'Endre hele perioden' }));
  expect(screen.getByRole('textbox', { name: 'Fra og med' })).toHaveValue('15.02.2025');
  await user.click(screen.getByRole('radio', { name: 'Opphør' }));
  expect(screen.getByRole('combobox', { name: 'Til og med' })).toHaveValue(opphørTilDato);
  await user.click(screen.getByRole('button', { name: 'Bekreft og fortsett' }));
  await waitFor(() =>
    expect(props.losAksjonspunkt).toHaveBeenCalledWith(
      expect.objectContaining({
        fraDato: '2024-01-01',
        tilDato: opphørTilDato,
      }),
    ),
  );
});

it('krever at en til-og-med-dato velges ved opphør', async () => {
  const props = lagProps();
  const user = userEvent.setup();
  render(<AleneOmOmsorgenOpphør {...props} />);
  await user.click(screen.getByRole('radio', { name: 'Opphør' }));
  await user.type(screen.getByRole('textbox', { name: 'Begrunn vurderingen' }), begrunnelse);
  await user.click(screen.getByRole('button', { name: 'Bekreft og fortsett' }));
  expect(await screen.findByText('Velg til-og-med-dato')).toBeInTheDocument();
  expect(props.losAksjonspunkt).not.toHaveBeenCalled();
});

it('revaliderer perioden når Fra endres og godtar en periode på én dag', async () => {
  const props = lagProps();
  const user = userEvent.setup();
  render(<AleneOmOmsorgenOpphør {...props} />);
  await user.click(screen.getByRole('radio', { name: 'Endre hele perioden' }));
  await fyllDato(user, 'Fra og med', '01.01.2027');
  await user.selectOptions(screen.getByRole('combobox', { name: 'Til og med' }), '2026-12-31');
  await user.type(screen.getByRole('textbox', { name: 'Begrunn vurderingen' }), begrunnelse);
  await user.click(screen.getByRole('button', { name: 'Bekreft og fortsett' }));
  expect(props.losAksjonspunkt).not.toHaveBeenCalled();
  await fyllDato(user, 'Fra og med', '31.12.2026');
  expect(screen.queryByText(/Kan ikke være før/)).not.toBeInTheDocument();
  await user.click(screen.getByRole('button', { name: 'Bekreft og fortsett' }));
  await waitFor(() =>
    expect(props.losAksjonspunkt).toHaveBeenCalledWith(
      expect.objectContaining({
        fraDato: '2026-12-31',
        tilDato: '2026-12-31',
      }),
    ),
  );
});

it('bevarer lagret periode når redigering avbrytes', async () => {
  const props: AleneOmOmsorgenProps = {
    ...lagProps(),
    aksjonspunktLost: true,
    aksjonspunktÅpent: false,
    lesemodus: true,
    informasjonTilLesemodus: {
      begrunnelse,
      vilkarOppfylt: true,
      avslagsårsakKode: '',
      fraDato: '2024-02-01',
      tilDato: '2026-12-31',
    },
  };
  const user = userEvent.setup();
  render(<AleneOmOmsorgenOpphør {...props} />);
  await user.click(screen.getByRole('button', { name: 'Rediger vurdering' }));
  await user.click(screen.getByRole('radio', { name: 'Endre hele perioden' }));
  expect(screen.getByRole('textbox', { name: 'Fra og med' })).toHaveValue('01.02.2024');
  await fyllDato(user, 'Fra og med', '01.05.2025');
  await user.click(screen.getByRole('button', { name: 'Avbryt' }));
  await user.click(screen.getByRole('button', { name: 'Rediger vurdering' }));
  await user.click(screen.getByRole('radio', { name: 'Endre hele perioden' }));
  expect(screen.getByRole('textbox', { name: 'Fra og med' })).toHaveValue('01.02.2024');
  expect(screen.getByRole('combobox', { name: 'Til og med' })).toHaveValue('2026-12-31');
  expect(props.losAksjonspunkt).not.toHaveBeenCalled();
});

it.each([true, false])('viser ingen innsending i lesemodus (åpent: %s)', aksjonspunktÅpent => {
  render(<AleneOmOmsorgenOpphør {...lagProps()} readOnly lesemodus aksjonspunktÅpent={aksjonspunktÅpent} />);
  expect(screen.queryByRole('button')).not.toBeInTheDocument();
  expect(screen.queryByRole('radio')).not.toBeInTheDocument();
});
