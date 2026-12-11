import axios from "axios";
export const apiUrl =
  import.meta.env.VITE_API_URL ||
  (import.meta.env.DEV
    ? "/api/v1"
    : "https://api.jokko-business.com/api/v1");

// ── Espace boutique ───────────────────────────────────────────
// L'authentification repose sur le cookie HttpOnly "jokko_token" envoyé automatiquement.
// X-Requested-With active la vérification CSRF côté backend (défense en profondeur).
export const api = axios.create({
  baseURL: apiUrl,
  withCredentials: true,
  headers: {
    "X-Requested-With": "XMLHttpRequest",
  },
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status;
    const code = error.response?.data?.code;

    // Une réponse de maintenance renvoie l'utilisateur vers la racine :
    // MaintenanceGate y affiche la page dédiée après lecture du statut public.
    if (
      status === 503 &&
      code === "MAINTENANCE_MODE" &&
      window.location.pathname !== "/"
    ) {
      window.location.href = "/";
    }

    // Ne pas rediriger en boucle sur les endpoints de connexion / vérification de session
    const url = error.config?.url || "";
    const isAuthProbe =
      url.includes("/auth/login") ||
      url.includes("/auth/session") ||
      url.includes("/auth/logout");

    if (
      (!isAuthProbe && status === 401) ||
      (status === 403 && code === "ACCOUNT_DISABLED")
    ) {
      localStorage.removeItem("token");
      localStorage.removeItem("user");
      localStorage.removeItem("shopLogo");
      localStorage.removeItem("shopName");
      if (window.location.pathname !== "/login") {
        window.location.href = "/login";
      }
    }
    return Promise.reject(error);
  },
);

// ── Espace Super Admin ────────────────────────────────────────
// L'authentification repose sur le cookie HttpOnly séparé "jokko_sa_token".
export const adminApi = axios.create({
  baseURL: apiUrl,
  withCredentials: true,
  headers: {
    "X-Requested-With": "XMLHttpRequest",
  },
});

adminApi.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status;

    const url = error.config?.url || "";
    const isAuthProbe =
      url.includes("/auth/super-admin/login") ||
      url.includes("/auth/super-admin/logout") ||
      url.includes("/super-admin/me");

    if (!isAuthProbe && status === 401) {
      localStorage.removeItem("sa_user");
      if (window.location.pathname !== "/super-admin/login") {
        window.location.href = "/super-admin/login";
      }
    }
    return Promise.reject(error);
  },
);
