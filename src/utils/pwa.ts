export const PWA_DISMISS_STORAGE_KEY = "jokko_pwa_install_dismissed_at";
export const PWA_DISMISS_COOLDOWN_MS = 7 * 24 * 60 * 60 * 1000; // 7 jours

/**
 * Détecte si l'appareil est un iPhone/iPad sous Safari (pas Chrome/Firefox iOS).
 * Sur iOS Safari, l'installation PWA passe par le bouton Partager -> "Sur l'écran d'accueil".
 */
export function isIosSafariUserAgent(userAgent: string): boolean {
  const ua = userAgent.toLowerCase();
  const isIos = /iphone|ipad|ipod/.test(ua);
  const isWebKit = /webkit/.test(ua);
  const isOtherIosBrowser = /crios|fxios|edgios|opios/.test(ua);
  return isIos && isWebKit && !isOtherIosBrowser;
}

/**
 * Vérifie si la bannière d'installation a été fermée récemment (< 7 jours).
 */
export function isInstallPromptDismissedRecently(
  dismissedAtRaw: string | null,
  nowMs: number = Date.now(),
): boolean {
  if (!dismissedAtRaw) return false;
  const ts = Number(dismissedAtRaw);
  if (!Number.isFinite(ts) || ts <= 0) return false;
  return nowMs - ts < PWA_DISMISS_COOLDOWN_MS;
}

/**
 * Détermine si l'application tourne déjà en mode PWA installée (standalone).
 */
export function isRunningStandalone(): boolean {
  if (typeof window === "undefined") return false;
  const matchStandalone =
    typeof window.matchMedia === "function" &&
    window.matchMedia("(display-mode: standalone)").matches;
  const iosStandalone = Boolean(
    (window.navigator as Navigator & { standalone?: boolean }).standalone,
  );
  return matchStandalone || iosStandalone;
}
