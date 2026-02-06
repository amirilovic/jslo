import type { JsonLogicRule } from './types';
import { InvalidJsonLogicError } from './errors';

/**
 * Operator precedence levels (higher = tighter binding)
 */
const PRECEDENCE: Record<string, number> = {
  '||': 1,
  'or': 1,
  '&&': 2,
  'and': 2,
  '==': 3,
  '!=': 3,
  '===': 3,
  '!==': 3,
  '<': 4,
  '<=': 4,
  '>': 4,
  '>=': 4,
  '+': 5,
  '-': 5,
  '*': 6,
  '/': 6,
  '%': 6,
  'unary': 7
};

/**
 * Operator mappings from JSONLogic to JavaScript
 */
const OPERATOR_TO_JS: Record<string, string> = {
  'and': '&&',
  'or': '||',
  '!': '!',
  '>': '>',
  '<': '<',
  '>=': '>=',
  '<=': '<=',
  '==': '==',
  '===': '===',
  '!=': '!=',
  '!==': '!==',
  '+': '+',
  '-': '-',
  '*': '*',
  '/': '/',
  '%': '%'
};

/**
 * Array method mappings from JSONLogic to JavaScript
 */
const ARRAY_METHOD_TO_JS: Record<string, string> = {
  'map': 'map',
  'filter': 'filter',
  'reduce': 'reduce',
  'some': 'some',
  'all': 'every'
};

/**
 * Function mappings from JSONLogic to JavaScript
 */
const FUNCTION_TO_JS: Record<string, string> = {
  'max': 'Math.max',
  'min': 'Math.min'
};

/**
 * Context for tracking callback parameters during conversion
 */
interface ConversionContext {
  /**
   * Current callback parameter name (e.g., 'x', 'y', 'z')
   */
  paramName?: string;

  /**
   * For reduce: the second parameter name (current element)
   */
  currentParamName?: string;

  /**
   * Nesting level for generating unique parameter names
   */
  nestingLevel: number;
}

/**
 * Result of a conversion with precedence information
 */
interface ConversionResult {
  code: string;
  precedence: number;
}

/**
 * Converter class for transforming JSONLogic rules to JavaScript expressions
 */
export class JsonLogicConverter {
  /**
   * Convert a JSONLogic rule to a JavaScript expression
   */
  public convert(rule: JsonLogicRule): string {
    const context: ConversionContext = {
      nestingLevel: 0
    };

    const result = this.convertRule(rule, context);
    return result.code;
  }

  /**
   * Main conversion dispatcher
   */
  private convertRule(rule: JsonLogicRule, ctx: ConversionContext): ConversionResult {
    // Handle primitives
    if (rule === null) {
      return { code: 'null', precedence: Infinity };
    }

    if (typeof rule === 'string') {
      return { code: JSON.stringify(rule), precedence: Infinity };
    }

    if (typeof rule === 'number') {
      // Handle negative numbers
      if (rule < 0) {
        return { code: `${rule}`, precedence: PRECEDENCE.unary };
      }
      return { code: String(rule), precedence: Infinity };
    }

    if (typeof rule === 'boolean') {
      return { code: String(rule), precedence: Infinity };
    }

    // Handle arrays
    if (Array.isArray(rule)) {
      const elements = rule.map(item => this.convertRule(item, ctx).code);
      return { code: `[${elements.join(', ')}]`, precedence: Infinity };
    }

    // Handle objects (operators)
    if (typeof rule === 'object') {
      const keys = Object.keys(rule);
      if (keys.length !== 1) {
        throw new InvalidJsonLogicError('Rule object must have exactly one key');
      }

      const operator = keys[0];
      const operands = rule[operator];

      return this.convertOperation(operator, operands, ctx);
    }

    throw new InvalidJsonLogicError(`Unexpected rule type: ${typeof rule}`);
  }

