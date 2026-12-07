import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

import {
  checkDigitSteps,
  complete,
  computeCheckDigit,
  isValid,
  toGtin14,
  upcToEan13,
  validate,
} from '../dist/index.js';

// Published GS1 / retail examples with known-correct check digits.
const VALID = {
  'GTIN-8': '96385074',
  'GTIN-12': '036000291452',
  'GTIN-13': '4006381333931',
  'GTIN-14': '10614141000415',
  'SSCC-18': '106141411234567897',
};

test('accepts known valid codes for every supported length', () => {
  for (const [format, code] of Object.entries(VALID)) {
    const result = validate(code);
    assert.equal(result.valid, true, code);
    assert.equal(result.format, format);
    assert.equal(result.reason, 'ok');
  }
});

test('reports the expected check digit when the last digit is wrong', () => {
  const result = validate('036000291453');
  assert.equal(result.valid, false);
  assert.equal(result.reason, 'wrong_check_digit');
  assert.equal(result.expectedCheckDigit, 2);
  assert.equal(result.actualCheckDigit, 3);
});

test('normalizes spaces and hyphens', () => {
  assert.equal(isValid('4 006381 333931'), true);
  assert.equal(isValid('0-36000-29145-2'), true);
});

test('rejects non-numeric input and unsupported lengths', () => {
  assert.equal(validate('03600029145A').reason, 'not_numeric');
  assert.equal(validate('').reason, 'not_numeric');
  assert.equal(validate('1234567890').reason, 'unsupported_length');
});

test('weights digits 3,1,3,... from the right of the body', () => {
  const steps = checkDigitSteps('9638507');
  assert.deepEqual(steps.map((s) => s.weight), [3, 1, 3, 1, 3, 1, 3]);
  assert.equal(computeCheckDigit('9638507'), 4);
});

test('a sum that is already a multiple of 10 gives check digit 0', () => {
  assert.equal(computeCheckDigit('0000000'), 0);
  assert.equal(complete('0000000'), '00000000');
});

test('computeCheckDigit rejects bodies of the wrong length', () => {
  assert.throws(() => computeCheckDigit('123'), RangeError);
});

test('complete() round-trips with validate()', () => {
  for (const code of Object.values(VALID)) {
    assert.equal(complete(code.slice(0, -1)), code);
  }
});

test('toGtin14 left-pads without changing the check digit', () => {
  assert.equal(toGtin14('036000291452'), '00036000291452');
  assert.equal(isValid(toGtin14('96385074')), true);
  assert.throws(() => toGtin14(VALID['SSCC-18']), RangeError);
});

test('upcToEan13 only accepts a valid UPC-A', () => {
  assert.equal(upcToEan13('036000291452'), '0036000291452');
  assert.equal(isValid(upcToEan13('036000291452')), true);
  assert.throws(() => upcToEan13('4006381333931'), RangeError);
});

test('CLI validates codes and sets the exit code', () => {
  const cli = fileURLToPath(new URL('../dist/cli.js', import.meta.url));
  const ok = execFileSync(process.execPath, [cli, '036000291452'], { encoding: 'utf8' });
  assert.match(ok, /VALID\tGTIN-12/);
  assert.throws(() => execFileSync(process.execPath, [cli, '036000291453'], { stdio: 'pipe' }));
  const completed = execFileSync(process.execPath, [cli, '--complete', '03600029145'], { encoding: 'utf8' });
  assert.equal(completed.trim(), '036000291452');
});
