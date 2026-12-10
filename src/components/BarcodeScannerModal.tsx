import { Camera, Loader2, ScanBarcode, X } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";
import { normalizeBarcodeValue, playScanBeep } from "../utils/barcode";

interface BarcodeScannerModalProps {
  title?: string;
  subtitle?: string;
  /** En mode continu (Caisse), la modale reste ouverte pour enchaîner plusieurs articles */
  continuous?: boolean;
  onScan: (code: string) => void;
  onClose: () => void;
}

export function BarcodeScannerModal({
  title = "Scanner un code-barres",
  subtitle = "Placez le code-barres dans le cadre face à la caméra arrière.",
  continuous = false,
  onScan,
  onClose,
}: BarcodeScannerModalProps) {
  const rawId = useId();
  const readerId = `jokko-barcode-${rawId.replace(/[^a-zA-Z0-9_-]/g, "")}`;
  const [starting, setStarting] = useState(true);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [lastScanned, setLastScanned] = useState<string | null>(null);
  const [manualCode, setManualCode] = useState("");

  const onScanRef = useRef(onScan);
  const onCloseRef = useRef(onClose);
  const lastCodeRef = useRef<{ code: string; at: number }>({ code: "", at: 0 });

  useEffect(() => {
    onScanRef.current = onScan;
    onCloseRef.current = onClose;
  }, [onScan, onClose]);

  useEffect(() => {
    let cancelled = false;
    let scannerInstance: {
      stop: () => Promise<void>;
      clear: () => void;
      isScanning?: boolean;
    } | null = null;

    const startCamera = async () => {
      try {
        const { Html5Qrcode, Html5QrcodeSupportedFormats } = await import(
          "html5-qrcode"
        );
        if (cancelled) return;

        const scanner = new Html5Qrcode(readerId, {
          formatsToSupport: [
            Html5QrcodeSupportedFormats.EAN_13,
            Html5QrcodeSupportedFormats.EAN_8,
            Html5QrcodeSupportedFormats.UPC_A,
            Html5QrcodeSupportedFormats.UPC_E,
            Html5QrcodeSupportedFormats.CODE_128,
            Html5QrcodeSupportedFormats.CODE_39,
            Html5QrcodeSupportedFormats.ITF,
            Html5QrcodeSupportedFormats.QR_CODE,
          ],
          verbose: false,
        });
        scannerInstance = scanner;

        await scanner.start(
          { facingMode: "environment" },
          {
            fps: 12,
            qrbox: { width: 250, height: 140 },
            aspectRatio: 1.333,
          },
          (decodedText: string) => {
            const code = normalizeBarcodeValue(decodedText);
            if (!code) return;

            const now = Date.now();
            // Anti-double scan (1,3 s sur le même code)
            if (
              lastCodeRef.current.code === code &&
              now - lastCodeRef.current.at < 1300
            ) {
              return;
            }
            lastCodeRef.current = { code, at: now };
            setLastScanned(code);
            playScanBeep(true);
            onScanRef.current(code);

            if (!continuous) {
              void scanner
                .stop()
                .catch(() => {})
                .finally(() => {
                  try {
                    scanner.clear();
                  } catch {
                    // ignore
                  }
                  onCloseRef.current();
                });
            }
          },
          () => {
            // Frame sans code détecté : comportement normal, on ignore
          },
        );

        if (!cancelled) {
          setStarting(false);
        }
      } catch (err: unknown) {
        if (cancelled) return;
        setStarting(false);
        const message =
          err instanceof Error ? err.message.toLowerCase() : String(err);
        if (message.includes("permission") || message.includes("notallowed")) {
          setCameraError(
            "Accès caméra refusé. Autorisez la caméra dans votre navigateur ou saisissez le code ci-dessous.",
          );
        } else if (message.includes("notfound") || message.includes("device")) {
          setCameraError(
            "Aucune caméra détectée sur cet appareil. Utilisez une douchette USB ou saisissez le code ci-dessous.",
          );
        } else {
          setCameraError(
            "Impossible de démarrer la caméra. Saisissez le code-barres manuellement ci-dessous.",
          );
        }
      }
    };

    void startCamera();

    return () => {
      cancelled = true;
      if (scannerInstance) {
        const inst = scannerInstance;
        void inst
          .stop()
          .catch(() => {})
          .finally(() => {
            try {
              inst.clear();
            } catch {
              // ignore
            }
          });
      }
    };
  }, [readerId, continuous]);

  const handleManualConfirm = () => {
    const code = normalizeBarcodeValue(manualCode);
    if (!code) return;
    playScanBeep(true);
    onScan(code);
    setManualCode("");
    if (!continuous) {
      onClose();
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/70 p-3 sm:p-4">
      <div className="w-full max-w-md overflow-hidden rounded-2xl bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b bg-slate-900 px-5 py-4 text-white">
          <div className="flex items-center gap-2.5">
            <ScanBarcode size={20} className="text-emerald-400" />
            <div>
              <h3 className="text-base font-bold">{title}</h3>
              <p className="text-xs text-slate-300">{subtitle}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-300 hover:bg-white/10 hover:text-white"
            aria-label="Fermer le scanner"
          >
            <X size={20} />
          </button>
        </div>

        <div className="space-y-4 p-4 sm:p-5">
          {/* Zone caméra */}
          <div className="relative overflow-hidden rounded-xl bg-slate-950 min-h-[240px]">
            <div id={readerId} className="w-full" />
            {starting && !cameraError && (
              <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-slate-950/90 text-white">
                <Loader2 size={28} className="animate-spin text-emerald-400" />
                <p className="text-xs text-slate-300">
                  Activation de la caméra...
                </p>
              </div>
            )}
            {cameraError && (
              <div className="flex min-h-[200px] flex-col items-center justify-center gap-2 p-5 text-center text-white">
                <Camera size={28} className="text-amber-400" />
                <p className="text-xs leading-relaxed text-slate-200">
                  {cameraError}
                </p>
              </div>
            )}
          </div>

          {lastScanned && continuous && (
            <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2 text-center text-xs font-semibold text-emerald-800">
              Dernier code lu : <span className="font-mono">{lastScanned}</span>
            </div>
          )}

          {/* Repli saisie manuelle / douchette (div + type="button" pour éviter tout <form> imbriqué) */}
          <div className="flex gap-2">
            <input
              type="text"
              value={manualCode}
              onChange={(e) => setManualCode(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  e.stopPropagation();
                  handleManualConfirm();
                }
              }}
              placeholder="Ou saisir le code manuellement..."
              className="min-w-0 flex-1 rounded-xl border border-slate-300 px-3.5 py-2 text-sm outline-none focus:border-jokko"
            />
            <button
              type="button"
              onClick={handleManualConfirm}
              disabled={!manualCode.trim()}
              className="shrink-0 rounded-xl bg-jokko px-4 py-2 text-xs font-semibold text-white hover:bg-jokko-deep disabled:opacity-50"
            >
              Valider
            </button>
          </div>

          {continuous && (
            <button
              type="button"
              onClick={onClose}
              className="w-full rounded-xl border border-slate-300 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Terminer le scan
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
