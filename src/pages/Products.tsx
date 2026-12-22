import {
  AlertTriangle,
  Lock,
  Minus,
  Pen,
  Plus,
  ScanBarcode,
  Search,
  Trash2,
} from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import toast from "react-hot-toast";
import { useSearchParams } from "react-router-dom";
import { BarcodeScannerModal } from "../components/BarcodeScannerModal";
import { showModal } from "../components/upgradeModal";
import { HighlightedProductBanner } from "../features/products/components/HighlightedProductBanner";
import { ProductForm } from "../features/products/components/ProductForm";
import { StockMovementModal } from "../features/products/components/StockMovementModal";
import type { ProductStockStatus } from "../features/products/api";
import { useBarcodeScanner } from "../hooks/useBarcodeScanner";
import {
  createCategory,
  deleteProduct,
  getCategories,
  getProductById,
  getProducts,
  getSuppliers,
} from "../services/index";
import { useAuth } from "../contexts/AuthContext";
import { useSubscription } from "../hooks/useSubscription";
import type { Category, Product, Supplier } from "../types/index";
import { getApiErrorMessage } from "../utils/apiError";
import { formatMoney } from "../utils/format";
import { formatStockDisplay } from "../utils/packaging";

function getUnitTag(product: Product) {
  if (product.unitType === "CARTON") {
    return `Carton · ${product.unitsPerPack || 1}`;
  }
  if (product.unitType === "DOZEN") {
    return "Douzaine · 12";
  }
  return "Pièce";
}

function StockStatusBadge({ product }: { product: Product }) {
  if (product.quantity === 0) {
    return (
      <span className="inline-flex items-center rounded-md bg-red-100 px-2 py-0.5 text-[11px] font-semibold text-red-800">
        Rupture
      </span>
    );
  }
  if (product.quantity <= product.alertThreshold) {
    return (
      <span className="inline-flex items-center rounded-md bg-amber-100 px-2 py-0.5 text-[11px] font-semibold text-amber-900">
        Stock faible
      </span>
    );
  }
  return (
    <span className="inline-flex items-center rounded-md bg-emerald-50 px-2 py-0.5 text-[11px] font-medium text-jokko-deep">
      En stock
    </span>
  );
}

