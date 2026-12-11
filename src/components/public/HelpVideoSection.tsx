import { Clock, Globe, Play, Video } from "lucide-react";
import { useState } from "react";
import type { HelpModuleVideo, HelpVideoLanguage } from "../../data/helpModules";

const STORAGE_KEY = "jokko_help_video_lang";

const LANGUAGES: { id: HelpVideoLanguage; label: string }[] = [
  { id: "fr", label: "Français" },
  { id: "wo", label: "Wolof" },
];

function readSavedLanguage(): HelpVideoLanguage {
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    if (saved === "fr" || saved === "wo") return saved;
  } catch {
    // Ignore storage errors (private browsing, restricted storage)
  }
  return "fr";
}

function saveLanguage(lang: HelpVideoLanguage) {
  try {
    window.localStorage.setItem(STORAGE_KEY, lang);
  } catch {
    // Ignore storage errors
  }
}

function extractYouTubeId(rawUrl: string): string | null {
  try {
    const url = new URL(rawUrl.trim());
    const host = url.hostname.replace(/^www\./, "");

    if (host === "youtu.be") {
      const id = url.pathname.split("/").filter(Boolean)[0];
      return id || null;
    }

    if (host === "youtube.com" || host === "m.youtube.com" || host === "youtube-nocookie.com") {
      const v = url.searchParams.get("v");
      if (v) return v;

      const segments = url.pathname.split("/").filter(Boolean);
      if (segments[0] === "embed" || segments[0] === "shorts" || segments[0] === "live") {
        return segments[1] || null;
      }
    }
  } catch {
    return null;
  }
  return null;
}

interface Props {
  moduleId: string;
  moduleTitle: string;
  video?: HelpModuleVideo;
  loading?: boolean;
}

/**
 * Section vidéo explicative d'une rubrique du Centre d'aide.
 * Gère le choix Français / Wolof (mémorisé en localStorage), le fallback si une
 * seule langue est disponible et le lecteur média natif (ou YouTube).
 */
