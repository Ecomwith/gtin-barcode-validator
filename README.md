# gtin-barcode-validator

Zero-dependency TypeScript library and CLI for **GS1 mod-10 check digits**: GTIN-8 (EAN-8), GTIN-12 (UPC-A), GTIN-13 (EAN-13), GTIN-14 (ITF-14) and SSCC-18.

Use it to catch typos in product feeds, catalog imports and spreadsheets before Google Merchant Center, Shopify or a marketplace rejects them.

> **What a valid check digit means.** It proves the number is well formed. It does not prove GS1 assigned the number or that it belongs to your brand. Products sold through retailers and marketplaces need GTINs licensed from GS1.

## Install

The package is not on the npm registry yet. Build it from source:

```bash
git clone https://github.com/Ecomwith/gtin-barcode-validator.git
cd gtin-barcode-validator
npm install   # also builds dist/
npm link      # optional: puts the gtin-validate command on your PATH
```

Or copy `src/index.ts` into your project; it is one file with no imports.

Requires Node.js 18 or later. The package has no runtime dependencies.

## Library

```ts
import { validate, isValid, computeCheckDigit, complete, toGtin14, upcToEan13 } from 'gtin-barcode-validator';

validate('036000291452');
// { valid: true, digits: '036000291452', format: 'GTIN-12',
//   expectedCheckDigit: 2, actualCheckDigit: 2, reason: 'ok' }

validate('036000291453').reason;   // 'wrong_check_digit' (expected 2)
isValid('4 006381 333931');        // true; spaces and hyphens are ignored
computeCheckDigit('03600029145');  // 2
complete('03600029145');           // '036000291452'
toGtin14('036000291452');          // '00036000291452'
upcToEan13('036000291452');        // '0036000291452'
```

| Function | Returns |
| --- | --- |
| `validate(code)` | Full result with `format`, expected and actual check digit, and a `reason`: `ok`, `not_numeric`, `unsupported_length` or `wrong_check_digit` |
| `isValid(code)` | `boolean` |
| `computeCheckDigit(body)` | The check digit for a 7, 11, 12, 13 or 17-digit body |
| `complete(body)` | The body with its check digit appended |
| `checkDigitSteps(body)` | Each digit with its weight (3 or 1) and product, for showing the arithmetic |
| `toGtin14(code)` | A valid GTIN-8/12/13/14 left-padded to 14 digits |
| `upcToEan13(code)` | A valid UPC-A as EAN-13 |

## CLI

```bash
gtin-validate 036000291452 4006381333931
# 036000291452   VALID    GTIN-12  ok
# 4006381333931  VALID    GTIN-13  ok

gtin-validate --complete 03600029145
# 036000291452

cat gtins.txt | gtin-validate   # one code per line; exit code 1 if any is invalid
```

## How the check digit works

Drop the last digit. Starting from the right of what is left, multiply the digits by 3, 1, 3, 1, … and add the products. The check digit is the number that brings the total up to the next multiple of 10.

For a step-by-step calculator that shows this arithmetic, see the [Ecomwith GTIN check-digit calculator](https://ecomwith.com/tools/gtin/check-digit). To generate test barcodes as SVG or PNG, use the [GTIN barcode tool](https://ecomwith.com/tools/gtin). For which code to use on Shopify, see [GTIN vs UPC vs EAN for Shopify](https://ecomwith.com/blog/gtin-upc-ean-shopify).

## Development

```bash
npm install
npm test   # builds with tsc, then runs node:test
```

## License

MIT © Ecomwith
