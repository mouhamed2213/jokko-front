import {
  CheckCircle2,
  FileText,
  Loader2,
  Pencil,
  Plus,
  Printer,
  Search,
  Share2,
  Trash2,
} from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import toast from "react-hot-toast";
import { useAuth } from "../../../contexts/AuthContext";
import { getClients, getProducts } from "../../../services/index";
import type {
  Client,
  Product,
  Proforma,
  ProformaStats,
  Sale,
} from "../../../types/index";
import type { ShopInvoiceBranding } from "../../../types/invoiceBranding";
import { formatDate, formatMoney } from "../../../utils/format";
import { printProforma, shareProformaPdf } from "../../../utils/printInvoice";
import { deleteProforma, getProformas, updateProformaStatus } from "../api";
import { PROFORMA_STATUS_BADGE, PROFORMA_STATUS_LABEL } from "../types";
import { ProformaConvertModal } from "./ProformaConvertModal";
import { ProformaDetailModal } from "./ProformaDetailModal";
import { ProformaFormModal } from "./ProformaFormModal";

interface ProformaTabProps {
  cashOpen: boolean;
  shopBranding?: Partial<ShopInvoiceBranding>;
  openCreateSignal: number;
  onSaleCreated: (sale: Sale) => void;
  onJumpToInvoice: (invoiceNumber: string) => void;
}

