import {
  AlertTriangle,
  Ban,
  Bell,
  CheckCircle2,
  Wifi,
  WifiOff,
  X,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useNotifications } from "../hooks/useNotifications";

export default function NotificationBell() {
  const { alerts, connected } = useNotifications();
  const [open, setOpen] = useState(false);
  const panelRef = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (panelRef.current && !panelRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  const hasAlerts = alerts.total > 0;

  return (
    <div className="relative" ref={panelRef}>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label={
          hasAlerts
            ? `Alertes de stock (${alerts.total})`
            : "Alertes de stock"
        }
        aria-expanded={open}
        className="relative flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-700 transition-colors duration-150 hover:bg-slate-50 hover:text-slate-900"
      >
        <Bell size={18} strokeWidth={1.75} />

        {hasAlerts && (
          <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-red-600 px-1 text-[11px] font-semibold tabular-nums text-white">
            {alerts.total > 9 ? "9+" : alerts.total}
          </span>
        )}

        <span
          title={connected ? "Connexion temps réel active" : "Reconnexion..."}
          className={`absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full border-2 border-white ${
            connected ? "bg-jokko" : "bg-slate-400"
          }`}
        />
      </button>

      {open && (
        <div className="fixed inset-x-4 top-18 z-50 mx-auto max-w-sm overflow-hidden rounded-xl border border-slate-200 bg-white shadow-lg sm:absolute sm:inset-x-auto sm:right-0 sm:top-12 sm:mx-0 sm:w-80">
          <div className="flex items-center justify-between bg-ink px-4 py-3 text-white">
            <div className="flex items-center gap-2">
              <Bell size={15} strokeWidth={1.75} />
              <span className="text-sm font-semibold">Alertes stock</span>
              {hasAlerts && (
                <span className="rounded bg-red-600 px-1.5 py-0.5 text-xs font-semibold tabular-nums">
                  {alerts.total}
                </span>
              )}
            </div>
            <div className="flex items-center gap-2">
              {connected ? (
                <span className="inline-flex items-center gap-1 text-xs text-emerald-300">
                  <Wifi size={12} />
                  En direct
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 text-xs text-white/70">
                  <WifiOff size={12} />
                  Hors ligne
                </span>
              )}
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Fermer les alertes"
                className="ml-1 rounded p-1 text-white/75 transition-colors hover:bg-white/10 hover:text-white"
              >
                <X size={15} />
              </button>
            </div>
          </div>

          <div className="max-h-96 overflow-y-auto">
            {!hasAlerts ? (
              <div className="flex flex-col items-center gap-2.5 px-4 py-8 text-center">
                <div className="rounded-lg bg-emerald-50 p-2.5 text-jokko">
                  <CheckCircle2 size={20} strokeWidth={1.75} />
                </div>
                <div>
                  <p className="text-sm font-semibold text-slate-900">
                    Tout est en ordre
                  </p>
                  <p className="mt-0.5 text-xs text-slate-600">
                    Aucune rupture ni stock faible à signaler.
                  </p>
                </div>
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {alerts.outOfStock.length > 0 && (
                  <div>
                    <div className="flex items-center gap-2 bg-red-50 px-4 py-2">
                      <Ban size={13} className="text-red-600" />
                      <span className="text-xs font-semibold text-red-800">
                        Rupture ({alerts.outOfStock.length})
                      </span>
                    </div>
                    {alerts.outOfStock.map((p) => (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => {
                          navigate(`/products?highlight=${p.id}`);
                          setOpen(false);
                        }}
                        className="flex w-full items-center justify-between px-4 py-2.5 text-left transition-colors hover:bg-red-50/70"
                      >
                        <div className="flex min-w-0 items-center gap-2.5">
                          <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-red-100 text-xs font-semibold text-red-700">
                            {p.name.charAt(0).toUpperCase()}
                          </div>
                          <span className="truncate text-sm font-medium text-slate-900">
                            {p.name}
                          </span>
                        </div>
                        <span className="ml-2 shrink-0 rounded bg-red-100 px-2 py-0.5 text-xs font-semibold tabular-nums text-red-700">
                          0 unité
                        </span>
                      </button>
                    ))}
                  </div>
                )}

                {alerts.lowStock.length > 0 && (
                  <div>
                    <div className="flex items-center gap-2 bg-amber-50 px-4 py-2">
                      <AlertTriangle size={13} className="text-amber-700" />
                      <span className="text-xs font-semibold text-amber-900">
                        Stock faible ({alerts.lowStock.length})
                      </span>
                    </div>
                    {alerts.lowStock.map((p) => (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => {
                          navigate(`/products?highlight=${p.id}`);
                          setOpen(false);
                        }}
                        className="flex w-full items-center justify-between px-4 py-2.5 text-left transition-colors hover:bg-amber-50/70"
                      >
                        <div className="flex min-w-0 items-center gap-2.5">
                          <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-amber-100 text-xs font-semibold text-amber-800">
                            {p.name.charAt(0).toUpperCase()}
                          </div>
                          <span className="truncate text-sm font-medium text-slate-900">
                            {p.name}
                          </span>
                        </div>
                        <span className="ml-2 shrink-0 rounded bg-amber-100 px-2 py-0.5 text-xs font-semibold tabular-nums text-amber-800">
                          {p.quantity} restant{p.quantity > 1 ? "s" : ""}
                        </span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>

          {hasAlerts && (
            <div className="space-y-2 border-t border-slate-200 px-4 py-3">
              <button
                type="button"
                onClick={() => {
                  navigate("/products");
                  setOpen(false);
                }}
                className="w-full rounded-lg bg-jokko py-2 text-xs font-semibold text-white transition-colors hover:bg-jokko-deep"
              >
                Gérer le stock
              </button>
              {alerts.lastUpdate && (
                <p className="text-center text-xs text-slate-600">
                  Mis à jour à {alerts.lastUpdate.toLocaleTimeString("fr-FR")}
                </p>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
