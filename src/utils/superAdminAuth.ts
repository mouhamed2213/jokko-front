import type { NavigateFunction } from "react-router-dom";
import { logoutSuperAdminSession } from "../features/super-admin/api";

/**
 * Déconnexion unique du Super Admin.
 * Efface uniquement le cookie HttpOnly Super Admin ("jokko_sa_token") :
 * une session boutique ouverte dans le même navigateur n'est jamais touchée.
 */
export const logoutSuperAdmin = async (navigate: NavigateFunction) => {
  try {
    await logoutSuperAdminSession();
  } catch {
    // On redirige toujours même si le serveur est injoignable
  }
  localStorage.removeItem("sa_user");
  navigate("/super-admin/login", { replace: true });
};