export function ProformaTab({
  cashOpen,
  shopBranding,
  openCreateSignal,
  onSaleCreated,
  onJumpToInvoice,
}: ProformaTabProps) {
  const { user, isAdmin } = useAuth();
  const [proformas, setProformas] = useState<Proforma[]>([]);
  const [stats, setStats] = useState<ProformaStats>({
    totalProformas: 0,
    pendingCount: 0,
    pendingAmount: 0,
    convertedCount: 0,
    convertedAmount: 0,
  });
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);

  const [catalogLoaded, setCatalogLoaded] = useState(false);
  const [products, setProducts] = useState<Product[]>([]);
  const [clients, setClients] = useState<Client[]>([]);

  const [showFormModal, setShowFormModal] = useState(false);
  const [editingProforma, setEditingProforma] = useState<Proforma | null>(null);
  const [detailProforma, setDetailProforma] = useState<Proforma | null>(null);
  const [convertingProforma, setConvertingProforma] = useState<Proforma | null>(
    null,
  );
  const [sharingId, setSharingId] = useState<number | null>(null);

  const fetchProformas = useCallback(async () => {
    setLoading(true);
    try {
      const res = await getProformas({
        search: search.trim() || undefined,
        status: statusFilter || undefined,
        page,
        limit: 10,
      });
      setProformas(res.data);
      setStats(res.stats);
      setTotal(res.pagination.total);
      setTotalPages(res.pagination.totalPages);
    } catch (err: unknown) {
      const apiErr = err as { response?: { data?: { message?: string } } };
      toast.error(
        apiErr?.response?.data?.message || "Erreur chargement des proformas",
      );
    } finally {
      setLoading(false);
    }
  }, [search, statusFilter, page]);

  useEffect(() => {
    const timer = window.setTimeout(() => void fetchProformas(), search ? 300 : 0);
    return () => window.clearTimeout(timer);
  }, [fetchProformas, search]);

  const ensureCatalogLoaded = useCallback(async () => {
    if (catalogLoaded) return true;
    try {
      const [prodRes, clientRes] = await Promise.all([
        getProducts({ limit: 500 }),
        getClients(),
      ]);
      setProducts(prodRes.data);
      setClients(clientRes.client);
      setCatalogLoaded(true);
      return true;
    } catch {
      toast.error("Erreur chargement des produits et clients");
      return false;
    }
  }, [catalogLoaded]);

  const openCreate = useCallback(async () => {
    const ok = await ensureCatalogLoaded();
    if (!ok) return;
    setEditingProforma(null);
    setShowFormModal(true);
  }, [ensureCatalogLoaded]);

  useEffect(() => {
    if (openCreateSignal <= 0) return;
    const timer = window.setTimeout(() => {
      void openCreate();
    }, 0);
    return () => window.clearTimeout(timer);
  }, [openCreateSignal, openCreate]);

  const openEdit = async (proforma: Proforma) => {
    const ok = await ensureCatalogLoaded();
    if (!ok) return;
    setDetailProforma(null);
    setEditingProforma(proforma);
    setShowFormModal(true);
  };

  const handlePrint = (proforma: Proforma) => {
    if (!user) return;
    printProforma(
      proforma,
      user,
      localStorage.getItem("shopLogo") || undefined,
      shopBranding,
    );
  };

  const handleSharePdf = async (proforma: Proforma) => {
    if (!user) return;
    setSharingId(proforma.id);
    try {
      const result = await shareProformaPdf(
        proforma,
        user,
        localStorage.getItem("shopLogo") || undefined,
        shopBranding,
      );
      if (proforma.status === "DRAFT") {
        await updateProformaStatus(proforma.id, "SENT").catch(() => {});
        void fetchProformas();
      }
      if (result === "shared") toast.success("Proforma PDF partagée");
      else if (result === "downloaded") toast.success("Proforma PDF téléchargée");
    } catch {
      toast.error("Impossible de générer le PDF de la proforma");
    } finally {
      setSharingId(null);
    }
  };

  const handleDelete = async (proforma: Proforma) => {
    if (!window.confirm(`Supprimer la proforma ${proforma.proformaNumber} ?`)) {
      return;
    }
    try {
      await deleteProforma(proforma.id);
      toast.success("Proforma supprimée");
      void fetchProformas();
    } catch (err: unknown) {
      const apiErr = err as { response?: { data?: { message?: string } } };
      toast.error(
        apiErr?.response?.data?.message ||
          "Impossible de supprimer la proforma",
      );
    }
  };

  return (
    <div className="space-y-5">
      {/* KPI */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="rounded-2xl bg-white p-4 shadow-sm">
          <p className="text-xs text-slate-500">Total proformas</p>
          <p className="mt-1 text-2xl font-bold text-slate-900">
            {stats.totalProformas}
          </p>
        </div>
        <div className="rounded-2xl bg-white p-4 shadow-sm">
          <p className="text-xs text-slate-500">En attente</p>
          <p className="mt-1 text-2xl font-bold text-sky-700">
            {stats.pendingCount}
          </p>
        </div>
        <div className="rounded-2xl bg-white p-4 shadow-sm">
          <p className="text-xs text-slate-500">Montant en attente</p>
          <p className="mt-1 text-lg font-bold text-slate-900 sm:text-xl">
            {formatMoney(stats.pendingAmount)}
          </p>
        </div>
        <div className="rounded-2xl bg-white p-4 shadow-sm">
          <p className="text-xs text-slate-500">Converties en ventes</p>
          <p className="mt-1 text-lg font-bold text-emerald-700 sm:text-xl">
            {stats.convertedCount} · {formatMoney(stats.convertedAmount)}
          </p>
        </div>
      </div>

      {/* Barre de recherche + filtres */}
      <div className="flex flex-col gap-3 rounded-2xl bg-white p-4 shadow-sm sm:flex-row sm:flex-wrap sm:items-center">
        <div className="relative w-full sm:min-w-[220px] sm:flex-1">
          <Search
            size={16}
            className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
          />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Rechercher par numéro, client, téléphone..."
            className="w-full rounded-xl border border-gray-300 py-2.5 pl-10 pr-4 text-sm outline-none focus:border-jokko"
          />
        </div>
        <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto">
          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(1);
            }}
            className="min-w-0 flex-1 rounded-xl border border-gray-300 px-3 py-2.5 text-sm outline-none focus:border-jokko sm:flex-none"
          >
            <option value="">Tous les statuts</option>
            <option value="DRAFT">Brouillon</option>
            <option value="SENT">Envoyée</option>
            <option value="CONVERTED">Convertie</option>
            <option value="EXPIRED">Expirée</option>
            <option value="CANCELLED">Annulée</option>
          </select>
          <button
            type="button"
            onClick={() => void openCreate()}
            className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-jokko px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-jokko-deep sm:flex-none"
          >
            <Plus size={16} /> Nouvelle proforma
          </button>
        </div>
      </div>

      <p className="text-sm text-gray-500">{total} proforma(s)</p>

      {/* Liste */}
      {loading ? (
        <div className="rounded-2xl bg-white p-8 text-center text-sm text-slate-500">
          Chargement des proformas...
        </div>
      ) : proformas.length === 0 ? (
        <div className="rounded-2xl bg-white p-10 text-center shadow-sm">
          <FileText size={32} className="mx-auto text-slate-300" />
          <p className="mt-3 font-semibold text-slate-800">
            Aucune facture proforma
          </p>
          <p className="mt-1 text-sm text-slate-500">
            Créez votre première proforma A4 et convertissez-la en vente en 1 clic dès validation client.
          </p>
          <button
            type="button"
            onClick={() => void openCreate()}
            className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-jokko px-4 py-2.5 text-sm font-semibold text-white hover:bg-jokko-deep"
          >
            <Plus size={16} /> Créer une proforma
          </button>
        </div>
      ) : (
        <div className="space-y-3">
          {proformas.map((p) => {
            const effStatus = p.effectiveStatus ?? p.status;
            const canModify = p.status === "DRAFT" || p.status === "SENT";
            return (
              <div
                key={p.id}
                className="rounded-2xl bg-white p-5 shadow-sm transition hover:shadow-md"
              >
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div
                    className="cursor-pointer space-y-1"
                    onClick={() => setDetailProforma(p)}
                  >
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-base font-bold text-slate-900">
                        {p.proformaNumber}
                      </span>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${PROFORMA_STATUS_BADGE[effStatus]}`}
                      >
                        {PROFORMA_STATUS_LABEL[effStatus]}
                      </span>
                      {p.convertedSale?.invoiceNumber && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onJumpToInvoice(p.convertedSale!.invoiceNumber!);
                          }}
                          className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-medium text-jokko-deep hover:underline"
                        >
                          → {p.convertedSale.invoiceNumber}
                        </button>
                      )}
                    </div>
                    <p className="text-sm text-slate-600">
                      {p.client?.name || p.customerName || "Client non précisé"}{" "}
                      • {formatDate(p.createdAt)} • {p.items.length} article(s)
                      {p.validUntil
                        ? ` • Valable jusqu'au ${formatDate(p.validUntil)}`
                        : ""}
                    </p>
                  </div>

                  <div className="text-right">
                    <p className="text-lg font-bold text-slate-900">
                      {formatMoney(p.totalAmount)}
                    </p>
                  </div>
                </div>

                <div className="mt-4 flex flex-wrap items-center gap-2 border-t pt-3">
                  <button
                    type="button"
                    onClick={() => handlePrint(p)}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-gray-300 px-3 py-2 text-xs font-medium text-gray-700 hover:bg-gray-50"
                  >
                    <Printer size={13} /> Imprimer A4
                  </button>
                  <button
                    type="button"
                    disabled={sharingId === p.id}
                    onClick={() => void handleSharePdf(p)}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-medium text-jokko-deep hover:bg-emerald-100 disabled:opacity-60"
                  >
                    {sharingId === p.id ? (
                      <>
                        <Loader2 size={13} className="animate-spin" /> PDF…
                      </>
                    ) : (
                      <>
                        <Share2 size={13} /> Partager PDF
                      </>
                    )}
                  </button>
                  {canModify && (
                    <>
                      <button
                        type="button"
                        onClick={() => void openEdit(p)}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-gray-300 px-3 py-2 text-xs text-gray-700 hover:bg-gray-50"
                      >
                        <Pencil size={13} /> Modifier
                      </button>
                      <button
                        type="button"
                        onClick={() => setConvertingProforma(p)}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-jokko px-3.5 py-2 text-xs font-semibold text-white hover:bg-jokko-deep"
                      >
                        <CheckCircle2 size={13} /> Valider en vente
                      </button>
                    </>
                  )}
                  {isAdmin && p.status !== "CONVERTED" && (
                    <button
                      type="button"
                      onClick={() => void handleDelete(p)}
                      className="ml-auto inline-flex items-center gap-1 rounded-xl border border-red-200 px-2.5 py-2 text-xs text-red-600 hover:bg-red-50"
                      title="Supprimer"
                    >
                      <Trash2 size={13} />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {totalPages > 1 && (
        <div className="flex items-center justify-between rounded-2xl bg-white px-5 py-3 shadow-sm">
          <button
            type="button"
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            disabled={page === 1}
            className="rounded-xl border border-gray-300 px-4 py-2 text-sm text-gray-700 hover:bg-gray-50 disabled:opacity-30"
          >
            ← Précédent
          </button>
          <span className="text-sm text-gray-500">
            Page <strong className="text-slate-900">{page}</strong> sur{" "}
            <strong className="text-slate-900">{totalPages}</strong>
          </span>
          <button
            type="button"
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            disabled={page === totalPages}
            className="rounded-xl border border-gray-300 px-4 py-2 text-sm text-gray-700 hover:bg-gray-50 disabled:opacity-30"
          >
            Suivant →
          </button>
        </div>
      )}

      {showFormModal && (
        <ProformaFormModal
          initial={editingProforma}
          products={products}
          clients={clients}
          onClientCreated={(created) =>
            setClients((prev) => [created, ...prev])
          }
          onClose={() => {
            setShowFormModal(false);
            setEditingProforma(null);
          }}
          onSaved={() => {
            setShowFormModal(false);
            setEditingProforma(null);
            void fetchProformas();
          }}
        />
      )}

      {detailProforma && (
        <ProformaDetailModal
          proforma={detailProforma}
          sharing={sharingId === detailProforma.id}
          onClose={() => setDetailProforma(null)}
          onPrint={() => handlePrint(detailProforma)}
          onSharePdf={() => void handleSharePdf(detailProforma)}
          onEdit={() => void openEdit(detailProforma)}
          onConvert={() => {
            const target = detailProforma;
            setDetailProforma(null);
            setConvertingProforma(target);
          }}
          onViewConvertedInvoice={(num) => {
            setDetailProforma(null);
            onJumpToInvoice(num);
          }}
        />
      )}

      {convertingProforma && (
        <ProformaConvertModal
          proforma={convertingProforma}
          cashOpen={cashOpen}
          onClose={() => setConvertingProforma(null)}
          onConverted={({ sale }) => {
            setConvertingProforma(null);
            void fetchProformas();
            onSaleCreated(sale);
          }}
        />
      )}
    </div>
  );
}
