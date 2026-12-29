import type { Severity_t } from './audit.types';

const WEIGHTS: Record<string, Record<string, number>> = {
  AV: { N: 0.85, A: 0.62, L: 0.55, P: 0.2 },
  AC: { L: 0.77, H: 0.44 },
  UI: { N: 0.85, R: 0.62 },
  C: { H: 0.56, L: 0.22, N: 0 },
  I: { H: 0.56, L: 0.22, N: 0 },
  A: { H: 0.56, L: 0.22, N: 0 }
};
const PRIVILEGES: Record<string, [unchanged: number, changed: number]> = {
  N: [0.85, 0.85],
  L: [0.62, 0.68],
  H: [0.27, 0.5]
};

/**
 * La nota base de un vector CVSS 3, según su especificación:
 * https://www.first.org/cvss/v3.1/specification-document#7-1-Base-Metrics-Equations
 */
export function cvss3(vector: string): number | null {
  if (!vector.startsWith('CVSS:3')) return null;
  const metrics = Object.fromEntries(
    vector
      .split('/')
      .slice(1)
      .map((part) => part.split(':'))
  ) as Record<string, string>;
  const changed = metrics['S'] === 'C';
  const w = (name: string) => WEIGHTS[name][metrics[name]];
  const iss = 1 - (1 - w('C')) * (1 - w('I')) * (1 - w('A'));
  const impact = changed
    ? 7.52 * (iss - 0.029) - 3.25 * (iss - 0.02) ** 15
    : 6.42 * iss;
  const privileges = PRIVILEGES[metrics['PR']]?.[changed ? 1 : 0];
  const exploitability = 8.22 * w('AV') * w('AC') * privileges * w('UI');
  if (Number.isNaN(impact + exploitability)) return null;
  if (impact <= 0) return 0;
  const score = Math.min((changed ? 1.08 : 1) * (impact + exploitability), 10);
  // Redondea hacia arriba sin que cuenten los errores de los decimales.
  return Math.ceil(Math.round(score * 1e5) / 1e4) / 10;
}

export function fromScore(score: number): Severity_t {
  if (score >= 9) return 'critical';
  if (score >= 7) return 'high';
  return score >= 4 ? 'medium' : 'low';
}

const LABELS: Record<string, Severity_t> = {
  CRITICAL: 'critical',
  HIGH: 'high',
  MODERATE: 'medium',
  MEDIUM: 'medium',
  LOW: 'low'
};

export const fromLabel = (label: unknown): Severity_t | null =>
  LABELS[String(label).toUpperCase()] ?? null;
