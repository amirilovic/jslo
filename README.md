# jslo

JavaScript Expression to JSONLogic Converter - Convert JavaScript expressions (parsed by jsep) to JSONLogic format.

## Installation

```bash
npm install @jslo/core
# or
pnpm add @jslo/core
# or
yarn add @jslo/core
```

## Usage

### Basic Usage

```typescript
import { JsloParser } from '@jslo/core';

// Create parser instance
const parser = new JsloParser();

// Simple comparison
const rule1 = parser.parse('a > 5');
// => { ">": [{ "var": "a" }, 5] }

// Complex logical expression
const rule2 = parser.parse('a > 5 && b < 10');
// => { "and": [{ ">": [{ "var": "a" }, 5] }, { "<": [{ "var": "b" }, 10] }] }

// Ternary operator
const rule3 = parser.parse('age >= 18 ? "adult" : "minor"');
// => { "if": [{ ">=": [{ "var": "age" }, 18] }, "adult", "minor"] }

// Member access
const rule4 = parser.parse('user.age > 18');
// => { ">": [{ "var": "user.age" }, 18] }

// Array methods with callbacks
const rule5 = parser.parse('items.map(x => x * 2)');
// => { "map": [{ "var": "items" }, { "*": [{ "var": "" }, 2] }] }
```

### Custom jsep Configuration

Customize jsep globally before creating the parser:

```typescript
import jsep from 'jsep';
import { JsloParser } from '@jslo/core';
import myCustomPlugin from 'my-jsep-plugin';

// Customize global jsep
jsep.plugins.register(myCustomPlugin);
jsep.addBinaryOp('%%', 10);  // Custom operator
jsep.addIdentifierChar('$'); // Allow $ in variable names

// Create parser - it will use the configured global instance
const parser = new JsloParser();

// Now your custom syntax works
const rule = parser.parse('$price > 100 && items[0] %% 2 === 0');
```

### Convert Pre-parsed AST

If you already have a jsep AST, use `JsloConverter` directly:

```typescript
import jsep from 'jsep';
import { JsloConverter } from '@jslo/core';

const converter = new JsloConverter();
const ast = jsep('a > 5');
const rule = converter.convert(ast);
// => { ">": [{ "var": "a" }, 5] }
```

## Supported Expressions

### Literals
- Numbers: `42`, `3.14`
- Strings: `"hello"`, `'world'`
- Booleans: `true`, `false`
- Null: `null`

### Variables
- Simple: `a`, `user`
- Member access: `user.name`, `user.address.city`
- Array access: `items[0]`, `users[0].name`

### Binary Operators
- Comparison: `>`, `<`, `>=`, `<=`, `==`, `===`, `!=`, `!==`
- Logical: `&&` (→ `and`), `||` (→ `or`)
- Arithmetic: `+`, `-`, `*`, `/`, `%`

### Unary Operators
- `!` (logical NOT)
- `-` (negation)
- `+` (unary plus)

### Conditional (Ternary)
- `condition ? consequent : alternate`

### Arrays
- `[1, 2, 3]`
- `[a, b, c]`

### Function Calls
Default mappings:
- `max(a, b)` → `{ "max": [...] }`
- `min(a, b)` → `{ "min": [...] }`
- `Math.max(a, b, c)` → `{ "max": [...] }`
- `Math.min(a, b)` → `{ "min": [...] }`

### Array Methods with Callbacks
Supports arrow function callbacks for array operations:
- `array.map(x => expression)` → `{ "map": [array, expression] }`
- `array.filter(x => condition)` → `{ "filter": [array, condition] }`
- `array.some(x => condition)` → `{ "some": [array, condition] }`
- `array.every(x => condition)` → `{ "all": [array, condition] }`
- `array.reduce((acc, x) => expression, initial)` → `{ "reduce": [array, expression, initial] }`

Examples:
```typescript
const parser = new JsloParser();

// Map - transform elements
parser.parse('items.map(x => x * 2)');
// => { "map": [{ "var": "items" }, { "*": [{ "var": "" }, 2] }] }

// Filter - select elements
parser.parse('users.filter(u => u.age >= 18)');
// => { "filter": [{ "var": "users" }, { ">=": [{ "var": "age" }, 18] }] }

// Map with property access
parser.parse('users.map(u => u.name)');
// => { "map": [{ "var": "users" }, { "var": "name" }] }

// Chained operations
parser.parse('items.filter(x => x > 5).map(x => x * 2)');
// => { "map": [{ "filter": [...] }, { "*": [{ "var": "" }, 2] }] }
```

## API

### Class: `JsloParser`

Parser class for converting JavaScript expressions to JSONLogic.

#### Constructor

```typescript
new JsloParser()
```

Creates a new parser instance that uses the global jsep instance.
Automatically ensures arrow function plugin is registered.

**Example:**
```typescript
import { JsloParser } from '@jslo/core';

// Use default configuration
const parser = new JsloParser();

// Customize jsep globally for custom syntax
import jsep from 'jsep';
jsep.addBinaryOp('**', 11);

const parser = new JsloParser();
```

#### `parser.parse(expression)`

Parse a JavaScript expression string and convert to JSONLogic.

**Parameters:**
- `expression` (string): JavaScript expression to parse

**Returns:** JSONLogic rule

---

### Class: `JsloConverter`

Converter class for transforming jsep AST to JSONLogic format.
Use this when you have pre-parsed AST nodes.

#### Constructor

```typescript
new JsloConverter()
```

Creates a new converter instance.

**Example:**
```typescript
import { JsloConverter } from '@jslo/core';

const converter = new JsloConverter();
```

#### `converter.convert(ast)`

Convert a jsep AST to JSONLogic format.

**Parameters:**
- `ast` (Expression): jsep expression AST

**Returns:** JSONLogic rule

**Example:**
```typescript
import jsep from 'jsep';
import { JsloConverter } from '@jslo/core';

const converter = new JsloConverter();
const ast = jsep('a > 5');
const rule = converter.convert(ast);
// => { ">": [{ "var": "a" }, 5] }
```

## Examples with json-logic-engine

```typescript
import { JsloParser } from '@jslo/core';
import { LogicEngine } from 'json-logic-engine';

const parser = new JsloParser();
const engine = new LogicEngine();

// User eligibility check
const rule = parser.parse('user.age >= 18 && user.verified === true');
const result = engine.run(rule, {
  user: { age: 21, verified: true }
});
// => true

// Pricing tier calculation
const tierRule = parser.parse(
  'quantity >= 100 ? "bulk" : quantity >= 10 ? "wholesale" : "retail"'
);
engine.run(tierRule, { quantity: 150 }); // => "bulk"
engine.run(tierRule, { quantity: 50 });  // => "wholesale"
engine.run(tierRule, { quantity: 5 });   // => "retail"
```

## More Examples

See the test files for comprehensive examples of all features:
- `packages/core/tests/converter.test.ts` - All expression type conversions
- `packages/core/tests/integration.test.ts` - Integration with json-logic-engine
- `packages/core/tests/parser-class.test.ts` - Parser class usage

## Development

```bash
# Install dependencies
pnpm install

# Run tests
pnpm test

# Build
pnpm build

# Type check
pnpm typecheck
```

## License

MIT
