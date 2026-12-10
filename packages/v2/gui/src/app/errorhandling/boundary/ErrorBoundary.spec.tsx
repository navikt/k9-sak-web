import { parseStacktrace } from '@grafana/faro-web-sdk';
import { captureException } from '@nais/apm';
import { render, screen } from '@testing-library/react';
import type { ReactNode } from 'react';
import { ErrorBoundary } from './ErrorBoundary.js';

vi.mock('@nais/apm', async importOriginal => ({
  ...(await importOriginal<typeof import('@nais/apm')>()),
  captureException: vi.fn(),
}));

// React cacher komponentstakken per feilobjekt, så hver test må kaste en ny feil.
let kastetFeil = new Error('Testfeil');
let kastetCause: unknown;

const Kaster = (): ReactNode => {
  kastetFeil = new Error('Testfeil', { cause: kastetCause });
  throw kastetFeil;
};

const Forelder = ({ children }: { children: ReactNode }) => <div>{children}</div>;

const Nestet = ({ dybde }: { dybde: number }) => (dybde === 0 ? <Kaster /> : <Nestet dybde={dybde - 1} />);

const rapportert = () => {
  const kall = vi.mocked(captureException).mock.calls;
  expect(kall).toHaveLength(1);
  const [error, options] = kall[0] ?? [];
  if (!(error instanceof Error)) {
    throw new Error('Forventet at en Error ble rapportert');
  }
  return { error, context: options?.context };
};

const renderMedFeil = async (children: ReactNode, handledBy?: string) => {
  render(
    <ErrorBoundary handledBy={handledBy} errorFallback={() => <p>Feilvisning</p>}>
      {children}
    </ErrorBoundary>,
  );
  await screen.findByText('Feilvisning');
};

describe('<ErrorBoundary> rapportering til apm', () => {
  beforeEach(() => {
    vi.mocked(captureException).mockClear();
    vi.spyOn(console, 'error').mockImplementation(() => {});
    kastetCause = undefined;
  });

  it('legger komponentstakken etter JS-stakken, med opprinnelig feil som cause', async () => {
    await renderMedFeil(
      <Forelder>
        <Kaster />
      </Forelder>,
    );

    const { error } = rapportert();
    expect(error.name).toBe(kastetFeil.name);
    expect(error.message).toBe(kastetFeil.message);
    expect(error.cause).toBe(kastetFeil);
    expect(error.stack?.startsWith(kastetFeil.stack ?? '')).toBe(true);

    // Faro skal tolke linjene i komponentstakken som egne frames, slik at de kan oversettes med sourcemaps.
    const funksjoner = parseStacktrace(error).frames.map(frame => frame.function);
    const markør = funksjoner.indexOf('[React-komponentstakk]');
    expect(markør).toBeGreaterThan(0);
    expect(funksjoner[markør + 1]).toBe('Kaster');
    expect(funksjoner.indexOf('Forelder')).toBeGreaterThan(markør + 1);
  });

  it('sender ikke komponentstakken som eget context-felt', async () => {
    await renderMedFeil(<Kaster />, 'TestKomponent');

    expect(rapportert().context).toEqual({ handledBy: 'TestKomponent', handled: 'true' });
  });

  it('beholder cause fra opprinnelig feil i context', async () => {
    kastetCause = new TypeError('Underliggende feil');
    await renderMedFeil(<Kaster />);

    expect(rapportert().context).toEqual({ cause: 'TypeError: Underliggende feil' });
  });

  it('avkorter lang komponentstakk til de innerste komponentene', async () => {
    await renderMedFeil(<Nestet dybde={40} />);

    const linjer = rapportert().error.stack?.split('\n') ?? [];
    const komponentlinjer = linjer.slice(linjer.findIndex(linje => linje.includes('[React-komponentstakk]')) + 1);
    expect(komponentlinjer).toHaveLength(31);
    expect(komponentlinjer[0]).toMatch(/^\s+at Kaster/);
    expect(komponentlinjer[30]).toMatch(/at \[\.\.\. \d+ komponenter til\]/);
  });
});
