import { Eye, EyeOff } from "lucide-react";
import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import { Link, useNavigate } from "react-router-dom";
import {
  notifyAuthUserUpdated,
  useAuth,
} from "../contexts/AuthContext";
import { getShopSession } from "../features/auth/api";
import { invalidateSubscriptionCache } from "../hooks/useSubscription";
import { api } from "../services/api";
import { login } from "../services/index";
import AuthShell from "../components/public/AuthShell";

export default function Login() {
  const navigate = useNavigate();
  const { setAuthUser } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    let active = true;
    getShopSession()
      .then((sessionUser) => {
        if (!active) return;
        setAuthUser(sessionUser);
        navigate("/dashboard", { replace: true });
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, [navigate, setAuthUser]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await login({ email, password });
      invalidateSubscriptionCache();
      setAuthUser(res.user);
      notifyAuthUserUpdated();

      // Charger le logo de la boutique après connexion
      try {
        const shopRes = await api.get("/shop/settings");
        if (shopRes.data.logoUrl) {
          localStorage.setItem("shopLogo", shopRes.data.logoUrl);
        } else {
          localStorage.removeItem("shopLogo");
        }
      } catch { /* pas grave si ça échoue */ }

      toast.success("Connexion réussie");
      navigate("/dashboard", { replace: true });
    } catch (error: unknown) {
      const message =
        typeof error === "object" &&
        error !== null &&
        "response" in error &&
        typeof error.response === "object" &&
        error.response !== null &&
        "data" in error.response &&
        typeof error.response.data === "object" &&
        error.response.data !== null &&
        "message" in error.response.data &&
        typeof error.response.data.message === "string"
          ? error.response.data.message
          : "Une erreur est survenue";
      toast.error(message);
    } finally {
      setLoading(false);
    }
  };


  return (
    <AuthShell>
      <div className="w-full max-w-md rounded-3xl border border-ink/10 bg-[#FCFBF8] p-6 shadow-md shadow-ink/[0.04] sm:p-9">
        <div className="mb-8 flex flex-col items-center text-center">
          <h1 className="text-3xl font-extrabold tracking-tight text-ink">Connexion</h1>
          <p className="mt-2 text-sm text-gray-500">Connectez-vous à votre espace de gestion</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label className="mb-2 block text-sm font-medium text-gray-700">Email</label>
            <input
              type="email"
              placeholder="contact@maboutique.com"
              className="w-full rounded-xl border border-gray-300 bg-white px-4 py-3 outline-none transition focus:border-jokko/100 focus:ring-2 focus:ring-jokko/15"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium text-gray-700">Mot de passe</label>
            <div className="relative">
              <input
                type={showPassword ? "text" : "password"}
                placeholder="••••••••"
                className="w-full rounded-xl border border-gray-300 bg-white py-3 pl-4 pr-11 outline-none transition focus:border-jokko/100 focus:ring-2 focus:ring-jokko/15"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                aria-label={showPassword ? "Masquer le mot de passe" : "Afficher le mot de passe"}
                className="absolute right-3 top-1/2 -translate-y-1/2 rounded-lg p-1.5 text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900"
              >
                {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-xl bg-jokko py-3 text-sm font-medium text-white transition hover:bg-jokko-deep disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loading ? "Connexion en cours..." : "Se connecter"}
          </button>
        </form>

        <p className="mt-4 text-center text-sm"><Link to="/forgot-password" className="font-medium text-jokko hover:underline">Mot de passe oublié ?</Link></p>

        <p className="mt-6 text-center text-xs text-slate-600">
          Vous n'avez pas de compte ?{" "}
          <Link
            to="/register"
            className="font-semibold text-jokko hover:underline"
          >
            S'inscrire gratuitement
          </Link>
        </p>
      </div>
    </AuthShell>
  );
}