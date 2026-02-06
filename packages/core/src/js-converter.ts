import type { Expression } from "jsep";
import type { JsonLogicRule } from "./types";
import {
  UnsupportedExpressionError,
  UnsupportedOperatorError,
  UnsupportedFunctionError,
} from "./errors";
import {
  BINARY_OPERATORS,
  UNARY_OPERATORS,
  DEFAULT_FUNCTION_MAPPINGS,
  ARRAY_METHODS,
} from "./operators";

/**
 * Context for tracking callback parameters
 */
interface ConversionContext {
  parameterMap: Map<string, string>;
}

/**
 * Converter class for transforming jsep AST to JSONLogic format
 */
export class JsConverter {
  /**
   * Convert a jsep AST node to JSONLogic format
   */
  public convert(ast: Expression): JsonLogicRule {
    const context: ConversionContext = {
      parameterMap: new Map(),
    };
    return this.convertNode(ast, context);
  }

  private convertNode(node: Expression, ctx: ConversionContext): JsonLogicRule {
    switch (node.type) {
      case "Literal":
        return this.convertLiteral(node);

      case "Identifier":
        return this.convertIdentifier(node, ctx);

      case "BinaryExpression":
        return this.convertBinaryExpression(node, ctx);

      case "UnaryExpression":
        return this.convertUnaryExpression(node, ctx);

      case "MemberExpression":
        return this.convertMemberExpression(node, ctx);

      case "ConditionalExpression":
        return this.convertConditionalExpression(node, ctx);

      case "ArrayExpression":
        return this.convertArrayExpression(node, ctx);

      case "CallExpression":
        return this.convertCallExpression(node, ctx);

      case "ArrowFunctionExpression":
        return this.convertArrowFunctionExpression(node, ctx);

      default:
        throw new UnsupportedExpressionError(node.type);
    }
  }

  private convertLiteral(node: any): JsonLogicRule {
    return node.value;
  }

  private convertIdentifier(node: any, ctx: ConversionContext): JsonLogicRule {
    // Check if this identifier is a callback parameter
    const mappedPath = ctx.parameterMap.get(node.name);
    if (mappedPath !== undefined) {
      return { var: mappedPath };
    }
    return { var: node.name };
  }

  private convertBinaryExpression(
    node: any,
    ctx: ConversionContext,
  ): JsonLogicRule {
    const operator = BINARY_OPERATORS[node.operator];
    if (!operator) {
      throw new UnsupportedOperatorError(node.operator, "binary");
    }

    const left = this.convertNode(node.left, ctx);
    const right = this.convertNode(node.right, ctx);

    return { [operator]: [left, right] };
  }

  private convertUnaryExpression(
    node: any,
    ctx: ConversionContext,
  ): JsonLogicRule {
    const operator = UNARY_OPERATORS[node.operator];
    if (!operator) {
      throw new UnsupportedOperatorError(node.operator, "unary");
    }

    const argument = this.convertNode(node.argument, ctx);
    return { [operator]: [argument] };
  }

  private convertMemberExpression(
    node: any,
    ctx: ConversionContext,
  ): JsonLogicRule {
    const path = this.flattenMemberPath(node, ctx);
    return { var: path };
  }

  private flattenMemberPath(node: any, ctx: ConversionContext): string {
    if (node.type === "Identifier") {
      // Check if this identifier is a callback parameter
      const mappedPath = ctx.parameterMap.get(node.name);
      if (mappedPath !== undefined) {
        return mappedPath;
      }
      return node.name;
    }

    if (node.type === "MemberExpression") {
      const objectPath = this.flattenMemberPath(node.object, ctx);

      if (node.computed) {
        // Array access: obj[0] or obj[key]
        if (node.property.type === "Literal") {
          // If objectPath is empty (current element), just use property name
          return objectPath === ""
            ? String(node.property.value)
            : `${objectPath}.${node.property.value}`;
        } else if (node.property.type === "Identifier") {
          // Dynamic access: obj[key] - treat as separate variable path
          const propertyPath = this.flattenMemberPath(node.property, ctx);
          return objectPath === ""
            ? propertyPath
            : `${objectPath}.${propertyPath}`;
        }
      } else {
        // Property access: obj.prop
        const propertyName = node.property.name || node.property.value;
        // If objectPath is empty (current element), just use property name
        if (objectPath === "") {
          return propertyName;
        }
        return objectPath ? `${objectPath}.${propertyName}` : propertyName;
      }
    }

    if (node.type === "Literal") {
      return String(node.value);
    }

    throw new UnsupportedExpressionError(
      `Cannot flatten member path from ${node.type}`,
    );
  }

