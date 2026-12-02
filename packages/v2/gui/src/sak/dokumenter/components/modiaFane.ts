// Det ModiaLenke bruker av fanen som window.open returnerer
export interface ModiaFane {
  opener: unknown;
  location: { replace: (url: string) => void };
  close: () => void;
}

export type ÅpneModiaFane = () => ModiaFane | null;

export const åpneNyFane: ÅpneModiaFane = () => window.open('', '_blank');
