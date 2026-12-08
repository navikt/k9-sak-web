import { renderWithIntlAndReduxForm } from '@fpsak-frontend/utils-test/test-utils';
import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import React from 'react';
import { InjectedFormProps, reduxForm } from 'redux-form';
import messages from '../../../i18n/nb_NO.json';
import { ArbeidsforholdBegrunnelse } from './ArbeidsforholdBegrunnelse';

describe('<ArbeidsforholdBegrunnelse>', () => {
  it('skal ikke vise begrunnelsesfelt når ikke dirty, uten begrunnelse, og ikke avslå ytelse', () => {
    renderWithIntlAndReduxForm(
      <ArbeidsforholdBegrunnelse
        readOnly={false}
        formName=""
        isDirty={false}
        harBegrunnelse={false}
        skalAvslaaYtelse={false}
        behandlingId={1}
        behandlingVersjon={1}
      />,
      { messages },
    );

    expect(screen.queryByRole('textbox')).not.toBeInTheDocument();
  });
  it('skal ikke vise begrunnelsesfelt når ikke dirty, uten begrunnelse, og avslå ytelse', () => {
    renderWithIntlAndReduxForm(
      <ArbeidsforholdBegrunnelse
        readOnly={false}
        formName=""
        isDirty={false}
        harBegrunnelse={false}
        skalAvslaaYtelse
        behandlingId={1}
        behandlingVersjon={1}
      />,
      { messages },
    );
    expect(screen.queryByRole('textbox')).not.toBeInTheDocument();
  });
  it('skal ikke vise begrunnelsesfelt når dirty, uten begrunnelse, og avslå ytelse', () => {
    renderWithIntlAndReduxForm(
      <ArbeidsforholdBegrunnelse
        readOnly={false}
        formName=""
        isDirty
        harBegrunnelse={false}
        skalAvslaaYtelse
        behandlingId={1}
        behandlingVersjon={1}
      />,
      { messages },
    );
    expect(screen.queryByRole('textbox')).not.toBeInTheDocument();
  });
  it('skal ikke vise begrunnelsesfelt når dirty, med begrunnelse, og avslå ytelse', () => {
    renderWithIntlAndReduxForm(
      <ArbeidsforholdBegrunnelse
        readOnly={false}
        formName=""
        isDirty
        harBegrunnelse
        skalAvslaaYtelse
        behandlingId={1}
        behandlingVersjon={1}
      />,
      { messages },
    );
    expect(screen.queryByRole('textbox')).not.toBeInTheDocument();
  });

  it('skal vise begrunnelsesfelt når dirty, med begrunnelse, og ikke avslå ytelse', () => {
    renderWithIntlAndReduxForm(
      <ArbeidsforholdBegrunnelse
        readOnly={false}
        formName=""
        isDirty
        harBegrunnelse
        skalAvslaaYtelse={false}
        behandlingId={1}
        behandlingVersjon={1}
      />,
      { messages },
    );

    expect(screen.getByRole('textbox', { name: 'Begrunn endringene' })).toBeInTheDocument();
  });
  it('skal vise begrunnelsesfelt når dirty, uten begrunnelse, og ikke avslå ytelse', () => {
    renderWithIntlAndReduxForm(
      <ArbeidsforholdBegrunnelse
        readOnly={false}
        formName=""
        isDirty
        harBegrunnelse={false}
        skalAvslaaYtelse={false}
        behandlingId={1}
        behandlingVersjon={1}
      />,
      { messages },
    );
    expect(screen.getByRole('textbox', { name: 'Begrunn endringene' })).toBeInTheDocument();
  });
  it('skal vise begrunnelsesfelt når ikke dirty, med begrunnelse, og ikke avslå ytelse', () => {
    renderWithIntlAndReduxForm(
      <ArbeidsforholdBegrunnelse
        readOnly={false}
        formName=""
        isDirty={false}
        harBegrunnelse
        skalAvslaaYtelse={false}
        behandlingId={1}
        behandlingVersjon={1}
      />,
      { messages },
    );
    expect(screen.getByRole('textbox', { name: 'Begrunn endringene' })).toBeInTheDocument();
  });

  it('skal vise valideringsfeil når begrunnelse mangler ved innsending', async () => {
    const SkjemaMedBegrunnelse = reduxForm({ form: 'begrunnelseTest' })(({ handleSubmit }: InjectedFormProps) => (
      <form onSubmit={handleSubmit}>
        <ArbeidsforholdBegrunnelse
          readOnly={false}
          formName="begrunnelseTest"
          isDirty
          harBegrunnelse={false}
          skalAvslaaYtelse={false}
          behandlingId={1}
          behandlingVersjon={1}
        />
        <button type="submit">Send</button>
      </form>
    ));
    renderWithIntlAndReduxForm(<SkjemaMedBegrunnelse onSubmit={vi.fn()} />, { messages });

    await userEvent.click(screen.getByRole('button', { name: 'Send' }));

    expect(await screen.findByText('Feltet må fylles ut')).toBeInTheDocument();
  });
});
