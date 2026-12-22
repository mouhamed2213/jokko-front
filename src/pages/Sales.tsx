import {
  AlertTriangle,
  ArrowDown,
  Ban,
  History,
  Lock,
  ScanBarcode,
  Search,
  ShoppingCart,
} from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import toast from "react-hot-toast";
import { BarcodeScannerModal } from "../components/BarcodeScannerModal";
import { FeatureTip } from "../components/FeatureTip";
import { showModal } from "../components/upgradeModal";
import { AddToCartModal } from "../features/sales/components/AddToCartModal";
import { ProductCatalogCard } from "../features/sales/components/ProductCatalogCard";
import { RecentSalesModal } from "../features/sales/components/RecentSalesModal";
import { SalesCartPanel } from "../features/sales/components/SalesCartPanel";
import { cartLineKey, type CartItem } from "../features/sales/types";
import { useBarcodeScanner } from "../hooks/useBarcodeScanner";
import {
  getCategories,
  getCurrentCash,
  getProductByBarcode,
  getProducts,
  getSales,
} from "../services/index";
import { useAuth } from "../contexts/AuthContext";
import { useSubscription } from "../hooks/useSubscription";
import type {
  Category,
  PackagingUnit,
  Product,
  Sale,
} from "../types/index";
import { findProductByBarcode, playScanBeep } from "../utils/barcode";
import { formatMoney } from "../utils/format";
import {
  computeUnitPrice,
  formatStockDisplay,
  unitLabel,
} from "../utils/packaging";

