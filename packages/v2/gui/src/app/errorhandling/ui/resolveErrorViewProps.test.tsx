import type { ReactNode } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { reloadIntent, UserFriendlyError } from '../UserFriendlyError.js';
import { resolveErrorViewProps } from './resolveErrorViewProps.js';

// Returnerer tekstinnholdet i hvert avsnitt eller listepunkt.
const avsnitt = (node: ReactNode): string[] => {
  const div = document.createElement('div');
  div.innerHTML = renderToStaticMarkup(<>{node}</>);
  return Array.from(div.querySelectorAll('p, li'), p => p.textContent);
};

// Indre feil med fikseknapp, slik at det går an å se om knappen hentes fra cause.
const indreFeil = () =>
  new UserFriendlyError('Indre tittel', 'Indre info', { info: ['Indre fiksinfo'], action: 'reload' }, null);

describe('resolveErrorViewProps med UserFriendlyError laget med wrap', () => {
  it('henter info fra cause og arver fix fra UserFriendlyError som pakkes inn', () => {
    const reset = vi.fn();
    const cause = indreFeil();
    const props = resolveErrorViewProps(UserFriendlyError.wrap(cause).withTitle('Ytre tittel').build(), reset);
    expect(props.title).toBe('Ytre tittel');
    expect(avsnitt(props.errorInfo)).toEqual(['Indre info']);
    expect(avsnitt(props.fixAction.info)).toEqual(['Indre fiksinfo']);
    expect(props.fixAction.button?.callback).toBe(reset);
    expect(props.error).toBe(cause);
  });

  it('legger til avsnitt for hvert kall til withInfo og withFixInfo', () => {
    const error = UserFriendlyError.wrap(indreFeil())
      .withTitle('Ytre tittel')
      .withInfo('Første')
      .withInfo(['Andre', 'Tredje'])
      .withFixInfo('Fiks 1')
      .withFixInfo(['Fiks 2'])
      .build();
    const props = resolveErrorViewProps(error, null);
    expect(avsnitt(props.errorInfo)).toEqual(['Første', 'Andre', 'Tredje']);
    expect(avsnitt(props.fixAction.info)).toEqual(['Fiks 1', 'Fiks 2']);
  });

  it('erstatter arvet fix.info ved første withFixInfo og beholder arvet fix.action', () => {
    const reset = vi.fn();
    const error = UserFriendlyError.wrap(indreFeil()).withTitle('Ytre').withFixInfo('Ytre fiksinfo').build();
    const props = resolveErrorViewProps(error, reset);
    expect(avsnitt(props.fixAction.info)).toEqual(['Ytre fiksinfo']);
    expect(props.fixAction.button?.callback).toBe(reset);
  });

  it('viser ingen fikseknapp med action none, selv om cause har en', () => {
    const error = UserFriendlyError.wrap(indreFeil()).withTitle('Ytre').withFixAction('none').build();
    const props = resolveErrorViewProps(error, vi.fn());
    expect(avsnitt(props.fixAction.info)).toEqual(['Indre fiksinfo']);
    expect(props.fixAction.button).toBeUndefined();
  });

  it('bruker reloadIntent som fix når cause ikke er UserFriendlyError', () => {
    const reset = vi.fn();
    const error = UserFriendlyError.wrap(new Error('indre')).withTitle('Ytre').build();
    const props = resolveErrorViewProps(error, reset);
    expect(avsnitt(props.fixAction.info)).toEqual(reloadIntent.info);
    expect(props.fixAction.button?.label).toBe('Prøv igjen');
    expect(props.fixAction.button?.callback).toBe(reset);
  });

  it('beholder fix.info og gir knapp som laster siden på nytt når reset ikke finnes', () => {
    const error = UserFriendlyError.wrap(indreFeil()).withTitle('Ytre').withFix(reloadIntent).build();
    const props = resolveErrorViewProps(error, null);
    expect(avsnitt(props.fixAction.info)).toEqual(reloadIntent.info);
    expect(props.fixAction.button?.label).toBe('Prøv igjen');
    expect(props.fixAction.button?.callback).toBeTypeOf('function');
  });

  it('erstatter tidligere satt fixInfo med withFix, og henter info fra cause når fix.info er null', () => {
    const error = UserFriendlyError.wrap(indreFeil())
      .withTitle('Ytre')
      .withFixInfo('Forkastet')
      .withFix({ info: null, action: 'none' })
      .build();
    const props = resolveErrorViewProps(error, vi.fn());
    expect(avsnitt(props.fixAction.info)).toEqual(['Indre fiksinfo']);
    expect(props.fixAction.button).toBeUndefined();
  });

  it('gjør verdier som ikke er Error om til Error som brukes som cause', () => {
    const props = resolveErrorViewProps(UserFriendlyError.wrap('streng kastet').withTitle('Ytre').build(), null);
    expect(props.error).toBeInstanceOf(Error);
    expect(props.error.message).toBe('streng kastet');
    expect(avsnitt(props.fixAction.info)).toEqual(reloadIntent.info);
  });
});

describe('resolveErrorViewProps med UserFriendlyError uten cause', () => {
  it('gir ingen info og bruker reloadIntent som fix når de ikke er satt', () => {
    const error = new UserFriendlyError('Tittel', null, null, null);
    const props = resolveErrorViewProps(error, null);
    expect(props.errorInfo).toBeNull();
    expect(avsnitt(props.fixAction.info)).toEqual(reloadIntent.info);
    expect(props.fixAction.button?.label).toBe('Prøv igjen');
    expect(props.error).toBe(error);
  });
});
