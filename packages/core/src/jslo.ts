import jsep from "jsep";
import arrowPlugin from "@jsep-plugin/arrow";
import { JsConverter } from "./js-converter";
import { JsonLogicConverter } from "./json-logic-converter";
import type { JsonLogicRule } from "./types";

/**
 * Main class for converting between JavaScript expressions and JSONLogic.
 *
 * @example
 * ```typescript
 * // Simple usage
 * const jslo = new Jslo();
 * const rule = jslo.parse('a > 5 && b < 10');
 * const js = jslo.stringify(rule);
 *
 * // Customize jsep globally before creating parser
 * import jsep from 'jsep';
 * import { Jslo } from '@jslo/core';
 *
 * jsep.addBinaryOp('**', 11);
 * jsep.addIdentifierChar('$');
 *
 * const jslo = new Jslo();
 * const rule = jslo.parse('$price ** 2');
 * ```
 */
export class Jslo {
  private converter: JsConverter;
  private jsonLogicConverter: JsonLogicConverter;

  /**
   * Create a new Jslo instance.
   * Uses the global jsep instance and ensures required plugins are registered.
   *
   * @example
   * ```typescript
   * import { Jslo } from '@jslo/core';
   *
   * const jslo = new Jslo();
   * ```
   */
  constructor() {
    // Ensure arrow plugin is registered on global jsep
    if (
      !jsep.plugins ||
      !jsep.plugins.registered ||
      !jsep.plugins.registered.arrow
    ) {
      jsep.plugins.register(arrowPlugin);
    }
    this.converter = new JsConverter();
    this.jsonLogicConverter = new JsonLogicConverter();
  }

  /**
   * Parse a JavaScript expression string and convert to JSONLogic format.
   *
   * @param expression - JavaScript expression string
   * @returns JSONLogic rule
   *
   * @example
   * ```typescript
   * const jslo = new Jslo();
   *
   * jslo.parse('a > 5');
   * // => { ">": [{ "var": "a" }, 5] }
   *
   * jslo.parse('items.map(x => x * 2)');
   * // => { "map": [{ "var": "items" }, { "*": [{ "var": "" }, 2] }] }
   * ```
   */
  parse(expression: string): JsonLogicRule {
    const ast = jsep(expression);
    return this.converter.convert(ast);
  }

  /**
   * Convert a JSONLogic rule back to a JavaScript expression string.
   *
   * @param rule - JSONLogic rule to convert
   * @returns JavaScript expression string
   *
   * @example
   * ```typescript
   * const jslo = new Jslo();
   *
   * jslo.stringify({ ">": [{ "var": "a" }, 5] });
   * // => "a > 5"
   *
   * jslo.stringify({ "map": [{ "var": "items" }, { "*": [{ "var": "" }, 2] }] });
   * // => "items.map(x => x * 2)"
   *
   * // Round-trip conversion
   * const rule = jslo.parse('a > 5 && b < 10');
   * const js = jslo.stringify(rule);
   * // js => "a > 5 && b < 10"
   * ```
   */
  stringify(rule: JsonLogicRule): string {
    return this.jsonLogicConverter.convert(rule);
  }
}
