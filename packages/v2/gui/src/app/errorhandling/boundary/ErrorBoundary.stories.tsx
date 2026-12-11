import type { Meta, StoryObj } from '@storybook/react-vite';
import { useSuspenseQuery } from '@tanstack/react-query';
import { Suspense, useEffect, useRef, useState } from 'react';
import { expect, fn, userEvent, waitFor } from 'storybook/test';
import ErrorBoundary, { type ErrorBoundaryFallbackProps } from './ErrorBoundary.js';
import { AppError } from '../AppError.js';
import { UserFriendlyError } from '../UserFriendlyError.js';

const meta = {
  title: 'gui/app/errorhandling/boundary/ErrorBoundary',
  component: ErrorBoundary,
} satisfies Meta<typeof ErrorBoundary>;

export default meta;

type Story = StoryObj<typeof meta>;

const NonFailingChild = () => <p>Nothing to see here, move along.</p>;

const AlwaysFailingChild = () => {
  useEffect(() => {
    throw new AppError({ title: 'Failed', message: 'TEST FAIL' });
  }, []);
  return <p>Error boundary should be displayed instead of this</p>;
};

const BaseErrorChild = () => {
  useEffect(() => {
    throw new Error('BASE ERROR');
  }, []);
  return <p>Skal ikkje visast</p>;
};

export const NotTriggered: Story = {
  args: {
    errorCallback: fn(),
    children: <NonFailingChild />,
  },
  play: async ({ args }) => {
    await expect(args.errorCallback).toHaveBeenCalledTimes(0);
  },
};

export const DefaultFallback: Story = {
  args: {
    children: <AlwaysFailingChild />,
  },
  play: async ({ canvas }) => {
    await expect(await canvas.findByText('Failed')).toBeVisible();
  },
};

export const CustomErrorFallback: Story = {
  args: {
    ...DefaultFallback.args,
    errorFallback: ({ error }: ErrorBoundaryFallbackProps) => <p>Feil: {error.message}</p>,
  },
  play: async ({ canvas }) => {
    await expect(await canvas.findByText('Feil: TEST FAIL')).toBeInTheDocument();
  },
};

export const ErrorCallbackAndErrorFallback: Story = {
  args: {
    children: <AlwaysFailingChild />,
    errorCallback: fn(),
    errorFallback: () => <p>I failed</p>,
  },
  play: async ({ canvas, args }) => {
    await expect(await canvas.findByText('I failed')).toBeInTheDocument();
    await expect(args.errorCallback).toHaveBeenCalledOnce();
  },
};

// Utløser CrashErrorView fallback pga gjentakande feil i ErrorBoundary rendering ved å sette errorCallback uten
// errorFallback, slik at ErrorBoundary fortsetter å rendre children, som i dette tilfellet alltid feiler
export const AlwaysCrashingFallback: Story = {
  args: {
    ...DefaultFallback.args,
    errorCallback: fn(),
  },
  parameters: {
    layout: 'fullscreen',
  },
  play: async ({ canvas }) => {
    await expect(await canvas.findByText('Uventet mange feil oppsto')).toBeInTheDocument();
    await expect(await canvas.findByText('TEST FAIL')).toBeInTheDocument();
    await expect(
      await canvas.findByText('rapporter informasjonen over i porten', { exact: false }),
    ).toBeInTheDocument();
  },
};

// Filter som berre fangar AppError — vanleg Error blir sendt vidare til ytre boundary
export const FilterCatchesMatching: Story = {
  args: {
    children: <AlwaysFailingChild />,
    filter: (error: Error) => error instanceof AppError,
  },
  play: async ({ canvas }) => {
    await expect(await canvas.findByText('Failed')).toBeVisible();
  },
};

// Filter som ikkje matcher feilen — ytre ErrorBoundary fangar den i staden
export const FilterPropagatesNonMatching: StoryObj = {
  render: () => (
    <ErrorBoundary errorFallback={({ error }) => <p>Ytre boundary fanga: {error.message}</p>}>
      <ErrorBoundary filter={(error: Error) => error instanceof AppError}>
        <BaseErrorChild />
      </ErrorBoundary>
    </ErrorBoundary>
  ),
  play: async ({ canvas }) => {
    await expect(await canvas.findByText('Ytre boundary fanga: BASE ERROR')).toBeInTheDocument();
  },
};