export default function Sales() {
  const { user, isAdmin: admin } = useAuth();

  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loadingProducts, setLoadingProducts] = useState(true);
  const [productSearch, setProductSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState<number | "">("");

  const [cashOpen, setCashOpen] = useState<boolean | null>(null);
  const { subscription } = useSubscription();
  const [salesCount, setSalesCount] = useState<number>(0);
  const [isUpgradeModalOpen, setIsUpgradeModalOpen] = useState(false);

  const [cart, setCart] = useState<CartItem[]>([]);
  const [modalProduct, setModalProduct] = useState<Product | null>(null);
  const [recentSales, setRecentSales] = useState<Sale[]>([]);
  const [recentLoading, setRecentLoading] = useState(true);
  const [showRecentModal, setShowRecentModal] = useState(false);
  const [showScannerModal, setShowScannerModal] = useState(false);

  const fetchProducts = async () => {
    setLoadingProducts(true);
    try {
      const [prodRes, catRes] = await Promise.all([
        getProducts({ limit: 500 }),
        getCategories(),
      ]);
      setProducts(prodRes.data);
      setCategories(catRes);
    } catch {
      toast.error("Erreur chargement des produits");
    } finally {
      setLoadingProducts(false);
    }
  };

  const fetchRecentSales = async () => {
    setRecentLoading(true);
    try {
      const res = await getSales({ page: 1, limit: 10 });
      setRecentSales(res.data);
      setSalesCount(res.meta.salescount);
    } catch {
      toast.error("Erreur chargement des dernières ventes");
    } finally {
      setRecentLoading(false);
    }
  };

  useEffect(() => {
    let active = true;

    Promise.all([getProducts({ limit: 500 }), getCategories()])
      .then(([prodRes, catRes]) => {
        if (!active) return;
        setProducts(prodRes.data);
        setCategories(catRes);
      })
      .catch(() => {
        if (active) toast.error("Erreur chargement des produits");
      })
      .finally(() => {
        if (active) setLoadingProducts(false);
      });

    getSales({ page: 1, limit: 10 })
      .then((res) => {
        if (!active) return;
        setRecentSales(res.data);
        setSalesCount(res.meta.salescount);
      })
      .catch(() => {
        if (active) toast.error("Erreur chargement des dernières ventes");
      })
      .finally(() => {
        if (active) setRecentLoading(false);
      });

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

  const maxLimit = subscription?.limits.sales;
  const isLimitReached =
    maxLimit !== null && maxLimit !== undefined && salesCount >= maxLimit;
  const isLimitReachedApproche =
    maxLimit !== null &&
    maxLimit !== undefined &&
    salesCount < maxLimit &&
    salesCount >= Math.ceil(maxLimit * 0.8);

  const filteredProducts = products
    .filter((p) => p.quantity > 0)
    .filter((p) => !categoryFilter || p.categoryId === categoryFilter)
    .filter((p) => {
      if (!productSearch.trim()) return true;
      const q = productSearch.trim().toLowerCase();
      return (
        p.name.toLowerCase().includes(q) ||
        (p.reference?.toLowerCase().includes(q) ?? false)
      );
    });

  const cartTotal = cart.reduce(
    (sum, item) => sum + item.unitPrice * item.quantity,
    0,
  );
  const cartQty = cart.reduce((sum, item) => sum + item.quantity, 0);

  const piecesInCartForProduct = (productId: number, excludeKey?: string) =>
    cart.reduce((sum, item) => {
      if (item.productId !== productId) return sum;
      if (
        excludeKey &&
        cartLineKey(item.productId, item.soldUnit) === excludeKey
      ) {
        return sum;
      }
      const mult =
        item.soldUnit === "PIECE" ? 1 : Math.max(1, item.unitsPerPack);
      return sum + item.quantity * mult;
    }, 0);

  const handleConfirmAddToCart = (
    product: Product,
    unit: PackagingUnit,
    qty: number,
    price: number,
  ) => {
    if (!Number.isInteger(qty) || qty <= 0 || price <= 0) {
      return toast.error("Quantité et prix invalides");
    }
    const productUnit: PackagingUnit = product.unitType || "PIECE";
    const unitsPerPack = product.unitsPerPack || 1;
    const multiplier = unit === "PIECE" ? 1 : Math.max(1, unitsPerPack);
    const addedPieces = qty * multiplier;
    const alreadyPieces = piecesInCartForProduct(product.id);

    if (alreadyPieces + addedPieces > product.quantity) {
      return toast.error(
        `Stock insuffisant (${formatStockDisplay(
          product.quantity,
          productUnit,
          unitsPerPack,
        )} disponibles)`,
      );
    }

    const lineKey = cartLineKey(product.id, unit);
    const existingLine = cart.find(
      (c) => cartLineKey(c.productId, c.soldUnit) === lineKey,
    );
    const totalQtyInUnit = (existingLine?.quantity || 0) + qty;

    const tierForModalQty = computeUnitPrice(product, qty, unit);
    const adminOverrode = admin && price !== tierForModalQty.price;
    const tierForTotalQty = computeUnitPrice(product, totalQtyInUnit, unit);
    const resolvedUnitPrice = adminOverrode ? price : tierForTotalQty.price;

    setCart((prev) => {
      const existingIdx = prev.findIndex(
        (c) => cartLineKey(c.productId, c.soldUnit) === lineKey,
      );
      if (existingIdx >= 0) {
        const updated = [...prev];
        const prevItem = updated[existingIdx];
        const nextOverridden = adminOverrode || prevItem.priceOverridden;
        const nextPrice = adminOverrode
          ? price
          : prevItem.priceOverridden
            ? prevItem.unitPrice
            : tierForTotalQty.price;
        updated[existingIdx] = {
          ...prevItem,
          quantity: totalQtyInUnit,
          unitPrice: nextPrice,
          priceOverridden: nextOverridden,
        };
        return updated;
      }
      return [
        ...prev,
        {
          productId: product.id,
          productName: product.name,
          imageUrl: product.imageUrl,
          soldUnit: unit,
          unitType: productUnit,
          unitsPerPack,
          quantity: qty,
          unitPrice: resolvedUnitPrice,
          stock: product.quantity,
          salePrice: product.salePrice,
          packSalePrice: product.packSalePrice,
          semiWholesalePrice: product.semiWholesalePrice,
          semiWholesaleMinQty: product.semiWholesaleMinQty,
          wholesalePrice: product.wholesalePrice,
          wholesaleMinQty: product.wholesaleMinQty,
          priceOverridden: adminOverrode,
        },
      ];
    });
    toast.success(
      `${product.name} (${qty} ${unitLabel(unit, qty > 1)}) ajouté au panier`,
    );
    setModalProduct(null);
  };

  const handleBarcodeScan = useCallback(
    async (rawCode: string) => {
      if (cashOpen === false) {
        playScanBeep(false);
        toast.error("La caisse est fermée.");
        return;
      }
      if (isLimitReached) {
        playScanBeep(false);
        toast.error("Limite mensuelle de ventes atteinte.");
        return;
      }

      let found = findProductByBarcode(products, rawCode);
      if (!found) {
        try {
          found = await getProductByBarcode(rawCode);
        } catch {
          playScanBeep(false);
          toast.error(`Code-barres "${rawCode}" introuvable dans vos produits.`);
          return;
        }
      }

      if (found.quantity <= 0) {
        playScanBeep(false);
        toast.error(`"${found.name}" est en rupture de stock.`);
        return;
      }

      const defaultUnit: PackagingUnit = found.unitType || "PIECE";
      const priced = computeUnitPrice(found, 1, defaultUnit);
      playScanBeep(true);
      handleConfirmAddToCart(found, defaultUnit, 1, priced.price);
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [products, cart, cashOpen, isLimitReached],
  );

  useBarcodeScanner({
    enabled:
      !showScannerModal &&
      !modalProduct &&
      !showRecentModal &&
      cashOpen === true &&
      !isLimitReached,
    onScan: (code) => {
      void handleBarcodeScan(code);
    },
  });

  const removeFromCart = (productId: number, soldUnit: PackagingUnit) => {
    const key = cartLineKey(productId, soldUnit);
    setCart((prev) =>
      prev.filter((c) => cartLineKey(c.productId, c.soldUnit) !== key),
    );
  };

  const updateCartQty = (
    productId: number,
    soldUnit: PackagingUnit,
    quantity: number,
  ) => {
    const key = cartLineKey(productId, soldUnit);
    if (quantity <= 0) return removeFromCart(productId, soldUnit);
    const otherPieces = piecesInCartForProduct(productId, key);

    setCart((prev) =>
      prev.map((c) => {
        if (cartLineKey(c.productId, c.soldUnit) !== key) return c;
        const mult = c.soldUnit === "PIECE" ? 1 : Math.max(1, c.unitsPerPack);
        const maxQtyInUnit = Math.max(
          1,
          Math.floor((c.stock - otherPieces) / mult),
        );
        const nextQty = Math.min(quantity, maxQtyInUnit);
        const nextPrice = c.priceOverridden
          ? c.unitPrice
          : computeUnitPrice(c, nextQty, c.soldUnit).price;
        return { ...c, quantity: nextQty, unitPrice: nextPrice };
      }),
    );
  };

  const updateCartPrice = (
    productId: number,
    soldUnit: PackagingUnit,
    unitPrice: number,
  ) => {
    if (!admin) return;
    const key = cartLineKey(productId, soldUnit);
    setCart((prev) =>
      prev.map((c) =>
        cartLineKey(c.productId, c.soldUnit) === key
          ? { ...c, unitPrice, priceOverridden: true }
          : c,
      ),
    );
  };

  const scrollToCart = () => {
    document
      .getElementById("sales-cart-panel")
      ?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  if (!user) {
    toast.error("User not found");
    return null;
  }

  return (
    <section className={`space-y-4 ${cart.length > 0 ? "pb-20 lg:pb-0" : ""}`}>
      <FeatureTip
        storageKey="sales_barcode_scan"
        title="Encaissement rapide"
        description="Branchez une douchette USB/Bluetooth ou utilisez le bouton Scanner pour ajouter vos produits au panier en 1 seconde."
      />

      {/* Alerte caisse fermée */}
      {cashOpen === false && (
        <div className="flex flex-col gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-red-100 text-red-700">
              <Lock size={18} />
            </div>
            <div>
              <p className="text-sm font-semibold text-red-900">
                Caisse fermée — ventes bloquées
              </p>
              <p className="mt-0.5 text-xs text-red-800">
                Ouvrez la caisse journalière avant d'enregistrer une vente.
              </p>
            </div>
          </div>
          <a
            href="/cash"
            className="inline-flex h-10 shrink-0 items-center justify-center rounded-lg bg-red-700 px-4 text-sm font-semibold text-white transition-colors hover:bg-red-800"
          >
            Ouvrir la caisse
          </a>
        </div>
      )}

      {isLimitReachedApproche && !isLimitReached && (
        <div className="flex flex-col gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-amber-100 text-amber-800">
              <AlertTriangle size={18} />
            </div>
            <div>
              <p className="text-sm font-semibold text-amber-950">
                Plus que {(maxLimit as number) - salesCount} ventes disponibles
                ce mois
              </p>
              <p className="mt-0.5 text-xs text-amber-900">
                Limite actuelle : {maxLimit} ventes/mois.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setIsUpgradeModalOpen(true)}
            className="inline-flex h-10 shrink-0 items-center justify-center rounded-lg bg-amber-900 px-4 text-xs font-semibold text-white transition-colors hover:bg-amber-800"
          >
            Changer de forfait
          </button>
        </div>
      )}

      {isLimitReached && (
        <div className="flex flex-col gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-red-100 text-red-700">
              <Ban size={18} />
            </div>
            <div>
              <p className="text-sm font-semibold text-red-900">
                Limite mensuelle atteinte — ventes bloquées
              </p>
              <p className="mt-0.5 text-xs text-red-800">
                Vous avez utilisé vos {maxLimit} ventes ce mois.
                Réinitialisation le 1er du mois prochain.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setIsUpgradeModalOpen(true)}
            className="inline-flex h-10 shrink-0 items-center justify-center rounded-lg bg-red-700 px-4 text-xs font-semibold text-white transition-colors hover:bg-red-800"
          >
            Changer de forfait
          </button>
        </div>
      )}

      {/* Barre de recherche, catégorie et historique */}
      <div className="flex flex-col gap-2.5 lg:flex-row lg:items-center">
        <div className="relative flex-1">
          <Search
            size={16}
            className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-600"
          />
          <input
            type="search"
            placeholder="Rechercher par nom, référence ou code-barres..."
            value={productSearch}
            onChange={(e) => setProductSearch(e.target.value)}
            className="h-11 w-full rounded-lg border border-slate-300 bg-white pl-9 pr-3 text-sm text-slate-900 outline-none placeholder:text-slate-500 focus:border-jokko focus:ring-2 focus:ring-jokko/20"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setShowScannerModal(true)}
            disabled={cashOpen === false || isLimitReached}
            title="Scanner un produit avec la caméra (ou bippez directement avec une douchette USB)"
            className="inline-flex h-11 shrink-0 items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 text-sm font-semibold text-jokko-deep transition-colors hover:bg-emerald-100 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <ScanBarcode size={17} />
            <span>Scanner</span>
          </button>
          <select
            value={categoryFilter}
            onChange={(e) =>
              setCategoryFilter(e.target.value ? Number(e.target.value) : "")
            }
            aria-label="Filtrer par catégorie"
            className="h-11 min-w-0 flex-1 rounded-lg border border-slate-300 bg-white px-3 text-sm font-medium text-slate-800 outline-none focus:border-jokko focus:ring-2 focus:ring-jokko/20 lg:w-48 lg:flex-none"
          >
            <option value="">Toutes catégories</option>
            {categories.map((cat) => (
              <option key={cat.id} value={cat.id}>
                {cat.name}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => setShowRecentModal(true)}
            className="inline-flex h-11 shrink-0 items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 hover:text-slate-900"
          >
            <History size={16} strokeWidth={1.75} />
            <span className="hidden sm:inline">Dernières ventes</span>
          </button>
        </div>
      </div>

      {/* Contenu principal : produits + panier */}
      <div
        className={`grid grid-cols-1 gap-5 ${
          cart.length ? "lg:grid-cols-[1fr_360px] xl:grid-cols-[1fr_380px]" : ""
        }`}
      >
        <div className="min-w-0">
          {loadingProducts ? (
            <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-600">
              Chargement des produits...
            </div>
          ) : !filteredProducts.length ? (
            <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-600">
              Aucun produit disponible pour cette recherche.
            </div>
          ) : (
            <div
              className={`grid grid-cols-2 gap-3 sm:gap-4 ${
                cart.length
                  ? "sm:grid-cols-3 md:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4"
                  : "sm:grid-cols-3 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5"
              }`}
            >
              {filteredProducts.map((p) => {
                const inCartCount = cart
                  .filter((c) => c.productId === p.id)
                  .reduce((sum, c) => sum + c.quantity, 0);
                return (
                  <ProductCatalogCard
                    key={p.id}
                    product={p}
                    inCartCount={inCartCount}
                    onAdd={setModalProduct}
                  />
                );
              })}
            </div>
          )}
        </div>

        {/* Colonne panier */}
        {cart.length > 0 && (
          <SalesCartPanel
            cart={cart}
            admin={admin}
            cashOpen={cashOpen}
            piecesInCartForProduct={piecesInCartForProduct}
            onUpdateQty={updateCartQty}
            onUpdatePrice={updateCartPrice}
            onRemoveItem={removeFromCart}
            onClearCart={() => setCart([])}
            onSaleCreated={async () => {
              await Promise.all([fetchProducts(), fetchRecentSales()]);
            }}
          />
        )}
      </div>

      {/* Sticky CTA mobile/tablette : ancré au-dessus de la Bottom Nav sur mobile, à droite de la sidebar sur tablette */}
      {cart.length > 0 && (
        <div className="fixed inset-x-0 bottom-[56px] z-30 border-t border-slate-200 bg-white/95 px-4 py-2.5 shadow-[0_-4px_16px_rgba(15,23,42,0.08)] backdrop-blur-md md:bottom-0 md:left-64 lg:hidden">
          <button
            type="button"
            onClick={scrollToCart}
            className="flex h-12 w-full items-center justify-between rounded-lg bg-jokko px-4 text-sm font-semibold text-white transition-colors hover:bg-jokko-deep active:scale-[0.99]"
          >
            <span className="inline-flex items-center gap-2">
              <ShoppingCart size={17} strokeWidth={2} />
              <span>
                {cartQty} article{cartQty > 1 ? "s" : ""}
              </span>
            </span>
            <span className="inline-flex items-center gap-1.5 tabular-nums">
              Encaisser {formatMoney(cartTotal)}
              <ArrowDown size={15} strokeWidth={2} />
            </span>
          </button>
        </div>
      )}

      {/* Modal Ajouter au panier */}
      {modalProduct && (
        <AddToCartModal
          product={modalProduct}
          admin={admin}
          onConfirm={handleConfirmAddToCart}
          onClose={() => setModalProduct(null)}
        />
      )}

      {/* Modal Dernières ventes */}
      {showRecentModal && (
        <RecentSalesModal
          loading={recentLoading}
          sales={recentSales}
          onClose={() => setShowRecentModal(false)}
        />
      )}

      {showScannerModal && (
        <BarcodeScannerModal
          title="Scanner en caisse"
          subtitle="Scannez un ou plusieurs articles pour les ajouter au panier."
          continuous
          onScan={(code) => {
            void handleBarcodeScan(code);
          }}
          onClose={() => setShowScannerModal(false)}
        />
      )}

      {isUpgradeModalOpen &&
        showModal(
          isUpgradeModalOpen,
          () => setIsUpgradeModalOpen(false),
          "exportPdfOrExcel",
        )}
    </section>
  );
}
