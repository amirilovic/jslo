import { describe, it, expect } from 'vitest';
import { JsloConverter, UnsupportedOperatorError, UnsupportedFunctionError } from '../src/index';
import jsep from 'jsep';
import arrowPlugin from '@jsep-plugin/arrow';

// Ensure arrow plugin is registered for tests
if (!jsep.plugins || !jsep.plugins.registered || !jsep.plugins.registered.arrow) {
  jsep.plugins.register(arrowPlugin);
}

const converter = new JsloConverter();

describe('Literal conversions', () => {
  it('should convert number literals', () => {
    expect(converter.convert(jsep('42'))).toBe(42);
    expect(converter.convert(jsep('3.14'))).toBe(3.14);
  });

  it('should convert string literals', () => {
    expect(converter.convert(jsep('"hello"'))).toBe('hello');
    expect(converter.convert(jsep("'world'"))).toBe('world');
  });

  it('should convert boolean literals', () => {
    expect(converter.convert(jsep('true'))).toBe(true);
    expect(converter.convert(jsep('false'))).toBe(false);
  });

  it('should convert null literal', () => {
    expect(converter.convert(jsep('null'))).toBe(null);
  });
});

describe('Identifier conversions', () => {
  it('should convert simple identifiers', () => {
    expect(converter.convert(jsep('a'))).toEqual({ var: 'a' });
    expect(converter.convert(jsep('user'))).toEqual({ var: 'user' });
  });
});

describe('Binary expression conversions', () => {
  describe('Comparison operators', () => {
    it('should convert > operator', () => {
      expect(converter.convert(jsep('a > 5'))).toEqual({
        '>': [{ var: 'a' }, 5]
      });
    });

    it('should convert < operator', () => {
      expect(converter.convert(jsep('a < 10'))).toEqual({
        '<': [{ var: 'a' }, 10]
      });
    });

    it('should convert >= operator', () => {
      expect(converter.convert(jsep('a >= 5'))).toEqual({
        '>=': [{ var: 'a' }, 5]
      });
    });

    it('should convert <= operator', () => {
      expect(converter.convert(jsep('a <= 10'))).toEqual({
        '<=': [{ var: 'a' }, 10]
      });
    });

    it('should convert == operator', () => {
      expect(converter.convert(jsep('a == 5'))).toEqual({
        '==': [{ var: 'a' }, 5]
      });
    });

    it('should convert === operator', () => {
      expect(converter.convert(jsep('a === 5'))).toEqual({
        '===': [{ var: 'a' }, 5]
      });
    });

    it('should convert != operator', () => {
      expect(converter.convert(jsep('a != 5'))).toEqual({
        '!=': [{ var: 'a' }, 5]
      });
    });

    it('should convert !== operator', () => {
      expect(converter.convert(jsep('a !== 5'))).toEqual({
        '!==': [{ var: 'a' }, 5]
      });
    });
  });

  describe('Logical operators', () => {
    it('should convert && operator', () => {
      expect(converter.convert(jsep('a && b'))).toEqual({
        and: [{ var: 'a' }, { var: 'b' }]
      });
    });

    it('should convert || operator', () => {
      expect(converter.convert(jsep('a || b'))).toEqual({
        or: [{ var: 'a' }, { var: 'b' }]
      });
    });

    it('should convert complex logical expressions', () => {
      expect(converter.convert(jsep('a > 5 && b < 10'))).toEqual({
        and: [
          { '>': [{ var: 'a' }, 5] },
          { '<': [{ var: 'b' }, 10] }
        ]
      });
    });
  });

  describe('Arithmetic operators', () => {
    it('should convert + operator', () => {
      expect(converter.convert(jsep('a + b'))).toEqual({
        '+': [{ var: 'a' }, { var: 'b' }]
      });
    });

    it('should convert - operator', () => {
      expect(converter.convert(jsep('a - b'))).toEqual({
        '-': [{ var: 'a' }, { var: 'b' }]
      });
    });

    it('should convert * operator', () => {
      expect(converter.convert(jsep('a * b'))).toEqual({
        '*': [{ var: 'a' }, { var: 'b' }]
      });
    });

    it('should convert / operator', () => {
      expect(converter.convert(jsep('a / b'))).toEqual({
        '/': [{ var: 'a' }, { var: 'b' }]
      });
    });

    it('should convert % operator', () => {
      expect(converter.convert(jsep('a % b'))).toEqual({
        '%': [{ var: 'a' }, { var: 'b' }]
      });
    });
  });

  it('should throw on unsupported binary operators', () => {
    const ast = { type: 'BinaryExpression', operator: '**', left: { type: 'Identifier', name: 'a' }, right: { type: 'Literal', value: 2 } };
    expect(() => converter.convert(ast as any)).toThrow(UnsupportedOperatorError);
  });
});

