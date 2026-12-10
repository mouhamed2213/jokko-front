import { useEffect, useRef } from "react";
import { normalizeBarcodeValue, normalizeScannerKey } from "../utils/barcode";

interface UseBarcodeScannerOptions {
  /** Active ou suspend l'écoute de la douchette USB/Bluetooth */
  enabled?: boolean;
  /** Callback appelé dès qu'un code complet est scanné */
  onScan: (code: string) => void;
  /** Longueur minimale d'un code-barres (par défaut 4 caractères) */
  minLength?: number;
  /** Délai maximal (ms) entre deux caractères d'une rafale douchette (par défaut 65 ms) */
  maxIntervalMs?: number;
}

/**
 * Écoute les scans d'une douchette USB / Bluetooth (mode clavier HID) sur la page active.
 * - Détecte uniquement les rafales rapides suivies de Entrée (ne perturbe pas la saisie humaine).
 * - Se met automatiquement en pause si un champ texte (<input>, <textarea>, <select>) est focusé.
 */
export function useBarcodeScanner({
  enabled = true,
  onScan,
  minLength = 4,
  maxIntervalMs = 65,
}: UseBarcodeScannerOptions) {
  const onScanRef = useRef(onScan);
  useEffect(() => {
    onScanRef.current = onScan;
  }, [onScan]);

  useEffect(() => {
    if (!enabled) return;

    let buffer = "";
    let lastKeyAt = 0;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.ctrlKey || event.altKey || event.metaKey) return;

      const target = event.target as HTMLElement | null;
      const tag = target?.tagName?.toLowerCase();
      if (
        tag === "input" ||
        tag === "textarea" ||
        tag === "select" ||
        target?.isContentEditable
      ) {
        return;
      }

      const now = Date.now();
      if (lastKeyAt && now - lastKeyAt > maxIntervalMs) {
        buffer = "";
      }

      if (event.key === "Enter") {
        const scanned = normalizeBarcodeValue(buffer);
        buffer = "";
        lastKeyAt = 0;
        if (scanned.length >= minLength) {
          event.preventDefault();
          onScanRef.current(scanned);
        }
        return;
      }

      const char = normalizeScannerKey(event.key, event.code);
      if (char) {
        buffer += char;
        lastKeyAt = now;
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [enabled, minLength, maxIntervalMs]);
}
