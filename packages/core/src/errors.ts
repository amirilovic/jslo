/**
 * Base error for conversion failures
 */
export class ConversionError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'ConversionError';
  }
}

/**
 * Thrown when encountering an unsupported expression type
 */
export class UnsupportedExpressionError extends ConversionError {
  constructor(type: string) {
    super(`Unsupported expression type: ${type}`);
    this.name = 'UnsupportedExpressionError';
  }
}

/**
 * Thrown when encountering an unsupported operator
 */
export class UnsupportedOperatorError extends ConversionError {
  constructor(operator: string, context: string) {
    super(`Unsupported ${context} operator: ${operator}`);
    this.name = 'UnsupportedOperatorError';
  }
}

/**
 * Thrown when encountering an unsupported function call
 */
export class UnsupportedFunctionError extends ConversionError {
  constructor(functionName: string) {
    super(`Unsupported function: ${functionName}`);
    this.name = 'UnsupportedFunctionError';
  }
}

/**
 * Thrown when encountering invalid JSONLogic during conversion to JavaScript
 */
export class InvalidJsonLogicError extends ConversionError {
  constructor(message: string) {
    super(`Invalid JSONLogic: ${message}`);
    this.name = 'InvalidJsonLogicError';
  }
}
