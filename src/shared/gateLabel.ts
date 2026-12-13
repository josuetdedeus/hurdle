import type { GateStatus } from './types';

export type GateLabelText = 'Clears hurdle' | 'At risk' | 'Blocked';

/**
 * Single shared formatter for committee gate statuses across backend,
 * workflow validator, Rovo/MCP tools, and Custom UI.
 */
export function formatGateLabel(status: GateStatus): GateLabelText {
  if (status === 'CLEARED') return 'Clears hurdle';
  if (status === 'DRIFT') return 'At risk';
  return 'Blocked';
}

const TRAILING_DANGLING_WORDS = new Set([
  'and',
  'or',
  'of',
  'in',
  'on',
  'to',
  'for',
  'the',
  'a',
  'an',
  'with',
  'by',
  'at',
  'from',
  'phase',
  'vs',
]);

/**
 * Converts a Jira diligence ticket summary into a grammatical, complete plain-English
 * noun phrase (never truncating mid-clause like "Assess UK CMA and").
 */
export function formatTicketBlockerSubject(summary: string): string {
  let text = summary
    .replace(
      /^(Verify|Audit|Confirm|Review|Check|Assess|Evaluate|Track|Clear|Validate|Monitor|Investigate|Resolve)\s+/i,
      '',
    )
    .replace(/\s*\([^)]*\)\s*/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  // If the summary has a clear clause separator (" on ", " across ", " at ", " for "), take the lead subject if it is already informative (>= 3 words)
  const clauseMatch = text.match(/^(.+?)\s+(?:on|across|for|at|with|involving)\s+/i);
  if (clauseMatch && clauseMatch[1].trim().split(/\s+/).length >= 3) {
    text = clauseMatch[1].trim();
  }

  const words = text.split(/\s+/);
  const clipped = words.slice(0, 7);
  while (
    clipped.length > 2 &&
    TRAILING_DANGLING_WORDS.has(
      clipped[clipped.length - 1].toLowerCase().replace(/[^a-z]/g, ''),
    )
  ) {
    clipped.pop();
  }

  const result = clipped.join(' ').replace(/[,:;.\-]+$/, '').trim();
  if (!result) return 'Critical diligence check';
  // Capitalize first letter cleanly without disturbing acronyms (UK, US, EU, FDA, CFIUS)
  return /^[a-z]/.test(result)
    ? result[0].toUpperCase() + result.slice(1)
    : result;
}
