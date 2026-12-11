import {
  BarChart3,
  Building2,
  ChevronDown,
  Clock,
  CreditCard,
  KeyRound,
  LogOut,
  Settings,
  UserRound,
  Users,
  Video,
  Wrench,
  X,
} from "lucide-react";
import { useState } from "react";
import { NavLink, useLocation, useNavigate } from "react-router-dom";
import Logo from "./public/Logo";
import { logoutSuperAdmin } from "../utils/superAdminAuth";

const superAdminLinks = [
  { name: "Tableau de bord", path: "/admin/dash", icon: BarChart3 },
  { name: "Boutiques", path: "/admin/shops", icon: Building2 },
  { name: "Propriétaires", path: "/admin/owners", icon: UserRound },
  { name: "Abonnements", path: "/admin/subscriptions", icon: CreditCard },
  { name: "Vidéos d'aide", path: "/admin/help-videos", icon: Video },
];

const settingsLinks = [
  { name: "Vue générale", path: "/admin/settings" },
  { name: "Maintenance", path: "/admin/settings/maintenance", icon: Wrench },
  {
    name: "Période de grâce",
    path: "/admin/settings/subscription-grace-period",
    icon: Clock,
  },
  { name: "Utilisateurs", path: "/admin/settings/users", icon: Users },
  { name: "Sécurité du compte", path: "/admin/security", icon: KeyRound },
];

function SidebarContent({ onClose }: { onClose?: () => void }) {
  const navigate = useNavigate();
  const location = useLocation();
  const [manualSettingsOpen, setManualSettingsOpen] = useState<boolean | null>(
    null,
  );
  const childIsActive = settingsLinks.some(
    (item) =>
      item.path !== "/admin/settings" &&
      (location.pathname === item.path ||
        location.pathname.startsWith(`${item.path}/`)),
  );
  const settingsOpen =
    manualSettingsOpen ??
    (childIsActive || location.pathname === "/admin/settings");
  const logout = () => logoutSuperAdmin(navigate);

  return (
    <div className="flex h-full w-full flex-col overflow-hidden bg-ink font-brand text-white">
      <div className="flex shrink-0 items-center justify-between gap-3 border-b border-white/10 px-4 py-4">
        <div>
          <Logo variant="sur-encre" className="h-9 w-auto" />
          <p className="mt-1.5 text-xs font-medium text-sun">Super Admin</p>
        </div>
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            aria-label="Fermer le menu"
            className="flex h-9 w-9 items-center justify-center rounded-lg text-white/80 transition-colors hover:bg-white/10 hover:text-white md:hidden"
          >
            <X size={18} strokeWidth={1.75} />
          </button>
        )}
      </div>

      <nav
        aria-label="Navigation Super Admin"
        className="min-h-0 flex-1 space-y-1 overflow-y-auto px-3 py-3"
      >
        {superAdminLinks.map((link) => {
          const Icon = link.icon;
          return (
            <NavLink
              key={link.path}
              to={link.path}
              onClick={onClose}
              end={link.path === "/admin/dash"}
              className={({ isActive }) =>
                `group flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium transition-colors duration-150 ${
                  isActive
                    ? "bg-jokko text-white"
                    : "text-white/75 hover:bg-white/8 hover:text-white"
                }`
              }
            >
              <Icon size={17} strokeWidth={1.75} />
              <span>{link.name}</span>
            </NavLink>
          );
        })}

        <div className="pt-1">
          <div
            className={`flex items-center justify-between rounded-lg px-3 py-2 text-sm font-medium transition-colors duration-150 ${
              location.pathname === "/admin/settings"
                ? "bg-jokko text-white"
                : "text-white/75 hover:bg-white/8 hover:text-white"
            }`}
          >
            <NavLink
              to="/admin/settings"
              onClick={() => {
                setManualSettingsOpen(!settingsOpen);
                onClose?.();
              }}
              aria-expanded={settingsOpen}
              className="flex flex-1 items-center gap-2.5"
            >
              <Settings size={17} strokeWidth={1.75} />
              <span>Paramètres</span>
            </NavLink>
            <button
              type="button"
              onClick={() => setManualSettingsOpen(!settingsOpen)}
              aria-label={
                settingsOpen ? "Fermer les paramètres" : "Ouvrir les paramètres"
              }
              aria-expanded={settingsOpen}
              className="rounded p-1 text-white/70 hover:text-white"
            >
              <ChevronDown
                size={14}
                className={`transition-transform duration-150 ${settingsOpen ? "rotate-180" : ""}`}
              />
            </button>
          </div>

          {settingsOpen && (
            <div className="ml-4 mt-1 space-y-0.5 border-l border-white/15 pl-3">
              {settingsLinks.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.path}
                    to={item.path}
                    end={item.path === "/admin/settings"}
                    onClick={onClose}
                    className={({ isActive }) =>
                      `flex items-center gap-2 rounded-md px-2.5 py-1.5 text-sm transition-colors duration-150 ${
                        isActive
                          ? "bg-white/12 font-medium text-sun"
                          : "text-white/70 hover:bg-white/8 hover:text-white"
                      }`
                    }
                  >
                    {Icon && <Icon size={14} strokeWidth={1.75} />}
                    <span>{item.name}</span>
                  </NavLink>
                );
              })}
            </div>
          )}
        </div>
      </nav>

      <div className="shrink-0 border-t border-white/10 p-3">
        <button
          type="button"
          onClick={logout}
          className="flex w-full items-center gap-2.5 rounded-lg border border-white/15 px-3 py-2 text-sm font-medium text-white/85 transition-colors hover:border-white/30 hover:bg-white/10 hover:text-white"
        >
          <LogOut size={16} strokeWidth={1.75} />
          <span>Déconnexion</span>
        </button>
      </div>
    </div>
  );
}

export default function SuperAdminSidebar({
  mobileOpen: controlledMobileOpen,
  onMobileOpenChange,
}: {
  mobileOpen?: boolean;
  onMobileOpenChange?: (open: boolean) => void;
} = {}) {
  const [internalMobileOpen, setInternalMobileOpen] = useState(false);
  const mobileOpen = controlledMobileOpen ?? internalMobileOpen;
  const setMobileOpen = onMobileOpenChange ?? setInternalMobileOpen;

  return (
    <>
      <aside className="sticky top-0 hidden h-screen w-64 shrink-0 overflow-hidden md:flex">
        <SidebarContent />
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 md:hidden">
          <div
            className="absolute inset-0 bg-ink/50 backdrop-blur-[1px]"
            onClick={() => setMobileOpen(false)}
          />
          <div className="absolute left-0 top-0 h-dvh w-72 max-w-[85vw] overflow-hidden shadow-xl">
            <SidebarContent onClose={() => setMobileOpen(false)} />
          </div>
        </div>
      )}
    </>
  );
}
