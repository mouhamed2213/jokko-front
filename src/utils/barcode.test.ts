import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  findProductByBarcode,
  normalizeBarcodeValue,
  normalizeScannerKey,
} from "./barcode.ts";

describe("barcode utils", () => {
  it("extracts true digits from Digit/Numpad codes even on AZERTY keyboards", () => {
    assert.equal(normalizeScannerKey("&", "Digit1"), "1");
    assert.equal(normalizeScannerKey("é", "Digit2"), "2");
    assert.equal(normalizeScannerKey("à", "Digit0"), "0");
    assert.equal(normalizeScannerKey("7", "Numpad7"), "7");
    assert.equal(normalizeScannerKey("A", "KeyA"), "A");
    assert.equal(normalizeScannerKey("Shift", "ShiftLeft"), null);
  });

  it("normalizes scanned barcode values cleanly", () => {
    assert.equal(normalizeBarcodeValue("  6130123456789\r\n "), "6130123456789");
    assert.equal(normalizeBarcodeValue(""), "");
    assert.equal(normalizeBarcodeValue(null), "");
  });

  it("finds product by exact barcode first and falls back to reference", () => {
    const catalog = [
      { id: 1, barcode: "6130123456789", reference: "HUI-1L" },
      { id: 2, barcode: null, reference: "RIZ-25KG" },
    ];

    assert.equal(findProductByBarcode(catalog, "6130123456789")?.id, 1);
    assert.equal(findProductByBarcode(catalog, "riz-25kg")?.id, 2);
    assert.equal(findProductByBarcode(catalog, "9999999999999"), undefined);
  });
});
