import type { ReactNode } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { resetIntent, UserFriendlyError } from '../UserFriendlyError.js';
import { resolveErrorViewProps } from './resolveErrorViewProps.js';
import { reloadAction } from './ErrorFixAction.js';

// Returnerer tekstinnholdet i hvert avsnitt eller listepunkt.
const avsnitt = (node: ReactNode): string[] => {
  const div = document.createElement('div');
  div.innerHTML = renderToStaticMarkup(<>{node}</>);
  return Array.from(div.querySelectorAll('p, li'), p => p.textContent);
};

// Indre feil med fikseknapp, slik at det går an å se om knappen hentes fra cause.
const indreFeil = () => new UserFriendlyError('Indre tittel', 'Indre info', 'Indre fiksinfo', resetIntent.button, null);

describe('resolveErrorViewProps med UserFriendlyError laget med wrap', () => {
  it('henter info, fixInfo og fixButton fra cause når de ikke er satt', () => {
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

  it('henter fixButton fra cause når bare fixInfo er satt', () => {
    const reset = vi.fn();
    const error = UserFriendlyError.wrap(indreFeil()).withTitle('Ytre').withFixInfo('Ytre fiksinfo').build();
    const props = resolveErrorViewProps(error, reset);
    expect(avsnitt(props.fixAction.info)).toEqual(['Ytre fiksinfo']);
    expect(props.fixAction.button?.callback).toBe(reset);
  });

  it('viser ingen fikseknapp med withoutFixButton, selv om cause har en', () => {
    const error = UserFriendlyError.wrap(indreFeil()).withTitle('Ytre').withoutFixButton().build();
    const props = resolveErrorViewProps(error, vi.fn());
    expect(avsnitt(props.fixAction.info)).toEqual(['Indre fiksinfo']);
    expect(props.fixAction.button).toBeUndefined();
  });

  it('bruker satt fixButton og henter fixInfo fra cause', () => {
    const reset = vi.fn();
    const error = UserFriendlyError.wrap(new Error('indre'))
      .withTitle('Ytre')
      .withFixButton(resetIntent.button)
      .build();
    const props = resolveErrorViewProps(error, reset);
    expect(avsnitt(props.fixAction.info)).toEqual(avsnitt(reloadAction.info));
    expect(props.fixAction.button?.label).toBe(resetIntent.button.label);
    expect(props.fixAction.button?.callback).toBe(reset);
  });

  it('bruker reloadAction når fikseknappen ikke kan utføres der feilen vises', () => {
    const error = UserFriendlyError.wrap(indreFeil())
      .withTitle('Ytre')
      .withFixInfo(resetIntent.info)
      .withFixButton(resetIntent.button)
      .build();
    expect(resolveErrorViewProps(error, null).fixAction).toBe(reloadAction);
  });

  it('gjør verdier som ikke er Error om til Error som brukes som cause', () => {
    const props = resolveErrorViewProps(UserFriendlyError.wrap('streng kastet').withTitle('Ytre').build(), null);
    expect(props.error).toBeInstanceOf(Error);
    expect(props.error.message).toBe('streng kastet');
    expect(props.fixAction).toEqual(reloadAction);
  });
});

describe('resolveErrorViewProps med UserFriendlyError uten cause', () => {
  it('gir ingen info og ingen fikseknapp når de ikke er satt', () => {
    const error = new UserFriendlyError('Tittel', null, null, null, null);
    const props = resolveErrorViewProps(error, null);
    expect(props.errorInfo).toBeNull();
    expect(props.fixAction).toEqual({ info: null });
    expect(props.error).toBe(error);
  });
});
