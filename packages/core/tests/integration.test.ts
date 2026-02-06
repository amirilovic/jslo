import { describe, it, expect } from "vitest";
import { LogicEngine } from "json-logic-engine";
import { Jslo } from "../src/index";

const jslo = new Jslo();

describe("Integration tests with json-logic-engine", () => {
  const engine = new LogicEngine();

  describe("Comparison operations", () => {
    it("should execute greater than comparison", () => {
      const rule = jslo.parse("age > 18");
      expect(engine.run(rule, { age: 21 })).toBe(true);
      expect(engine.run(rule, { age: 15 })).toBe(false);
    });

    it("should execute less than comparison", () => {
      const rule = jslo.parse("temperature < 100");
      expect(engine.run(rule, { temperature: 75 })).toBe(true);
      expect(engine.run(rule, { temperature: 105 })).toBe(false);
    });

    it("should execute equality comparison", () => {
      const rule = jslo.parse('status === "active"');
      expect(engine.run(rule, { status: "active" })).toBe(true);
      expect(engine.run(rule, { status: "inactive" })).toBe(false);
    });
  });

  describe("Logical operations", () => {
    it("should execute AND operation", () => {
      const rule = jslo.parse("age >= 18 && verified === true");
      expect(engine.run(rule, { age: 21, verified: true })).toBe(true);
      expect(engine.run(rule, { age: 21, verified: false })).toBe(false);
      expect(engine.run(rule, { age: 15, verified: true })).toBe(false);
    });

    it("should execute OR operation", () => {
      const rule = jslo.parse("isPremium === true || credits > 0");
      expect(engine.run(rule, { isPremium: true, credits: 0 })).toBe(true);
      expect(engine.run(rule, { isPremium: false, credits: 5 })).toBe(true);
      expect(engine.run(rule, { isPremium: false, credits: 0 })).toBe(false);
    });

    it("should execute NOT operation", () => {
      const rule = jslo.parse("!disabled");
      expect(engine.run(rule, { disabled: false })).toBe(true);
      expect(engine.run(rule, { disabled: true })).toBe(false);
    });
  });

  describe("Arithmetic operations", () => {
    it("should execute addition", () => {
      const rule = jslo.parse("a + b");
      expect(engine.run(rule, { a: 5, b: 3 })).toBe(8);
    });

    it("should execute subtraction", () => {
      const rule = jslo.parse("a - b");
      expect(engine.run(rule, { a: 10, b: 3 })).toBe(7);
    });

    it("should execute multiplication", () => {
      const rule = jslo.parse("a * b");
      expect(engine.run(rule, { a: 5, b: 3 })).toBe(15);
    });

    it("should execute division", () => {
      const rule = jslo.parse("a / b");
      expect(engine.run(rule, { a: 10, b: 2 })).toBe(5);
    });

    it("should execute modulo", () => {
      const rule = jslo.parse("a % b");
      expect(engine.run(rule, { a: 10, b: 3 })).toBe(1);
    });
  });

  describe("Member access", () => {
    it("should access nested properties", () => {
      const rule = jslo.parse("user.age > 18");
      expect(engine.run(rule, { user: { age: 21 } })).toBe(true);
      expect(engine.run(rule, { user: { age: 15 } })).toBe(false);
    });

    it("should access deeply nested properties", () => {
      const rule = jslo.parse('user.address.city === "NYC"');
      expect(
        engine.run(rule, {
          user: { address: { city: "NYC" } },
        }),
      ).toBe(true);
    });

    it("should access array elements", () => {
      const rule = jslo.parse("items[0] > 5");
      expect(engine.run(rule, { items: [10, 2, 3] })).toBe(true);
      expect(engine.run(rule, { items: [3, 2, 1] })).toBe(false);
    });

    it("should access nested array properties", () => {
      const rule = jslo.parse('users[0].name === "Alice"');
      expect(
        engine.run(rule, {
          users: [{ name: "Alice" }, { name: "Bob" }],
        }),
      ).toBe(true);
    });
  });

  describe("Conditional expressions", () => {
    it("should execute ternary operator", () => {
      const rule = jslo.parse('age >= 18 ? "adult" : "minor"');
      expect(engine.run(rule, { age: 21 })).toBe("adult");
      expect(engine.run(rule, { age: 15 })).toBe("minor");
    });

    it("should execute nested ternary", () => {
      const rule = jslo.parse('score >= 90 ? "A" : score >= 80 ? "B" : "C"');
      expect(engine.run(rule, { score: 95 })).toBe("A");
      expect(engine.run(rule, { score: 85 })).toBe("B");
      expect(engine.run(rule, { score: 75 })).toBe("C");
    });
  });

  describe("Function calls", () => {
    it("should execute max function", () => {
      const rule = jslo.parse("max(a, b) > 10");
      expect(engine.run(rule, { a: 15, b: 5 })).toBe(true);
      expect(engine.run(rule, { a: 5, b: 8 })).toBe(false);
    });

    it("should execute min function", () => {
      const rule = jslo.parse("min(a, b) < 5");
      expect(engine.run(rule, { a: 3, b: 7 })).toBe(true);
      expect(engine.run(rule, { a: 8, b: 6 })).toBe(false);
    });

    it("should execute Math.max", () => {
      const rule = jslo.parse("Math.max(a, b, c)");
      expect(engine.run(rule, { a: 5, b: 10, c: 3 })).toBe(10);
    });
  });

  describe("Complex real-world scenarios", () => {
    it("should validate user eligibility", () => {
      const rule = jslo.parse(
        "user.age >= 18 && user.verified === true && user.credits > 0",
      );

      expect(
        engine.run(rule, {
          user: { age: 21, verified: true, credits: 10 },
        }),
      ).toBe(true);

      expect(
        engine.run(rule, {
          user: { age: 15, verified: true, credits: 10 },
        }),
      ).toBe(false);
    });

    it("should calculate pricing tier", () => {
      const rule = jslo.parse(
        'quantity >= 100 ? "bulk" : quantity >= 10 ? "wholesale" : "retail"',
      );

      expect(engine.run(rule, { quantity: 150 })).toBe("bulk");
      expect(engine.run(rule, { quantity: 50 })).toBe("wholesale");
      expect(engine.run(rule, { quantity: 5 })).toBe("retail");
    });

    it("should validate form data", () => {
      const rule = jslo.parse(
        'email !== "" && password !== "" && age >= 13 && agreedToTerms === true',
      );

      expect(
        engine.run(rule, {
          email: "test@example.com",
          password: "secret",
          age: 25,
          agreedToTerms: true,
        }),
      ).toBe(true);

      expect(
        engine.run(rule, {
          email: "",
          password: "secret",
          age: 25,
          agreedToTerms: true,
        }),
      ).toBe(false);
    });

    it("should handle complex business logic", () => {
      const rule = jslo.parse(
        "(user.isPremium === true || user.trialDays > 0) && !user.suspended && user.loginCount > 0",
      );

      expect(
        engine.run(rule, {
          user: {
            isPremium: true,
            trialDays: 0,
            suspended: false,
            loginCount: 5,
          },
        }),
      ).toBe(true);

      expect(
        engine.run(rule, {
          user: {
            isPremium: false,
            trialDays: 7,
            suspended: false,
            loginCount: 2,
          },
        }),
      ).toBe(true);

      expect(
        engine.run(rule, {
          user: {
            isPremium: false,
            trialDays: 0,
            suspended: false,
            loginCount: 1,
          },
        }),
      ).toBe(false);
    });

    it("should calculate discount eligibility", () => {
      const rule = jslo.parse(
        'total > 100 && (coupon === "SAVE20" || membership === "gold")',
      );

      expect(
        engine.run(rule, {
          total: 150,
          coupon: "SAVE20",
          membership: "silver",
        }),
      ).toBe(true);

      expect(
        engine.run(rule, {
          total: 150,
          coupon: "OTHER",
          membership: "gold",
        }),
      ).toBe(true);

      expect(
        engine.run(rule, {
          total: 50,
          coupon: "SAVE20",
          membership: "silver",
        }),
      ).toBe(false);
    });
  });

  describe("Array methods with callbacks", () => {
    it("should execute map to transform elements", () => {
      const rule = jslo.parse("items.map(x => x * 2)");
      expect(engine.run(rule, { items: [1, 2, 3] })).toEqual([2, 4, 6]);
    });

    it("should execute filter to select elements", () => {
      const rule = jslo.parse("items.filter(x => x > 5)");
      expect(engine.run(rule, { items: [3, 6, 2, 8, 4] })).toEqual([6, 8]);
    });

    it("should execute some to check if any element matches", () => {
      const rule = jslo.parse("items.some(x => x > 10)");
      expect(engine.run(rule, { items: [5, 12, 3] })).toBe(true);
      expect(engine.run(rule, { items: [5, 8, 3] })).toBe(false);
    });

    it("should execute every (all) to check if all elements match", () => {
      const rule = jslo.parse("items.every(x => x > 0)");
      expect(engine.run(rule, { items: [1, 2, 3] })).toBe(true);
      expect(engine.run(rule, { items: [1, -1, 3] })).toBe(false);
    });

    it("should execute map on array of objects", () => {
      const rule = jslo.parse("users.map(u => u.name)");
      expect(
        engine.run(rule, {
          users: [
            { name: "Alice", age: 30 },
            { name: "Bob", age: 25 },
          ],
        }),
      ).toEqual(["Alice", "Bob"]);
    });

    it("should execute filter on array of objects", () => {
      const rule = jslo.parse("users.filter(u => u.age >= 25)");
      expect(
        engine.run(rule, {
          users: [
            { name: "Alice", age: 30 },
            { name: "Bob", age: 20 },
            { name: "Charlie", age: 25 },
          ],
        }),
      ).toEqual([
        { name: "Alice", age: 30 },
        { name: "Charlie", age: 25 },
      ]);
    });

    it("should execute chained array methods", () => {
      const rule = jslo.parse("items.filter(x => x > 5).map(x => x * 2)");
      expect(engine.run(rule, { items: [3, 6, 2, 8, 4] })).toEqual([12, 16]);
    });

    it("should filter and map objects", () => {
      const rule = jslo.parse(
        "users.filter(u => u.active === true).map(u => u.name)",
      );
      expect(
        engine.run(rule, {
          users: [
            { name: "Alice", active: true },
            { name: "Bob", active: false },
            { name: "Charlie", active: true },
          ],
        }),
      ).toEqual(["Alice", "Charlie"]);
    });

    it.skip("should use external variables in callbacks", () => {
      // Note: This is a known limitation - json-logic-engine doesn't support
      // accessing external variables from within array operation callbacks
      // The context switches to the array elements and loses access to root-level variables
      const rule = jslo.parse("items.filter(x => x > threshold)");
      expect(
        engine.run(rule, {
          items: [1, 5, 10, 15, 20],
          threshold: 8,
        }),
      ).toEqual([10, 15, 20]);
    });

    it("should handle complex expressions in callbacks", () => {
      const rule = jslo.parse(
        "items.filter(x => x.price > 10 && x.inStock === true)",
      );
      expect(
        engine.run(rule, {
          items: [
            { name: "A", price: 15, inStock: true },
            { name: "B", price: 5, inStock: true },
            { name: "C", price: 20, inStock: false },
            { name: "D", price: 12, inStock: true },
          ],
        }),
      ).toEqual([
        { name: "A", price: 15, inStock: true },
        { name: "D", price: 12, inStock: true },
      ]);
    });

    it("should calculate totals using map and external operations", () => {
      const rule = jslo.parse("items.map(x => x.price * x.quantity)");
      expect(
        engine.run(rule, {
          items: [
            { price: 10, quantity: 2 },
            { price: 5, quantity: 3 },
            { price: 8, quantity: 1 },
          ],
        }),
      ).toEqual([20, 15, 8]);
    });
  });

  describe("stringify - JSONLogic to JavaScript", () => {
    it("should convert simple comparison", () => {
      const rule = { ">": [{ var: "age" }, 18] };
      expect(jslo.stringify(rule)).toBe("age > 18");
    });

    it("should convert logical operations", () => {
      const rule = {
        and: [{ ">": [{ var: "a" }, 5] }, { "<": [{ var: "b" }, 10] }],
      };
      expect(jslo.stringify(rule)).toBe("a > 5 && b < 10");
    });

    it("should convert ternary expressions", () => {
      const rule = {
        if: [{ ">": [{ var: "age" }, 18] }, "adult", "minor"],
      };
      expect(jslo.stringify(rule)).toBe('age > 18 ? "adult" : "minor"');
    });

    it("should convert array methods", () => {
      const rule = {
        map: [{ var: "items" }, { "*": [{ var: "" }, 2] }],
      };
      expect(jslo.stringify(rule)).toBe("items.map(x => x * 2)");
    });

    it("should handle round-trip conversion", () => {
      const expressions = [
        "a > 5",
        "a > 5 && b < 10",
        "items.map(x => x * 2)",
        "items.filter(x => x > 10)",
        "user.age >= 18",
      ];

      for (const expr of expressions) {
        const rule = jslo.parse(expr);
        const js = jslo.stringify(rule);
        // Parse the stringified result back
        const rule2 = jslo.parse(js);
        // Should produce same JSONLogic
        expect(rule2).toEqual(rule);
      }
    });

    it("should convert complex nested expressions", () => {
      const rule = {
        and: [
          { ">=": [{ var: "user.age" }, 18] },
          { "!==": [{ var: "user.status" }, null] },
        ],
      };
      const js = jslo.stringify(rule);
      expect(js).toBe("user.age >= 18 && user.status !== null");

      // Verify it executes correctly
      expect(
        engine.run(rule, { user: { age: 21, status: "active" } }),
      ).toBe(true);
      expect(engine.run(rule, { user: { age: 15, status: "active" } })).toBe(
        false,
      );
    });

    it("should convert array method chains", () => {
      const rule = {
        map: [
          {
            filter: [{ var: "items" }, { ">": [{ var: "price" }, 10] }],
          },
          { var: "name" },
        ],
      };
      const js = jslo.stringify(rule);
      expect(js).toBe("items.filter(x => x.price > 10).map(x => x.name)");

      // Verify it executes correctly
      const data = {
        items: [
          { name: "A", price: 15 },
          { name: "B", price: 5 },
          { name: "C", price: 20 },
        ],
      };
      expect(engine.run(rule, data)).toEqual(["A", "C"]);
    });
  });
});
