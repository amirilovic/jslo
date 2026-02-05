/**
 * Binary operator mappings from JavaScript to JSONLogic
 */
export const BINARY_OPERATORS: Record<string, string> = {
  // Comparison
  '>': '>',
  '<': '<',
  '>=': '>=',
  '<=': '<=',
  '==': '==',
  '===': '===',
  '!=': '!=',
  '!==': '!==',

  // Logical
  '&&': 'and',
  '||': 'or',

  // Arithmetic
  '+': '+',
  '-': '-',
  '*': '*',
  '/': '/',
  '%': '%'
};

/**
 * Unary operator mappings from JavaScript to JSONLogic
 */
export const UNARY_OPERATORS: Record<string, string> = {
  '!': '!',
  '-': '-',
  '+': '+'
};

/**
 * Default function name to JSONLogic operator mappings
 */
export const DEFAULT_FUNCTION_MAPPINGS: Record<string, string> = {
  'max': 'max',
  'min': 'min',
  'Math.max': 'max',
  'Math.min': 'min'
};

/**
 * Array method to JSONLogic operator mappings
 */
export const ARRAY_METHODS: Record<string, string> = {
  'map': 'map',
  'filter': 'filter',
  'reduce': 'reduce',
  'some': 'some',
  'every': 'all',
  'all': 'all'
};
