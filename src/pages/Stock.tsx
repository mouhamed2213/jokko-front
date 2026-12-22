import { Download, ScanBarcode } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import toast from "react-hot-toast";
import { BarcodeScannerModal } from "../components/BarcodeScannerModal";
import { useBarcodeScanner } from "../hooks/useBarcodeScanner";
import { getProducts, getStockMovements } from "../services/index";
import { useAuth } from "../contexts/AuthContext";
import type { Product, StockMovement } from "../types/index";
import { findProductByBarcode, playScanBeep } from "../utils/barcode";
import { exportStockToExcel } from "../utils/exportExcel";

const fmt = (v: number) => v.toLocaleString("fr-FR");

const typeLabel: Record<string, { label: string; color: string }> = {
  ENTRY: { label: "Entrée", color: "bg-emerald-50 text-jokko-deep" },
  OUT: { label: "Sortie", color: "bg-red-100 text-red-800" },
  SALE: { label: "Vente", color: "bg-slate-100 text-slate-800" },
  ADJUST: { label: "Ajustement", color: "bg-amber-100 text-amber-900" },
};

export default function Stock() {
  const { user } = useAuth();
  const [products, setProducts] = useState<Product[]>([]);
  const [movements, setMovements] = useState<StockMovement[]>([]);
  const [totalMovements, setTotalMovements] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [productFilter, setProductFilter] = useState<number | "">("");
  const [typeFilter, setTypeFilter] = useState("");
  const [showScannerModal, setShowScannerModal] = useState(false);

  const handleBarcodeFilter = useCallback(
    (code: string) => {
      const found = findProductByBarcode(products, code);
      if (!found) {
        playScanBeep(false);
        toast.error(`Aucun produit trouvé pour le code "${code}".`);
        return;
      }
      playScanBeep(true);
      setLoading(true);
      setProductFilter(found.id);
      setPage(1);
      toast.success(`Mouvements filtrés : ${found.name}`);
    },
    [products],
  );

  useBarcodeScanner({
    enabled: !showScannerModal,
    onScan: handleBarcodeFilter,
  });

  useEffect(() => {
    getProducts({ limit: 500 })
      .then((res) => setProducts(res.data))
      .catch(() => toast.error("Erreur chargement des produits"));
  }, []);

  useEffect(() => {
    let active = true;
    getStockMovements({
      page,
      limit: 15,
      productId: productFilter || undefined,
      type: typeFilter || undefined,
    })
      .then((movRes) => {
        if (!active) return;
        setMovements(movRes.data || []);
        setTotalMovements(movRes.pagination?.total || 0);
        setTotalPages(movRes.pagination?.totalPages || 1);
      })
      .catch(() => {
        if (active) toast.error("Erreur chargement des mouvements");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [page, productFilter, typeFilter]);

  if (!user) {
    toast.error("User Not found");
    return null;
  }

  return (
    <section className="space-y-4">
      <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3.5 text-sm text-slate-700 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-xs leading-5 sm:text-sm">
          Pour ajouter ou retirer du stock, utilisez les boutons{" "}
          <strong className="font-semibold text-slate-900">Entrée</strong> /{" "}
          <strong className="font-semibold text-slate-900">Sortie</strong> dans{" "}
          <Link
            to="/products"
            className="font-semibold text-jokko-deep hover:underline"
          >
            Produits
          </Link>
          .
        </p>
        <Link
          to="/products"
          className="inline-flex h-9 shrink-0 items-center justify-center rounded-lg bg-jokko px-3.5 text-xs font-semibold text-white transition-colors hover:bg-jokko-deep"
        >
          Gérer les produits
        </Link>
      </div>

      {/* Filtres */}
      <div className="flex flex-col gap-2.5 lg:flex-row lg:items-center">
        <select
          value={productFilter}
          onChange={(e) => {
            setLoading(true);
            setProductFilter(e.target.value ? Number(e.target.value) : "");
            setPage(1);
          }}
          aria-label="Filtrer par produit"
          className="h-11 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm font-medium text-slate-800 outline-none focus:border-jokko focus:ring-2 focus:ring-jokko/20 lg:w-56"
        >
          <option value="">Tous les produits</option>
          {products.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
        </select>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setShowScannerModal(true)}
            title="Scanner un produit pour voir ses mouvements de stock"
            className="inline-flex h-11 shrink-0 items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 text-sm font-semibold text-jokko-deep transition-colors hover:bg-emerald-100"
          >
            <ScanBarcode size={16} />
            <span>Scanner</span>
          </button>

          <select
            value={typeFilter}
            onChange={(e) => {
              setLoading(true);
              setTypeFilter(e.target.value);
              setPage(1);
            }}
            aria-label="Filtrer par type de mouvement"
            className="h-11 min-w-0 flex-1 rounded-lg border border-slate-300 bg-white px-3 text-sm font-medium text-slate-800 outline-none focus:border-jokko focus:ring-2 focus:ring-jokko/20 lg:w-44 lg:flex-none"
          >
            <option value="">Tous les types</option>
            <option value="ENTRY">Entrées</option>
            <option value="OUT">Sorties</option>
            <option value="SALE">Ventes</option>
            <option value="ADJUST">Ajustements</option>
          </select>

          <button
            type="button"
            onClick={() => exportStockToExcel(movements, user)}
            className="inline-flex h-11 shrink-0 items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50"
          >
            <Download size={15} />
            <span>Excel</span>
          </button>
        </div>
      </div>

      <p className="text-xs font-medium tabular-nums text-slate-600">
        {totalMovements} mouvement{totalMovements > 1 ? "s" : ""}
      </p>

      {/* Historique */}
      {loading ? (
        <div className="rounded-xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-600">
          Chargement des mouvements...
        </div>
      ) : !movements.length ? (
        <div className="rounded-xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-600">
          Aucun mouvement enregistré.
        </div>
      ) : (
        <>
          {/* Desktop / Tablette (>= 640px) */}
          <div className="hidden overflow-hidden rounded-xl border border-slate-200 bg-white sm:block">
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-200 bg-app-bg text-xs font-semibold text-slate-600">
                    <th className="py-3 pl-4 pr-3">Produit</th>
                    <th className="px-3 py-3">Type</th>
                    <th className="px-3 py-3 text-right">Qté</th>
                    <th className="hidden px-3 py-3 md:table-cell">
                      Fournisseur
                    </th>
                    <th className="hidden px-3 py-3 lg:table-cell">
                      Utilisateur
                    </th>
                    <th className="hidden px-3 py-3 xl:table-cell">Note</th>
                    <th className="py-3 pl-3 pr-4 text-right">Date</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {movements.map((m) => (
                    <tr
                      key={m.id}
                      className="transition-colors hover:bg-app-bg/60"
                    >
                      <td className="py-3 pl-4 pr-3 font-semibold text-slate-900">
                        {m.product?.name || "—"}
                      </td>
                      <td className="whitespace-nowrap px-3 py-3">
                        <span
                          className={`inline-flex rounded-md px-2 py-0.5 text-xs font-semibold ${typeLabel[m.type]?.color}`}
                        >
                          {typeLabel[m.type]?.label || m.type}
                        </span>
                      </td>
                      <td className="whitespace-nowrap px-3 py-3 text-right font-semibold tabular-nums text-slate-900">
                        {fmt(m.quantity)}
                      </td>
                      <td className="hidden px-3 py-3 text-slate-700 md:table-cell">
                        {m.supplier?.name || "—"}
                      </td>
                      <td className="hidden px-3 py-3 text-slate-700 lg:table-cell">
                        {m.user?.name || "—"}
                      </td>
                      <td className="hidden max-w-44 truncate px-3 py-3 text-slate-600 xl:table-cell">
                        {m.note || "—"}
                      </td>
                      <td className="whitespace-nowrap py-3 pl-3 pr-4 text-right text-xs tabular-nums text-slate-600">
                        {new Date(m.createdAt).toLocaleString("fr-FR")}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Mobile (< 640px) : cartes compactes empilées */}
          <div className="space-y-2.5 sm:hidden">
            {movements.map((m) => (
              <article
                key={m.id}
                className="rounded-xl border border-slate-200 bg-white p-3.5"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-slate-900">
                      {m.product?.name || "—"}
                    </p>
                    <p className="mt-0.5 text-xs tabular-nums text-slate-600">
                      {new Date(m.createdAt).toLocaleString("fr-FR")}
                    </p>
                  </div>
                  <div className="shrink-0 text-right">
                    <p className="text-sm font-semibold tabular-nums text-slate-900">
                      {fmt(m.quantity)}
                    </p>
                    <span
                      className={`mt-1 inline-flex rounded-md px-2 py-0.5 text-[11px] font-semibold ${typeLabel[m.type]?.color}`}
                    >
                      {typeLabel[m.type]?.label || m.type}
                    </span>
                  </div>
                </div>
                {(m.supplier?.name || m.note) && (
                  <p className="mt-2 truncate border-t border-slate-100 pt-2 text-xs text-slate-600">
                    {m.supplier?.name ? `${m.supplier.name}` : ""}
                    {m.supplier?.name && m.note ? " · " : ""}
                    {m.note || ""}
                  </p>
                )}
              </article>
            ))}
          </div>

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-white px-4 py-3">
              <button
                type="button"
                onClick={() => {
                  setLoading(true);
                  setPage((p) => Math.max(1, p - 1));
                }}
                disabled={page === 1}
                className="h-9 rounded-lg border border-slate-300 bg-white px-3.5 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-40"
              >
                Précédent
              </button>
              <span className="text-xs font-medium tabular-nums text-slate-600">
                Page <strong className="text-slate-900">{page}</strong> /{" "}
                <strong className="text-slate-900">{totalPages}</strong>
              </span>
              <button
                type="button"
                onClick={() => {
                  setLoading(true);
                  setPage((p) => Math.min(totalPages, p + 1));
                }}
                disabled={page === totalPages}
                className="h-9 rounded-lg border border-slate-300 bg-white px-3.5 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-40"
              >
                Suivant
              </button>
            </div>
          )}
        </>
      )}
      {showScannerModal && (
        <BarcodeScannerModal
          title="Scanner un produit"
          subtitle="Scannez le code-barres pour filtrer son historique de stock."
          onScan={handleBarcodeFilter}
          onClose={() => setShowScannerModal(false)}
        />
      )}
    </section>
  );
}
