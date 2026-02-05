import jsep from 'jsep';
import arrowPlugin from '@jsep-plugin/arrow';
import { JsloConverter } from './converter';
import type { JsonLogicRule } from './types';

/**
 * Parser for converting JavaScript expressions to JSONLogic format.
 *
 * @example
 * ```typescript
 * // Simple usage
 * const parser = new JsloParser();
 * const rule = parser.parse('a > 5 && b < 10');
 *
 * // Customize jsep globally before creating parser
 * import jsep from 'jsep';
 * import { JsloParser } from '@jslo/core';
 *
 * jsep.addBinaryOp('**', 11);
 * jsep.addIdentifierChar('$');
 *
 * const parser = new JsloParser();
 * const rule = parser.parse('$price ** 2');
 * ```
 */
export class JsloParser {
  private converter: JsloConverter;

  /**
   * Create a new JsloParser instance.
   * Uses the global jsep instance and ensures required plugins are registered.
   *
   * @example
   * ```typescript
   * import { JsloParser } from '@jslo/core';
   *
   * const parser = new JsloParser();
   * ```
   */
  constructor() {
    // Ensure arrow plugin is registered on global jsep
    if (!jsep.plugins || !jsep.plugins.registered || !jsep.plugins.registered.arrow) {
      jsep.plugins.register(arrowPlugin);
    }
    this.converter = new JsloConverter();
  }

  /**
   * Parse a JavaScript expression string and convert to JSONLogic format.
   *
   * @param expression - JavaScript expression string
   * @returns JSONLogic rule
   *
   * @example
   * ```typescript
   * const parser = new JsloParser();
   *
   * parser.parse('a > 5');
   * // => { ">": [{ "var": "a" }, 5] }
   *
   * parser.parse('items.map(x => x * 2)');
   * // => { "map": [{ "var": "items" }, { "*": [{ "var": "" }, 2] }] }
   * ```
   */
  parse(expression: string): JsonLogicRule {
    const ast = jsep(expression);
    return this.converter.convert(ast);
  }
}
