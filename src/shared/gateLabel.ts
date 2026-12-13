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
