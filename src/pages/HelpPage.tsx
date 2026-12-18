import { ArrowRight, Headphones, MessageCircle, PlayCircle, Search } from "lucide-react";
import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { helpModules } from "../data/helpModules";
import PageHero from "../components/public/PageHero";
import { images } from "../data/publicImages";
import { usePublicHelpVideos } from "../hooks/usePublicHelpVideos";
import { buildSupportWhatsAppUrl } from "../utils/supportWhatsApp";

export default function HelpPage() {
  const [query, setQuery] = useState("");
  const { videos } = usePublicHelpVideos();
  const filteredModules = useMemo(() => {
    const normalizedQuery = query.trim().toLocaleLowerCase("fr");
    if (!normalizedQuery) return helpModules;

    return helpModules.filter((module) =>
      [module.title, module.shortDescription, module.description]
        .join(" ")
        .toLocaleLowerCase("fr")
        .includes(normalizedQuery),
    );
  }, [query]);

  return (
    <div className="min-h-screen bg-cream">
      <PageHero
        image={images.help}
        eyebrow="Centre d'aide Jokko Business"
        title="Les bons repères pour gérer votre boutique."
        subtitle="Retrouvez les explications des principales rubriques de Jokko Business. Choisissez un sujet pour consulter son guide étape par étape."
      >
        <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <label htmlFor="help-search" className="block w-full max-w-xl">
            <span className="mb-2 block text-sm font-semibold text-white">Que recherchez-vous ?</span>
            <span className="flex items-center gap-3 rounded-xl border border-white/20 bg-paper px-4 py-3.5 transition focus-within:border-jokko/100 focus-within:ring-2 focus-within:ring-jokko/100/30">
              <Search size={19} className="shrink-0 text-ink/45" aria-hidden="true" />
              <input
                id="help-search"
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Ex. : caisse, produits, factures…"
                className="min-w-0 flex-1 bg-transparent text-sm text-ink outline-none placeholder:text-ink/45"
              />
            </span>
          </label>
          <aside className="max-w-xs border-l-2 border-sun pl-5">
            <p className="text-sm font-semibold text-white">Besoin d'un échange direct ?</p>
            <p className="mt-2 text-sm leading-6 text-white/75">Si un guide ne répond pas à votre question, notre équipe reste joignable.</p>
            <Link to="/contact" className="mt-3 inline-flex items-center gap-2 text-sm font-bold text-sun transition hover:text-jokko/25 focus:outline-none focus-visible:ring-2 focus-visible:ring-sun">
              Contacter l'équipe <ArrowRight size={16} aria-hidden="true" />
            </Link>
          </aside>
        </div>
      </PageHero>

      <section className="mx-auto max-w-7xl px-5 py-12 sm:px-8 sm:py-16">
        <div className="flex flex-col gap-2 border-b border-ink/10 pb-5 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-sm font-semibold text-jokko-deep">Documentation</p>
            <h2 className="mt-1 text-2xl font-bold tracking-tight text-ink">
              Parcourir les rubriques
            </h2>
          </div>
          <p className="text-sm text-ink/60" aria-live="polite">
            {filteredModules.length} {filteredModules.length > 1 ? "rubriques" : "rubrique"}
            {query.trim() ? " trouvée(s)" : " disponibles"}
          </p>
        </div>

        {filteredModules.length > 0 ? (
          <div className="mt-8 grid gap-4 sm:grid-cols-2 sm:gap-5 lg:grid-cols-3">
            {filteredModules.map((module) => {
              const Icon = module.icon;
              const remoteVideo = videos[module.id];
              const hasVideo = Boolean(
                remoteVideo?.fr ||
                  remoteVideo?.wo ||
                  module.video?.fr?.trim() ||
                  module.video?.wo?.trim(),
              );
              return (
                <Link
                  key={module.id}
                  to={`/help/${module.id}`}
                  className="group flex flex-col rounded-2xl border border-ink/10 bg-paper p-5 transition-all duration-150 hover:-translate-y-0.5 hover:border-jokko/35 hover:shadow-sm focus:outline-none focus-visible:ring-2 focus-visible:ring-jokko focus-visible:ring-offset-2 focus-visible:ring-offset-cream sm:p-6"
                >
                  <div className="flex items-center justify-between gap-4">
                    <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-jokko/10 text-jokko-deep transition-colors group-hover:bg-jokko group-hover:text-white">
                      <Icon size={20} aria-hidden="true" />
                    </span>
                    <div className="flex items-center gap-2">
                      {hasVideo && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-jokko/10 px-2 py-0.5 text-[11px] font-semibold text-jokko-deep">
                          <PlayCircle size={12} aria-hidden="true" />
                          Vidéo
                        </span>
                      )}
                      <ArrowRight
                        size={18}
                        className="text-ink/35 transition group-hover:translate-x-1 group-hover:text-jokko-deep"
                        aria-hidden="true"
                      />
                    </div>
                  </div>
                  <h3 className="mt-5 text-lg font-bold tracking-tight text-ink group-hover:text-jokko-deep">
                    {module.title}
                  </h3>
                  <p className="mt-2 flex-1 text-sm leading-6 text-ink/70">
                    {module.shortDescription}
                  </p>
                  <span className="mt-5 inline-flex items-center gap-1.5 border-t border-ink/8 pt-3.5 text-xs font-semibold text-jokko-deep">
                    Lire le guide
                    <ArrowRight size={13} className="transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
                  </span>
                </Link>
              );
            })}
          </div>
        ) : (
          <div className="mt-8 rounded-2xl border border-dashed border-ink/20 bg-paper px-6 py-12 text-center">
            <Search size={24} className="mx-auto text-ink/45" aria-hidden="true" />
            <h3 className="mt-4 font-bold text-ink">Aucune rubrique trouvée</h3>
            <p className="mt-2 text-sm text-ink/70">
              Essayez un autre mot-clé ou parcourez toutes les rubriques.
            </p>
            <button
              type="button"
              onClick={() => setQuery("")}
              className="mt-5 text-sm font-bold text-jokko-deep underline underline-offset-4 hover:text-jokko-deep focus:outline-none focus-visible:ring-2 focus-visible:ring-jokko"
            >
              Effacer la recherche
            </button>
          </div>
        )}

        <div className="mt-12 flex flex-col gap-5 rounded-2xl border border-ink/10 bg-paper p-5 sm:mt-14 sm:flex-row sm:items-center sm:justify-between sm:p-6">
          <div className="flex items-start gap-4">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-ink/5 text-ink/75">
              <Headphones size={21} aria-hidden="true" />
            </div>
            <div>
              <h2 className="font-bold text-ink">Vous n'avez pas trouvé votre réponse ?</h2>
              <p className="mt-1 max-w-xl text-sm leading-6 text-ink/70">
                Écrivez-nous ou envoyez une note vocale sur WhatsApp, ou utilisez la page de contact.
              </p>
            </div>
          </div>
          <div className="flex w-full shrink-0 flex-col gap-2.5 sm:w-auto sm:flex-row">
            <a
              href={buildSupportWhatsAppUrl({ pathname: "/help" })}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-jokko px-5 py-3 text-sm font-bold text-white transition hover:bg-jokko-deep focus:outline-none focus-visible:ring-2 focus-visible:ring-jokko focus-visible:ring-offset-2 sm:w-auto"
            >
              <MessageCircle size={16} aria-hidden="true" />
              WhatsApp (écrit ou vocal)
            </a>
            <Link
              to="/contact"
              className="inline-flex w-full items-center justify-center gap-2 rounded-lg border border-ink/15 bg-cream px-5 py-3 text-sm font-bold text-ink transition hover:border-jokko/40 hover:text-jokko-deep focus:outline-none focus-visible:ring-2 focus-visible:ring-jokko focus-visible:ring-offset-2 sm:w-auto"
            >
              Page contact <ArrowRight size={16} aria-hidden="true" />
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
