import { renderWithIntl } from '@fpsak-frontend/utils-test/test-utils';
import { ArbeidsforholdV2, UtfallEnum, VilkårEnum } from '@k9-sak-web/types';
import { FraværÅrsakEnum } from '@k9-sak-web/types/src/omsorgspenger/Uttaksperiode';
import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import React, { act } from 'react';
import { MemoryRouter } from 'react-router';
import messages from '../../i18n/nb_NO.json';
import type { Aktivitet } from '../dto/Aktivitet';
import AktivitetTabell from './AktivitetTabell';

describe('<AktivitetTabell />', () => {
  const aktivitet = {
    arbeidsforhold: {
      arbeidsforholdId: '888',
      organisasjonsnummer: '999',
      type: 'selvstendig næringsdrivende',
    },
    uttaksperioder: [
      {
        utfall: UtfallEnum.AVSLÅTT,
        periode: '2020-03-01/2020-03-31',
        fraværÅrsak: FraværÅrsakEnum.ORDINÆRT_FRAVÆR,
        utbetalingsgrad: 0,
        hjemler: [],
        vurderteVilkår: {
          vilkår: {
            [VilkårEnum.ARBEIDSFORHOLD]: UtfallEnum.AVSLÅTT,
            [VilkårEnum.NOK_DAGER]: UtfallEnum.AVSLÅTT,
            [VilkårEnum.ALDERSVILKÅR_BARN]: UtfallEnum.INNVILGET,
          },
        },
      },
    ],
  } satisfies Aktivitet;

  const arbeidsforhold = {
    id: '123',
    arbeidsgiver: {
      arbeidsgiverOrgnr: '999',
    },
    arbeidsforhold: {
      eksternArbeidsforholdId: '1',
    },
  } as ArbeidsforholdV2;

  it('rendrer tabellrad med rett info', () => {
    renderWithIntl(
      <AktivitetTabell
        behandlingUuid="abc"
        uttaksperioder={aktivitet.uttaksperioder}
        arbeidsforholdtypeKode="AT"
        arbeidsforhold={arbeidsforhold}
        aktivitetsstatuser={[]}
        arbeidsgiverOpplysningerPerId={{}}
      />,
      { messages },
    );

    expect(screen.getByText('01.03.2020 - 31.03.2020')).toBeInTheDocument();
    expect(screen.getByText('Avslått')).toBeInTheDocument();
    expect(screen.getByText('0%')).toBeInTheDocument();
    expect(screen.getByText('Fullt fravær (31d)')).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: 'Utvid rad for perioden 01.03.2020 - 31.03.2020', expanded: false }),
    ).toBeInTheDocument();
  });

  it('Klikk expandknapp rendrer detaljer og viser vilkår om arbeidsforhold sist', async () => {
    renderWithIntl(
      <AktivitetTabell
        behandlingUuid="abc"
        uttaksperioder={aktivitet.uttaksperioder}
        arbeidsforhold={arbeidsforhold}
        arbeidsforholdtypeKode="AT"
        aktivitetsstatuser={[]}
        arbeidsgiverOpplysningerPerId={{}}
      />,
      { messages },
    );
    expect(screen.queryByText('Permittert, permisjon eller opphørt arbeidsforhold')).not.toBeInTheDocument();
    await act(async () => {
      await userEvent.click(screen.getByRole('button', { name: 'Utvid rad for perioden 01.03.2020 - 31.03.2020' }));
    });
    expect(screen.getByText('Permittert, permisjon eller opphørt arbeidsforhold')).toBeInTheDocument();
    expect(screen.queryByRole('tab', { name: messages['Uttaksplan.Nokkeltall'] })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: messages['Nøkkeltall.VisUtregninger'] })).not.toBeInTheDocument();
  });

  it('viser forklaring uten å krasje når nøkkeltall forsvinner mens fanen er valgt', async () => {
    const user = userEvent.setup();
    const lagTabell = (uttaksperioder: Aktivitet['uttaksperioder']) => (
      <MemoryRouter>
        <AktivitetTabell
          behandlingUuid="abc"
          uttaksperioder={uttaksperioder}
          arbeidsforholdtypeKode="AT"
          arbeidsforhold={arbeidsforhold}
          aktivitetsstatuser={[]}
          arbeidsgiverOpplysningerPerId={{}}
        />
      </MemoryRouter>
    );
    const perioderMedNøkkeltall = aktivitet.uttaksperioder.map(periode => ({
      ...periode,
      nøkkeltall: {
        totaltAntallDager: 10,
        antallDagerArbeidsgiverDekker: 0,
        antallDagerFraværRapportertSomNyoppstartet: 0,
        antallDagerInfotrygd: 0,
        antallKoronadager: 0,
        antallForbrukteDager: 1,
        forbruktTid: 'PT7H30M',
        restTid: 'PT67H30M',
        smittevernTid: 'PT0H',
        migrertData: false,
      },
    }));
    const { rerender } = renderWithIntl(lagTabell(perioderMedNøkkeltall), { messages });

    await user.click(screen.getByRole('button', { name: 'Utvid rad for perioden 01.03.2020 - 31.03.2020' }));
    await user.click(screen.getByRole('tab', { name: messages['Uttaksplan.Nokkeltall'] }));
    expect(screen.getByRole('button', { name: messages['Nøkkeltall.VisUtregninger'] })).toBeInTheDocument();

    rerender(lagTabell(aktivitet.uttaksperioder));

    expect(screen.getByRole('cell', { name: messages['Nøkkeltall.Deaktivert'] })).toBeVisible();
    expect(screen.queryByRole('tab', { name: messages['Uttaksplan.Nokkeltall'] })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: messages['Nøkkeltall.VisUtregninger'] })).not.toBeInTheDocument();
  });
});
