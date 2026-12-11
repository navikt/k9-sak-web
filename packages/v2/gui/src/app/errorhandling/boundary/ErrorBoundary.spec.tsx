import { render, screen } from '@testing-library/react';
import { captureException } from '@nais/apm';
import { ErrorBoundary } from './ErrorBoundary.js';

vi.mock('@nais/apm', async importOriginal => ({
  ...(await importOriginal<typeof import('@nais/apm')>()),
  captureException: vi.fn(),
}));

const feil = new Error('Testfeil');
const Feiler = () => {
  throw feil;
};

describe('ErrorBoundary', () => {
  beforeEach(() => {
    vi.mocked(captureException).mockClear();
    vi.spyOn(console, 'error').mockImplementation(() => {});
  });

  it('rapporterer feilen som håndtert, med hvor den ble fanget, når handledBy er satt', async () => {
    render(
      <ErrorBoundary handledBy="VisittkortPanel" errorFallback={() => <p>Fanget</p>}>
        <Feiler />
      </ErrorBoundary>,
    );

    await screen.findByText('Fanget');
    expect(captureException).toHaveBeenCalledWith(feil, {
      context: { handledBy: 'VisittkortPanel', handled: 'true' },
    });
  });

  it('rapporterer feilen uten handled-context når handledBy ikke er satt', async () => {
    render(
      <ErrorBoundary errorFallback={() => <p>Fanget</p>}>
        <Feiler />
      </ErrorBoundary>,
    );

    await screen.findByText('Fanget');
    expect(captureException).toHaveBeenCalledWith(feil);
  });
});
