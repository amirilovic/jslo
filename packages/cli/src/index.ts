#!/usr/bin/env node

import { JsloParser } from '@jslo/core';
import { LogicEngine } from 'json-logic-engine';

const VERSION = '1.0.0';

function showHelp() {
  console.log(`
jslo v${VERSION} - Evaluate JavaScript expressions against JSON data

USAGE:
  jslo [OPTIONS] <expression>

DESCRIPTION:
  Reads JSON data from stdin, evaluates the expression against it using
  JSONLogic, and outputs the result to stdout.

OPTIONS:
  -h, --help       Show this help message
  -v, --version    Show version
  -p, --pretty     Pretty-print the output JSON

EXAMPLES:
  # Simple comparison
  echo '{"a": 5, "b": 10}' | jslo 'a > 3'
  # Output: true

  # Filter array
  cat data.json | jslo 'items.filter(x => x.price > 100)'

  # Map array
  echo '{"users": [{"name": "Alice"}, {"name": "Bob"}]}' | jslo 'users.map(u => u.name)'
  # Output: ["Alice","Bob"]

  # Chain operations
  cat data.json | jslo 'items.filter(x => x.active)' | jslo 'map(x => x.name)'

  # Ternary expressions
  echo '{"age": 25}' | jslo 'age >= 18 ? "adult" : "minor"'
  # Output: "adult"

For more information, visit: https://github.com/amirilovic/jslo
`);
}

function showVersion() {
  console.log(`jslo v${VERSION}`);
}

async function readStdin(): Promise<string> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];

    process.stdin.on('data', (chunk: Buffer) => {
      chunks.push(chunk);
    });

    process.stdin.on('end', () => {
      resolve(Buffer.concat(chunks).toString('utf-8'));
    });

    process.stdin.on('error', (err: Error) => {
      reject(err);
    });
  });
}

async function main() {
  const args = process.argv.slice(2);

  // Handle flags
  if (args.includes('-h') || args.includes('--help')) {
    showHelp();
    process.exit(0);
  }

  if (args.includes('-v') || args.includes('--version')) {
    showVersion();
    process.exit(0);
  }

  // Check for pretty flag
  const prettyIndex = args.findIndex((arg: string) => arg === '-p' || arg === '--pretty');
  const pretty = prettyIndex !== -1;
  if (pretty) {
    args.splice(prettyIndex, 1);
  }

  // Get expression
  const expression = args[0];

  if (!expression) {
    console.error('Error: Expression argument is required');
    console.error('Run "jslo --help" for usage information');
    process.exit(1);
  }

  try {
    // Read JSON from stdin
    const input = await readStdin();

    if (!input.trim()) {
      console.error('Error: No input data provided');
      console.error('Pipe JSON data to jslo, e.g.: echo \'{"a": 5}\' | jslo "a > 3"');
      process.exit(1);
    }

    // Parse input JSON
    let data: any;
    try {
      data = JSON.parse(input);
    } catch (err) {
      console.error('Error: Invalid JSON input');
      console.error((err as Error).message);
      process.exit(1);
    }

    // Parse expression to JSONLogic
    const parser = new JsloParser();
    let rule: any;
    try {
      rule = parser.parse(expression);
    } catch (err) {
      console.error('Error: Failed to parse expression');
      console.error((err as Error).message);
      process.exit(1);
    }

    // Execute with json-logic-engine
    const engine = new LogicEngine();
    let result: any;
    try {
      result = engine.run(rule, data);
    } catch (err) {
      console.error('Error: Failed to execute expression');
      console.error((err as Error).message);
      process.exit(1);
    }

    // Output result
    if (pretty) {
      console.log(JSON.stringify(result, null, 2));
    } else {
      console.log(JSON.stringify(result));
    }

  } catch (err) {
    console.error('Error:', (err as Error).message);
    process.exit(1);
  }
}

main();
