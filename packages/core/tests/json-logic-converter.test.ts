import { describe, it, expect } from "vitest";
import { JsonLogicConverter } from "../src/json-logic-converter";
import { InvalidJsonLogicError } from "../src/errors";
import { Jslo } from "../src/jslo";
import type { JsonLogicRule } from "../src/types";

describe("JsonLogicConverter", () => {
  const converter = new JsonLogicConverter();

  describe("Primitives", () => {
    it("should convert numbers", () => {
      expect(converter.convert(42)).toBe("42");
      expect(converter.convert(0)).toBe("0");
      expect(converter.convert(-5)).toBe("-5");
      expect(converter.convert(3.14)).toBe("3.14");
    });

    it("should convert strings", () => {
      expect(converter.convert("hello")).toBe('"hello"');
      expect(converter.convert("")).toBe('""');
      expect(converter.convert('with "quotes"')).toBe('"with \\"quotes\\""');
    });

    it("should convert booleans", () => {
      expect(converter.convert(true)).toBe("true");
      expect(converter.convert(false)).toBe("false");
    });

    it("should convert null", () => {
      expect(converter.convert(null)).toBe("null");
    });

    it("should convert arrays", () => {
      expect(converter.convert([1, 2, 3])).toBe("[1, 2, 3]");
      expect(converter.convert([])).toBe("[]");
      expect(converter.convert(["a", "b"])).toBe('["a", "b"]');
      expect(converter.convert([1, "two", true, null])).toBe(
        '[1, "two", true, null]',
      );
    });
  });

  describe("Variables", () => {
    it("should convert simple variables", () => {
      expect(converter.convert({ var: "x" })).toBe("x");
      expect(converter.convert({ var: "userName" })).toBe("userName");
    });

    it("should convert nested property paths", () => {
      expect(converter.convert({ var: "user.name" })).toBe("user.name");
      expect(converter.convert({ var: "data.user.email" })).toBe(
        "data.user.email",
      );
    });

    it("should convert array index access", () => {
      expect(converter.convert({ var: "items.0" })).toBe("items[0]");
      expect(converter.convert({ var: "users.0.name" })).toBe("users[0].name");
      expect(converter.convert({ var: "data.items.5.value" })).toBe(
        "data.items[5].value",
      );
    });

    it("should throw error for empty var outside callback", () => {
      expect(() => converter.convert({ var: "" })).toThrow(
        InvalidJsonLogicError,
      );
      expect(() => converter.convert({ var: "" })).toThrow(
        "Empty var path used outside of callback context",
      );
    });
  });

  describe("Binary Operations", () => {
    describe("Comparison operators", () => {
      it("should convert greater than", () => {
        expect(converter.convert({ ">": [{ var: "a" }, 5] })).toBe("a > 5");
      });

      it("should convert less than", () => {
        expect(converter.convert({ "<": [{ var: "b" }, 10] })).toBe("b < 10");
      });

      it("should convert greater than or equal", () => {
        expect(converter.convert({ ">=": [{ var: "x" }, 0] })).toBe("x >= 0");
      });

      it("should convert less than or equal", () => {
        expect(converter.convert({ "<=": [{ var: "y" }, 100] })).toBe(
          "y <= 100",
        );
      });

      it("should convert equality", () => {
        expect(converter.convert({ "==": [{ var: "status" }, "active"] })).toBe(
          'status == "active"',
        );
        expect(converter.convert({ "===": [{ var: "count" }, 0] })).toBe(
          "count === 0",
        );
      });

      it("should convert inequality", () => {
        expect(converter.convert({ "!=": [{ var: "type" }, "admin"] })).toBe(
          'type != "admin"',
        );
        expect(converter.convert({ "!==": [{ var: "value" }, null] })).toBe(
          "value !== null",
        );
      });
    });

    describe("Logical operators", () => {
      it("should convert and", () => {
        expect(
          converter.convert({
            and: [{ ">": [{ var: "a" }, 5] }, { "<": [{ var: "b" }, 10] }],
          }),
        ).toBe("a > 5 && b < 10");
      });

      it("should convert or", () => {
        expect(
          converter.convert({
            or: [
              { "==": [{ var: "status" }, "active"] },
              { "==": [{ var: "status" }, "pending"] },
            ],
          }),
        ).toBe('status == "active" || status == "pending"');
      });
    });

    describe("Arithmetic operators", () => {
      it("should convert addition", () => {
        expect(converter.convert({ "+": [{ var: "a" }, { var: "b" }] })).toBe(
          "a + b",
        );
        expect(converter.convert({ "+": [5, 3] })).toBe("5 + 3");
      });

      it("should convert subtraction", () => {
        expect(converter.convert({ "-": [{ var: "x" }, 10] })).toBe("x - 10");
      });

      it("should convert multiplication", () => {
        expect(
          converter.convert({ "*": [{ var: "price" }, { var: "quantity" }] }),
        ).toBe("price * quantity");
      });

      it("should convert division", () => {
        expect(
          converter.convert({ "/": [{ var: "total" }, { var: "count" }] }),
        ).toBe("total / count");
      });

      it("should convert modulo", () => {
        expect(converter.convert({ "%": [{ var: "n" }, 2] })).toBe("n % 2");
      });
    });
  });

  describe("Unary Operations", () => {
    it("should convert logical not", () => {
      expect(converter.convert({ "!": [{ var: "isActive" }] })).toBe(
        "!isActive",
      );
      expect(converter.convert({ "!": [true] })).toBe("!true");
    });

    it("should convert unary minus", () => {
      expect(converter.convert({ "-": [{ var: "x" }] })).toBe("-x");
      expect(converter.convert({ "-": [5] })).toBe("-5");
    });

    it("should convert unary plus", () => {
      expect(converter.convert({ "+": [{ var: "str" }] })).toBe("+str");
    });
  });

  describe("Conditionals", () => {
    it("should convert ternary expressions", () => {
      expect(
        converter.convert({
          if: [{ ">": [{ var: "age" }, 18] }, "adult", "minor"],
        }),
      ).toBe('age > 18 ? "adult" : "minor"');
    });

    it("should convert nested ternary", () => {
      expect(
        converter.convert({
          if: [
            { ">": [{ var: "score" }, 90] },
            "A",
            {
              if: [{ ">": [{ var: "score" }, 80] }, "B", "C"],
            },
          ],
        }),
      ).toBe('score > 90 ? "A" : score > 80 ? "B" : "C"');
    });
  });

  describe("Array Methods", () => {
    describe("map", () => {
      it("should convert simple map", () => {
        expect(
          converter.convert({
            map: [{ var: "items" }, { "*": [{ var: "" }, 2] }],
          }),
        ).toBe("items.map(x => x * 2)");
      });

      it("should convert map with property access", () => {
        expect(
          converter.convert({
            map: [{ var: "users" }, { var: "name" }],
          }),
        ).toBe("users.map(x => x.name)");
      });

      it("should convert map with nested property", () => {
        expect(
          converter.convert({
            map: [{ var: "users" }, { var: "profile.email" }],
          }),
        ).toBe("users.map(x => x.profile.email)");
      });
    });

    describe("filter", () => {
      it("should convert simple filter", () => {
        expect(
          converter.convert({
            filter: [{ var: "numbers" }, { ">": [{ var: "" }, 10] }],
          }),
        ).toBe("numbers.filter(x => x > 10)");
      });

      it("should convert filter with property condition", () => {
        expect(
          converter.convert({
            filter: [{ var: "users" }, { "==": [{ var: "status" }, "active"] }],
          }),
        ).toBe('users.filter(x => x.status == "active")');
      });
    });

    describe("some", () => {
      it("should convert some", () => {
        expect(
          converter.convert({
            some: [{ var: "items" }, { ">": [{ var: "" }, 100] }],
          }),
        ).toBe("items.some(x => x > 100)");
      });
    });

    describe("all (every)", () => {
      it("should convert all to every", () => {
        expect(
          converter.convert({
            all: [{ var: "scores" }, { ">=": [{ var: "" }, 60] }],
          }),
        ).toBe("scores.every(x => x >= 60)");
      });
    });

    describe("reduce", () => {
      it("should convert reduce", () => {
        expect(
          converter.convert({
            reduce: [
              { var: "numbers" },
              { "+": [{ var: "" }, { var: "current" }] },
              0,
            ],
          }),
        ).toBe("numbers.reduce((x, y) => x + y, 0)");
      });

      it("should convert reduce with complex operation", () => {
        expect(
          converter.convert({
            reduce: [
              { var: "items" },
              { "+": [{ var: "" }, { var: "current.price" }] },
              0,
            ],
          }),
        ).toBe("items.reduce((x, y) => x + y.price, 0)");
      });
    });

    describe("chained methods", () => {
      it("should convert chained map and filter", () => {
        const result = converter.convert({
          map: [
            {
              filter: [{ var: "items" }, { ">": [{ var: "price" }, 10] }],
            },
            { var: "name" },
          ],
        });
        // Note: Both filter and map use 'x' because they're not nested callbacks,
        // they're chained operations at the same level
        expect(result).toBe("items.filter(x => x.price > 10).map(x => x.name)");
      });
    });
  });

  describe("Function Calls", () => {
    it("should convert Math.max", () => {
      expect(converter.convert({ max: [1, 2, 3] })).toBe("Math.max(1, 2, 3)");
      expect(converter.convert({ max: [{ var: "a" }, { var: "b" }] })).toBe(
        "Math.max(a, b)",
      );
    });

    it("should convert Math.min", () => {
      expect(converter.convert({ min: [5, 10, 2] })).toBe("Math.min(5, 10, 2)");
    });
  });

  describe("Operator Precedence", () => {
    it("should add parentheses for addition within multiplication", () => {
      expect(
        converter.convert({
          "*": [{ "+": [{ var: "a" }, { var: "b" }] }, { var: "c" }],
        }),
      ).toBe("(a + b) * c");
    });

    it("should not add unnecessary parentheses", () => {
      expect(
        converter.convert({
          "+": [{ var: "a" }, { "*": [{ var: "b" }, { var: "c" }] }],
        }),
      ).toBe("a + b * c");
    });

    it("should handle complex precedence", () => {
      expect(
        converter.convert({
          or: [
            { and: [{ ">": [{ var: "a" }, 5] }, { "<": [{ var: "b" }, 10] }] },
            { "==": [{ var: "c" }, 0] },
          ],
        }),
      ).toBe("a > 5 && b < 10 || c == 0");
    });

    it("should wrap logical operations in ternary condition", () => {
      expect(
        converter.convert({
          if: [{ or: [{ var: "a" }, { var: "b" }] }, 1, 0],
        }),
      ).toBe("(a || b) ? 1 : 0");
    });
  });

  describe("Error Handling", () => {
    it("should throw on invalid var type", () => {
      expect(() => converter.convert({ var: 123 } as any)).toThrow(
        InvalidJsonLogicError,
      );
    });

    it("should throw on unknown operator", () => {
      expect(() => converter.convert({ unknownOp: [1, 2] })).toThrow(
        InvalidJsonLogicError,
      );
      expect(() => converter.convert({ unknownOp: [1, 2] })).toThrow(
        "Unknown operator: unknownOp",
      );
    });

    it("should throw on invalid if structure", () => {
      expect(() => converter.convert({ if: [true, "yes"] } as any)).toThrow(
        InvalidJsonLogicError,
      );
    });

    it("should throw on invalid array method structure", () => {
      expect(() =>
        converter.convert({ map: [{ var: "items" }] } as any),
      ).toThrow(InvalidJsonLogicError);
    });

    it("should throw on invalid reduce structure", () => {
      expect(() =>
        converter.convert({ reduce: [{ var: "items" }, { var: "" }] } as any),
      ).toThrow(InvalidJsonLogicError);
    });
  });

  describe("Round-trip Conversion", () => {
    const jslo = new Jslo();

    function roundTrip(jsCode: string): string {
      const jsonLogic = jslo.parse(jsCode);
      return jslo.stringify(jsonLogic);
    }

    it.skip("should round-trip simple expressions", () => {
      expect(roundTrip("a > 5")).toBe("a > 5");
      expect(roundTrip("x + y")).toBe("x + y");
      expect(roundTrip("!flag")).toBe("!flag");
    });

    it.skip("should round-trip complex expressions", () => {
      expect(roundTrip("a > 5 && b < 10")).toBe("a > 5 && b < 10");
      expect(roundTrip("(a + b) * c")).toBe("(a + b) * c");
    });

    it.skip("should round-trip ternary expressions", () => {
      expect(roundTrip('age > 18 ? "adult" : "minor"')).toBe(
        'age > 18 ? "adult" : "minor"',
      );
    });

    it.skip("should round-trip array methods", () => {
      expect(roundTrip("items.map(x => x * 2)")).toBe("items.map(x => x * 2)");
      expect(roundTrip("items.filter(x => x > 10)")).toBe(
        "items.filter(x => x > 10)",
      );
    });

    it.skip("should round-trip property access", () => {
      expect(roundTrip("user.name")).toBe("user.name");
      expect(roundTrip("data.items[0]")).toBe("data.items[0]");
    });

    it.skip("should round-trip Math functions", () => {
      expect(roundTrip("Math.max(a, b)")).toBe("Math.max(a, b)");
      expect(roundTrip("Math.min(1, 2, 3)")).toBe("Math.min(1, 2, 3)");
    });
  });

  describe("Complex Real-world Examples", () => {
    it("should convert discount calculation", () => {
      const rule = {
        if: [
          { ">": [{ var: "cart.total" }, 100] },
          { "*": [{ var: "cart.total" }, 0.9] },
          { var: "cart.total" },
        ],
      };
      expect(converter.convert(rule)).toBe(
        "cart.total > 100 ? cart.total * 0.9 : cart.total",
      );
    });

    it("should convert user validation", () => {
      const rule: JsonLogicRule = {
        and: [
          { ">=": [{ var: "user.age" }, 18] },
          { "!==": [{ var: "user.status" }, null] },
          { "==": [{ var: "user.verified" }, true] },
        ],
      };
      expect(converter.convert(rule)).toBe(
        "user.age >= 18 && user.status !== null && user.verified == true",
      );
    });

    it("should convert array processing pipeline", () => {
      const rule: JsonLogicRule = {
        reduce: [
          {
            map: [
              {
                filter: [
                  { var: "products" },
                  { "==": [{ var: "category" }, "electronics"] },
                ],
              },
              { var: "price" },
            ],
          },
          { "+": [{ var: "" }, { var: "current" }] },
          0,
        ],
      };
      // Note: filter and map both use 'x' (chained at same level), reduce uses 'x' and 'y'
      expect(converter.convert(rule)).toBe(
        'products.filter(x => x.category == "electronics").map(x => x.price).reduce((x, y) => x + y, 0)',
      );
    });
  });
});
