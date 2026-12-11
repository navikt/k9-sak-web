import { describe, expect, it, vi } from 'vitest';
import { UserFriendlyError } from '../UserFriendlyError.js';
import { resolveErrorViewProps } from './resolveErrorViewProps.js';
import { reloadAction, resetIntentAction } from './ErrorFixAction.js';

const indreFixAction = { info: 'Indre fiksinfo', button: { label: 'Indre knapp', icon: null, href: '/indre' } };
const indreFeil = () => new UserFriendlyError('Indre tittel', 'Indre info', indreFixAction, null);

describe('resolveErrorViewProps med UserFriendlyError laget med wrap', () => {
  it('henter info og fixAction fra cause når de ikke er satt', () => {
    const cause = indreFeil();
    const props = resolveErrorViewProps(UserFriendlyError.wrap(cause).withTitle('Ytre tittel').build(), null);
    expect(props.title).toBe('Ytre tittel');
    expect(props.errorInfo).toBe('Indre info');
    expect(props.fixAction).toEqual(indreFixAction);
    expect(props.error).toBe(cause);
  });

  it('bruker satt info og henter bare fixAction fra cause', () => {
    const error = UserFriendlyError.wrap(indreFeil()).withTitle('Ytre tittel').withInfo('Ytre info').build();
    const props = resolveErrorViewProps(error, null);
    expect(props.errorInfo).toBe('Ytre info');
    expect(props.fixAction).toEqual(indreFixAction);
  });

  it('bruker satt fixAction og henter bare info fra cause', () => {
    const reset = vi.fn();
    const error = UserFriendlyError.wrap(indreFeil()).withTitle('Ytre').withFixAction(resetIntentAction).build();
    const props = resolveErrorViewProps(error, reset);
    expect(props.errorInfo).toBe('Indre info');
    expect(props.fixAction.button?.callback).toBe(reset);
  });

  it('gjør verdier som ikke er Error om til Error som brukes som cause', () => {
    const props = resolveErrorViewProps(UserFriendlyError.wrap('streng kastet').withTitle('Ytre').build(), null);
    expect(props.error).toBeInstanceOf(Error);
    expect(props.error.message).toBe('streng kastet');
    expect(props.fixAction).toBe(reloadAction);
  });
});

describe('resolveErrorViewProps med UserFriendlyError uten cause', () => {
  it('gir null info og fixAction uten info og knapp når de ikke er satt', () => {
    const error = new UserFriendlyError('Tittel', null, null, null);
    const props = resolveErrorViewProps(error, null);
    expect(props.errorInfo).toBeNull();
    expect(props.fixAction).toEqual({ info: null });
    expect(props.error).toBe(error);
  });
});