export default function HelpVideoSection({
  moduleId,
  moduleTitle,
  video,
  loading = false,
}: Props) {
  const [selectedLang, setSelectedLang] = useState<HelpVideoLanguage>(readSavedLanguage);
  const [playingKey, setPlayingKey] = useState<string | null>(null);

  const frUrl = video?.fr?.trim() || "";
  const woUrl = video?.wo?.trim() || "";
  const hasFr = Boolean(frUrl);
  const hasWo = Boolean(woUrl);
  const hasAnyVideo = hasFr || hasWo;

  const activeLang: HelpVideoLanguage =
    selectedLang === "wo"
      ? hasWo
        ? "wo"
        : hasFr
          ? "fr"
          : "wo"
      : hasFr
        ? "fr"
        : hasWo
          ? "wo"
          : "fr";

  const activeUrl = activeLang === "wo" ? woUrl : frUrl;
  const isFallback = hasAnyVideo && activeLang !== selectedLang;
  const currentKey = `${moduleId}:${activeLang}`;
  const isPlaying = playingKey === currentKey;

  const youtubeId = activeUrl ? extractYouTubeId(activeUrl) : null;

  const handleLanguageChange = (lang: HelpVideoLanguage) => {
    setSelectedLang(lang);
    saveLanguage(lang);
    setPlayingKey(null);
  };

  return (
    <section
      aria-labelledby="help-video-heading"
      className="mb-10 rounded-2xl border border-ink/10 bg-cream/60 p-4 sm:p-6"
    >
      {/* En-tête : titre + sélecteur Français / Wolof */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] text-jokko-deep">
            <Video size={15} aria-hidden="true" />
            Tutoriel vidéo
            {video?.duration && (
              <span className="inline-flex items-center gap-1 rounded-full bg-jokko/10 px-2 py-0.5 text-[11px] font-semibold normal-case tracking-normal text-jokko-deep">
                <Clock size={11} aria-hidden="true" />
                {video.duration}
              </span>
            )}
          </div>
          <h2 id="help-video-heading" className="mt-1 text-base font-bold text-ink sm:text-lg">
            Comprendre « {moduleTitle} » en vidéo
          </h2>
        </div>

        <div
          role="group"
          aria-label="Langue de la vidéo"
          className="inline-flex self-start rounded-xl border border-ink/12 bg-paper p-1 sm:self-auto"
        >
          {LANGUAGES.map((lang) => {
            const active = selectedLang === lang.id;
            return (
              <button
                key={lang.id}
                type="button"
                aria-pressed={active}
                onClick={() => handleLanguageChange(lang.id)}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                  active
                    ? "bg-jokko text-white shadow-xs"
                    : "text-ink/70 hover:text-ink"
                }`}
              >
                <Globe size={13} aria-hidden="true" />
                {lang.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Note discrète si la langue choisie n'est pas encore tournée */}
      {isFallback && (
        <p className="mt-3 rounded-lg border border-sun/40 bg-sun/15 px-3 py-2 text-xs font-medium text-ink/80">
          {selectedLang === "wo"
            ? "La version Wolof arrive bientôt — vous regardez actuellement la version française."
            : "La version française arrive bientôt — vous regardez actuellement la version Wolof."}
        </p>
      )}

      {/* Lecteur vidéo ou état "Bientôt disponible" */}
      <div className="mt-4 overflow-hidden rounded-xl border border-ink/10 bg-jokko-deep">
        {loading ? (
          <div className="flex aspect-video w-full items-center justify-center bg-gradient-to-br from-jokko via-jokko-deep to-ink">
            <div className="h-8 w-8 animate-spin rounded-full border-4 border-sun border-t-transparent" />
          </div>
        ) : hasAnyVideo ? (
          youtubeId ? (
            isPlaying ? (
              <div className="aspect-video w-full bg-black">
                <iframe
                  key={currentKey}
                  src={`https://www.youtube-nocookie.com/embed/${youtubeId}?rel=0&autoplay=1&hl=${activeLang}`}
                  title={`Tutoriel vidéo ${moduleTitle} (${activeLang === "wo" ? "Wolof" : "Français"})`}
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                  className="h-full w-full border-0"
                />
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setPlayingKey(currentKey)}
                className="group relative flex aspect-video w-full items-center justify-center overflow-hidden bg-gradient-to-br from-jokko to-jokko-deep text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-sun"
                aria-label={`Lancer la vidéo ${moduleTitle} en ${activeLang === "wo" ? "Wolof" : "Français"}`}
              >
                <img
                  src={`https://i.ytimg.com/vi/${youtubeId}/hqdefault.jpg`}
                  alt=""
                  loading="lazy"
                  className="absolute inset-0 h-full w-full object-cover opacity-55 transition-transform duration-300 group-hover:scale-[1.03]"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-ink/80 via-ink/25 to-transparent" />
                <span className="relative z-10 flex h-14 w-14 items-center justify-center rounded-full bg-sun text-ink shadow-lg transition-transform duration-200 group-hover:scale-105 sm:h-16 sm:w-16">
                  <Play size={24} className="ml-0.5 fill-current" aria-hidden="true" />
                </span>
                <div className="absolute bottom-3 left-3 right-3 z-10 flex items-center justify-between gap-2 text-xs font-medium text-white/90 sm:bottom-4 sm:left-4 sm:right-4">
                  <span className="truncate">
                    Lancer en {activeLang === "wo" ? "Wolof" : "Français"}
                  </span>
                  {video?.duration && (
                    <span className="shrink-0 rounded-md bg-ink/70 px-2 py-0.5 tabular-nums backdrop-blur-sm">
                      {video.duration}
                    </span>
                  )}
                </div>
              </button>
            )
          ) : (
            <div className="aspect-video w-full bg-black">
              <video
                key={currentKey}
                src={activeUrl}
                controls
                playsInline
                preload="metadata"
                className="h-full w-full"
              >
                Votre navigateur ne prend pas en charge la lecture vidéo.
              </video>
            </div>
          )
        ) : (
          <div className="relative flex aspect-video w-full flex-col items-center justify-center overflow-hidden bg-gradient-to-br from-jokko via-jokko-deep to-ink px-5 py-8 text-center text-white sm:px-8">
            <svg
              aria-hidden
              viewBox="0 0 200 200"
              className="pointer-events-none absolute -bottom-16 -right-12 h-64 w-64 text-white/[0.06]"
            >
              <path
                d="M120 10V120A70 70 0 0 1 50 190H40"
                fill="none"
                stroke="currentColor"
                strokeWidth="46"
                strokeLinecap="round"
              />
            </svg>
            <span className="relative flex h-12 w-12 items-center justify-center rounded-2xl bg-white/10 text-sun ring-1 ring-white/15 sm:h-14 sm:w-14">
              <Play size={22} className="ml-0.5" aria-hidden="true" />
            </span>
            <p className="relative mt-4 text-sm font-bold tracking-tight sm:text-base">
              Vidéo « {moduleTitle} » ({selectedLang === "wo" ? "Wolof" : "Français"}) bientôt disponible
            </p>
            <p className="relative mt-1.5 max-w-md text-xs leading-5 text-white/75 sm:text-sm sm:leading-6">
              Un tutoriel court en français et en wolof sera publié ici prochainement. En attendant, retrouvez toutes les étapes juste en dessous.
            </p>
          </div>
        )}
      </div>
    </section>
  );
}
