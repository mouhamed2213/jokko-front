import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  isInstallPromptDismissedRecently,
  isIosSafariUserAgent,
  PWA_DISMISS_COOLDOWN_MS,
} from "./pwa.ts";

describe("pwa utils", () => {
  it("identifies iOS Safari user agents accurately while excluding Chrome/Firefox on iOS", () => {
    const iosSafari =
      "Mozilla/5.0 (iPhone; CPU iPhone OS 17_4 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.4 Mobile/15E148 Safari/604.1";
    const iosChrome =
      "Mozilla/5.0 (iPhone; CPU iPhone OS 17_4 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/123.0.6312.52 Mobile/15E148 Safari/604.1";
    const androidChrome =
      "Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/123.0.0.0 Mobile Safari/537.36";

    assert.equal(isIosSafariUserAgent(iosSafari), true);
    assert.equal(isIosSafariUserAgent(iosChrome), false);
    assert.equal(isIosSafariUserAgent(androidChrome), false);
  });

  it("enforces 7-day cooldown on dismissed install banner", () => {
    const now = 1_800_000_000_000;
    assert.equal(isInstallPromptDismissedRecently(null, now), false);
    assert.equal(isInstallPromptDismissedRecently("invalid", now), false);
    assert.equal(
      isInstallPromptDismissedRecently(String(now - 60_000), now),
      true,
    );
    assert.equal(
      isInstallPromptDismissedRecently(
        String(now - PWA_DISMISS_COOLDOWN_MS - 1_000),
        now,
      ),
      false,
    );
  });
});
