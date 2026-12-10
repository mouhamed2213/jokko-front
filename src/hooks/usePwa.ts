import { useEffect, useSyncExternalStore } from "react";
import {
  isInstallPromptDismissedRecently,
  isIosSafariUserAgent,
  isRunningStandalone,
  PWA_DISMISS_STORAGE_KEY,
} from "../utils/pwa";

export interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed"; platform: string }>;
}

type PwaState = {
  deferredPrompt: BeforeInstallPromptEvent | null;
  isStandalone: boolean;
  isIosSafari: boolean;
  isOnline: boolean;
  bannerDismissed: boolean;
  waitingWorker: ServiceWorker | null;
};

let initialized = false;
let swRegistration: ServiceWorkerRegistration | null = null;
const listeners = new Set<() => void>();

let state: PwaState = {
  deferredPrompt: null,
  isStandalone: isRunningStandalone(),
  isIosSafari:
    typeof navigator !== "undefined"
      ? isIosSafariUserAgent(navigator.userAgent)
      : false,
  isOnline: typeof navigator !== "undefined" ? navigator.onLine : true,
  bannerDismissed:
    typeof window !== "undefined"
      ? isInstallPromptDismissedRecently(
          localStorage.getItem(PWA_DISMISS_STORAGE_KEY),
        )
      : false,
  waitingWorker: null,
};

function setState(patch: Partial<PwaState>) {
  state = { ...state, ...patch };
  listeners.forEach((l) => l());
}

function initPwaListeners() {
  if (initialized || typeof window === "undefined") return;
  initialized = true;

  window.addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault();
    setState({
      deferredPrompt: e as BeforeInstallPromptEvent,
      isStandalone: isRunningStandalone(),
    });
  });

  window.addEventListener("appinstalled", () => {
    setState({ deferredPrompt: null, isStandalone: true });
  });

  window.addEventListener("online", () => setState({ isOnline: true }));
  window.addEventListener("offline", () => setState({ isOnline: false }));

  // Enregistrement du Service Worker uniquement en production (évite tout conflit HMR en dev)
  if ("serviceWorker" in navigator && import.meta.env.PROD) {
    window.addEventListener("load", () => {
      navigator.serviceWorker
        .register("/sw.js")
        .then((reg) => {
          swRegistration = reg;
          if (reg.waiting) {
            setState({ waitingWorker: reg.waiting });
          }

          reg.addEventListener("updatefound", () => {
            const installing = reg.installing;
            if (!installing) return;
            installing.addEventListener("statechange", () => {
              if (
                installing.state === "installed" &&
                navigator.serviceWorker.controller
              ) {
                setState({ waitingWorker: installing });
              }
            });
          });
        })
        .catch(() => {
          // Échec silencieux si environnement bloqué (ex: navigation privée restrictive)
        });
    });

    let refreshing = false;
    navigator.serviceWorker.addEventListener("controllerchange", () => {
      if (refreshing) return;
      refreshing = true;
      window.location.reload();
    });
  }
}

export async function triggerPwaInstall(): Promise<
  "accepted" | "dismissed" | "unavailable"
> {
  const promptEvent = state.deferredPrompt;
  if (!promptEvent) return "unavailable";

  await promptEvent.prompt();
  const choice = await promptEvent.userChoice;
  setState({ deferredPrompt: null });
  return choice.outcome;
}

export function dismissPwaInstallBanner() {
  try {
    localStorage.setItem(PWA_DISMISS_STORAGE_KEY, String(Date.now()));
  } catch {
    // ignore storage errors
  }
  setState({ bannerDismissed: true });
}

export function applyPwaUpdate() {
  const waiting = state.waitingWorker ?? swRegistration?.waiting;
  if (!waiting) {
    window.location.reload();
    return;
  }
  waiting.postMessage({ type: "SKIP_WAITING" });
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function getSnapshot() {
  return state;
}

export function usePwa() {
  useEffect(() => {
    initPwaListeners();
  }, []);

  const snap = useSyncExternalStore(subscribe, getSnapshot, getSnapshot);

  const canPromptNativeInstall = !snap.isStandalone && Boolean(snap.deferredPrompt);
  const canShowIosInstallGuide = !snap.isStandalone && snap.isIosSafari;
  const canInstall = canPromptNativeInstall || canShowIosInstallGuide;

  return {
    ...snap,
    canInstall,
    canPromptNativeInstall,
    canShowIosInstallGuide,
    updateAvailable: Boolean(snap.waitingWorker),
    install: triggerPwaInstall,
    dismissBanner: dismissPwaInstallBanner,
    applyUpdate: applyPwaUpdate,
  };
}