  private convertConditionalExpression(
    node: any,
    ctx: ConversionContext,
  ): JsonLogicRule {
    const test = this.convertNode(node.test, ctx);
    const consequent = this.convertNode(node.consequent, ctx);
    const alternate = this.convertNode(node.alternate, ctx);

    return { if: [test, consequent, alternate] };
  }

  private convertArrayExpression(
    node: any,
    ctx: ConversionContext,
  ): JsonLogicRule {
    return node.elements.map((element: Expression) =>
      this.convertNode(element, ctx),
    );
  }

  private convertArrowFunctionExpression(
    node: any,
    ctx: ConversionContext,
  ): JsonLogicRule {
    // Arrow functions are not directly converted - they're handled within array method calls
    // If we encounter one standalone, just convert the body with parameter mapping
    throw new UnsupportedExpressionError(
      "Arrow functions must be used within array method calls",
    );
  }

  private convertCallExpression(
    node: any,
    ctx: ConversionContext,
  ): JsonLogicRule {
    // Check if this is a method call (e.g., array.map())
    if (node.callee.type === "MemberExpression") {
      const methodName = node.callee.property.name;

      // Check if it's an array method
      if (ARRAY_METHODS[methodName]) {
        return this.convertArrayMethodCall(node, ctx);
      }

      // Otherwise, treat as regular function call
      const functionName = this.flattenMemberPath(node.callee, ctx);
      const operator = DEFAULT_FUNCTION_MAPPINGS[functionName];
      if (!operator) {
        throw new UnsupportedFunctionError(functionName);
      }

      const args = node.arguments.map((arg: Expression) =>
        this.convertNode(arg, ctx),
      );
      return { [operator]: args };
    }

    // Regular function call
    if (node.callee.type === "Identifier") {
      const functionName = node.callee.name;
      const operator = DEFAULT_FUNCTION_MAPPINGS[functionName];
      if (!operator) {
        throw new UnsupportedFunctionError(functionName);
      }

      const args = node.arguments.map((arg: Expression) =>
        this.convertNode(arg, ctx),
      );
      return { [operator]: args };
    }

    throw new UnsupportedExpressionError(`Cannot call ${node.callee.type}`);
  }

  private convertArrayMethodCall(
    node: any,
    ctx: ConversionContext,
  ): JsonLogicRule {
    const methodName = node.callee.property.name;
    const operator = ARRAY_METHODS[methodName];

    // Convert the array being operated on
    const arrayExpr = this.convertNode(node.callee.object, ctx);

    // Get the callback (first argument)
    const callback = node.arguments[0];
    if (!callback) {
      throw new UnsupportedExpressionError(
        `${methodName} requires a callback function`,
      );
    }

    // Handle arrow function callback
    if (callback.type === "ArrowFunctionExpression") {
      // Create new context for callback parameter
      const callbackCtx: ConversionContext = {
        parameterMap: new Map(ctx.parameterMap),
      };

      // Map parameters - different for reduce vs other methods
      if (
        methodName === "reduce" &&
        callback.params &&
        callback.params.length > 0
      ) {
        // For reduce: first param is accumulator (current context ""),
        // second param is current element ("current")
        if (callback.params[0]) {
          callbackCtx.parameterMap.set(callback.params[0].name, "");
        }
        if (callback.params[1]) {
          callbackCtx.parameterMap.set(callback.params[1].name, "current");
        }
      } else if (callback.params && callback.params.length > 0) {
        // For map, filter, some, every: parameter is the current element
        const paramName = callback.params[0].name;
        callbackCtx.parameterMap.set(paramName, "");
      }

      // Convert the callback body
      const callbackBody = this.convertNode(callback.body, callbackCtx);

      // Handle reduce which has an initial value
      if (methodName === "reduce" && node.arguments.length > 1) {
        const initialValue = this.convertNode(node.arguments[1], ctx);
        return { [operator]: [arrayExpr, callbackBody, initialValue] };
      }

      return { [operator]: [arrayExpr, callbackBody] };
    }

    throw new UnsupportedExpressionError(
      `${methodName} requires an arrow function callback`,
    );
  }
}
