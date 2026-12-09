/**
 * Gjer om absolutt http(s) url til relativ (pathname + search + hash). Andre verdiar blir returnert uendra.
 *
 * Backend lagar absolutte url-ar (t.d. polling location) basert på Host-header. Bak proxy kan dei peike til ein vert
 * nettlesaren ikkje skal snakke direkte med, så vi følgjer dei relativt til eigen origin.
 */
export const tilRelativUrl = <T extends string | null | undefined>(url: T): T | string => {
  if (typeof url !== 'string' || !/^https?:\/\//i.test(url)) {
    return url;
  }
  const parsed = URL.parse(url);
  if (parsed == null) {
    return url;
  }
  return `${parsed.pathname}${parsed.search}${parsed.hash}`;
};