describe('Unary expression conversions', () => {
  it('should convert ! operator', () => {
    expect(converter.convert(jsep('!a'))).toEqual({
      '!': [{ var: 'a' }]
    });
  });

  it('should convert unary - operator', () => {
    expect(converter.convert(jsep('-a'))).toEqual({
      '-': [{ var: 'a' }]
    });
  });

  it('should convert unary + operator', () => {
    expect(converter.convert(jsep('+a'))).toEqual({
      '+': [{ var: 'a' }]
    });
  });

  it('should throw on unsupported unary operators', () => {
    const ast = { type: 'UnaryExpression', operator: '~', argument: { type: 'Identifier', name: 'a' } };
    expect(() => converter.convert(ast as any)).toThrow(UnsupportedOperatorError);
  });
});

describe('Member expression conversions', () => {
  it('should convert simple property access', () => {
    expect(converter.convert(jsep('user.name'))).toEqual({
      var: 'user.name'
    });
  });

  it('should convert nested property access', () => {
    expect(converter.convert(jsep('user.address.city'))).toEqual({
      var: 'user.address.city'
    });
  });

  it('should convert array index access', () => {
    expect(converter.convert(jsep('items[0]'))).toEqual({
      var: 'items.0'
    });
  });

  it('should convert mixed property and array access', () => {
    expect(converter.convert(jsep('users[0].name'))).toEqual({
      var: 'users.0.name'
    });
  });

  it('should convert deeply nested member expressions', () => {
    expect(converter.convert(jsep('obj.arr[0].nested.prop'))).toEqual({
      var: 'obj.arr.0.nested.prop'
    });
  });
});

describe('Conditional expression conversions', () => {
  it('should convert simple ternary', () => {
    expect(converter.convert(jsep('a ? b : c'))).toEqual({
      if: [{ var: 'a' }, { var: 'b' }, { var: 'c' }]
    });
  });

  it('should convert ternary with expressions', () => {
    expect(converter.convert(jsep('a > 5 ? "yes" : "no"'))).toEqual({
      if: [
        { '>': [{ var: 'a' }, 5] },
        'yes',
        'no'
      ]
    });
  });

  it('should convert nested ternary', () => {
    expect(converter.convert(jsep('a > 5 ? b > 10 ? "high" : "medium" : "low"'))).toEqual({
      if: [
        { '>': [{ var: 'a' }, 5] },
        {
          if: [
            { '>': [{ var: 'b' }, 10] },
            'high',
            'medium'
          ]
        },
        'low'
      ]
    });
  });
});

describe('Array expression conversions', () => {
  it('should convert empty array', () => {
    expect(converter.convert(jsep('[]'))).toEqual([]);
  });

  it('should convert array of literals', () => {
    expect(converter.convert(jsep('[1, 2, 3]'))).toEqual([1, 2, 3]);
  });

  it('should convert array of variables', () => {
    expect(converter.convert(jsep('[a, b, c]'))).toEqual([
      { var: 'a' },
      { var: 'b' },
      { var: 'c' }
    ]);
  });

  it('should convert array of expressions', () => {
    expect(converter.convert(jsep('[a > 5, b < 10]'))).toEqual([
      { '>': [{ var: 'a' }, 5] },
      { '<': [{ var: 'b' }, 10] }
    ]);
  });
});

describe('Call expression conversions', () => {
  it('should convert max function', () => {
    expect(converter.convert(jsep('max(a, b)'))).toEqual({
      max: [{ var: 'a' }, { var: 'b' }]
    });
  });

  it('should convert min function', () => {
    expect(converter.convert(jsep('min(a, b)'))).toEqual({
      min: [{ var: 'a' }, { var: 'b' }]
    });
  });

  it('should convert Math.max', () => {
    expect(converter.convert(jsep('Math.max(a, b, c)'))).toEqual({
      max: [{ var: 'a' }, { var: 'b' }, { var: 'c' }]
    });
  });

  it('should convert Math.min', () => {
    expect(converter.convert(jsep('Math.min(a, b)'))).toEqual({
      min: [{ var: 'a' }, { var: 'b' }]
    });
  });

  it('should throw on unsupported function', () => {
    expect(() => converter.convert(jsep('unknownFunc(a)'))).toThrow(UnsupportedFunctionError);
  });
});

describe('Complex expressions', () => {
  it('should convert complex nested expression', () => {
    expect(converter.convert(jsep('(a > 5 && b < 10) || c == "test"'))).toEqual({
      or: [
        {
          and: [
            { '>': [{ var: 'a' }, 5] },
            { '<': [{ var: 'b' }, 10] }
          ]
        },
        { '==': [{ var: 'c' }, 'test'] }
      ]
    });
  });

  it('should convert expression with multiple operators', () => {
    expect(converter.convert(jsep('a + b * c'))).toEqual({
      '+': [
        { var: 'a' },
        { '*': [{ var: 'b' }, { var: 'c' }] }
      ]
    });
  });

  it('should handle precedence correctly', () => {
    expect(converter.convert(jsep('a || b && c'))).toEqual({
      or: [
        { var: 'a' },
        {
          and: [
            { var: 'b' },
            { var: 'c' }
          ]
        }
      ]
    });
  });
});

