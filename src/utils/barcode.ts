import type { Product } from "../types/index";

/**
 * Normalise une touche clavier reçue d'une douchette USB/Bluetooth.
 * Sur un PC en clavier AZERTY français, une douchette configurée en QWERTY
 * envoie `& é " ' ( - è _ ç à` au lieu de `1 2 3 4 5 6 7 8 9 0`.
 * Lire `code` (`Digit0`–`Digit9` / `Numpad0`–`Numpad9`) garantit les vrais chiffres.
 */
export function normalizeScannerKey(key: string, code?: string): string | null {
  if (code) {
    const digitMatch = /^(?:Digit|Numpad)([0-9])$/.exec(code);
    if (digitMatch) {
      return digitMatch[1];
    }
  }
  if (key.length === 1 && /^[\x21-\x7E]$/.test(key)) {
    return key;
  }
  return null;
}

export function normalizeBarcodeValue(raw: string | null | undefined): string {
  if (!raw) return "";
  return String(raw)
    .replace(/[\r\n\t\s]+/g, "")
    .trim();
}

/**
 * Recherche instantanée d'un produit dans le catalogue local par code-barres
 * (correspondance exacte sur `barcode` en priorité, puis repli sur `reference`).
 */
export function findProductByBarcode<
  T extends Pick<Product, "barcode" | "reference">,
>(products: T[], rawCode: string): T | undefined {
  const code = normalizeBarcodeValue(rawCode);
  if (!code) return undefined;

  const exactBarcode = products.find(
    (p) => p.barcode && normalizeBarcodeValue(p.barcode) === code,
  );
  if (exactBarcode) return exactBarcode;

  const lower = code.toLowerCase();
  return products.find(
    (p) => p.reference && normalizeBarcodeValue(p.reference).toLowerCase() === lower,
  );
}

/**
 * Petit bip sonore discret via Web Audio API (aucun fichier audio requis).
 */
export function playScanBeep(success = true): void {
  if (typeof window === "undefined") return;
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.value = success ? 1180 : 340;
    gain.gain.value = 0.08;
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + (success ? 0.09 : 0.18));
    window.setTimeout(() => {
      void ctx.close().catch(() => {});
    }, 300);
  } catch {
    // Ignore si l'audio est bloqué par le navigateur
  }
}
