import { renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { captureHandledException } from './apm.js';
import { useRapporterHåndtertFeil } from './useRapporterHåndtertFeil.js';

vi.mock('./apm.js', () => ({ captureHandledException: vi.fn() }));

describe('useRapporterHåndtertFeil', () => {
  beforeEach(() => {
    vi.mocked(captureHandledException).mockClear();
  });

  it('rapporterer samme feil bare én gang, også når komponenten mountes på nytt', () => {
    const feil = new Error('feil');

    const første = renderHook(() => useRapporterHåndtertFeil(feil, 'Test'));
    første.rerender();
    første.unmount();
    renderHook(() => useRapporterHåndtertFeil(feil, 'Test'));

    expect(captureHandledException).toHaveBeenCalledTimes(1);
    expect(captureHandledException).toHaveBeenCalledWith(feil, { handledBy: 'Test' });
  });

  it('rapporterer en ny feil', () => {
    const { rerender } = renderHook(({ error }) => useRapporterHåndtertFeil(error, 'Test'), {
      initialProps: { error: new Error('første') },
    });
    rerender({ error: new Error('andre') });

    expect(captureHandledException).toHaveBeenCalledTimes(2);
  });
});
