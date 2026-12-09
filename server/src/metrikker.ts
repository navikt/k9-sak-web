import { Counter, collectDefaultMetrics, register } from '@prometheus-io/client';

// @navikt/oasis registrerer sine OBO-metrikker i det samme globale registeret.
collectDefaultMetrics();

export const oboTeller = new Counter({
  name: 'k9_sak_web_obo_total',
  help: 'Forsøk på å hente OBO-token, per backend og resultat',
  labelNames: ['backend', 'resultat'] as const,
});

export const proxySvarTeller = new Counter({
  name: 'k9_sak_web_proxy_svar_total',
  help: 'Svar fra proxyen, per backend og statuskode',
  labelNames: ['backend', 'status'] as const,
});

export { register };
