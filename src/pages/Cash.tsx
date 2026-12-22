import { Download, Lock, TrendingDown, TrendingUp, Wallet, X } from "lucide-react";
import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import { PaymentSplitInput } from "../components/PaymentSplitInput";
import { CashHistorySection } from "../features/cash/components/CashHistorySection";
import {
  ClosureSummaryCard,
  type ClosureSummary,
} from "../features/cash/components/ClosureSummaryCard";
import {
  getMethodBreakdown,
  METHOD_CONFIG,
  MethodIcon,
} from "../features/cash/constants";
import { useAuth } from "../contexts/AuthContext";
import { useSubscription } from "../hooks/useSubscription";
import {
  addCashTransaction,
  closeCash,
  getCashById,
  getCashHistory,
  getCurrentCash,
  openCash,
} from "../services/index";
import type {
  CashRegister,
  CashTransaction,
  SubscriptionInfo,
} from "../types/index";
import { getApiErrorMessage } from "../utils/apiError";
import { formatMoney } from "../utils/format";
import type { PaymentSplit } from "../utils/paymentMethods";
import { hasFeatures } from "../utils/subscription.checker";

export default function Cash() {
  const { user } = useAuth();
  const [cashState, setCashState] = useState<{
    open: boolean;
    cashRegister: CashRegister | null;
  }>({ open: false, cashRegister: null });
  const [history, setHistory] = useState<CashRegister[]>([]);
  const { subscription } = useSubscription();
  const [historyTotal, setHistoryTotal] = useState(0);
  const [historyPage, setHistoryPage] = useState(1);
  const [historyTotalPages, setHistoryTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [expandedSession, setExpandedSession] = useState<number | null>(null);
  const [sessionDetail, setSessionDetail] = useState<
    Record<number, CashRegister>
  >({});
  const [closureSummary, setClosureSummary] = useState<ClosureSummary | null>(null);

  const [openAmount, setOpenAmount] = useState("");
  const [openNote, setOpenNote] = useState("");
  const [showOpenForm, setShowOpenForm] = useState(false);
  const [showCloseModal, setShowCloseModal] = useState(false);
  const [closeCountedAmount, setCloseCountedAmount] = useState("");
  const [closeNote, setCloseNote] = useState("");
  const [showTxForm, setShowTxForm] = useState(false);
  const [txType, setTxType] = useState<"IN" | "OUT">("IN");
  const [txAmount, setTxAmount] = useState("");
  const [txLabel, setTxLabel] = useState("");
  const [txMethod, setTxMethod] = useState("CASH");
  const [txSplitMode, setTxSplitMode] = useState(false);
  const [txSplits, setTxSplits] = useState<PaymentSplit[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [isUpgradeModalOpen, setIsUpgradeModalOpen] = useState(false);

  const hasFeature = hasFeatures(subscription as SubscriptionInfo);

  const fetchData = async () => {
    try {
      const [current, hist] = await Promise.all([
        getCurrentCash(),
        getCashHistory({ page: historyPage, limit: 10 }),
      ]);
      setCashState(current);
      setHistory(hist.data || []);
      setHistoryTotal(hist.pagination?.total || 0);
      setHistoryTotalPages(hist.pagination?.totalPages || 1);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let active = true;
    Promise.all([
      getCurrentCash(),
      getCashHistory({ page: historyPage, limit: 10 }),
    ])
      .then(([current, hist]) => {
        if (!active) return;
        setCashState(current);
        setHistory(hist.data || []);
        setHistoryTotal(hist.pagination?.total || 0);
        setHistoryTotalPages(hist.pagination?.totalPages || 1);
      })
      .catch((e) => {
        console.error(e);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [historyPage]);

  const handleOpenCash = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!openAmount || Number(openAmount) < 0)
      return toast.error("Montant invalide");
    setSubmitting(true);
    try {
      await openCash({
        openingAmount: Number(openAmount),
        note: openNote || undefined,
      });
      toast.success("Caisse ouverte");
      setShowOpenForm(false);
      setOpenAmount("");
      setOpenNote("");
      await fetchData();
    } catch (error: unknown) {
      toast.error(getApiErrorMessage(error, "Erreur"));
    } finally {
      setSubmitting(false);
    }
  };

  const handleCloseCash = () => {
    if (!cashState.cashRegister) return;
    setCloseCountedAmount("");
    setCloseNote("");
    setShowCloseModal(true);
  };

  const handleConfirmCloseCash = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!cashState.cashRegister) return;
    const trimmedCounted = closeCountedAmount.trim();
    const countedValue =
      trimmedCounted !== "" ? Number(trimmedCounted) : undefined;
    if (
      countedValue !== undefined &&
      (!Number.isFinite(countedValue) || countedValue < 0)
    ) {
      toast.error("Montant compté invalide");
      return;
    }

    setSubmitting(true);
    try {
      const res = await closeCash(cashState.cashRegister.id, {
        note: closeNote.trim() || undefined,
        countedAmount: countedValue,
      });
      toast.success("Caisse fermée");
      setShowCloseModal(false);
      setCloseCountedAmount("");
      setCloseNote("");
      if (res.summary) setClosureSummary(res.summary);
      await fetchData();
    } catch (error: unknown) {
      const apiErr = error as { response?: { data?: { message?: string } } };
      toast.error(apiErr?.response?.data?.message || "Erreur");
    } finally {
      setSubmitting(false);
    }
  };

  const handleAddTx = async (e: React.FormEvent) => {
    e.preventDefault();
    const validSplits = txSplitMode
      ? txSplits.filter((s) => Number(s.amount) > 0)
      : undefined;
    const totalAmount = txSplitMode
      ? (validSplits || []).reduce((sum, s) => sum + Number(s.amount), 0)
      : Number(txAmount);

    if (!totalAmount || totalAmount <= 0 || !txLabel.trim()) {
      return toast.error("Montant et libellé obligatoires");
    }
    setSubmitting(true);
    try {
      await addCashTransaction({
        type: txType,
        amount: totalAmount,
        label: txLabel,
        paymentMethod: txSplitMode ? undefined : txMethod,
        payments: validSplits,
      });
      toast.success("Transaction enregistrée");
      setShowTxForm(false);
      setTxAmount("");
      setTxLabel("");
      setTxMethod("CASH");
      setTxSplitMode(false);
      setTxSplits([]);
      await fetchData();
    } catch (error: unknown) {
      toast.error(getApiErrorMessage(error, "Erreur"));
    } finally {
      setSubmitting(false);
    }
  };

  const loadSessionDetail = async (id: number) => {
    if (sessionDetail[id]) {
      setExpandedSession(expandedSession === id ? null : id);
      return;
    }
    try {
      const data = await getCashById(id);
      setSessionDetail((prev) => ({ ...prev, [id]: data }));
      setExpandedSession(id);
    } catch {
      toast.error("Erreur chargement session");
    }
  };

  if (!user) {
    toast.error("User Not found");
    return null;
  }

  if (loading) {
    return (
      <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-600">
        Chargement de la caisse...
      </div>
    );
  }

  const cr = cashState.cashRegister;

  return (
    <section className="space-y-5">
      {/* Rapport de clôture */}
      {closureSummary && (
        <ClosureSummaryCard
          summary={closureSummary}
          shopName={user.shopName || "Ma Boutique"}
          onClose={() => setClosureSummary(null)}
        />
      )}

      {/* Caisse fermée */}
      {!cashState.open ? (
        <div className="rounded-xl border border-slate-200 bg-white p-6 sm:p-8">
          <div className="flex flex-col items-center gap-4 text-center">
            <div className="rounded-xl bg-amber-50 p-4 text-amber-700">
              <Wallet size={28} strokeWidth={1.75} />
            </div>
            <div>
              <h2 className="text-lg font-semibold text-slate-900">
                Caisse fermée
              </h2>
              <p className="mt-1 text-sm text-slate-600">
                Ouvrez la caisse pour commencer les ventes et encaissements du jour.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowOpenForm(true)}
              className="inline-flex h-11 items-center rounded-lg bg-jokko px-6 text-sm font-semibold text-white transition-colors hover:bg-jokko-deep active:scale-[0.98]"
            >
              Ouvrir la caisse
            </button>
          </div>
          {showOpenForm && (
            <div className="mx-auto mt-6 max-w-sm border-t border-slate-200 pt-6">
              <form onSubmit={handleOpenCash} className="space-y-4">
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-slate-700">
                    Fond de caisse d'ouverture (FCFA)
                  </label>
                  <input
                    type="number"
                    inputMode="numeric"
                    min="0"
                    value={openAmount}
                    onChange={(e) => setOpenAmount(e.target.value)}
                    className="h-11 w-full rounded-lg border border-slate-300 bg-white px-3.5 text-sm font-semibold tabular-nums text-slate-900 outline-none focus:border-jokko focus:ring-2 focus:ring-jokko/20"
                    placeholder="Ex: 50000"
                    required
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-slate-700">
                    Note (optionnel)
                  </label>
                  <input
                    type="text"
                    value={openNote}
                    onChange={(e) => setOpenNote(e.target.value)}
                    className="h-11 w-full rounded-lg border border-slate-300 bg-white px-3.5 text-sm text-slate-900 outline-none focus:border-jokko focus:ring-2 focus:ring-jokko/20"
                    placeholder="Ex: Fonds de caisse matin"
                  />
                </div>
                <div className="flex gap-2.5">
                  <button
                    type="submit"
                    disabled={submitting}
                    className="h-11 flex-1 rounded-lg bg-jokko text-sm font-semibold text-white transition-colors hover:bg-jokko-deep disabled:opacity-60"
                  >
                    {submitting ? "Ouverture..." : "Confirmer l'ouverture"}
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowOpenForm(false)}
                    className="h-11 rounded-lg border border-slate-300 bg-white px-4 text-sm font-medium text-slate-700 hover:bg-slate-50"
                  >
                    Annuler
                  </button>
                </div>
              </form>
            </div>
          )}
        </div>
      ) : (
        <>
          {/* Résumé caisse ouverte */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4 xl:grid-cols-4">
            <div className="rounded-xl bg-ink p-4 text-white sm:p-5">
              <p className="text-xs font-medium text-white/75">Solde actuel</p>
              <p className="mt-2 text-xl font-semibold tabular-nums sm:text-2xl">
                {formatMoney(cr?.currentBalance ?? 0)}
              </p>
              <p className="mt-1 text-xs tabular-nums text-white/70">
                Ouvert à{" "}
                {new Date(cr?.openedAt ?? "").toLocaleTimeString("fr-FR", {
                  hour: "2-digit",
                  minute: "2-digit",
                })}
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-4 sm:p-5">
              <p className="text-xs font-medium text-slate-600">
                Montant d'ouverture
              </p>
              <p className="mt-2 text-lg font-semibold tabular-nums text-slate-900 sm:text-xl">
                {formatMoney(cr?.openingAmount ?? 0)}
              </p>
            </div>
            <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-4 sm:p-5">
              <p className="text-xs font-medium text-jokko-deep">
                Total encaissements
              </p>
              <p className="mt-2 text-lg font-semibold tabular-nums text-jokko-deep sm:text-xl">
                {formatMoney(cr?.totalIn ?? 0)}
              </p>
            </div>
            <div className="rounded-xl border border-red-200 bg-red-50/70 p-4 sm:p-5">
              <p className="text-xs font-medium text-red-800">
                Total décaissements
              </p>
              <p className="mt-2 text-lg font-semibold tabular-nums text-red-800 sm:text-xl">
                {formatMoney(cr?.totalOut ?? 0)}
              </p>
            </div>
          </div>

          {/* Répartition par moyen de paiement */}
          {cr?.transactions?.length ? (
            <div className="rounded-xl border border-slate-200 bg-white p-4 sm:p-5">
              <h2 className="mb-3.5 text-sm font-semibold text-slate-900 sm:text-base">
                Encaissements par moyen de paiement
              </h2>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {getMethodBreakdown(cr.transactions)
                  .filter((m) => m.totalIn > 0)
                  .map((m) => (
                    <div
                      key={m.method}
                      className={`flex items-center gap-3.5 rounded-xl border border-slate-200/80 p-3.5 ${m.config.bg}`}
                    >
                      <MethodIcon method={m.method} cls="h-10 w-10" />
                      <div className="min-w-0">
                        <p className={`text-xs font-semibold ${m.config.text}`}>
                          {m.config.name}
                        </p>
                        <p
                          className={`text-lg font-semibold tabular-nums ${m.config.text}`}
                        >
                          {formatMoney(m.net)}
                        </p>
                        {m.totalOut > 0 && (
                          <p className="text-xs tabular-nums text-slate-600">
                            +{formatMoney(m.totalIn)} · -
                            {formatMoney(m.totalOut)}
                          </p>
                        )}
                      </div>
                    </div>
                  ))}
              </div>
              <div className="mt-3.5 flex items-center justify-between rounded-xl bg-ink px-4 py-3.5 text-white">
                <span className="text-sm font-medium text-white/85">
                  Total encaissé
                </span>
                <span className="text-lg font-semibold tabular-nums">
                  {formatMoney(cr.totalIn)}
                </span>
              </div>
            </div>
          ) : null}

          {/* Actions */}
          <div className="flex flex-wrap gap-2.5">
            <button
              type="button"
              onClick={() => {
                setTxType("IN");
                setShowTxForm(true);
              }}
              className="inline-flex h-11 items-center gap-2 rounded-lg bg-jokko px-4 text-sm font-semibold text-white transition-colors hover:bg-jokko-deep"
            >
              <TrendingUp size={16} /> Encaissement manuel
            </button>
            <button
              type="button"
              onClick={() => {
                setTxType("OUT");
                setShowTxForm(true);
              }}
              className="inline-flex h-11 items-center gap-2 rounded-lg border border-red-200 bg-red-50 px-4 text-sm font-semibold text-red-800 transition-colors hover:bg-red-100"
            >
              <TrendingDown size={16} /> Décaissement manuel
            </button>
            <button
              type="button"
              onClick={handleCloseCash}
              className="inline-flex h-11 items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50"
            >
              <Lock size={15} /> Fermer la caisse
            </button>
            {cr && (
              <button
                type="button"
                className="hidden h-11 items-center gap-2 rounded-lg border border-slate-300 px-4 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50"
              >
                <Download size={15} /> Rapport PDF
              </button>
            )}
          </div>

          {/* Formulaire transaction manuelle */}
          {showTxForm && (
            <div className="rounded-xl border border-slate-200 bg-white p-5">
              <div className="mb-4 flex items-center justify-between">
                <h3 className="text-base font-semibold text-slate-900">
                  {txType === "IN"
                    ? "Encaissement manuel"
                    : "Décaissement manuel"}
                </h3>
                <button
                  type="button"
                  onClick={() => setShowTxForm(false)}
                  aria-label="Fermer le formulaire"
                  className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-600 hover:bg-slate-100"
                >
                  <X size={18} />
                </button>
              </div>
              <form
                onSubmit={handleAddTx}
                className="grid grid-cols-1 gap-4 sm:grid-cols-2"
              >
                {!txSplitMode && (
                  <div>
                    <label className="mb-1.5 block text-xs font-medium text-slate-700">
                      Montant (FCFA)
                    </label>
                    <input
                      type="number"
                      inputMode="numeric"
                      min="1"
                      value={txAmount}
                      onChange={(e) => setTxAmount(e.target.value)}
                      className="h-11 w-full rounded-lg border border-slate-300 bg-white px-3.5 text-sm font-semibold tabular-nums text-slate-900 outline-none focus:border-jokko focus:ring-2 focus:ring-jokko/20"
                      placeholder="Ex: 5000"
                      required
                    />
                  </div>
                )}
                <div className={txSplitMode ? "sm:col-span-2" : ""}>
                  <PaymentSplitInput
                    splitMode={txSplitMode}
                    onToggleSplitMode={(next) => {
                      setTxSplitMode(next);
                      if (!next) {
                        const sum = txSplits.reduce(
                          (acc, s) => acc + (Number(s.amount) || 0),
                          0,
                        );
                        if (sum > 0) setTxAmount(String(sum));
                      }
                    }}
                    singleMethod={txMethod}
                    onSingleMethodChange={setTxMethod}
                    splits={txSplits}
                    onSplitsChange={setTxSplits}
                    singleAmount={Number(txAmount) || 0}
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="mb-1.5 block text-xs font-medium text-slate-700">
                    Libellé
                  </label>
                  <input
                    type="text"
                    value={txLabel}
                    onChange={(e) => setTxLabel(e.target.value)}
                    className="h-11 w-full rounded-lg border border-slate-300 bg-white px-3.5 text-sm text-slate-900 outline-none focus:border-jokko focus:ring-2 focus:ring-jokko/20"
                    placeholder="Ex: Achat fournitures..."
                    required
                  />
                </div>
                <div className="flex gap-2.5 sm:col-span-2">
                  <button
                    type="submit"
                    disabled={submitting}
                    className={`h-11 rounded-lg px-5 text-sm font-semibold text-white transition-colors disabled:opacity-60 ${
                      txType === "IN"
                        ? "bg-jokko hover:bg-jokko-deep"
                        : "bg-red-700 hover:bg-red-800"
                    }`}
                  >
                    {submitting ? "Enregistrement..." : "Confirmer"}
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowTxForm(false)}
                    className="h-11 rounded-lg border border-slate-300 bg-white px-5 text-sm font-medium text-slate-700 hover:bg-slate-50"
                  >
                    Annuler
                  </button>
                </div>
              </form>
            </div>
          )}

          {/* Transactions du jour */}
          <div className="rounded-xl border border-slate-200 bg-white p-4 sm:p-5">
            <h2 className="mb-3.5 text-sm font-semibold text-slate-900 sm:text-base">
              Transactions du jour
            </h2>
            {!cr?.transactions?.length ? (
              <p className="text-sm text-slate-600">
                Aucune transaction pour le moment.
              </p>
            ) : (
              <div className="max-h-80 space-y-2 overflow-y-auto">
                {cr.transactions.map((tx: CashTransaction) => {
                  const method =
                    (tx as CashTransaction & { paymentMethod?: string })
                      .paymentMethod || "CASH";
                  const config = METHOD_CONFIG[method] || METHOD_CONFIG.OTHER;
                  return (
                    <div
                      key={tx.id}
                      className="flex items-center justify-between gap-3 rounded-lg border border-slate-200/80 bg-app-bg/60 px-3.5 py-2.5"
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        <div
                          className={`shrink-0 rounded-md p-1.5 ${
                            tx.type === "IN"
                              ? "bg-emerald-100 text-jokko-deep"
                              : "bg-red-100 text-red-700"
                          }`}
                        >
                          {tx.type === "IN" ? (
                            <TrendingUp size={14} />
                          ) : (
                            <TrendingDown size={14} />
                          )}
                        </div>
                        <div className="min-w-0">
                          <p className="truncate text-sm font-medium text-slate-900">
                            {tx.label}
                          </p>
                          <div className="mt-0.5 flex items-center gap-1.5">
                            <MethodIcon method={method} cls="h-4 w-4" />
                            <p className="text-xs tabular-nums text-slate-600">
                              {config.name} ·{" "}
                              {new Date(tx.createdAt).toLocaleTimeString(
                                "fr-FR",
                                { hour: "2-digit", minute: "2-digit" },
                              )}
                            </p>
                          </div>
                        </div>
                      </div>
                      <span
                        className={`shrink-0 text-sm font-semibold tabular-nums ${
                          tx.type === "IN" ? "text-jokko-deep" : "text-red-700"
                        }`}
                      >
                        {tx.type === "IN" ? "+" : "-"}
                        {formatMoney(tx.amount)}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </>
      )}

      {/* Historique journalier */}
      <CashHistorySection
        history={history}
        historyTotal={historyTotal}
        historyPage={historyPage}
        historyTotalPages={historyTotalPages}
        expandedSession={expandedSession}
        sessionDetail={sessionDetail}
        canExportPdf={hasFeature.exportPdf}
        isUpgradeModalOpen={isUpgradeModalOpen}
        user={user}
        onPageChange={setHistoryPage}
        onLoadSessionDetail={loadSessionDetail}
        onOpenUpgradeModal={() => setIsUpgradeModalOpen(true)}
        onCloseUpgradeModal={() => setIsUpgradeModalOpen(false)}
      />

      {/* Modale de clôture avec contrôle d'écart anti-vol */}
      {showCloseModal && cr && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-3 sm:p-4">
          <div className="max-h-[92vh] w-full max-w-md overflow-y-auto rounded-2xl bg-white shadow-xl">
            <div className="border-b px-5 py-4">
              <h3 className="text-lg font-bold text-slate-900">
                Clôturer la caisse
              </h3>
              <p className="text-xs text-slate-500">
                Vérifiez le montant physique dans le tiroir avant de confirmer.
              </p>
            </div>
            <form
              onSubmit={handleConfirmCloseCash}
              className="space-y-4 p-5"
            >
              <div className="flex items-center justify-between rounded-xl bg-slate-50 px-4 py-3">
                <span className="text-xs font-medium text-slate-600">
                  Solde théorique en caisse
                </span>
                <span className="text-lg font-bold tabular-nums text-slate-900">
                  {formatMoney(cr.currentBalance ?? 0)}
                </span>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Montant réel compté en caisse (FCFA · optionnel)
                </label>
                <input
                  type="number"
                  inputMode="numeric"
                  min={0}
                  value={closeCountedAmount}
                  onChange={(e) => setCloseCountedAmount(e.target.value)}
                  placeholder={`Ex: ${Math.round(cr.currentBalance ?? 0)}`}
                  className="h-11 w-full rounded-xl border border-slate-300 px-3.5 text-sm font-semibold tabular-nums outline-none focus:border-jokko"
                />
                {closeCountedAmount.trim() !== "" &&
                  Number.isFinite(Number(closeCountedAmount)) && (
                    <p
                      className={`mt-1.5 text-xs font-semibold ${
                        Number(closeCountedAmount) - (cr.currentBalance ?? 0) ===
                        0
                          ? "text-emerald-700"
                          : Number(closeCountedAmount) -
                                (cr.currentBalance ?? 0) <
                              0
                            ? "text-red-600"
                            : "text-amber-700"
                      }`}
                    >
                      {Number(closeCountedAmount) - (cr.currentBalance ?? 0) ===
                      0
                        ? "✓ Caisse conforme (0 FCFA d'écart)"
                        : Number(closeCountedAmount) -
                              (cr.currentBalance ?? 0) <
                            0
                          ? `⚠ Manque détecté : ${formatMoney(Number(closeCountedAmount) - (cr.currentBalance ?? 0))}`
                          : `Surplus détecté : +${formatMoney(Number(closeCountedAmount) - (cr.currentBalance ?? 0))}`}
                    </p>
                  )}
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Note de clôture (optionnel)
                </label>
                <input
                  type="text"
                  value={closeNote}
                  onChange={(e) => setCloseNote(e.target.value)}
                  placeholder="Ex: Ras, monnaie laissée pour demain..."
                  className="h-11 w-full rounded-xl border border-slate-300 px-3.5 text-sm outline-none focus:border-jokko"
                />
              </div>

              <div className="flex justify-end gap-2.5 border-t pt-4">
                <button
                  type="button"
                  onClick={() => setShowCloseModal(false)}
                  className="rounded-xl border border-slate-300 px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="rounded-xl bg-red-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-red-700 disabled:opacity-60"
                >
                  {submitting ? "Clôture..." : "Confirmer la clôture"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </section>
  );
}
