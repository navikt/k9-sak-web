import { isAbortedFetchError } from './isAbortedFetchError.js';

describe('isAbortedFetchError', () => {
  const avbrutt = () => new DOMException('The operation was aborted.', 'AbortError');

  it('gjenkjenner avbrutt kall pakket inn i flere lag cause', () => {
    const innpakket = new Error('Ytre', { cause: new Error('Midtre', { cause: avbrutt() }) });
    expect(isAbortedFetchError(innpakket)).toBe(true);
  });

  it('gir false for feil uten avbrudd i cause-kjeden', () => {
    expect(isAbortedFetchError(new Error('Ytre', { cause: new Error('Indre') }))).toBe(false);
  });

  it('stopper ved sirkulær cause-kjede', () => {
    const a = new Error('A');
    a.cause = new Error('B', { cause: a });
    expect(isAbortedFetchError(a)).toBe(false);
  });
});
