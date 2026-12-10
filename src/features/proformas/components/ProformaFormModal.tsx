import {
  Check,
  Loader2,
  Minus,
  Plus,
  Search,
  Trash2,
  UserPlus,
  X,
} from "lucide-react";
import { useDeferredValue, useMemo, useRef, useState } from "react";
import toast from "react-hot-toast";
import { createClient } from "../../../services/index";
import type {
  Client,
  PackagingUnit,
  Product,
  Proforma,
} from "../../../types/index";
import { formatMoney } from "../../../utils/format";
import {
  computeUnitPrice,
  type PriceTier,
  unitLabel,
} from "../../../utils/packaging";
import {
  createProforma,
  updateProforma,
  type ProformaUpsertPayload,
} from "../api";

type DraftLine = {
  productId: number;
  productName: string;
  quantity: number;
  unitPrice: number;
  soldUnit: PackagingUnit;
  tier?: PriceTier;
};

const TIER_LABEL: Record<PriceTier, string> = {
  detail: "Détail",
  semiWholesale: "Demi-gros",
  wholesale: "Gros",
};

interface ProformaFormModalProps {
  initial?: Proforma | null;
  products: Product[];
  clients: Client[];
  onClientCreated?: (client: Client) => void;
  onClose: () => void;
  onSaved: (proforma: Proforma) => void;
}

function defaultValidUntil(): string {
  const d = new Date();
  d.setDate(d.getDate() + 15);
  return d.toISOString().slice(0, 10);
}

