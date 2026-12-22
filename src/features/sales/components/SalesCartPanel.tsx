import { Minus, Plus, ShoppingCart, Trash2, UserPlus } from "lucide-react";
import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import { PaymentSplitInput } from "../../../components/PaymentSplitInput";
import { createClient, getClients } from "../../clients/api";
import { createSale } from "../api";
import type { Client, PackagingUnit } from "../../../types/index";
import { getApiErrorMessage } from "../../../utils/apiError";
import { formatMoney } from "../../../utils/format";
import { unitLabel } from "../../../utils/packaging";
import type { PaymentSplit } from "../../../utils/paymentMethods";
import { cartLineKey, type CartItem } from "../types";

interface SalesCartPanelProps {
  cart: CartItem[];
  admin: boolean;
  cashOpen: boolean | null;
  piecesInCartForProduct: (productId: number, excludeKey?: string) => number;
  onUpdateQty: (
    productId: number,
    soldUnit: PackagingUnit,
    quantity: number,
  ) => void;
  onUpdatePrice: (
    productId: number,
    soldUnit: PackagingUnit,
    unitPrice: number,
  ) => void;
  onRemoveItem: (productId: number, soldUnit: PackagingUnit) => void;
  onClearCart: () => void;
  onSaleCreated: () => Promise<void>;
}

