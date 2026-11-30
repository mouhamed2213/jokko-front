import { BarChart3, Building2, CreditCard, LayoutGrid } from "lucide-react";
import { NavLink, useLocation } from "react-router-dom";

interface SuperAdminMobileBottomNavProps {
  onOpenMore: () => void;
  moreOpen: boolean;
}

const primaryPrefixes = ["/admin/dash", "/admin/shops", "/admin/subscriptions"];

export default function SuperAdminMobileBottomNav({
  onOpenMore,
  moreOpen,
}: SuperAdminMobileBottomNavProps) {
  const location = useLocation();
  const isMoreRoute = !primaryPrefixes.some(
    (prefix) =>
      location.pathname === prefix ||
      location.pathname.startsWith(`${prefix}/`),
  );
  const moreActive = moreOpen || isMoreRoute;

  const baseItem =
    "relative flex flex-1 flex-col items-center justify-center gap-1 py-2 text-[11px] font-medium transition-colors duration-150 min-h-[56px]";

  return (
    <nav
      aria-label="Navigation rapide Super Admin"
      className="safe-area-pb fixed inset-x-0 bottom-0 z-40 border-t border-slate-200 bg-white/95 backdrop-blur-md md:hidden"
    >
      <div className="mx-auto flex max-w-lg items-stretch">
        <NavLink
          to="/admin/dash"
          end
          className={({ isActive }) =>
            `${baseItem} ${isActive ? "font-semibold text-jokko-deep" : "text-slate-600"}`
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
              <BarChart3 size={20} strokeWidth={isActive ? 2 : 1.75} />
              <span>Accueil</span>
            </>
          )}
        </NavLink>

        <NavLink
          to="/admin/shops"
          className={({ isActive }) =>
            `${baseItem} ${isActive ? "font-semibold text-jokko-deep" : "text-slate-600"}`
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
              <Building2 size={20} strokeWidth={isActive ? 2 : 1.75} />
              <span>Boutiques</span>
            </>
          )}
        </NavLink>

        <NavLink
          to="/admin/subscriptions"
          className={({ isActive }) =>
            `${baseItem} ${isActive ? "font-semibold text-jokko-deep" : "text-slate-600"}`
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
              <CreditCard size={20} strokeWidth={isActive ? 2 : 1.75} />
              <span>Abonnements</span>
            </>
          )}
        </NavLink>

        <button
          type="button"
          onClick={onOpenMore}
          aria-expanded={moreOpen}
          aria-label="Plus de menus"
          className={`${baseItem} ${moreActive ? "font-semibold text-jokko-deep" : "text-slate-600"}`}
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