describe('Array method callback conversions', () => {
  describe('map', () => {
    it('should convert simple map with multiplication', () => {
      expect(converter.convert(jsep('items.map(x => x * 2)'))).toEqual({
        map: [
          { var: 'items' },
          { '*': [{ var: '' }, 2] }
        ]
      });
    });

    it('should convert map with addition', () => {
      expect(converter.convert(jsep('values.map(n => n + 10)'))).toEqual({
        map: [
          { var: 'values' },
          { '+': [{ var: '' }, 10] }
        ]
      });
    });

    it('should convert map accessing property', () => {
      expect(converter.convert(jsep('users.map(u => u.name)'))).toEqual({
        map: [
          { var: 'users' },
          { var: 'name' }
        ]
      });
    });

    it('should convert map with complex expression', () => {
      expect(converter.convert(jsep('items.map(x => x.price * x.quantity)'))).toEqual({
        map: [
          { var: 'items' },
          { '*': [{ var: 'price' }, { var: 'quantity' }] }
        ]
      });
    });
  });

  describe('filter', () => {
    it('should convert simple filter', () => {
      expect(converter.convert(jsep('items.filter(x => x > 5)'))).toEqual({
        filter: [
          { var: 'items' },
          { '>': [{ var: '' }, 5] }
        ]
      });
    });

    it('should convert filter with property access', () => {
      expect(converter.convert(jsep('users.filter(u => u.active === true)'))).toEqual({
        filter: [
          { var: 'users' },
          { '===': [{ var: 'active' }, true] }
        ]
      });
    });

    it('should convert filter with complex condition', () => {
      expect(converter.convert(jsep('items.filter(x => x.price > 10 && x.inStock === true)'))).toEqual({
        filter: [
          { var: 'items' },
          {
            and: [
              { '>': [{ var: 'price' }, 10] },
              { '===': [{ var: 'inStock' }, true] }
            ]
          }
        ]
      });
    });
  });

  describe('some', () => {
    it('should convert some', () => {
      expect(converter.convert(jsep('items.some(x => x > 10)'))).toEqual({
        some: [
          { var: 'items' },
          { '>': [{ var: '' }, 10] }
        ]
      });
    });

    it('should convert some with property check', () => {
      expect(converter.convert(jsep('users.some(u => u.isAdmin === true)'))).toEqual({
        some: [
          { var: 'users' },
          { '===': [{ var: 'isAdmin' }, true] }
        ]
      });
    });
  });

  describe('every', () => {
    it('should convert every', () => {
      expect(converter.convert(jsep('items.every(x => x > 0)'))).toEqual({
        all: [
          { var: 'items' },
          { '>': [{ var: '' }, 0] }
        ]
      });
    });

    it('should convert every with property check', () => {
      expect(converter.convert(jsep('users.every(u => u.verified === true)'))).toEqual({
        all: [
          { var: 'users' },
          { '===': [{ var: 'verified' }, true] }
        ]
      });
    });
  });

  describe('reduce', () => {
    it('should convert reduce with initial value', () => {
      // Note: In reduce, the first param (acc) is the accumulator (current context),
      // the second param (x) is the current element
      // For now, we map the first parameter to "" (current context in reduce)
      expect(converter.convert(jsep('items.reduce((acc, x) => acc + x, 0)'))).toEqual({
        reduce: [
          { var: 'items' },
          { '+': [{ var: '' }, { var: 'current' }] },
          0
        ]
      });
    });
  });

  describe('Nested callbacks', () => {
    it('should handle nested array methods', () => {
      expect(converter.convert(jsep('items.filter(x => x > 5).map(x => x * 2)'))).toEqual({
        map: [
          {
            filter: [
              { var: 'items' },
              { '>': [{ var: '' }, 5] }
            ]
          },
          { '*': [{ var: '' }, 2] }
        ]
      });
    });

    it('should handle filter then map with property access', () => {
      expect(converter.convert(jsep('users.filter(u => u.active).map(u => u.name)'))).toEqual({
        map: [
          {
            filter: [
              { var: 'users' },
              { var: 'active' }
            ]
          },
          { var: 'name' }
        ]
      });
    });
  });

  describe('Callback with external variables', () => {
    it('should preserve external variable references in callbacks', () => {
      // Note: The conversion works, but json-logic-engine has limitations
      // with external variable access in callbacks
      expect(converter.convert(jsep('items.filter(x => x > threshold)'))).toEqual({
        filter: [
          { var: 'items' },
          { '>': [{ var: '' }, { var: 'threshold' }] }
        ]
      });
    });

    it('should handle mixed parameter and external variables', () => {
      // Note: The conversion works, but json-logic-engine has limitations
      // with external variable access in callbacks
      expect(converter.convert(jsep('items.map(x => x.price * taxRate)'))).toEqual({
        map: [
          { var: 'items' },
          { '*': [{ var: 'price' }, { var: 'taxRate' }] }
        ]
      });
    });
  });
});