export function SalesCartPanel({
  cart,
  admin,
  cashOpen,
  piecesInCartForProduct,
  onUpdateQty,
  onUpdatePrice,
  onRemoveItem,
  onClearCart,
  onSaleCreated,
}: SalesCartPanelProps) {
  const [clients, setClients] = useState<Client[]>([]);
  const [clientId, setClientId] = useState<number | "">("");
  const [selectedClient, setSelectedClient] = useState<Client | null>(null);
  const [clientSearch, setClientSearch] = useState("");
  const [customerName, setCustomerName] = useState("");
  const [showQuickClientForm, setShowQuickClientForm] = useState(false);
  const [quickClientName, setQuickClientName] = useState("");
  const [quickClientPhone, setQuickClientPhone] = useState("");
  const [quickClientAddress, setQuickClientAddress] = useState("");
  const [creatingClient, setCreatingClient] = useState(false);
  const [note, setNote] = useState("");
  const [rawPaidAmount, setRawPaidAmount] = useState(0);
  const [paidAmountTouched, setPaidAmountTouched] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState("CASH");
  const [splitMode, setSplitMode] = useState(false);
  const [paymentSplits, setPaymentSplits] = useState<PaymentSplit[]>([]);
  const [submitting, setSubmitting] = useState(false);

  const cartTotal = cart.reduce(
    (sum, item) => sum + item.unitPrice * item.quantity,
    0,
  );
  const cartQty = cart.reduce((sum, item) => sum + item.quantity, 0);

  const paidAmount = paidAmountTouched
    ? Math.min(rawPaidAmount, cartTotal)
    : cartTotal;

  const effectivePaidAmount = splitMode
    ? paymentSplits.reduce((sum, s) => sum + (Number(s.amount) || 0), 0)
    : paidAmount;

  useEffect(() => {
    if (!cart.length) return;
    const timeout = window.setTimeout(async () => {
      try {
        const result = await getClients({
          search: clientSearch.trim() || undefined,
          page: 1,
          limit: 10,
        });
        setClients(result.client);
      } catch {
        toast.error("Erreur chargement clients");
      }
    }, 300);
    return () => window.clearTimeout(timeout);
  }, [cart.length, clientSearch]);

  const resetClientAndPayment = () => {
    setClientId("");
    setSelectedClient(null);
    setClientSearch("");
    setCustomerName("");
    setShowQuickClientForm(false);
    setQuickClientName("");
    setQuickClientPhone("");
    setQuickClientAddress("");
    setNote("");
    setRawPaidAmount(0);
    setPaidAmountTouched(false);
    setPaymentMethod("CASH");
    setSplitMode(false);
    setPaymentSplits([]);
  };

  const handleClear = () => {
    resetClientAndPayment();
    onClearCart();
  };

  const openQuickClientForm = (prefill?: string) => {
    const seed = (prefill ?? clientSearch ?? customerName).trim();
    const looksLikePhone = /^[+\d\s-]{6,}$/.test(seed);
    setQuickClientName(looksLikePhone ? "" : seed);
    setQuickClientPhone(looksLikePhone ? seed : "");
    setQuickClientAddress("");
    setShowQuickClientForm(true);
  };

  const handleQuickCreateClient = async () => {
    if (!quickClientName.trim() || !quickClientPhone.trim()) {
      return toast.error("Le nom et le téléphone du client sont obligatoires");
    }
    setCreatingClient(true);
    try {
      const created = await createClient({
        name: quickClientName.trim(),
        phone: quickClientPhone.trim(),
        address: quickClientAddress.trim() || undefined,
      });
      setClients((prev) => [
        created,
        ...prev.filter((c) => c.id !== created.id),
      ]);
      setSelectedClient(created);
      setClientId(created.id);
      setClientSearch("");
      setCustomerName("");
      setShowQuickClientForm(false);
      setQuickClientName("");
      setQuickClientPhone("");
      setQuickClientAddress("");
      toast.success(`Client "${created.name}" créé et sélectionné`);
    } catch (error: unknown) {
      toast.error(
        getApiErrorMessage(error, "Erreur lors de la création du client"),
      );
    } finally {
      setCreatingClient(false);
    }
  };

  const handleCreateSale = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!cashOpen) {
      return toast.error(
        "La caisse est fermée. Ouvrez la caisse avant d'enregistrer une vente.",
        { duration: 5000 },
      );
    }
    if (!cart.length) return toast.error("Le panier est vide");
    if (!clientId && !customerName.trim()) {
      return toast.error("Client ou nom du client requis");
    }
    if (effectivePaidAmount < 0 || effectivePaidAmount > cartTotal) {
      return toast.error("Montant payé invalide");
    }
    const validSplits = splitMode
      ? paymentSplits.filter((s) => Number(s.amount) > 0)
      : [];
    if (splitMode && validSplits.length === 0) {
      return toast.error(
        "Indiquez un montant supérieur à 0 sur au moins un moyen de paiement",
      );
    }
    if (effectivePaidAmount < cartTotal && !clientId) {
      return toast.error(
        "Sélectionnez un client enregistré pour une vente partielle ou à crédit.",
      );
    }
    setSubmitting(true);
    try {
      await createSale({
        clientId: clientId ? Number(clientId) : null,
        customerName: customerName || undefined,
        paidAmount: effectivePaidAmount,
        paymentMethod: splitMode ? undefined : paymentMethod,
        payments: splitMode ? validSplits : undefined,
        note: note || undefined,
        items: cart.map((c) => ({
          productId: c.productId,
          quantity: c.quantity,
          unitPrice: c.unitPrice,
          soldUnit: c.soldUnit,
        })),
      });
      toast.success("Vente enregistrée avec succès");
      handleClear();
      await onSaleCreated();
    } catch (error: unknown) {
      toast.error(getApiErrorMessage(error, "Erreur enregistrement vente"));
    } finally {
      setSubmitting(false);
    }
  };

  const submitLabel = submitting
    ? "Enregistrement..."
    : effectivePaidAmount > 0
      ? `Encaisser ${formatMoney(effectivePaidAmount)}`
      : `Enregistrer à crédit (${formatMoney(cartTotal)})`;

  return (
    <div id="sales-cart-panel" className="h-fit scroll-mt-20 space-y-4 lg:sticky lg:top-20">
      <form
        onSubmit={handleCreateSale}
        className="space-y-4 rounded-xl border border-slate-200 bg-white p-4 sm:p-5"
      >
        <div className="flex items-center justify-between gap-2">
          <h2 className="flex items-center gap-2 text-base font-semibold text-slate-900">
            <ShoppingCart size={18} strokeWidth={1.75} className="text-jokko" />
            Panier
            <span className="rounded-md bg-jokko/10 px-2 py-0.5 text-xs font-semibold tabular-nums text-jokko-deep">
              {cartQty} article{cartQty > 1 ? "s" : ""}
            </span>
          </h2>
          <button
            type="button"
            onClick={handleClear}
            className="text-xs font-medium text-slate-600 transition-colors hover:text-red-700"
            title="Vider le panier"
          >
            Vider
          </button>
        </div>

        {/* Articles */}
        <div className="max-h-72 space-y-2 overflow-y-auto pr-0.5">
          {cart.map((item) => {
            const lineKey = cartLineKey(item.productId, item.soldUnit);
            const mult =
              item.soldUnit === "PIECE" ? 1 : Math.max(1, item.unitsPerPack);
            const otherPieces = piecesInCartForProduct(item.productId, lineKey);
            const maxQty = Math.max(
              1,
              Math.floor((item.stock - otherPieces) / mult),
            );
            return (
              <div
                key={lineKey}
                className="rounded-lg border border-slate-200 bg-app-bg/50 p-2.5"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold leading-tight text-slate-900">
                      {item.productName}
                    </p>
                    <p className="mt-0.5 text-xs font-medium text-jokko-deep">
                      {item.soldUnit === "PIECE"
                        ? "Pièce"
                        : `${unitLabel(item.soldUnit, item.quantity > 1)} (${item.quantity * mult} pcs)`}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onRemoveItem(item.productId, item.soldUnit)}
                    aria-label={`Retirer ${item.productName}`}
                    className="shrink-0 rounded p-1 text-slate-600 transition-colors hover:bg-red-50 hover:text-red-700"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>

                <div className="mt-2 flex items-center gap-2">
                  <div className="flex h-9 items-center overflow-hidden rounded-lg border border-slate-300 bg-white">
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateQty(
                          item.productId,
                          item.soldUnit,
                          item.quantity - 1,
                        )
                      }
                      aria-label="Diminuer la quantité"
                      className="flex h-full w-8 items-center justify-center text-slate-700 hover:bg-slate-100"
                    >
                      <Minus size={13} />
                    </button>
                    <input
                      type="number"
                      inputMode="numeric"
                      min={1}
                      max={maxQty}
                      value={item.quantity}
                      onFocus={(e) => e.target.select()}
                      onChange={(e) =>
                        onUpdateQty(
                          item.productId,
                          item.soldUnit,
                          Number(e.target.value),
                        )
                      }
                      className="h-full w-11 border-x border-slate-200 text-center text-sm font-semibold tabular-nums text-slate-900 outline-none"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateQty(
                          item.productId,
                          item.soldUnit,
                          item.quantity + 1,
                        )
                      }
                      disabled={item.quantity >= maxQty}
                      aria-label="Augmenter la quantité"
                      className="flex h-full w-8 items-center justify-center text-slate-700 hover:bg-slate-100 disabled:opacity-35"
                    >
                      <Plus size={13} />
                    </button>
                  </div>

                  <input
                    type="number"
                    inputMode="numeric"
                    min={1}
                    value={item.unitPrice}
                    readOnly={!admin}
                    disabled={!admin}
                    onFocus={(e) => admin && e.target.select()}
                    title={
                      admin
                        ? "Prix unitaire modifiable"
                        : "Tarif appliqué automatiquement selon le palier"
                    }
                    onChange={(e) =>
                      onUpdatePrice(
                        item.productId,
                        item.soldUnit,
                        Number(e.target.value),
                      )
                    }
                    className={`h-9 w-full rounded-lg border border-slate-300 bg-white px-2.5 text-right text-sm font-medium tabular-nums text-slate-900 outline-none focus:border-jokko focus:ring-2 focus:ring-jokko/20 ${
                      !admin
                        ? "cursor-not-allowed bg-slate-100 text-slate-700"
                        : ""
                    }`}
                  />
                </div>
                <p className="mt-1.5 text-right text-xs font-semibold tabular-nums text-slate-700">
                  {formatMoney(item.unitPrice * item.quantity)}
                </p>
              </div>
            );
          })}
        </div>

        <div className="flex items-baseline justify-between border-t border-slate-200 pt-3">
          <span className="text-sm font-semibold text-slate-700">
            Total panier
          </span>
          <span className="text-xl font-semibold tabular-nums text-slate-900">
            {formatMoney(cartTotal)}
          </span>
        </div>

        {/* Paiement */}
        <div className="space-y-3 border-t border-slate-200 pt-3">
          {!splitMode && (
            <div>
              <div className="mb-1.5 flex items-center justify-between">
                <label className="block text-xs font-medium text-slate-700">
                  Montant reçu (FCFA)
                </label>
                {paidAmountTouched && paidAmount !== cartTotal && (
                  <button
                    type="button"
                    onClick={() => {
                      setPaidAmountTouched(false);
                      setRawPaidAmount(cartTotal);
                    }}
                    className="text-xs font-semibold text-jokko-deep hover:underline"
                  >
                    Payer la totalité
                  </button>
                )}
              </div>
              <input
                type="number"
                inputMode="numeric"
                min={0}
                max={cartTotal}
                value={paidAmount}
                onFocus={(e) => e.target.select()}
                onChange={(e) => {
                  setPaidAmountTouched(true);
                  setRawPaidAmount(Number(e.target.value));
                }}
                className="h-11 w-full rounded-lg border border-slate-300 bg-white px-3 text-right text-base font-semibold tabular-nums text-slate-900 outline-none focus:border-jokko focus:ring-2 focus:ring-jokko/20"
              />
            </div>
          )}

          <PaymentSplitInput
            targetAmount={cartTotal}
            splitMode={splitMode}
            onToggleSplitMode={(next) => {
              setSplitMode(next);
              if (!next) {
                const nextPaid = effectivePaidAmount || cartTotal;
                setRawPaidAmount(nextPaid);
                setPaidAmountTouched(nextPaid !== cartTotal);
              }
            }}
            singleMethod={paymentMethod}
            onSingleMethodChange={setPaymentMethod}
            splits={paymentSplits}
            onSplitsChange={setPaymentSplits}
            hideWhenZero
            singleAmount={paidAmount}
          />

          <p className="text-xs font-medium">
            {effectivePaidAmount >= cartTotal ? (
              <span className="text-jokko-deep">Vente payée intégralement</span>
            ) : effectivePaidAmount > 0 ? (
              <span className="tabular-nums text-amber-800">
                Paiement partiel — reste{" "}
                {formatMoney(cartTotal - effectivePaidAmount)}
              </span>
            ) : (
              <span className="text-red-700">
                Vente à crédit — rien n'est encaissé maintenant
              </span>
            )}
          </p>
        </div>

        {/* Client / note */}
        <div className="space-y-3 border-t border-slate-200 pt-3">
          {effectivePaidAmount < cartTotal && !clientId && (
            <div className="flex items-center justify-between gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900">
              <span>
                Vente à crédit : sélectionnez ou créez une fiche client.
              </span>
              {!showQuickClientForm && (
                <button
                  type="button"
                  onClick={() => openQuickClientForm()}
                  className="shrink-0 font-semibold text-jokko-deep hover:underline"
                >
                  + Créer
                </button>
              )}
            </div>
          )}

          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <label className="block text-xs font-medium text-slate-700">
                Client enregistré {effectivePaidAmount < cartTotal ? "*" : ""}
              </label>
              <button
                type="button"
                onClick={() =>
                  showQuickClientForm
                    ? setShowQuickClientForm(false)
                    : openQuickClientForm()
                }
                className="inline-flex items-center gap-1 text-xs font-semibold text-jokko-deep hover:text-jokko"
              >
                <UserPlus size={13} />
                {showQuickClientForm ? "Fermer" : "Nouveau client"}
              </button>
            </div>

            {showQuickClientForm ? (
              <div className="space-y-2 rounded-xl border border-jokko/25 bg-jokko/[0.04] p-3">
                <p className="text-xs font-semibold text-jokko-deep">
                  Création rapide de client
                </p>
                <input
                  type="text"
                  value={quickClientName}
                  onChange={(e) => setQuickClientName(e.target.value)}
                  placeholder="Nom complet *"
                  className="h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 outline-none focus:border-jokko focus:ring-2 focus:ring-jokko/20"
                />
                <input
                  type="tel"
                  inputMode="tel"
                  value={quickClientPhone}
                  onChange={(e) => setQuickClientPhone(e.target.value)}
                  placeholder="Téléphone *"
                  className="h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 outline-none focus:border-jokko focus:ring-2 focus:ring-jokko/20"
                />
                <input
                  type="text"
                  value={quickClientAddress}
                  onChange={(e) => setQuickClientAddress(e.target.value)}
                  placeholder="Adresse (optionnel)"
                  className="h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 outline-none focus:border-jokko focus:ring-2 focus:ring-jokko/20"
                />
                <div className="flex gap-2 pt-1">
                  <button
                    type="button"
                    disabled={creatingClient}
                    onClick={handleQuickCreateClient}
                    className="h-9 flex-1 rounded-lg bg-jokko px-3 text-xs font-semibold text-white transition-colors hover:bg-jokko-deep disabled:opacity-50"
                  >
                    {creatingClient ? "Création..." : "Créer et sélectionner"}
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowQuickClientForm(false)}
                    className="h-9 rounded-lg border border-slate-300 bg-white px-3 text-xs font-medium text-slate-700 hover:bg-slate-50"
                  >
                    Annuler
                  </button>
                </div>
              </div>
            ) : (
              <>
                <input
                  type="search"
                  value={
                    clientId
                      ? selectedClient?.name ||
                        clients.find((client) => client.id === clientId)
                          ?.name ||
                        ""
                      : clientSearch
                  }
                  onChange={(event) => {
                    setClientId("");
                    setSelectedClient(null);
                    setCustomerName("");
                    setClientSearch(event.target.value);
                  }}
                  className="h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 outline-none focus:border-jokko focus:ring-2 focus:ring-jokko/20"
                  placeholder="Nom ou téléphone du client..."
                />
                {!clientId && clientSearch.trim() && (
                  <div className="mt-1.5 max-h-40 overflow-y-auto rounded-lg border border-slate-200 bg-white shadow-sm">
                    {clients.length ? (
                      clients.map((client) => (
                        <button
                          key={client.id}
                          type="button"
                          onClick={() => {
                            setClientId(client.id);
                            setSelectedClient(client);
                            setClientSearch("");
                            setCustomerName("");
                          }}
                          className="block w-full border-b border-slate-100 px-3 py-2 text-left text-sm last:border-0 hover:bg-jokko/5"
                        >
                          <span className="font-medium text-slate-900">
                            {client.name}
                          </span>
                          <span className="ml-2 text-slate-600">
                            {client.phone}
                          </span>
                        </button>
                      ))
                    ) : (
                      <div className="space-y-2 px-3 py-2.5">
                        <p className="text-xs text-slate-600">
                          Aucun client trouvé pour « {clientSearch.trim()} »
                        </p>
                        <button
                          type="button"
                          onClick={() => openQuickClientForm(clientSearch)}
                          className="inline-flex items-center gap-1.5 rounded-md bg-jokko/10 px-2.5 py-1.5 text-xs font-semibold text-jokko-deep hover:bg-jokko/15"
                        >
                          <UserPlus size={13} />
                          Créer « {clientSearch.trim()} » maintenant
                        </button>
                      </div>
                    )}
                  </div>
                )}
                {clientId && (
                  <button
                    type="button"
                    onClick={() => {
                      setClientId("");
                      setSelectedClient(null);
                    }}
                    className="mt-1.5 text-xs font-semibold text-jokko-deep hover:underline"
                  >
                    Changer de client
                  </button>
                )}
              </>
            )}
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-700">
              Ou client de passage
            </label>
            <input
              type="text"
              value={customerName}
              onChange={(e) => {
                setCustomerName(e.target.value);
                if (e.target.value) {
                  setClientId("");
                  setSelectedClient(null);
                }
              }}
              className="h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 outline-none focus:border-jokko focus:ring-2 focus:ring-jokko/20 disabled:cursor-not-allowed disabled:bg-slate-100 disabled:text-slate-600"
              placeholder={
                effectivePaidAmount < cartTotal
                  ? "Indisponible pour une vente à crédit"
                  : "Ex: Client comptoir"
              }
              disabled={!!clientId || effectivePaidAmount < cartTotal}
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-700">
              Note (optionnel)
            </label>
            <input
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              className="h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 outline-none focus:border-jokko focus:ring-2 focus:ring-jokko/20"
              placeholder="Livraison, remise..."
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={submitting || !cart.length}
          className="h-12 w-full rounded-lg bg-jokko px-4 text-sm font-semibold tabular-nums text-white transition-colors duration-150 hover:bg-jokko-deep active:scale-[0.99] disabled:opacity-55"
        >
          {submitLabel}
        </button>
      </form>
    </div>
  );
}
