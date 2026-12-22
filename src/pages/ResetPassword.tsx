import { Eye, EyeOff } from "lucide-react";
import { useState } from "react";
import toast from "react-hot-toast";
import { Link, useSearchParams } from "react-router-dom";
import { resetPassword } from "../services";
import AuthShell from "../components/public/AuthShell";
import { getApiErrorMessage } from "../utils/apiError";

export default function ResetPassword() {
  const [params] = useSearchParams();
  const token = params.get("token") || "";
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmation, setShowConfirmation] = useState(false);
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!token) {
      toast.error("Le lien de réinitialisation est incomplet.");
      return;
    }
    if (password.length < 8) {
      toast.error("Le mot de passe doit contenir au moins 8 caractères.");
      return;
    }
    if (password !== confirmation) {
      toast.error("Les deux mots de passe ne correspondent pas.");
      return;
    }
    setLoading(true);
    try {
      const result = await resetPassword(token, password);
      localStorage.removeItem("token");
      localStorage.removeItem("user");
      localStorage.removeItem("sa_user");
      setDone(true);
      toast.success(result.message);
    } catch (error: unknown) {
      toast.error(getApiErrorMessage(error, "Lien invalide ou expiré."));
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShell>
      <div className="w-full max-w-md rounded-3xl bg-paper p-8 shadow-lg">
        <h1 className="text-2xl font-bold text-ink">Nouveau mot de passe</h1>
        {done ? (
          <div className="mt-5 space-y-4">
            <p className="text-sm text-jokko-deep">Votre mot de passe a été modifié. Vous pouvez vous connecter.</p>
            <Link to="/login" className="inline-flex rounded-xl bg-jokko px-5 py-3 text-sm font-semibold text-white">Se connecter</Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <label className="block text-sm font-medium text-ink/75">
              Nouveau mot de passe
              <div className="relative mt-2">
                <input
                  type={showPassword ? "text" : "password"}
                  minLength={8}
                  required
                  autoComplete="new-password"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  className="w-full rounded-xl border border-ink/20 py-3 pl-4 pr-11 outline-none focus:border-jokko/100"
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
            </label>
            <label className="block text-sm font-medium text-ink/75">
              Confirmer le mot de passe
              <div className="relative mt-2">
                <input
                  type={showConfirmation ? "text" : "password"}
                  minLength={8}
                  required
                  autoComplete="new-password"
                  value={confirmation}
                  onChange={(event) => setConfirmation(event.target.value)}
                  className="w-full rounded-xl border border-ink/20 py-3 pl-4 pr-11 outline-none focus:border-jokko/100"
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmation((v) => !v)}
                  aria-label={showConfirmation ? "Masquer la confirmation" : "Afficher la confirmation"}
                  className="absolute right-3 top-1/2 -translate-y-1/2 rounded-lg p-1.5 text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900"
                >
                  {showConfirmation ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </label>
            <button disabled={loading || !token} className="w-full rounded-xl bg-jokko py-3 font-semibold text-white disabled:opacity-60">
              {loading ? "Modification..." : "Enregistrer le mot de passe"}
            </button>
          </form>
        )}
        <p className="mt-6 text-center text-sm"><Link to="/login" className="font-medium text-jokko-deep hover:underline">Retour à la connexion</Link></p>
      </div>
    </AuthShell>
  );
}
