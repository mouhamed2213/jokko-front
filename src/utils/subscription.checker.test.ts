import test from "node:test";
import assert from "node:assert/strict";
import type { SubscriptionInfo } from "../types/index.ts";
import { hasFeature, hasFeatures } from "./subscription.checker.ts";

const makeSub = (
  features: SubscriptionInfo["features"],
): SubscriptionInfo => ({
  id: 1,
  status: "ACTIVE",
  endDate: null,
  plan: { code: "PRO", name: "Pro" },
  limits: {
    sales: null,
    products: null,
    customers: null,
    users: null,
    stores: null,
    suppliers: null,
  },
  features,
});

test("hasFeature returns true when feature is included in subscription", () => {
  const sub = makeSub(["EXPORT_PDF", "EXPORT_EXCEL", "MULTI_STORE"]);

  assert.equal(hasFeature(sub, "EXPORT_PDF"), true);
  assert.equal(hasFeature(sub, "ACCOUNTING"), false);
});

test("hasFeature returns false when subscription is null or undefined", () => {
  assert.equal(
    hasFeature(null as unknown as SubscriptionInfo, "EXPORT_PDF"),
    false,
  );
  assert.equal(
    hasFeature(undefined as unknown as SubscriptionInfo, "EXPORT_PDF"),
    false,
  );
});

test("hasFeatures returns mapping of all features with boolean flags", () => {
  const sub = makeSub(["EXPORT_PDF", "LOW_STOCK_ALERT"]);

  const map = hasFeatures(sub);
  assert.equal(map.exportPdf, true);
  assert.equal(map.lowStockAlert, true);
  assert.equal(map.accounting, false);
});