// Demonstrerer at ein custom errorFallback kan kalle reset() for å fjerne feiltilstanden i ErrorBoundary.
// Barnet kastar berre på første render — etter reset rendrast det normalt. Ref-en lever i foreldrekomponenten
// (render-funksjonen til storyen) som ikkje blir avmontert, slik at verdien overlever remount av barnet.
const FailOnceChild = ({ hasFailedRef }: { hasFailedRef: React.RefObject<boolean> }) => {
  if (!hasFailedRef.current) {
    hasFailedRef.current = true;
    throw new AppError({ message: 'Feil på første render' });
  }
  return <p>Barn-komponent rendrar normalt etter reset</p>;
};

const ResetErrorFallback = ({ error, reset }: ErrorBoundaryFallbackProps) => (
  <div>
    <p>Det oppsto ein feil: {error.message}</p>
    <button onClick={reset}>Nullstill</button>
  </div>
);

export const ResetableErrorFallback: StoryObj = {
  render: () => {
    const hasFailedRef = useRef(false);
    return (
      <ErrorBoundary errorFallback={ResetErrorFallback}>
        <FailOnceChild hasFailedRef={hasFailedRef} />
      </ErrorBoundary>
    );
  },
  play: async ({ canvas }) => {
    // Først rendrast errorFallback med feilmelding
    await expect(await canvas.findByText('Det oppsto ein feil: Feil på første render')).toBeInTheDocument();
    // Klikk nullstill — kallar reset() i ErrorBoundary
    await userEvent.click(canvas.getByRole('button', { name: 'Nullstill' }));
    // Etter reset rendrast barnet normalt
    await expect(await canvas.findByText('Barn-komponent rendrar normalt etter reset')).toBeInTheDocument();
  },
};

// Feilen ber om reset() i grensen som fanger den, via fixAction med reset-markør. Vises med standard feilvisning.
const FailOnceWithResetFixChild = ({ hasFailedRef }: { hasFailedRef: React.RefObject<boolean> }) => {
  if (!hasFailedRef.current) {
    hasFailedRef.current = true;
    throw new UserFriendlyError(
      'Midlertidig feil',
      <p>Noe gikk galt.</p>,
      {
        info: <p>Prøv på nytt.</p>,
        button: { label: 'Tilbakestill', icon: null, intent: 'reset' },
      },
      null,
    );
  }
  return <p>Barn-komponent rendrar normalt etter reset</p>;
};

export const ResetFromFixButton: StoryObj = {
  render: () => {
    const hasFailedRef = useRef(false);
    return (
      <ErrorBoundary>
        <FailOnceWithResetFixChild hasFailedRef={hasFailedRef} />
      </ErrorBoundary>
    );
  },
  play: async ({ canvas }) => {
    await userEvent.click(await canvas.findByRole('button', { name: 'Tilbakestill' }));
    await expect(await canvas.findByText('Barn-komponent rendrar normalt etter reset')).toBeInTheDocument();
  },
};

// Stories under sjekker samspillet med TanStack Query: feilede useSuspenseQuery skal hentes på nytt ved ny mount og
// ved reset(), men ikke i en evig løkke mens feilvisningen vises.
const hentData = fn<() => Promise<string>>();

const QueryChild = () => {
  const { data } = useSuspenseQuery({ queryKey: ['ErrorBoundaryStory'], queryFn: hentData });
  return <p>{data}</p>;
};

const ResetQueryFallback = ({ error, reset }: ErrorBoundaryFallbackProps) => (
  <div>
    <p>Feil: {error.message}</p>
    <button onClick={reset}>Prøv igjen</button>
  </div>
);

const QueryBoundary = () => (
  <ErrorBoundary errorFallback={ResetQueryFallback}>
    <Suspense fallback={<p>Laster</p>}>
      <QueryChild />
    </Suspense>
  </ErrorBoundary>
);

