import {
  CreditCard,
  FileText,
  Filter,
  Loader2,
  Lock,
  MessageCircle,
  Pencil,
  Plus,
  Printer,
  Search,
  Share2,
} from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import toast from "react-hot-toast";
import { PaymentMethodBadges } from "../components/PaymentMethodBadges";
import { FeatureTip } from "../components/FeatureTip";
import { showModal } from "../components/upgradeModal";
import { InvoiceDetailModal } from "../features/invoices/components/InvoiceDetailModal";
import { InvoiceEditModal } from "../features/invoices/components/InvoiceEditModal";
import { InvoicePaymentCard } from "../features/invoices/components/InvoicePaymentCard";
import { ProformaTab } from "../features/proformas/components/ProformaTab";
import { SALE_STATUS_BADGE, SALE_STATUS_LABEL } from "../features/sales/types";
import { useSubscription } from "../hooks/useSubscription";
import {
  getClients,
  getCurrentCash,
  getInvoices,
  getProducts,
  remindClient,
} from "../services/index";
import { useAuth } from "../contexts/AuthContext";
import type { Client, Product, Sale, SubscriptionInfo } from "../types/index";
import { buildDebtReminderWhatsAppUrl } from "../utils/debtReminder";
import { formatMoney } from "../utils/format";
import { PAYMENT_METHOD_OPTIONS } from "../utils/paymentMethods";
import {
  printInvoice as doPrint,
  shareInvoicePdf,
} from "../utils/printInvoice";
import { api } from "../services/api";
import type { ShopInvoiceBranding } from "../types/invoiceBranding";
import { hasFeature } from "../utils/subscription.checker";
import type { UpgradeFeature } from "../utils/upgradeFeaturesData";