  /**
   * Convert an operation based on its operator
   */
  private convertOperation(operator: string, operands: any, ctx: ConversionContext): ConversionResult {
    // Handle var operator
    if (operator === 'var') {
      return this.convertVar(operands, ctx);
    }

    // Handle if operator (ternary)
    if (operator === 'if') {
      return this.convertIf(operands, ctx);
    }

    // Handle array methods
    if (ARRAY_METHOD_TO_JS[operator]) {
      return this.convertArrayMethod(operator, operands, ctx);
    }

    // Handle function calls
    if (FUNCTION_TO_JS[operator]) {
      return this.convertFunctionCall(operator, operands, ctx);
    }

    // Handle operators
    if (OPERATOR_TO_JS[operator]) {
      const jsOp = OPERATOR_TO_JS[operator];

      // Determine if unary or binary
      if (!Array.isArray(operands)) {
        throw new InvalidJsonLogicError(`Operands for ${operator} must be an array`);
      }

      if (operands.length === 1) {
        return this.convertUnaryOperation(jsOp, operands[0], ctx);
      } else if (operands.length === 2) {
        return this.convertBinaryOperation(jsOp, operands[0], operands[1], ctx);
      } else if (operands.length > 2 && (operator === 'and' || operator === 'or')) {
        // Handle multi-operand logical operators
        return this.convertMultiOperandLogical(jsOp, operands, ctx);
      } else {
        throw new InvalidJsonLogicError(`Operator ${operator} expects 1 or 2 operands, got ${operands.length}`);
      }
    }

    throw new InvalidJsonLogicError(`Unknown operator: ${operator}`);
  }

  /**
   * Convert a var operation to JavaScript variable access
   */
  private convertVar(path: any, ctx: ConversionContext): ConversionResult {
    if (typeof path !== 'string') {
      throw new InvalidJsonLogicError('var path must be a string');
    }

    // Empty string means current element in callback
    if (path === '') {
      if (!ctx.paramName) {
        throw new InvalidJsonLogicError('Empty var path used outside of callback context');
      }
      return { code: ctx.paramName, precedence: Infinity };
    }

    // Special case for reduce: 'current' or 'current.property' refers to the current element
    if (path === 'current' || path.startsWith('current.')) {
      if (!ctx.currentParamName) {
        throw new InvalidJsonLogicError('var "current" used outside of reduce context');
      }

      if (path === 'current') {
        return { code: ctx.currentParamName, precedence: Infinity };
      }

      // Handle 'current.property' -> 'y.property'
      const propertyPath = path.substring('current.'.length);
      const parts = propertyPath.split('.');
      let result = ctx.currentParamName;

      for (const part of parts) {
        // Check if this part is a number (array index)
        if (/^\d+$/.test(part)) {
          result += `[${part}]`;
        } else {
          result += `.${part}`;
        }
      }

      return { code: result, precedence: Infinity };
    }

    // Split path and handle array indices
    const parts = path.split('.');
    let result = '';

    for (let i = 0; i < parts.length; i++) {
      const part = parts[i];

      // Check if this part is a number (array index)
      if (/^\d+$/.test(part)) {
        result += `[${part}]`;
      } else {
        if (i === 0) {
          // First part: check if it's a callback parameter property
          if (ctx.paramName) {
            result = `${ctx.paramName}.${part}`;
          } else {
            result = part;
          }
        } else {
          result += `.${part}`;
        }
      }
    }

    return { code: result, precedence: Infinity };
  }

  /**
   * Convert an if operation to a ternary expression
   */
  private convertIf(operands: any, ctx: ConversionContext): ConversionResult {
    if (!Array.isArray(operands) || operands.length !== 3) {
      throw new InvalidJsonLogicError('if operator requires exactly 3 operands [condition, then, else]');
    }

    const condition = this.convertRule(operands[0], ctx);
    const thenBranch = this.convertRule(operands[1], ctx);
    const elseBranch = this.convertRule(operands[2], ctx);

    // Ternary has low precedence, so wrap condition if needed
    const condCode = this.maybeWrap(condition, PRECEDENCE['or'] + 0.5);

    const code = `${condCode} ? ${thenBranch.code} : ${elseBranch.code}`;
    return { code, precedence: 0 }; // Ternary has very low precedence
  }

  /**
   * Convert a unary operation
   */
  private convertUnaryOperation(operator: string, operand: JsonLogicRule, ctx: ConversionContext): ConversionResult {
    const operandResult = this.convertRule(operand, ctx);

    // Wrap operand if it has lower precedence than unary
    const operandCode = this.maybeWrap(operandResult, PRECEDENCE.unary);

    return {
      code: `${operator}${operandCode}`,
      precedence: PRECEDENCE.unary
    };
  }

