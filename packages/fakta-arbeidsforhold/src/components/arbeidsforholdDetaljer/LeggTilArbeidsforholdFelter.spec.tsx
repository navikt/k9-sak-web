import { renderWithIntlAndReduxForm } from '@fpsak-frontend/utils-test/test-utils';
import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import React from 'react';
import { InjectedFormProps, reduxForm } from 'redux-form';
import messages from '../../../i18n/nb_NO.json';
import CustomArbeidsforhold from '../../typer/CustomArbeidsforholdTsType';
import LeggTilArbeidsforholdFelter from './LeggTilArbeidsforholdFelter';

describe('<LeggTilArbeidsforholdFelter>', () => {
  it('Skal sjekke at LeggTilArbeidsforholdFelter rendrer korrekt', () => {
    renderWithIntlAndReduxForm(
      <LeggTilArbeidsforholdFelter readOnly={false} formName="" behandlingId={1} behandlingVersjon={1} />,
      { messages },
    );

    expect(screen.getByRole('textbox', { name: 'Navn på arbeidsgiver' })).toBeInTheDocument();
    expect(screen.getByRole('textbox', { name: 'Startdato' })).toBeInTheDocument();
    expect(screen.getByRole('textbox', { name: 'Sluttdato' })).toBeInTheDocument();
    expect(screen.getByRole('textbox', { name: 'Stillingsprosent' })).toBeInTheDocument();
    expect(screen.getByRole('textbox', { name: 'Yrkestittel' })).toBeInTheDocument();
  });
  it('Skal sjekke at LeggTilArbeidsforholdFelter validerer med fom og tom lik', () => {
    const values = {
      fomDato: '2019-01-01',
      tomDato: '2019-01-01',
    } as CustomArbeidsforhold;
    expect(LeggTilArbeidsforholdFelter.validate(values)).toEqual(null);
  });
  it('Skal sjekke at LeggTilArbeidsforholdFelter validerer med fom og tom ikke satt', () => {
    const values = {
      fomDato: '2019-01-01',
      tomDato: undefined,
    } as CustomArbeidsforhold;
    expect(LeggTilArbeidsforholdFelter.validate(values)).toEqual(null);
  });
  it('Skal sjekke at LeggTilArbeidsforholdFelter validerer med fom før tom', () => {
    const values = {
      fomDato: '2019-01-01',
      tomDato: '2019-01-02',
    } as CustomArbeidsforhold;
    expect(LeggTilArbeidsforholdFelter.validate(values)).toEqual(null);
  });
  it('Skal sjekke at LeggTilArbeidsforholdFelter validerer med fom etter tom', () => {
    const values = {
      fomDato: '2019-01-02',
      tomDato: '2019-01-01',
    } as CustomArbeidsforhold;
    const result = LeggTilArbeidsforholdFelter.validate(values);
    expect(result.tomDato).toEqual([
      { id: 'PersonArbeidsforholdDetailForm.DateNotAfterOrEqual' },
      { dato: '02.01.2019' },
    ]);
    expect(result.fomDato).toEqual([
      { id: 'PersonArbeidsforholdDetailForm.DateNotBeforeOrEqual' },
      { dato: '01.01.2019' },
    ]);
  });
  it('Skal kreve sluttdato ved innsending', async () => {
    const onSubmit = vi.fn();
    const Skjema = reduxForm({ form: 'leggTilTest' })(({ handleSubmit }: InjectedFormProps) => (
      <form onSubmit={handleSubmit}>
        <LeggTilArbeidsforholdFelter readOnly={false} formName="leggTilTest" behandlingId={1} behandlingVersjon={1} />
        <button type="submit">Send</button>
      </form>
    ));
    renderWithIntlAndReduxForm(
      <Skjema
        onSubmit={onSubmit}
        initialValues={{ navn: 'Arbeidsgiver AS', fomDato: '2019-01-01', stillingsprosent: 100, yrkestittel: 'Ukjent' }}
      />,
      { messages },
    );

    await userEvent.click(screen.getByRole('button', { name: 'Send' }));

    expect(await screen.findByText('Feltet må fylles ut')).toBeInTheDocument();
    expect(onSubmit).not.toHaveBeenCalled();
  });
});
