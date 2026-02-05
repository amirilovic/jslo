import type { Expression } from 'jsep';

/**
 * JSONLogic rule type - recursive structure
 */
export type JsonLogicRule =
  | string
  | number
  | boolean
  | null
  | JsonLogicRule[]
  | { [operator: string]: JsonLogicRule | JsonLogicRule[] };

/**
 * Re-export jsep types for convenience
 */
export type { Expression };
