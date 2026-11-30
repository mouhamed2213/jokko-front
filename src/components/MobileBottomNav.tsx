import { LayoutGrid, Package, ShoppingCart, Wallet } from "lucide-react";
import { NavLink, useLocation } from "react-router-dom";

interface MobileBottomNavProps {
  onOpenMore: () => void;
  moreOpen: boolean;
}

const primaryPaths = ["/cash", "/sales", "/products", "/stock"];

export default function MobileBottomNav({
  onOpenMore,
  moreOpen,
}: MobileBottomNavProps) {
  const location = useLocation();
  const isStocksActive =
    location.pathname === "/products" || location.pathname === "/stock";
  const isMoreRoute = !primaryPaths.includes(location.pathname);
  const moreActive = moreOpen || isMoreRoute;

  const baseItem =
    "relative flex flex-1 flex-col items-center justify-center gap-1 py-2 text-[11px] font-medium transition-colors duration-150 min-h-[56px]";

  return (
    <nav
      aria-label="Navigation rapide mobile"
      className="safe-area-pb fixed inset-x-0 bottom-0 z-40 border-t border-slate-200 bg-white/95 backdrop-blur-md md:hidden"
    >
      <div className="mx-auto flex max-w-lg items-stretch">
        <NavLink
          to="/cash"
          className={({ isActive }) =>
            `${baseItem} ${isActive ? "text-jokko-deep font-semibold" : "text-slate-600"}`
          }
        >
          {({ isActive }) => (
            <>
              {isActive && (
                <span
                  aria-hidden
                  className="absolute inset-x-4 top-0 h-0.5 rounded-b bg-jokko"
                />
              )}
              <Wallet size={20} strokeWidth={isActive ? 2 : 1.75} />
              <span>Caisse</span>
            </>
          )}
        </NavLink>

        <NavLink
          to="/sales"
          className={({ isActive }) =>
            `${baseItem} ${isActive ? "text-jokko-deep font-semibold" : "text-slate-600"}`
          }
        >
          {({ isActive }) => (
            <>
              {isActive && (
                <span
                  aria-hidden
                  className="absolute inset-x-4 top-0 h-0.5 rounded-b bg-jokko"
                />
              )}
              <ShoppingCart size={20} strokeWidth={isActive ? 2 : 1.75} />
              <span>Ventes</span>
            </>
          )}
        </NavLink>

        <NavLink
          to="/products"
          className={() =>
            `${baseItem} ${isStocksActive ? "text-jokko-deep font-semibold" : "text-slate-600"}`
          }
        >
          {isStocksActive && (
            <span
              aria-hidden
              className="absolute inset-x-4 top-0 h-0.5 rounded-b bg-jokko"
            />
          )}
          <Package size={20} strokeWidth={isStocksActive ? 2 : 1.75} />
          <span>Stocks</span>
        </NavLink>

        <button
          type="button"
          onClick={onOpenMore}
          aria-expanded={moreOpen}
          aria-label="Plus de menus"
          className={`${baseItem} ${moreActive ? "text-jokko-deep font-semibold" : "text-slate-600"}`}
        >
          {moreActive && (
            <span
              aria-hidden
              className="absolute inset-x-4 top-0 h-0.5 rounded-b bg-jokko"
            />
          )}
          <LayoutGrid size={20} strokeWidth={moreActive ? 2 : 1.75} />
          <span>Plus</span>
        </button>
      </div>
    </nav>
  );
}
