import users from '@fpsak-frontend/assets/images/users.svg';
import { renderWithIntl } from '@fpsak-frontend/utils-test/test-utils';
import { screen } from '@testing-library/react';
import messages from '../../i18n/nb_NO.json';
import Seksjon from './Seksjon';

it('rendrer tittel og children', () => {
  renderWithIntl(
    <Seksjon imgSrc={users} title={{ id: 'FaktaBarn.Tittel' }} bakgrunn="hvit">
      <p>Ingen barn</p>
    </Seksjon>,
    { messages },
  );

  expect(screen.getByRole('heading', { name: 'Barn' })).toBeInTheDocument();
  expect(screen.getByText('Ingen barn')).toBeInTheDocument();
});