export function ProformaFormModal({
  initial,
  products,
  clients,
  onClientCreated,
  onClose,
  onSaved,
}: ProformaFormModalProps) {
  const [selectedClient, setSelectedClient] = useState<Client | null>(() => {
    if (initial?.client) return initial.client;
    if (initial?.clientId) {
      return clients.find((c) => c.id === initial.clientId) || null;
    }
    return null;
  });
  const [clientQuery, setClientQuery] = useState("");
  const [clientDropdownOpen, setClientDropdownOpen] = useState(false);

  // Client de passage (si aucun client enregistré sélectionné)
  const [customerName, setCustomerName] = useState(
    initial?.client ? "" : initial?.customerName || "",
  );
  const [customerPhone, setCustomerPhone] = useState(
    initial?.client ? "" : initial?.customerPhone || "",
  );

  // Création rapide de client (inline)
  const [showQuickClientForm, setShowQuickClientForm] = useState(false);
  const [quickClientName, setQuickClientName] = useState("");
  const [quickClientPhone, setQuickClientPhone] = useState("");
  const [creatingClient, setCreatingClient] = useState(false);

  const [validUntil, setValidUntil] = useState(
    initial?.validUntil
      ? new Date(initial.validUntil).toISOString().slice(0, 10)
      : defaultValidUntil(),
  );
  const [note, setNote] = useState(initial?.note || "");
  const [lines, setLines] = useState<DraftLine[]>(() =>
    initial
      ? initial.items
          .filter((i) => i.productId)
          .map((i) => ({
            productId: i.productId!,
            productName: i.productName,
            quantity: i.soldQuantity ?? i.quantity,
            unitPrice: i.soldUnitPrice ?? i.unitPrice,
            soldUnit: i.soldUnit ?? "PIECE",
          }))
      : [],
  );

  // Recherche instantanée de produits
  const [productQuery, setProductQuery] = useState("");
  const [productDropdownOpen, setProductDropdownOpen] = useState(false);
  const productInputRef = useRef<HTMLInputElement | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const productMap = useMemo(
    () => new Map(products.map((p) => [p.id, p])),
    [products],
  );

  const quantityByProductId = useMemo(() => {
    const map = new Map<number, number>();
    for (const l of lines) {
      map.set(l.productId, (map.get(l.productId) || 0) + l.quantity);
    }
    return map;
  }, [lines]);

  const deferredClientQuery = useDeferredValue(clientQuery);
  const deferredProductQuery = useDeferredValue(productQuery);

  const filteredClients = useMemo(() => {
    const q = deferredClientQuery.trim().toLowerCase();
    if (!q) return clients.slice(0, 6);
    return clients
      .filter(
        (c) =>
          c.name.toLowerCase().includes(q) ||
          (c.phone && c.phone.toLowerCase().includes(q)),
      )
      .slice(0, 6);
  }, [clients, deferredClientQuery]);

  const filteredProducts = useMemo(() => {
    const q = deferredProductQuery.trim().toLowerCase();
    if (!q) return products.slice(0, 8);
    return products
      .filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          (p.reference && p.reference.toLowerCase().includes(q)) ||
          (p.category?.name && p.category.name.toLowerCase().includes(q)),
      )
      .slice(0, 8);
  }, [products, deferredProductQuery]);

  const totalAmount = useMemo(
    () => lines.reduce((sum, l) => sum + l.quantity * l.unitPrice, 0),
    [lines],
  );

  const addProductToLines = (prod: Product) => {
    const defaultUnit: PackagingUnit = prod.unitType ?? "PIECE";
    const existingIdx = lines.findIndex(
      (l) => l.productId === prod.id && l.soldUnit === defaultUnit,
    );

    if (existingIdx >= 0) {
      setLines((prev) =>
        prev.map((l, idx) => {
          if (idx !== existingIdx) return l;
          const nextQty = l.quantity + 1;
          const priced = computeUnitPrice(prod, nextQty, l.soldUnit);
          return {
            ...l,
            quantity: nextQty,
            unitPrice: priced.price,
            tier: priced.tier,
          };
        }),
      );
    } else {
      const priced = computeUnitPrice(prod, 1, defaultUnit);
      setLines((prev) => [
        ...prev,
        {
          productId: prod.id,
          productName: prod.name,
          quantity: 1,
          unitPrice: priced.price,
          soldUnit: defaultUnit,
          tier: priced.tier,
        },
      ]);
    }

    setProductQuery("");
    productInputRef.current?.focus();
  };

  const updateLineQuantity = (idx: number, nextQty: number) => {
    const qty = Math.max(1, nextQty);
    setLines((prev) =>
      prev.map((line, i) => {
        if (i !== idx) return line;
        const prod = productMap.get(line.productId);
        const priced = prod
          ? computeUnitPrice(prod, qty, line.soldUnit)
          : null;
        return {
          ...line,
          quantity: qty,
          unitPrice: priced ? priced.price : line.unitPrice,
          tier: priced ? priced.tier : line.tier,
        };
      }),
    );
  };

  const handleUnitChange = (idx: number, soldUnit: PackagingUnit) => {
    setLines((prev) =>
      prev.map((line, i) => {
        if (i !== idx) return line;
        const prod = productMap.get(line.productId);
        const priced = prod
          ? computeUnitPrice(prod, line.quantity, soldUnit)
          : null;
        return {
          ...line,
          soldUnit,
          unitPrice: priced ? priced.price : line.unitPrice,
          tier: priced ? priced.tier : line.tier,
        };
      }),
    );
  };

  const handlePriceChange = (idx: number, rawPrice: string) => {
    const unitPrice = Math.max(0, Number(rawPrice) || 0);
    setLines((prev) =>
      prev.map((line, i) =>
        i === idx ? { ...line, unitPrice, tier: undefined } : line,
      ),
    );
  };

  const openQuickClientForm = (prefill?: string) => {
    const raw = (prefill ?? clientQuery).trim();
    const looksLikePhone = /^\+?[0-9\s-]{6,}$/.test(raw);
    setQuickClientName(looksLikePhone ? "" : raw);
    setQuickClientPhone(looksLikePhone ? raw : "");
    setShowQuickClientForm(true);
    setClientDropdownOpen(false);
  };

  const handleCreateQuickClient = async () => {
    const name = quickClientName.trim();
    const phone = quickClientPhone.trim();
    if (!name || !phone) {
      toast.error("Nom et téléphone sont obligatoires pour créer un client.");
      return;
    }
    setCreatingClient(true);
    try {
      const created = await createClient({ name, phone });
      setSelectedClient(created);
      setCustomerName("");
      setCustomerPhone("");
      setClientQuery("");
      setShowQuickClientForm(false);
      onClientCreated?.(created);
      toast.success(`Client "${created.name}" créé et sélectionné`);
    } catch (err: unknown) {
      const apiErr = err as { response?: { data?: { message?: string } } };
      toast.error(
        apiErr?.response?.data?.message ||
          "Impossible de créer ce client.",
      );
    } finally {
      setCreatingClient(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (lines.length === 0) {
      toast.error("Ajoutez au moins un article à la proforma.");
      return;
    }

    const payload: ProformaUpsertPayload = {
      clientId: selectedClient ? selectedClient.id : null,
      customerName: selectedClient
        ? selectedClient.name
        : customerName.trim() || undefined,
      customerPhone: selectedClient
        ? selectedClient.phone || undefined
        : customerPhone.trim() || undefined,
      validUntil: validUntil || null,
      note: note.trim() || undefined,
      items: lines.map((l) => ({
        productId: l.productId,
        quantity: l.quantity,
        unitPrice: l.unitPrice,
        soldUnit: l.soldUnit,
      })),
    };

    setSubmitting(true);
    try {
      const res = initial
        ? await updateProforma(initial.id, payload)
        : await createProforma(payload);
      toast.success(
        initial ? "Proforma mise à jour" : "Facture proforma créée",
      );
      onSaved(res.proforma);
    } catch (err: unknown) {
      const apiErr = err as { response?: { data?: { message?: string } } };
      toast.error(
        apiErr?.response?.data?.message ||
          "Impossible d'enregistrer la proforma.",
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-2 sm:p-4">
      <div className="max-h-[92vh] w-full max-w-3xl overflow-y-auto rounded-2xl bg-white shadow-xl">
        <div className="sticky top-0 z-20 flex items-center justify-between border-b bg-white px-4 py-3.5 sm:px-6 sm:py-4">
          <div>
            <h3 className="text-lg font-bold text-slate-900">
              {initial
                ? `Modifier ${initial.proformaNumber}`
                : "Nouvelle facture proforma"}
            </h3>
            <p className="text-xs text-slate-500">
              N'impacte ni le stock ni la caisse tant qu'elle n'est pas convertie en vente.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100"
          >
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5 p-4 sm:p-6">
          {/* Client (recherche instantanée + création rapide + client de passage) & Validité */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label className="block text-xs font-semibold text-slate-700">
                  Client enregistré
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
                <div className="space-y-2 rounded-xl border border-jokko/30 bg-jokko/[0.04] p-3">
                  <p className="text-xs font-semibold text-jokko-deep">
                    Création rapide de client
                  </p>
                  <input
                    type="text"
                    value={quickClientName}
                    onChange={(e) => setQuickClientName(e.target.value)}
                    placeholder="Nom complet ou entreprise *"
                    className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm outline-none focus:border-jokko"
                  />
                  <input
                    type="tel"
                    value={quickClientPhone}
                    onChange={(e) => setQuickClientPhone(e.target.value)}
                    placeholder="Téléphone * (ex. 77 123 45 67)"
                    className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm outline-none focus:border-jokko"
                  />
                  <div className="flex justify-end gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => setShowQuickClientForm(false)}
                      className="rounded-lg border border-gray-300 bg-white px-3 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-50"
                    >
                      Annuler
                    </button>
                    <button
                      type="button"
                      disabled={creatingClient}
                      onClick={() => void handleCreateQuickClient()}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-jokko px-3 py-1.5 text-xs font-semibold text-white hover:bg-jokko-deep disabled:opacity-60"
                    >
                      {creatingClient ? (
                        <Loader2 size={13} className="animate-spin" />
                      ) : (
                        <Check size={13} />
                      )}
                      Créer et sélectionner
                    </button>
                  </div>
                </div>
              ) : selectedClient ? (
                <div className="flex items-center justify-between rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5">
                  <div>
                    <p className="text-sm font-semibold text-slate-900">
                      {selectedClient.name}
                    </p>
                    {selectedClient.phone && (
                      <p className="text-xs text-slate-600">
                        {selectedClient.phone}
                      </p>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => setSelectedClient(null)}
                    className="rounded-lg p-1 text-slate-500 hover:bg-emerald-100"
                    title="Retirer le client"
                  >
                    <X size={16} />
                  </button>
                </div>
              ) : (
                <div className="relative">
                  <Search
                    size={15}
                    className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                  />
                  <input
                    type="text"
                    value={clientQuery}
                    onFocus={() => setClientDropdownOpen(true)}
                    onBlur={() =>
                      window.setTimeout(() => setClientDropdownOpen(false), 180)
                    }
                    onChange={(e) => {
                      setClientQuery(e.target.value);
                      setClientDropdownOpen(true);
                    }}
                    placeholder="Rechercher par nom ou téléphone..."
                    className="w-full rounded-xl border border-gray-300 py-2.5 pl-9 pr-3 text-sm outline-none focus:border-jokko"
                  />
                  {clientDropdownOpen && (
                    <div className="absolute left-0 right-0 top-full z-20 mt-1 max-h-56 overflow-y-auto rounded-xl border border-slate-200 bg-white shadow-lg">
                      {filteredClients.map((c) => (
                        <button
                          key={c.id}
                          type="button"
                          onMouseDown={(e) => e.preventDefault()}
                          onClick={() => {
                            setSelectedClient(c);
                            setClientQuery("");
                            setClientDropdownOpen(false);
                          }}
                          className="flex w-full items-center justify-between px-3.5 py-2.5 text-left text-sm hover:bg-slate-50"
                        >
                          <span className="font-medium text-slate-900">
                            {c.name}
                          </span>
                          <span className="text-xs text-slate-500">
                            {c.phone}
                          </span>
                        </button>
                      ))}
                      {filteredClients.length === 0 && (
                        <div className="p-3 text-center text-xs text-slate-500">
                          Aucun client trouvé pour « {clientQuery} »
                        </div>
                      )}
                      <button
                        type="button"
                        onMouseDown={(e) => e.preventDefault()}
                        onClick={() => openQuickClientForm(clientQuery)}
                        className="flex w-full items-center gap-2 border-t border-slate-100 bg-emerald-50/70 px-3.5 py-2.5 text-left text-xs font-semibold text-jokko-deep hover:bg-emerald-50"
                      >
                        <UserPlus size={14} />
                        {clientQuery.trim()
                          ? `Ajouter « ${clientQuery.trim()} » comme nouveau client`
                          : "Ajouter un nouveau client"}
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Valable jusqu'au
              </label>
              <input
                type="date"
                value={validUntil}
                onChange={(e) => setValidUntil(e.target.value)}
                className="w-full rounded-xl border border-gray-300 px-3 py-2.5 text-sm outline-none focus:border-jokko"
              />
            </div>

            {/* Client de passage si aucun client enregistré sélectionné */}
            {!selectedClient && !showQuickClientForm && (
              <>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Ou client de passage (nom)
                  </label>
                  <input
                    type="text"
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="Ex. Entreprise Ndiaye & Fils"
                    className="w-full rounded-xl border border-gray-300 px-3 py-2.5 text-sm outline-none focus:border-jokko"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Téléphone client de passage (optionnel)
                  </label>
                  <input
                    type="tel"
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value)}
                    placeholder="77 000 00 00"
                    className="w-full rounded-xl border border-gray-300 px-3 py-2.5 text-sm outline-none focus:border-jokko"
                  />
                </div>
              </>
            )}
          </div>

          {/* Recherche instantanée & ajout rapide d'articles */}
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
            <label className="mb-2 block text-xs font-semibold text-slate-700">
              Ajouter un article du catalogue (recherche rapide)
            </label>
            <div className="relative">
              <Search
                size={16}
                className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
              />
              <input
                ref={productInputRef}
                type="text"
                value={productQuery}
                onFocus={() => setProductDropdownOpen(true)}
                onBlur={() =>
                  window.setTimeout(() => setProductDropdownOpen(false), 180)
                }
                onChange={(e) => {
                  setProductQuery(e.target.value);
                  setProductDropdownOpen(true);
                }}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && filteredProducts.length > 0) {
                    e.preventDefault();
                    addProductToLines(filteredProducts[0]);
                  }
                }}
                placeholder="Tapez le nom, la référence ou la catégorie (Entrée pour ajouter)..."
                className="w-full rounded-xl border border-gray-300 bg-white py-2.5 pl-10 pr-4 text-sm outline-none focus:border-jokko"
              />

              {productDropdownOpen && (
                <div className="absolute left-0 right-0 top-full z-20 mt-1 max-h-64 overflow-y-auto rounded-xl border border-slate-200 bg-white shadow-lg">
                  {filteredProducts.length === 0 ? (
                    <div className="p-4 text-center text-xs text-slate-500">
                      Aucun produit trouvé pour « {productQuery} »
                    </div>
                  ) : (
                    filteredProducts.map((p) => {
                      const inCartQty = quantityByProductId.get(p.id) || 0;
                      return (
                        <button
                          key={p.id}
                          type="button"
                          onMouseDown={(e) => e.preventDefault()}
                          onClick={() => addProductToLines(p)}
                          className="flex w-full items-center justify-between gap-3 border-b border-slate-100 px-3.5 py-2.5 text-left last:border-b-0 hover:bg-emerald-50/60"
                        >
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-2">
                              <span className="truncate text-sm font-semibold text-slate-900">
                                {p.name}
                              </span>
                              {inCartQty > 0 && (
                                <span className="shrink-0 rounded-full bg-emerald-100 px-2 py-0.5 text-[11px] font-bold text-emerald-700">
                                  ×{inCartQty}
                                </span>
                              )}
                            </div>
                            <p className="text-xs text-slate-500">
                              {p.reference ? `${p.reference} · ` : ""}
                              {p.category?.name ? `${p.category.name} · ` : ""}
                              Stock : {p.quantity}
                            </p>
                          </div>
                          <div className="flex shrink-0 items-center gap-2">
                            <span className="text-sm font-bold text-jokko-deep">
                              {formatMoney(p.salePrice)}
                            </span>
                            <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-jokko text-white">
                              <Plus size={14} />
                            </span>
                          </div>
                        </button>
                      );
                    })
                  )}
                </div>
              )}
            </div>

            {lines.length > 0 && (
              <div className="mt-4 space-y-2.5">
                {lines.map((line, idx) => {
                  const prod = productMap.get(line.productId);
                  const hasPack =
                    prod && prod.unitType && prod.unitType !== "PIECE";
                  return (
                    <div
                      key={`${line.productId}-${line.soldUnit}-${idx}`}
                      className="flex flex-wrap items-center gap-2.5 rounded-xl border border-slate-200 bg-white p-3"
                    >
                      <div className="min-w-[160px] flex-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <p className="text-sm font-semibold text-slate-900">
                            {line.productName}
                          </p>
                          {line.tier && line.tier !== "detail" && (
                            <span className="rounded-full bg-sky-100 px-2 py-0.5 text-[10px] font-bold text-sky-700">
                              {TIER_LABEL[line.tier]}
                            </span>
                          )}
                        </div>
                        {hasPack && (
                          <select
                            value={line.soldUnit}
                            onChange={(e) =>
                              handleUnitChange(
                                idx,
                                e.target.value as PackagingUnit,
                              )
                            }
                            className="mt-1 rounded-lg border border-gray-200 px-2 py-1 text-xs text-slate-700"
                          >
                            <option value={prod.unitType}>
                              {unitLabel(prod.unitType ?? "PIECE")}
                            </option>
                            <option value="PIECE">Pièce</option>
                          </select>
                        )}
                      </div>

                      {/* Stepper − / Qté / + */}
                      <div className="flex items-center gap-1.5">
                        <div className="inline-flex items-center rounded-lg border border-gray-300 bg-white">
                          <button
                            type="button"
                            onClick={() =>
                              updateLineQuantity(idx, line.quantity - 1)
                            }
                            className="px-2 py-1.5 text-slate-600 hover:bg-slate-100"
                            aria-label="Diminuer la quantité"
                          >
                            <Minus size={13} />
                          </button>
                          <input
                            type="number"
                            min={1}
                            value={line.quantity}
                            onChange={(e) =>
                              updateLineQuantity(
                                idx,
                                Number.parseInt(e.target.value, 10) || 1,
                              )
                            }
                            className="w-12 border-x border-gray-200 py-1 text-center text-sm font-semibold outline-none"
                            aria-label="Quantité"
                          />
                          <button
                            type="button"
                            onClick={() =>
                              updateLineQuantity(idx, line.quantity + 1)
                            }
                            className="px-2 py-1.5 text-slate-600 hover:bg-slate-100"
                            aria-label="Augmenter la quantité"
                          >
                            <Plus size={13} />
                          </button>
                        </div>
                        <span className="text-xs text-slate-400">×</span>
                        <input
                          type="number"
                          min={0}
                          value={line.unitPrice}
                          onChange={(e) =>
                            handlePriceChange(idx, e.target.value)
                          }
                          className="w-24 rounded-lg border border-gray-300 px-2 py-1.5 text-right text-sm font-medium outline-none focus:border-jokko sm:w-28 sm:px-2.5"
                          aria-label="Prix unitaire"
                        />
                      </div>

                      <div className="min-w-[96px] text-right text-sm font-bold text-slate-900">
                        {formatMoney(line.quantity * line.unitPrice)}
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          setLines((prev) => prev.filter((_, i) => i !== idx))
                        }
                        className="rounded-lg p-1.5 text-red-500 hover:bg-red-50"
                        title="Retirer"
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Note / conditions */}
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              Note ou conditions (optionnel)
            </label>
            <textarea
              rows={2}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Ex. Livraison sous 48h après confirmation, règlement Wave / virement..."
              className="w-full rounded-xl border border-gray-300 px-3 py-2 text-sm outline-none focus:border-jokko"
            />
          </div>

          {/* Total + Actions */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-t pt-4">
            <div>
              <p className="text-xs text-slate-500">Montant total proforma</p>
              <p className="text-2xl font-bold text-slate-900">
                {formatMoney(totalAmount)}
              </p>
            </div>
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={onClose}
                className="rounded-xl border border-gray-300 px-4 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50"
              >
                Annuler
              </button>
              <button
                type="submit"
                disabled={submitting || lines.length === 0}
                className="rounded-xl bg-jokko px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-jokko-deep disabled:opacity-60"
              >
                {submitting
                  ? "Enregistrement..."
                  : initial
                    ? "Enregistrer"
                    : "Créer la proforma"}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
