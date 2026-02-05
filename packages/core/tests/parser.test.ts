import { describe, it, expect } from 'vitest';
import jsep from 'jsep';
import { JsloParser } from '../src/index';

describe('JsloParser class', () => {
  describe('Constructor', () => {
    it('should create parser instance', () => {
      const parser = new JsloParser();
      expect(parser).toBeInstanceOf(JsloParser);
    });

    it('should ensure arrow plugin is registered', () => {
      const parser = new JsloParser();
      expect(jsep.plugins.registered.arrow).toBeDefined();
    });
  });

  describe('parse method', () => {
    it('should parse simple expressions', () => {
      const parser = new JsloParser();
      const rule = parser.parse('a > 5');
      expect(rule).toEqual({ '>': [{ var: 'a' }, 5] });
    });

    it('should parse complex expressions', () => {
      const parser = new JsloParser();
      const rule = parser.parse('a > 5 && b < 10');
      expect(rule).toEqual({
        and: [
          { '>': [{ var: 'a' }, 5] },
          { '<': [{ var: 'b' }, 10] }
        ]
      });
    });

    it('should parse array methods with callbacks', () => {
      const parser = new JsloParser();
      const rule = parser.parse('items.map(x => x * 2)');
      expect(rule).toEqual({
        map: [
          { var: 'items' },
          { '*': [{ var: '' }, 2] }
        ]
      });
    });

  });

  describe('Multiple parser instances', () => {
    it('should allow multiple independent parser instances', () => {
      const parser1 = new JsloParser();
      const parser2 = new JsloParser();

      const rule1 = parser1.parse('a > 5');
      const rule2 = parser2.parse('b < 10');

      expect(rule1).toEqual({ '>': [{ var: 'a' }, 5] });
      expect(rule2).toEqual({ '<': [{ var: 'b' }, 10] });
    });
  });

  describe('Custom jsep configuration', () => {
    it('should use global jsep instance', () => {
      const parser = new JsloParser();

      // Standard operators work fine
      const rule = parser.parse('a + b');
      expect(rule).toEqual({
        '+': [{ var: 'a' }, { var: 'b' }]
      });
    });

    it('should throw on unsupported custom operators', () => {
      // Custom jsep can parse custom operators, but converter needs to know about them
      jsep.addBinaryOp('**', 11); // Exponentiation

      const parser = new JsloParser();

      // This will parse but converter doesn't know about **
      expect(() => parser.parse('2 ** 8')).toThrow('Unsupported binary operator: **');
    });
  });

  describe('Reusability', () => {
    it('should allow reusing same parser for multiple conversions', () => {
      const parser = new JsloParser();

      const rule1 = parser.parse('a > 5');
      const rule2 = parser.parse('b < 10');
      const rule3 = parser.parse('c == 15');

      expect(rule1).toEqual({ '>': [{ var: 'a' }, 5] });
      expect(rule2).toEqual({ '<': [{ var: 'b' }, 10] });
      expect(rule3).toEqual({ '==': [{ var: 'c' }, 15] });
    });

  });
});