  /**
   * Convert a binary operation
   */
  private convertBinaryOperation(
    operator: string,
    left: JsonLogicRule,
    right: JsonLogicRule,
    ctx: ConversionContext
  ): ConversionResult {
    const leftResult = this.convertRule(left, ctx);
    const rightResult = this.convertRule(right, ctx);

    const opPrecedence = PRECEDENCE[operator] || 0;

    // Left side: wrap if lower precedence
    const leftCode = this.maybeWrap(leftResult, opPrecedence);

    // Right side: wrap if lower or equal precedence (for left-associativity)
    // Exception: for right-associative operators, use strictly lower
    const rightCode = this.maybeWrap(rightResult, opPrecedence + 0.1);

    return {
      code: `${leftCode} ${operator} ${rightCode}`,
      precedence: opPrecedence
    };
  }

  /**
   * Convert multi-operand logical operation (and/or with 3+ operands)
   */
  private convertMultiOperandLogical(
    operator: string,
    operands: JsonLogicRule[],
    ctx: ConversionContext
  ): ConversionResult {
    const opPrecedence = PRECEDENCE[operator] || 0;
    const results = operands.map(operand => this.convertRule(operand, ctx));
    const codes = results.map(result => this.maybeWrap(result, opPrecedence + 0.1));

    return {
      code: codes.join(` ${operator} `),
      precedence: opPrecedence
    };
  }

  /**
   * Convert an array method call
   */
  private convertArrayMethod(method: string, operands: any, ctx: ConversionContext): ConversionResult {
    if (!Array.isArray(operands) || operands.length < 2) {
      throw new InvalidJsonLogicError(`${method} requires at least 2 operands [array, callback, ...]`);
    }

    const jsMethod = ARRAY_METHOD_TO_JS[method];

    // When converting the array expression, use parent's nesting level
    // (no new callback context yet)
    const arrayResult = this.convertRule(operands[0], ctx);
    const callbackRule = operands[1];

    // Generate parameter name for callback based on current nesting level
    const paramName = this.generateParamName(ctx.nestingLevel);

    // Handle reduce specially (has initial value and two params)
    if (method === 'reduce') {
      if (operands.length < 3) {
        throw new InvalidJsonLogicError('reduce requires 3 operands [array, callback, initial]');
      }

      const currentParamName = this.generateParamName(ctx.nestingLevel + 1);
      const callbackCtx: ConversionContext = {
        paramName,
        currentParamName,
        nestingLevel: ctx.nestingLevel + 2
      };

      // Convert callback body
      const callbackBody = this.convertRule(callbackRule, callbackCtx);
      const initialValue = this.convertRule(operands[2], ctx);

      return {
        code: `${arrayResult.code}.${jsMethod}((${paramName}, ${currentParamName}) => ${callbackBody.code}, ${initialValue.code})`,
        precedence: Infinity
      };
    }

    // Regular array methods (map, filter, some, every)
    const callbackCtx: ConversionContext = {
      paramName,
      nestingLevel: ctx.nestingLevel + 1
    };

    // Convert callback body
    const callbackBody = this.convertRule(callbackRule, callbackCtx);

    return {
      code: `${arrayResult.code}.${jsMethod}(${paramName} => ${callbackBody.code})`,
      precedence: Infinity
    };
  }

  /**
   * Convert a function call
   */
  private convertFunctionCall(func: string, operands: any, ctx: ConversionContext): ConversionResult {
    if (!Array.isArray(operands)) {
      throw new InvalidJsonLogicError(`Function ${func} operands must be an array`);
    }

    const jsFunc = FUNCTION_TO_JS[func];
    const args = operands.map(arg => this.convertRule(arg, ctx).code);

    return {
      code: `${jsFunc}(${args.join(', ')})`,
      precedence: Infinity
    };
  }

  /**
   * Wrap code in parentheses if its precedence is below the threshold
   */
  private maybeWrap(result: ConversionResult, minPrecedence: number): string {
    if (result.precedence < minPrecedence) {
      return `(${result.code})`;
    }
    return result.code;
  }

  /**
   * Generate parameter names for callbacks (x, y, z, ...)
   */
  private generateParamName(level: number): string {
    const names = ['x', 'y', 'z', 'w', 'v', 'u'];
    if (level < names.length) {
      return names[level];
    }
    return `x${level}`;
  }
}