export default function Invoices() {
  const [invoices, setInvoices] = useState<Sale[]>([]);
  const [stats, setStats] = useState({
    totalInvoices: 0,
    totalRevenue: 0,
    totalCollected: 0,
    totalOutstanding: 0,
  });
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [cashOpen, setCashOpen] = useState<boolean | null>(null);

  // Filtres
  const [search, setSearch] = useState(
    () => new URLSearchParams(window.location.search).get("search") || "",
  );
  const [status, setStatus] = useState("");
  const [paymentMethodFilter, setPaymentMethodFilter] = useState("");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [showFilters, setShowFilters] = useState(false);

  // Modals / panneaux actifs
  const [payingInvoice, setPayingInvoice] = useState<Sale | null>(null);
  const [detailInvoice, setDetailInvoice] = useState<Sale | null>(null);
  const [editingInvoice, setEditingInvoice] = useState<Sale | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [clients, setClients] = useState<Client[]>([]);
  const [printMenuFor, setPrintMenuFor] = useState<number | null>(null);
  const [sharingInvoiceId, setSharingInvoiceId] = useState<number | null>(null);
  const [isUpgradeModalOpen, setIsUpgradeModalOpen] = useState(false);
  const [upgradeFeatureKey, setUpgradeFeatureKey] =
    useState<UpgradeFeature>("exportPdfOrExcel");
  const [activeTab, setActiveTab] = useState<"invoices" | "proformas">(() =>
    new URLSearchParams(window.location.search).get("tab") === "proformas"
      ? "proformas"
      : "invoices",
  );
  const [openProformaCreateSignal, setOpenProformaCreateSignal] = useState(0);

  const { user, isAdmin: admin } = useAuth();
  const { subscription } = useSubscription();

  const canUseProforma =
    hasFeature(subscription as SubscriptionInfo, "PROFORMA_INVOICES") ||
    subscription?.plan?.code === "PRO" ||
    subscription?.plan?.code === "PREMIUM" ||
    user?.plan === "PRO" ||
    user?.plan === "PREMIUM";

  const openProformaTab = (triggerCreate = false) => {
    if (!canUseProforma) {
      setUpgradeFeatureKey("proformaInvoices");
      setIsUpgradeModalOpen(true);
      return;
    }
    setActiveTab("proformas");
    if (triggerCreate) {
      setOpenProformaCreateSignal((n) => n + 1);
    }
  };

  const fetchInvoices = useCallback(async () => {
    setLoading(true);
    try {
      const res = await getInvoices({
        search: search || undefined,
        status: status || undefined,
        paymentMethod: paymentMethodFilter || undefined,
        dateFrom: dateFrom || undefined,
        dateTo: dateTo || undefined,
        page,
        limit: 7,
      });
      setInvoices(res.data);
      setStats(res.stats);
      setTotal(res.pagination.total);
      setTotalPages(res.pagination.totalPages);
    } catch {
      toast.error("Erreur chargement factures");
    } finally {
      setLoading(false);
    }
  }, [search, status, paymentMethodFilter, dateFrom, dateTo, page]);

  useEffect(() => {
    let active = true;
    getCurrentCash()
      .then((res) => {
        if (active) setCashOpen(res.open);
      })
      .catch(() => {
        if (active) setCashOpen(false);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const delay = search ? 300 : 0;
    const timer = window.setTimeout(() => {
      void fetchInvoices();
    }, delay);
    return () => window.clearTimeout(timer);
  }, [fetchInvoices, search]);

  const canEdit = (invoice: Sale) =>
    admin && invoice.status !== "PAID" && invoice.paidAmount === 0;

  const openEdit = async (invoice: Sale) => {
    if (!canEdit(invoice)) return;
    try {
      const [productsRes, clientsRes] = await Promise.all([
        getProducts({ limit: 1000 }),
        getClients(),
      ]);
      setProducts(productsRes.data);
      setClients(clientsRes.client);
      setEditingInvoice(invoice);
    } catch {
      toast.error("Erreur chargement produits/clients");
    }
  };

  const [shopBranding, setShopBranding] = useState<
    Partial<ShopInvoiceBranding> | undefined
  >(undefined);

  useEffect(() => {
    api
      .get("/shop/settings")
      .then((res) => {
        const d = res.data;
        setShopBranding({
          shopName: d.name,
          phone: d.phone,
          address: d.address,
          ninea: d.ninea,
          rccm: d.rccm,
          logoUrl: d.logoUrl,
          invoiceTemplate: d.invoiceTemplate,
          invoicePrimaryColor: d.invoicePrimaryColor,
          invoiceFooterText: d.invoiceFooterText,
          invoiceShowLogo: d.invoiceShowLogo,
          invoiceShowNineaRccm: d.invoiceShowNineaRccm,
          invoiceShowCashier: d.invoiceShowCashier,
          invoiceShowNotes: d.invoiceShowNotes,
          invoiceShowSignatureBox: d.invoiceShowSignatureBox,
          invoiceStampUrl: d.invoiceStampUrl,
          effectivePlanCode:
            d.effectivePlanCode ?? d.subscriptions?.[0]?.plan?.code ?? "FREE",
        });
      })
      .catch(() => undefined);
  }, []);

  if (!user) {
    toast.error("User not found");
    return null;
  }

  const resolvedLogoUrl =
    shopBranding?.logoUrl || localStorage.getItem("shopLogo") || undefined;

  const printA4 = (invoice: Sale) =>
    doPrint(invoice, user, "A4", resolvedLogoUrl, shopBranding);
  const printThermal = (invoice: Sale) =>
    doPrint(invoice, user, "THERMAL", undefined, shopBranding);
  const printThermal58 = (invoice: Sale) =>
    doPrint(invoice, user, "THERMAL_58", undefined, shopBranding);

  const handleSharePdf = async (invoice: Sale) => {
    setPrintMenuFor(null);
    setSharingInvoiceId(invoice.id);
    try {
      const result = await shareInvoicePdf(
        invoice,
        user,
        resolvedLogoUrl,
        shopBranding,
      );
      if (result === "downloaded") {
        toast.success(
          "Facture PDF téléchargée — vous pouvez la partager sur WhatsApp ou par e-mail.",
        );
      }
    } catch {
      toast.error("Impossible de générer le PDF de la facture.");
    } finally {
      setSharingInvoiceId(null);
    }
  };

  return (
    <section className="space-y-6">
      <FeatureTip
        storageKey="invoices_whatsapp_proforma"
        title="Astuce facturation"
        description="Relancez vos clients impayés en 1 clic sur WhatsApp ou préparez des Factures Proforma (Devis) convertibles en vente sans toucher au stock."
      />

      {/* Sous-onglets Factures / Proformas + bouton raccourci */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-white p-2.5 shadow-sm">
        <div className="inline-flex rounded-xl bg-slate-100 p-1">
          <button
            type="button"
            onClick={() => setActiveTab("invoices")}
            className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-sm font-semibold transition ${
              activeTab === "invoices"
                ? "bg-white text-slate-900 shadow-sm"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            Factures
          </button>
          <button
            type="button"
            onClick={() => openProformaTab(false)}
            className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-sm font-semibold transition ${
              activeTab === "proformas" && canUseProforma
                ? "bg-white text-slate-900 shadow-sm"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            <FileText size={15} />
            Proformas
            {!canUseProforma && (
              <Lock size={13} className="text-amber-600" />
            )}
          </button>
        </div>

        <button
          type="button"
          onClick={() => openProformaTab(true)}
          className={`inline-flex w-full items-center justify-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold transition sm:w-auto sm:text-sm ${
            canUseProforma
              ? "bg-jokko text-white hover:bg-jokko-deep"
              : "border border-amber-200 bg-amber-50 text-amber-800 hover:bg-amber-100"
          }`}
        >
          {canUseProforma ? (
            <Plus size={15} />
          ) : (
            <Lock size={14} className="text-amber-600" />
          )}
          Nouvelle proforma
        </button>
      </div>

      {activeTab === "proformas" && canUseProforma ? (
        <ProformaTab
          cashOpen={cashOpen === true}
          shopBranding={shopBranding}
          openCreateSignal={openProformaCreateSignal}
          onSaleCreated={() => {
            void fetchInvoices();
          }}
          onJumpToInvoice={(invoiceNumber) => {
            setSearch(invoiceNumber);
            setPage(1);
            setActiveTab("invoices");
          }}
        />
      ) : (
        <>
      {/* Alerte caisse fermée */}
      {cashOpen === false && (
        <div className="flex flex-col gap-3 rounded-2xl border border-red-200 bg-red-50 px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:gap-4 sm:px-5">
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-red-100 text-red-600">
              <Lock size={20} />
            </div>
            <div className="min-w-0">
              <p className="font-semibold text-red-800">
                Caisse fermée — Paiements bloqués
              </p>
              <p className="mt-0.5 text-sm text-red-600">
                Ouvrez la caisse pour encaisser des paiements sur les factures.
              </p>
            </div>
          </div>
          <a
            href="/cash"
            className="shrink-0 self-start rounded-xl bg-red-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-red-700 sm:self-auto"
          >
            Ouvrir la caisse →
          </a>
        </div>
      )}

      {/* Stats globales */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4 xl:grid-cols-4">
        {[
          {
            label: "Total factures",
            value: stats.totalInvoices,
            color: "text-slate-900",
          },
          {
            label: "Chiffre d'affaires",
            value: formatMoney(stats.totalRevenue),
            color: "text-slate-900",
          },
          {
            label: "Montant encaissé",
            value: formatMoney(stats.totalCollected),
            color: "text-emerald-600",
          },
          {
            label: "Reste à encaisser",
            value: formatMoney(stats.totalOutstanding),
            color: "text-red-600",
          },
        ].map((s) => (
          <div key={s.label} className="rounded-2xl bg-white p-5 shadow-sm">
            <p className="text-sm text-gray-500">{s.label}</p>
            <p className={`mt-2 text-xl font-bold ${s.color}`}>{s.value}</p>
          </div>
        ))}
      </div>

      {/* Barre de recherche */}
      <div className="rounded-2xl bg-white p-4 shadow-sm space-y-3">
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative flex-1 min-w-50">
            <Search
              size={16}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-600"
            />
            <input
              type="text"
              placeholder="Rechercher par numéro, client, téléphone..."
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              className="w-full rounded-xl border border-gray-300 py-2.5 pl-9 pr-4 text-sm outline-none focus:border-jokko"
            />
          </div>
          <select
            value={status}
            onChange={(e) => {
              setStatus(e.target.value);
              setPage(1);
            }}
            className="rounded-xl border border-gray-300 px-4 py-2.5 text-sm outline-none focus:border-jokko"
          >
            <option value="">Tous statuts</option>
            <option value="PAID">Payées</option>
            <option value="PARTIAL">Partielles</option>
            <option value="UNPAID">Non réglées</option>
          </select>
          <select
            value={paymentMethodFilter}
            onChange={(e) => {
              setPaymentMethodFilter(e.target.value);
              setPage(1);
            }}
            className="rounded-xl border border-gray-300 px-4 py-2.5 text-sm outline-none focus:border-jokko"
          >
            <option value="">Tous paiements</option>
            <option value="MIXED">Paiement mixte</option>
            {PAYMENT_METHOD_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
          <button
            onClick={() => setShowFilters((v) => !v)}
            className="flex items-center gap-2 rounded-xl border border-gray-300 px-4 py-2.5 text-sm text-gray-700 hover:bg-gray-50"
          >
            <Filter size={15} />
            Filtres dates
          </button>
        </div>

        {showFilters && (
          <div className="flex flex-wrap items-center gap-3 pt-1">
            <div>
              <label className="mb-1 block text-xs text-gray-500">
                Date de début
              </label>
              <input
                type="date"
                value={dateFrom}
                onChange={(e) => {
                  setDateFrom(e.target.value);
                  setPage(1);
                }}
                className="rounded-xl border border-gray-300 px-3 py-2 text-sm outline-none focus:border-jokko"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs text-gray-500">
                Date de fin
              </label>
              <input
                type="date"
                value={dateTo}
                onChange={(e) => {
                  setDateTo(e.target.value);
                  setPage(1);
                }}
                className="rounded-xl border border-gray-300 px-3 py-2 text-sm outline-none focus:border-jokko"
              />
            </div>
            {(dateFrom || dateTo) && (
              <button
                onClick={() => {
                  setDateFrom("");
                  setDateTo("");
                  setPage(1);
                }}
                className="mt-4 rounded-xl border border-gray-300 px-3 py-2 text-xs text-gray-600 hover:bg-gray-50"
              >
                Effacer dates
              </button>
            )}
          </div>
        )}
      </div>

      {/* Panneau paiement */}
      {payingInvoice && (
        <InvoicePaymentCard
          key={payingInvoice.id}
          invoice={payingInvoice}
          cashOpen={cashOpen}
          onClose={() => setPayingInvoice(null)}
          onSuccess={async (invoiceId) => {
            await fetchInvoices();
            if (detailInvoice?.id === invoiceId) {
              const res = await getInvoices({
                search: String(invoiceId),
                page: 1,
                limit: 1,
              });
              if (res.data[0]) setDetailInvoice(res.data[0]);
            }
          }}
        />
      )}

      {/* Modal modification facture */}
      {editingInvoice && (
        <InvoiceEditModal
          invoice={editingInvoice}
          products={products}
          clients={clients}
          onClose={() => setEditingInvoice(null)}
          onSuccess={fetchInvoices}
        />
      )}

      {/* Modal détail facture */}
      {detailInvoice && (
        <InvoiceDetailModal
          invoice={detailInvoice}
          canEdit={canEdit(detailInvoice)}
          isSharingPdf={sharingInvoiceId === detailInvoice.id}
          onPrintA4={printA4}
          onPrintThermal={printThermal}
          onPrintThermal58={printThermal58}
          onSharePdf={handleSharePdf}
          onEdit={(inv) => {
            setDetailInvoice(null);
            openEdit(inv);
          }}
          onPay={(inv) => {
            setDetailInvoice(null);
            setPayingInvoice(inv);
          }}
          onClose={() => setDetailInvoice(null)}
        />
      )}

      {/* Liste factures */}
      <p className="text-sm text-gray-500">{total} facture(s)</p>

      {loading ? (
        <div className="rounded-2xl bg-white p-8 text-center text-slate-600">
          Chargement...
        </div>
      ) : !invoices.length ? (
        <div className="rounded-2xl bg-white p-8 text-center text-slate-600">
          Aucune facture trouvée.
        </div>
      ) : (
        <div className="space-y-2">
          {invoices.map((invoice) => (
            <div
              key={invoice.id}
              className="rounded-2xl bg-white px-5 py-4 shadow-sm hover:shadow-md transition cursor-pointer"
              onClick={() => setDetailInvoice(invoice)}
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-bold text-slate-900">
                      {invoice.invoiceNumber}
                    </span>
                    <span
                      className={`rounded-full px-2 py-0.5 text-xs font-medium ${SALE_STATUS_BADGE[invoice.status]}`}
                    >
                      {SALE_STATUS_LABEL[invoice.status]}
                    </span>
                    <PaymentMethodBadges payments={invoice.payments} />
                  </div>
                  <p className="text-sm text-gray-500 mt-0.5">
                    {invoice.client?.name ||
                      invoice.customerName ||
                      "Client non précisé"}{" "}
                    • {new Date(invoice.createdAt).toLocaleDateString("fr-FR")}{" "}
                    • {invoice.items.length} article(s)
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-4">
                  <div className="text-right text-sm">
                    <p className="font-bold text-slate-900">
                      {formatMoney(invoice.totalAmount)}
                    </p>
                    <p className="text-xs text-slate-600">
                      Payé :{" "}
                      <span className="text-emerald-600 font-medium">
                        {formatMoney(invoice.paidAmount)}
                      </span>
                      {invoice.remaining > 0 && (
                        <>
                          {" "}
                          • Reste :{" "}
                          <span className="text-red-600 font-medium">
                            {formatMoney(invoice.remaining)}
                          </span>
                        </>
                      )}
                    </p>
                  </div>

                  <div
                    className="flex flex-wrap items-center gap-2"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <div className="relative">
                      <button
                        onClick={() =>
                          setPrintMenuFor(
                            printMenuFor === invoice.id ? null : invoice.id,
                          )
                        }
                        className="flex items-center gap-1.5 rounded-xl border border-gray-300 px-3 py-2 text-xs text-gray-700 hover:bg-gray-50"
                      >
                        <Printer size={13} /> Imprimer ▾
                      </button>
                      {printMenuFor === invoice.id && (
                        <div className="absolute left-0 top-9 z-20 w-52 overflow-hidden rounded-xl border border-gray-200 bg-white shadow-lg sm:left-auto sm:right-0">
                          <button
                            onClick={() => {
                              printA4(invoice);
                              setPrintMenuFor(null);
                            }}
                            className="flex w-full items-center gap-3 px-4 py-3 text-sm transition text-gray-700 hover:bg-slate-50"
                          >
                            <Printer size={13} className="shrink-0" />
                            <div className="text-left">
                              <p className="font-medium flex items-center gap-1.5">
                                Format A4
                              </p>
                              <p className="text-xs text-slate-600">
                                Facture professionnelle
                              </p>
                            </div>
                          </button>
                          <div className="border-t border-gray-100" />
                          <button
                            onClick={() => {
                              printThermal(invoice);
                              setPrintMenuFor(null);
                            }}
                            className="flex w-full items-center gap-3 px-4 py-3 text-sm text-gray-700 hover:bg-slate-50 transition"
                          >
                            <Printer size={13} className="shrink-0" />
                            <div className="text-left">
                              <p className="font-medium">Ticket 80 mm</p>
                              <p className="text-xs text-slate-600">
                                Imprimante de comptoir
                              </p>
                            </div>
                          </button>
                          <div className="border-t border-gray-100" />
                          <button
                            onClick={() => {
                              printThermal58(invoice);
                              setPrintMenuFor(null);
                            }}
                            className="flex w-full items-center gap-3 px-4 py-3 text-sm text-gray-700 hover:bg-slate-50 transition"
                          >
                            <Printer size={13} className="shrink-0" />
                            <div className="text-left">
                              <p className="font-medium">Ticket 58 mm</p>
                              <p className="text-xs text-slate-600">
                                Portable Bluetooth / Sunmi
                              </p>
                            </div>
                          </button>
                        </div>
                      )}
                    </div>
                    <button
                      type="button"
                      disabled={sharingInvoiceId === invoice.id}
                      onClick={() => handleSharePdf(invoice)}
                      title="Partager la facture en PDF"
                      className="flex items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-medium text-jokko-deep transition hover:bg-emerald-100 disabled:opacity-60"
                    >
                      {sharingInvoiceId === invoice.id ? (
                        <>
                          <Loader2 size={13} className="animate-spin" /> PDF…
                        </>
                      ) : (
                        <>
                          <Share2 size={13} /> Partager PDF
                        </>
                      )}
                    </button>
                    {canEdit(invoice) && (
                      <button
                        onClick={() => openEdit(invoice)}
                        className="flex items-center gap-1.5 rounded-xl border border-gray-300 px-3 py-2 text-xs text-gray-700 hover:bg-gray-50"
                      >
                        <Pencil size={13} /> Modifier
                      </button>
                    )}
                    {invoice.status !== "PAID" &&
                      invoice.status !== "CANCELLED" && (
                        <>
                          {invoice.remaining > 0 && invoice.client?.phone && (
                            <button
                              type="button"
                              onClick={() => {
                                const invoiceNum =
                                  invoice.invoiceNumber ||
                                  `FAC-${String(invoice.id).padStart(5, "0")}`;
                                const waUrl = buildDebtReminderWhatsAppUrl({
                                  clientName:
                                    invoice.client?.name ||
                                    invoice.customerName ||
                                    "Client",
                                  clientPhone: invoice.client?.phone,
                                  totalRemaining: invoice.remaining,
                                  shopName:
                                    shopBranding?.shopName ||
                                    user?.shopName ||
                                    "Jokko Business",
                                  shopPhone: shopBranding?.phone,
                                  invoiceNumbers: [invoiceNum],
                                });
                                window.open(
                                  waUrl,
                                  "_blank",
                                  "noopener,noreferrer",
                                );
                                if (invoice.clientId) {
                                  remindClient(invoice.clientId)
                                    .then(() =>
                                      toast.success(
                                        "Relance WhatsApp enregistrée",
                                      ),
                                    )
                                    .catch(() => {});
                                }
                              }}
                              title="Relancer le client sur WhatsApp pour cette facture"
                              className="flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3 py-2 text-xs font-medium text-white transition hover:bg-emerald-700"
                            >
                              <MessageCircle size={13} /> Relancer
                            </button>
                          )}
                          <button
                            onClick={() => {
                              if (!cashOpen) {
                                toast.error("La caisse est fermée.", {
                                  duration: 4000,
                                });
                                return;
                              }
                              setPayingInvoice(invoice);
                            }}
                            className={`flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-medium text-white transition ${
                              cashOpen
                                ? "bg-jokko hover:bg-jokko-deep"
                                : "bg-gray-400 cursor-not-allowed"
                            }`}
                          >
                            <CreditCard size={13} /> Payer
                          </button>
                        </>
                      )}
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Pagination */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-white px-4 py-3 shadow-sm sm:px-5">
        <button
          onClick={() => setPage((p) => Math.max(1, p - 1))}
          disabled={page === 1}
          className="rounded-xl border border-gray-300 px-3 py-2 text-xs font-medium text-gray-700 transition hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-30 sm:px-4 sm:text-sm"
        >
          ← Précédent
        </button>
        <span className="text-xs text-gray-500 tabular-nums sm:text-sm">
          Page <strong className="text-slate-900">{page}</strong> /{" "}
          <strong className="text-slate-900">{totalPages}</strong>
          <span className="ml-2 hidden text-slate-600 sm:inline">({total} au total)</span>
        </span>
        <button
          onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
          disabled={page === totalPages}
          className="rounded-xl border border-gray-300 px-3 py-2 text-xs font-medium text-gray-700 transition hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-30 sm:px-4 sm:text-sm"
        >
          Suivant →
        </button>
      </div>
        </>
      )}

      {isUpgradeModalOpen &&
        showModal(
          isUpgradeModalOpen,
          () => setIsUpgradeModalOpen(false),
          upgradeFeatureKey,
        )}
    </section>
  );
}
