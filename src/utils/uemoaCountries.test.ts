import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  formatInternationalPhone,
  getCountryConfig,
  parseInternationalPhone,
  UEMOA_COUNTRIES,
  validatePhoneForCountry,
} from "./uemoaCountries.ts";

describe("uemoaCountries utils", () => {
  it("lists all 8 UEMOA countries with Senegal as default plus OTHER", () => {
    assert.equal(UEMOA_COUNTRIES[0].code, "SN");
    assert.equal(UEMOA_COUNTRIES[0].dialCode, "+221");
    assert.equal(UEMOA_COUNTRIES.length, 9);
    assert.equal(getCountryConfig().code, "SN");
    assert.equal(getCountryConfig("CI").dialCode, "+225");
  });

  it("parses international, 00-prefixed, non-UEMOA, and local phone numbers", () => {
    assert.deepEqual(parseInternationalPhone("+221 77 123 45 67"), {
      countryCode: "SN",
      nationalNumber: "77 123 45 67",
    });
    assert.deepEqual(parseInternationalPhone("00225 07 12 34 56 78"), {
      countryCode: "CI",
      nationalNumber: "07 12 34 56 78",
    });
    assert.deepEqual(parseInternationalPhone("+33 6 12 34 56 78"), {
      countryCode: "OTHER",
      nationalNumber: "+33 6 12 34 56 78",
    });
    assert.deepEqual(parseInternationalPhone("77 123 45 67"), {
      countryCode: "SN",
      nationalNumber: "77 123 45 67",
    });
    assert.deepEqual(parseInternationalPhone("", "ML"), {
      countryCode: "ML",
      nationalNumber: "",
    });
  });

  it("formats international phone without duplicating dial codes", () => {
    assert.equal(
      formatInternationalPhone("SN", "77 123 45 67"),
      "+221 77 123 45 67",
    );
    assert.equal(
      formatInternationalPhone("SN", "+221 77 123 45 67"),
      "+221 77 123 45 67",
    );
    assert.equal(
      formatInternationalPhone("CI", "07 12 34 56 78"),
      "+225 07 12 34 56 78",
    );
    assert.equal(formatInternationalPhone("SN", "   "), "");
  });

  it("validates phone lengths per UEMOA country", () => {
    assert.equal(validatePhoneForCountry("SN", "+221 77 123 45 67").valid, true);
    assert.equal(validatePhoneForCountry("SN", "+221 77 123").valid, false);
    assert.equal(
      validatePhoneForCountry("CI", "+225 07 12 34 56 78").valid,
      true,
    );
    assert.equal(
      validatePhoneForCountry("CI", "+225 07 12 34 56").valid,
      false,
    );
    assert.equal(validatePhoneForCountry("ML", "+223 70 12 34 56").valid, true);
    assert.equal(
      validatePhoneForCountry("BJ", "+229 01 97 12 34 56").valid,
      true,
    );
    assert.equal(
      validatePhoneForCountry("OTHER", "+33 6 12 34 56 78").valid,
      true,
    );
  });
});
