#!/usr/bin/env node
import { complete, validate } from './index.js';

const HELP = `Usage:
  gtin-validate <code> [<code> ...]      Validate GTIN-8/12/13/14 or SSCC-18 codes
  gtin-validate --complete <body> ...    Append the check digit to a code body
  echo "<codes>" | gtin-validate          Read codes from stdin, one per line

Exit code is 1 when any code is invalid.`;

async function readStdin(): Promise<string[]> {
  if (process.stdin.isTTY) return [];
  let text = '';
  for await (const chunk of process.stdin) text += chunk;
  return text.split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
}

async function main(): Promise<number> {
  const args = process.argv.slice(2);
  if (args.includes('--help') || args.includes('-h')) {
    console.log(HELP);
    return 0;
  }
  const completeMode = args[0] === '--complete';
  const inputs = completeMode ? args.slice(1) : args;
  const codes = inputs.length ? inputs : await readStdin();
  if (!codes.length) {
    console.log(HELP);
    return 2;
  }

  let failed = false;
  for (const code of codes) {
    if (completeMode) {
      try {
        console.log(complete(code));
      } catch (error) {
        failed = true;
        console.log(`${code}\tERROR\t${(error as Error).message}`);
      }
      continue;
    }
    const result = validate(code);
    if (!result.valid) failed = true;
    const detail = result.reason === 'wrong_check_digit'
      ? `expected check digit ${result.expectedCheckDigit}`
      : result.reason;
    console.log(`${code}\t${result.valid ? 'VALID' : 'INVALID'}\t${result.format ?? '-'}\t${detail}`);
  }
  return failed ? 1 : 0;
}

main().then((code) => { process.exitCode = code; });
