import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  getApiErrorCode,
  getApiErrorMessage,
  getApiErrorStatus,
} from "./apiError.ts";

describe("apiError helpers", () => {
  it("extracts axios response.data.message first, then error, then message, then fallback", () => {
    assert.equal(
      getApiErrorMessage({ response: { data: { message: "Stock insuffisant" } } }),
      "Stock insuffisant",
    );
    assert.equal(
      getApiErrorMessage({ response: { data: { error: "Accès refusé" } } }),
      "Accès refusé",
    );
    assert.equal(getApiErrorMessage(new Error("Network Error")), "Network Error");
    assert.equal(getApiErrorMessage(null, "Erreur par défaut"), "Erreur par défaut");
  });

  it("extracts HTTP status and error code safely", () => {
    const err = { response: { status: 403, data: { code: "PLAN_REQUIRED" } } };
    assert.equal(getApiErrorStatus(err), 403);
    assert.equal(getApiErrorCode(err), "PLAN_REQUIRED");
    assert.equal(getApiErrorStatus("boom"), undefined);
    assert.equal(getApiErrorCode(undefined), undefined);
  });
});
