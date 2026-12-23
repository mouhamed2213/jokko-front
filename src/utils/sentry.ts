import * as Sentry from "@sentry/react";

const IGNORED_ERROR_PATTERNS: readonly RegExp[] = [
  /ResizeObserver loop/i,
  /^Network Error$/i,
  /^Failed to fetch$/i,
  /^Load failed$/i,
  /AbortError/i,
  /chrome-extension:\/\//i,
  /moz-extension:\/\//i,
];

let frontendSentryActive = false;

export function shouldEnableFrontendSentry(
  dsn: string | undefined,
  isProd: boolean,
): boolean {
  const trimmed = (dsn ?? "").trim();
  return isProd && trimmed.length > 0 && /^https?:\/\//i.test(trimmed);
}

export function shouldIgnoreBrowserError(message: string | undefined): boolean {
  if (!message) return false;
  return IGNORED_ERROR_PATTERNS.some((pattern) => pattern.test(message));
}

export function initFrontendSentry(): boolean {
  if (frontendSentryActive) return true;

  const metaEnv =
    typeof import.meta !== "undefined"
      ? (import.meta as { env?: Record<string, string | boolean | undefined> }).env
      : undefined;
  const dsn =
    typeof metaEnv?.VITE_SENTRY_DSN === "string" ? metaEnv.VITE_SENTRY_DSN : "";
  const isProd = Boolean(metaEnv?.PROD);
  const environment =
    typeof metaEnv?.VITE_SENTRY_ENVIRONMENT === "string" &&
    metaEnv.VITE_SENTRY_ENVIRONMENT.trim()
      ? metaEnv.VITE_SENTRY_ENVIRONMENT.trim()
      : "production";

  if (!shouldEnableFrontendSentry(dsn, isProd)) {
    return false;
  }

  try {
    Sentry.init({
      dsn: dsn.trim(),
      environment,
      tracesSampleRate: 0,
      replaysSessionSampleRate: 0,
      replaysOnErrorSampleRate: 0,
      beforeSend(event, hint) {
        const original = hint?.originalException;
        const message =
          original instanceof Error
            ? original.message
            : typeof original === "string"
              ? original
              : event.message;
        if (shouldIgnoreBrowserError(message)) {
          return null;
        }
        return event;
      },
    });
    frontendSentryActive = true;
    return true;
  } catch {
    return false;
  }
}

export function captureClientException(
  error: unknown,
  extras?: Record<string, unknown>,
): void {
  if (!frontendSentryActive) return;
  try {
    Sentry.withScope((scope) => {
      if (extras) {
        scope.setExtras(extras);
      }
      Sentry.captureException(error);
    });
  } catch {
    // Dégradation gracieuse si Sentry est bloqué ou indisponible
  }
}