export default function Products() {
  const { subscription } = useSubscription();
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [total, setTotal] = useState(0);
  const [totalProducts, setTotalProducts] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [search, setSearch] = useState("");
  const [showScannerModal, setShowScannerModal] = useState(false);
  const [categoryFilter, setCategoryFilter] = useState<number | undefined>();
  const [loading, setLoading] = useState(true);

  const [showForm, setShowForm] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);

  const [newCategoryName, setNewCategoryName] = useState("");
  const [showCategoryForm, setShowCategoryForm] = useState(false);
  const [isUpgradeModalOpen, setIsUpgradeModalOpen] = useState(false);

  const [stockModal, setStockModal] = useState<{
    product: Product;
    mode: "ENTRY" | "OUT";
  } | null>(null);

  useBarcodeScanner({
    enabled: !showForm && !showScannerModal && !stockModal,
    onScan: (code) => {
      setSearch(code);
      setPage(1);
      toast.success(`Recherche code-barres : ${code}`);
    },
  });

  const [searchParams, setSearchParams] = useSearchParams();
  const highlightId = searchParams.get("highlight");
  const rawStockParam = searchParams.get("stockStatus");
  const stockStatusFilter: ProductStockStatus | "" =
    rawStockParam === "in_stock" ||
    rawStockParam === "low_stock" ||
    rawStockParam === "out_of_stock"
      ? rawStockParam
      : "";
  const [highlightedEntry, setHighlightedEntry] = useState<{
    id: string;
    product: Product | null;
  } | null>(null);
  const highlightedProduct =
    highlightId && highlightedEntry?.id === highlightId
      ? highlightedEntry.product
      : null;
  const loadingHighlight = Boolean(
    highlightId && highlightedEntry?.id !== highlightId,
  );

  const setStockStatusFilter = (nextStatus: ProductStockStatus | "") => {
    const next = new URLSearchParams(searchParams);
    if (nextStatus) {
      next.set("stockStatus", nextStatus);
    } else {
      next.delete("stockStatus");
    }
    setSearchParams(next, { replace: true });
    setPage(1);
  };

  const { isAdmin: admin } = useAuth();
  const maxProducts = subscription?.limits.products;
  const warningThreshold =
    maxProducts === null || maxProducts === undefined
      ? null
      : Math.ceil(maxProducts * 0.8);
  const isAlmostReached =
    warningThreshold !== null && totalProducts >= warningThreshold;
  const limiteReached =
    maxProducts !== null &&
    maxProducts !== undefined &&
    totalProducts >= maxProducts;

  const fetchData = useCallback(async (refreshLookups = true) => {
    setLoading(true);
    try {
      const prodPromise = getProducts({
        search: search.trim() || undefined,
        categoryId: categoryFilter,
        stockStatus: stockStatusFilter || undefined,
        page,
        limit: 25,
      });
      if (refreshLookups) {
        const [prodRes, cats, sups] = await Promise.all([
          prodPromise,
          getCategories(),
          getSuppliers({ page: 1, limit: 20 }),
        ]);
        setProducts(prodRes.data);
        setTotalProducts(prodRes.totalProducts);
        setTotal(prodRes.pagination.total);
        setTotalPages(prodRes.pagination.totalPages);
        setCategories(cats);
        setSuppliers(sups.data);
      } else {
        const prodRes = await prodPromise;
        setProducts(prodRes.data);
        setTotalProducts(prodRes.totalProducts);
        setTotal(prodRes.pagination.total);
        setTotalPages(prodRes.pagination.totalPages);
      }
    } catch {
      toast.error("Erreur chargement");
    } finally {
      setLoading(false);
    }
  }, [search, categoryFilter, stockStatusFilter, page]);

  useEffect(() => {
    let active = true;
    Promise.all([
      getCategories(),
      getSuppliers({ page: 1, limit: 20 }),
    ])
      .then(([cats, sups]) => {
        if (!active) return;
        setCategories(cats);
        setSuppliers(sups.data);
      })
      .catch(() => {
        // Silencieux si déjà géré par fetchData
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const delay = search ? 300 : 0;
    const timer = window.setTimeout(() => {
      void fetchData(false);
    }, delay);
    return () => window.clearTimeout(timer);
  }, [fetchData, search]);

  useEffect(() => {
    if (!highlightId) return;
    let active = true;
    getProductById(Number(highlightId))
      .then((product) => {
        if (active) setHighlightedEntry({ id: highlightId, product });
      })
      .catch(() => {
        if (!active) return;
        toast.error("Produit introuvable");
        setHighlightedEntry({ id: highlightId, product: null });
      });
    return () => {
      active = false;
    };
  }, [highlightId]);

  const clearHighlight = () => {
    const next = new URLSearchParams(searchParams);
    next.delete("highlight");
    setSearchParams(next);
  };

  const closeForm = () => {
    setEditingProduct(null);
    setShowForm(false);
  };

  const handleEdit = (p: Product) => {
    setEditingProduct(p);
    setShowForm(true);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleDelete = async (id: number) => {
    if (!confirm("Supprimer ce produit ?")) return;
    try {
      await deleteProduct(id);
      toast.success("Produit supprimé");
      await fetchData();
    } catch (error: unknown) {
      toast.error(getApiErrorMessage(error, "Erreur"));
    }
  };

  const handleCreateCategory = async () => {
    if (!newCategoryName.trim()) return;
    try {
      await createCategory(newCategoryName.trim());
      toast.success("Catégorie créée");
      setNewCategoryName("");
      setShowCategoryForm(false);
      const cats = await getCategories();
      setCategories(cats);
    } catch (error: unknown) {
      toast.error(getApiErrorMessage(error, "Erreur"));
    }
  };

  return (
    <section className="space-y-4">
      {(isAlmostReached || limiteReached) && (
        <div
          className={`flex flex-col gap-3 rounded-xl border p-4 text-sm sm:flex-row sm:items-center sm:justify-between ${
            limiteReached
              ? "border-red-200 bg-red-50 text-red-900"
              : "border-amber-200 bg-amber-50 text-amber-950"
          }`}
        >
          <div className="flex items-start gap-2.5">
            <AlertTriangle
              size={18}
              className={`mt-0.5 shrink-0 ${
                limiteReached ? "text-red-600" : "text-amber-700"
              }`}
            />
            <span className="text-xs leading-5 sm:text-sm">
              {limiteReached
                ? `Limite atteinte : ${totalProducts}/${maxProducts} produits utilisés sur votre forfait actuel.`
                : `Vous approchez de la limite de produits (${totalProducts}/${maxProducts}).`}
            </span>
          </div>

          <button
            type="button"
            onClick={() => setIsUpgradeModalOpen(true)}
            className={`inline-flex h-9 shrink-0 items-center justify-center rounded-lg px-3.5 text-xs font-semibold text-white transition-colors ${
              limiteReached
                ? "bg-red-700 hover:bg-red-800"
                : "bg-amber-900 hover:bg-amber-800"
            }`}
          >
            Passer au plan supérieur
          </button>
        </div>
      )}

      {highlightId && (
        <HighlightedProductBanner
          loading={loadingHighlight}
          product={highlightedProduct}
          admin={admin}
          onClear={clearHighlight}
          onStockEntry={(p) => setStockModal({ product: p, mode: "ENTRY" })}
          onEdit={handleEdit}
        />
      )}

      {/* Barre de recherche & actions */}
      <div className="flex flex-col gap-2.5 lg:flex-row lg:flex-wrap lg:items-center">
        <div className="flex min-w-0 flex-1 items-center gap-2">
          <div className="relative min-w-0 flex-1">
            <Search
              size={16}
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-600"
            />
            <input
              type="search"
              placeholder="Rechercher par nom, référence ou code-barres..."
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              className="h-11 w-full rounded-lg border border-slate-300 bg-white pl-9 pr-3 text-sm text-slate-900 outline-none placeholder:text-slate-500 focus:border-jokko focus:ring-2 focus:ring-jokko/20"
            />
          </div>
          <button
            type="button"
            onClick={() => setShowScannerModal(true)}
            title="Scanner un produit par code-barres"
            className="inline-flex h-11 shrink-0 items-center justify-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 text-sm font-semibold text-jokko-deep transition-colors hover:bg-emerald-100"
          >
            <ScanBarcode size={16} />
            <span className="hidden sm:inline">Scanner</span>
          </button>
        </div>

        <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap sm:items-center">
          <select
            value={categoryFilter ?? ""}
            onChange={(e) => {
              setCategoryFilter(
                e.target.value ? Number(e.target.value) : undefined,
              );
              setPage(1);
            }}
            aria-label="Filtrer par catégorie"
            className="h-11 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm font-medium text-slate-800 outline-none focus:border-jokko focus:ring-2 focus:ring-jokko/20 sm:w-44"
          >
            <option value="">Toutes catégories</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>

          <select
            value={stockStatusFilter}
            onChange={(e) =>
              setStockStatusFilter(e.target.value as ProductStockStatus | "")
            }
            aria-label="Filtrer par état de stock"
            className={`h-11 w-full rounded-lg border px-3 text-sm font-medium outline-none focus:border-jokko focus:ring-2 focus:ring-jokko/20 sm:w-44 ${
              stockStatusFilter === "out_of_stock"
                ? "border-red-300 bg-red-50 text-red-900"
                : stockStatusFilter === "low_stock"
                  ? "border-amber-300 bg-amber-50 text-amber-950"
                  : stockStatusFilter === "in_stock"
                    ? "border-jokko/40 bg-emerald-50 text-jokko-deep"
                    : "border-slate-300 bg-white text-slate-800"
            }`}
          >
            <option value="">Tous les états</option>
            <option value="in_stock">En stock</option>
            <option value="low_stock">Stock faible</option>
            <option value="out_of_stock">Rupture de stock</option>
          </select>

          {admin && (
            <>
              <button
                type="button"
                onClick={() => setShowCategoryForm((v) => !v)}
                className="h-11 w-full rounded-lg border border-slate-300 bg-white px-3.5 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 sm:w-auto"
              >
                + Catégorie
              </button>
              <button
                type="button"
                onClick={() => {
                  if (limiteReached) {
                    setIsUpgradeModalOpen(true);
                    return;
                  }
                  setEditingProduct(null);
                  setShowForm(true);
                }}
                className={`inline-flex h-11 w-full items-center justify-center gap-1.5 rounded-lg px-4 text-sm font-semibold text-white transition-colors sm:w-auto ${
                  limiteReached
                    ? "bg-amber-700 hover:bg-amber-800"
                    : "bg-jokko hover:bg-jokko-deep"
                }`}
              >
                {limiteReached ? <Lock size={15} /> : <Plus size={16} />}
                Nouveau produit
              </button>
            </>
          )}
        </div>
      </div>

      {/* Nouvelle catégorie */}
      {showCategoryForm && (
        <div className="flex flex-col gap-2.5 rounded-xl border border-slate-200 bg-white p-4 sm:flex-row sm:items-center">
          <input
            type="text"
            value={newCategoryName}
            onChange={(e) => setNewCategoryName(e.target.value)}
            placeholder="Nom de la catégorie"
            className="h-10 flex-1 rounded-lg border border-slate-300 bg-white px-3.5 text-sm text-slate-900 outline-none focus:border-jokko focus:ring-2 focus:ring-jokko/20"
          />
          <div className="flex gap-2">
            <button
              type="button"
              onClick={handleCreateCategory}
              className="h-10 rounded-lg bg-jokko px-4 text-sm font-semibold text-white hover:bg-jokko-deep"
            >
              Créer
            </button>
            <button
              type="button"
              onClick={() => setShowCategoryForm(false)}
              className="h-10 rounded-lg border border-slate-300 bg-white px-4 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Annuler
            </button>
          </div>
        </div>
      )}

      {/* Formulaire produit */}
      {showForm && (
        <ProductForm
          editingProduct={editingProduct}
          categories={categories}
          initialSuppliers={suppliers}
          hasSubscription={Boolean(subscription)}
          onSuccess={async () => {
            closeForm();
            await fetchData();
          }}
          onCancel={closeForm}
        />
      )}

      {/* Compteur */}
      <div className="flex items-center justify-between text-xs font-medium text-slate-600">
        <span className="tabular-nums">
          {total} produit{total > 1 ? "s" : ""}
        </span>
      </div>

      {/* Liste / Tableau produits */}
      {loading ? (
        <div className="rounded-xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-600">
          Chargement des produits...
        </div>
      ) : !products.length ? (
        <div className="rounded-xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-600">
          {search
            ? `Aucun résultat pour « ${search} ».`
            : "Aucun produit enregistré."}
        </div>
      ) : (
        <>
          {/* TABLEAU DENSE DESKTOP / TABLETTE (>= 640px) */}
          <div className="hidden overflow-hidden rounded-xl border border-slate-200 bg-white sm:block">
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-200 bg-app-bg text-xs font-semibold text-slate-600">
                    <th className="py-3 pl-4 pr-3">Produit</th>
                    <th className="px-3 py-3">Unité</th>
                    <th className="px-3 py-3 text-right">Prix vente</th>
                    <th className="hidden px-3 py-3 text-right md:table-cell">
                      Prix achat
                    </th>
                    <th className="px-3 py-3 text-right">Stock</th>
                    <th className="px-3 py-3">Statut</th>
                    <th className="py-3 pl-3 pr-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {products.map((product) => {
                    const isPack =
                      product.unitType && product.unitType !== "PIECE";
                    return (
                      <tr
                        key={product.id}
                        className="transition-colors hover:bg-app-bg/60"
                      >
                        <td className="py-3 pl-4 pr-3">
                          <div className="flex items-center gap-3">
                            <div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-slate-200 bg-app-subtle">
                              {product.imageUrl ? (
                                <img
                                  src={product.imageUrl}
                                  alt={product.name}
                                  loading="lazy"
                                  className="h-full w-full object-contain p-0.5"
                                />
                              ) : (
                                <span className="text-xs font-semibold text-slate-600">
                                  {product.name.charAt(0).toUpperCase()}
                                </span>
                              )}
                            </div>
                            <div className="min-w-0">
                              <p className="truncate font-semibold text-slate-900">
                                {product.name}
                              </p>
                              <p className="truncate text-xs text-slate-600">
                                {product.category?.name || "Sans catégorie"}
                                {product.reference
                                  ? ` · #${product.reference}`
                                  : ""}
                              </p>
                            </div>
                          </div>
                        </td>

                        <td className="whitespace-nowrap px-3 py-3">
                          <span className="inline-flex rounded-md border border-slate-200 bg-app-bg px-2 py-0.5 text-xs font-medium text-slate-700">
                            {getUnitTag(product)}
                          </span>
                        </td>

                        <td className="whitespace-nowrap px-3 py-3 text-right tabular-nums">
                          <p className="font-semibold text-slate-900">
                            {formatMoney(product.salePrice)}
                          </p>
                          {isPack && product.packSalePrice && (
                            <p className="text-xs font-medium text-jokko-deep">
                              Pack : {formatMoney(product.packSalePrice)}
                            </p>
                          )}
                        </td>

                        <td className="hidden whitespace-nowrap px-3 py-3 text-right tabular-nums text-slate-700 md:table-cell">
                          {formatMoney(product.purchasePrice)}
                        </td>

                        <td className="whitespace-nowrap px-3 py-3 text-right font-semibold tabular-nums text-slate-900">
                          {formatStockDisplay(
                            product.quantity,
                            product.unitType,
                            product.unitsPerPack,
                          )}
                        </td>

                        <td className="whitespace-nowrap px-3 py-3">
                          <StockStatusBadge product={product} />
                        </td>

                        <td className="whitespace-nowrap py-3 pl-3 pr-4 text-right">
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() =>
                                setStockModal({ product, mode: "ENTRY" })
                              }
                              title="Entrée de stock"
                              className="inline-flex h-8 items-center gap-1 rounded-md border border-jokko/25 bg-jokko/5 px-2 text-xs font-semibold text-jokko-deep transition-colors hover:bg-jokko/15"
                            >
                              <Plus size={13} />
                              <span className="hidden lg:inline">Entrée</span>
                            </button>
                            <button
                              type="button"
                              disabled={product.quantity === 0}
                              onClick={() =>
                                setStockModal({ product, mode: "OUT" })
                              }
                              title="Sortie de stock"
                              className="inline-flex h-8 items-center gap-1 rounded-md border border-slate-200 bg-white px-2 text-xs font-medium text-slate-700 transition-colors hover:border-red-200 hover:bg-red-50 hover:text-red-700 disabled:cursor-not-allowed disabled:opacity-40"
                            >
                              <Minus size={13} />
                              <span className="hidden lg:inline">Sortie</span>
                            </button>
                            {admin && (
                              <>
                                <button
                                  type="button"
                                  onClick={() => handleEdit(product)}
                                  title="Modifier"
                                  aria-label={`Modifier ${product.name}`}
                                  className="flex h-8 w-8 items-center justify-center rounded-md text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900"
                                >
                                  <Pen size={14} />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleDelete(product.id)}
                                  title="Supprimer"
                                  aria-label={`Supprimer ${product.name}`}
                                  className="flex h-8 w-8 items-center justify-center rounded-md text-slate-600 transition-colors hover:bg-red-50 hover:text-red-700"
                                >
                                  <Trash2 size={14} />
                                </button>
                              </>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* CARTES COMPACTES EMPILÉES MOBILE (< 640px) — ZÉRO SCROLL HORIZONTAL */}
          <div className="space-y-2.5 sm:hidden">
            {products.map((product) => (
              <article
                key={product.id}
                className="rounded-xl border border-slate-200 bg-white p-3.5"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-slate-900">
                      {product.name}
                    </p>
                    <div className="mt-1 flex flex-wrap items-center gap-1.5">
                      <span className="rounded bg-app-bg px-1.5 py-0.5 text-[11px] font-medium text-slate-700">
                        {getUnitTag(product)}
                      </span>
                      <StockStatusBadge product={product} />
                    </div>
                  </div>
                  <div className="shrink-0 text-right tabular-nums">
                    <p className="text-sm font-semibold text-jokko-deep">
                      {formatMoney(product.salePrice)}
                    </p>
                    <p className="mt-0.5 text-xs font-medium text-slate-700">
                      {formatStockDisplay(
                        product.quantity,
                        product.unitType,
                        product.unitsPerPack,
                      )}
                    </p>
                  </div>
                </div>

                <div className="mt-3 flex items-center gap-2 border-t border-slate-100 pt-2.5">
                  <button
                    type="button"
                    onClick={() => setStockModal({ product, mode: "ENTRY" })}
                    className="inline-flex h-9 flex-1 items-center justify-center gap-1 rounded-lg bg-jokko/10 text-xs font-semibold text-jokko-deep active:scale-[0.98]"
                  >
                    <Plus size={13} /> Entrée
                  </button>
                  <button
                    type="button"
                    disabled={product.quantity === 0}
                    onClick={() => setStockModal({ product, mode: "OUT" })}
                    className="inline-flex h-9 flex-1 items-center justify-center gap-1 rounded-lg border border-slate-200 bg-white text-xs font-medium text-slate-700 disabled:opacity-40"
                  >
                    <Minus size={13} /> Sortie
                  </button>
                  {admin && (
                    <>
                      <button
                        type="button"
                        onClick={() => handleEdit(product)}
                        aria-label={`Modifier ${product.name}`}
                        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-slate-200 text-slate-700"
                      >
                        <Pen size={14} />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(product.id)}
                        aria-label={`Supprimer ${product.name}`}
                        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-slate-200 text-red-700"
                      >
                        <Trash2 size={14} />
                      </button>
                    </>
                  )}
                </div>
              </article>
            ))}
          </div>
        </>
      )}

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-white px-4 py-3">
          <button
            type="button"
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            disabled={page === 1}
            className="h-9 rounded-lg border border-slate-300 bg-white px-3.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
          >
            Précédent
          </button>
          <span className="text-xs font-medium tabular-nums text-slate-600">
            Page <strong className="text-slate-900">{page}</strong> /{" "}
            <strong className="text-slate-900">{totalPages}</strong>
          </span>
          <button
            type="button"
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            disabled={page === totalPages}
            className="h-9 rounded-lg border border-slate-300 bg-white px-3.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
          >
            Suivant
          </button>
        </div>
      )}

      {isUpgradeModalOpen &&
        showModal(
          isUpgradeModalOpen,
          () => setIsUpgradeModalOpen(false),
          "maxProductReached",
        )}

      {stockModal && (
        <StockMovementModal
          product={stockModal.product}
          mode={stockModal.mode}
          initialSuppliers={suppliers}
          onClose={() => setStockModal(null)}
          onSuccess={async (productId) => {
            await fetchData();
            if (highlightId && Number(highlightId) === productId) {
              getProductById(Number(highlightId)).then((product) =>
                setHighlightedEntry({ id: highlightId, product }),
              );
            }
          }}
        />
      )}
      {showScannerModal && (
        <BarcodeScannerModal
          title="Rechercher par code-barres"
          subtitle="Scannez le code-barres pour retrouver le produit."
          onScan={(code) => {
            setSearch(code);
            setPage(1);
          }}
          onClose={() => setShowScannerModal(false)}
        />
      )}
    </section>
  );
}
