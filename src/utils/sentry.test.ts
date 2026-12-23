import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  shouldEnableFrontendSentry,
  shouldIgnoreBrowserError,
} from "./sentry.ts";

describe("frontend sentry helpers", () => {
  it("enables Sentry strictly in production with a valid HTTP(S) DSN", () => {
    assert.equal(
      shouldEnableFrontendSentry("https://abc@o123.ingest.sentry.io/789", true),
      true,
    );
    assert.equal(
      shouldEnableFrontendSentry("https://abc@o123.ingest.sentry.io/789", false),
      false,
    );
    assert.equal(shouldEnableFrontendSentry("", true), false);
    assert.equal(shouldEnableFrontendSentry("not-a-url", true), false);
  });

  it("filters transient offline and noisy browser extension errors", () => {
    assert.equal(shouldIgnoreBrowserError("ResizeObserver loop completed with undelivered notifications."), true);
    assert.equal(shouldIgnoreBrowserError("Network Error"), true);
    assert.equal(shouldIgnoreBrowserError("Failed to fetch"), true);
    assert.equal(shouldIgnoreBrowserError("AbortError: The user aborted a request."), true);
    assert.equal(shouldIgnoreBrowserError("Cannot read properties of undefined (reading 'price')"), false);
  });
});