const feilFørsteGang = () => {
  hentData.mockReset();
  hentData.mockRejectedValueOnce(new Error('Henting feilet')).mockResolvedValue('Data hentet');
};

export const RefetchFailedQueryOnRemount: StoryObj = {
  beforeEach: feilFørsteGang,
  render: () => {
    const [vis, setVis] = useState(true);
    return (
      <>
        <button onClick={() => setVis(v => !v)}>Vis/skjul</button>
        {vis && <QueryBoundary />}
      </>
    );
  },
  play: async ({ canvas }) => {
    await expect(await canvas.findByText('Feil: Henting feilet')).toBeInTheDocument();
    const visSkjul = canvas.getByRole('button', { name: 'Vis/skjul' });
    await userEvent.click(visSkjul);
    await userEvent.click(visSkjul);
    await expect(await canvas.findByText('Data hentet')).toBeInTheDocument();
    await expect(hentData).toHaveBeenCalledTimes(2);
  },
};

export const RefetchFailedQueryOnReset: StoryObj = {
  beforeEach: feilFørsteGang,
  render: () => <QueryBoundary />,
  play: async ({ canvas }) => {
    await expect(await canvas.findByText('Feil: Henting feilet')).toBeInTheDocument();
    await userEvent.click(canvas.getByRole('button', { name: 'Prøv igjen' }));
    await expect(await canvas.findByText('Data hentet')).toBeInTheDocument();
    await expect(hentData).toHaveBeenCalledTimes(2);
  },
};

export const NoRetryLoopWhileFailing: StoryObj = {
  beforeEach: () => {
    hentData.mockReset();
    hentData.mockRejectedValue(new Error('Henting feilet'));
  },
  render: () => <QueryBoundary />,
  play: async ({ canvas }) => {
    await expect(await canvas.findByText('Feil: Henting feilet')).toBeInTheDocument();
    // Gi en eventuell løkke tid til å kjøre før vi sjekker at det bare ble ett kall
    await new Promise(resolve => setTimeout(resolve, 300));
    await expect(hentData).toHaveBeenCalledTimes(1);
    await expect(canvas.queryByText('Uventet mange feil oppsto')).not.toBeInTheDocument();
  },
};

// Indre boundary slipper feilen videre til ytre. reset() i ytre skal likevel hente queryen på nytt.
export const RefetchFailedQueryOnOuterResetWithFilter: StoryObj = {
  beforeEach: feilFørsteGang,
  render: () => (
    <ErrorBoundary errorFallback={ResetQueryFallback}>
      <ErrorBoundary filter={(error: Error) => error instanceof AppError}>
        <Suspense fallback={<p>Laster</p>}>
          <QueryChild />
        </Suspense>
      </ErrorBoundary>
    </ErrorBoundary>
  ),
  play: async ({ canvas }) => {
    await expect(await canvas.findByText('Feil: Henting feilet')).toBeInTheDocument();
    await userEvent.click(canvas.getByRole('button', { name: 'Prøv igjen' }));
    await expect(await canvas.findByText('Data hentet')).toBeInTheDocument();
    await waitFor(() => expect(hentData).toHaveBeenCalledTimes(2));
  },
};

// Suspense utenfor grensen gjør at React kaster grensen når queryen suspenderer før første commit. Nytt forsøk
// ved mount skal likevel bare skje én gang, ikke i en evig løkke.
export const NoRetryLoopWithSuspenseOutside: StoryObj = {
  beforeEach: () => {
    hentData.mockReset();
    hentData.mockRejectedValue(new Error('Henting feilet'));
  },
  render: () => (
    <Suspense fallback={<p>Laster</p>}>
      <ErrorBoundary errorFallback={ResetQueryFallback}>
        <QueryChild />
      </ErrorBoundary>
    </Suspense>
  ),
  play: async ({ canvas }) => {
    await expect(await canvas.findByText('Feil: Henting feilet')).toBeInTheDocument();
    // Gi en eventuell løkke tid til å kjøre før vi sjekker antall kall: første henting og ett nytt forsøk ved mount
    await new Promise(resolve => setTimeout(resolve, 300));
    await expect(hentData).toHaveBeenCalledTimes(2);
  },
};
