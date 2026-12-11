import {
  CheckCircle2,
  Clock,
  ExternalLink,
  Loader2,
  RefreshCw,
  Trash2,
  Upload,
  Video,
} from "lucide-react";
import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import { helpModules, type HelpVideoLanguage } from "../../data/helpModules";
import {
  deleteSuperAdminHelpVideo,
  getSuperAdminHelpVideos,
  updateSuperAdminHelpVideoDuration,
  uploadSuperAdminHelpVideo,
  type HelpVideoRecord,
} from "../../features/help-videos/api";

const MAX_VIDEO_SIZE_BYTES = 40 * 1024 * 1024;

function extractErrorMessage(error: unknown, fallback: string): string {
  if (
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
  ) {
    return error.response.data.message;
  }
  return fallback;
}

export default function SuperAdminHelpVideos() {
  const [records, setRecords] = useState<Record<string, HelpVideoRecord>>({});
  const [durations, setDurations] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [uploadingKey, setUploadingKey] = useState<string | null>(null);
  const [uploadProgress, setUploadProgress] = useState<number>(0);
  const [deletingKey, setDeletingKey] = useState<string | null>(null);
  const [savingDurationId, setSavingDurationId] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        const list = await getSuperAdminHelpVideos();
        if (!active) return;
        const map: Record<string, HelpVideoRecord> = {};
        const durMap: Record<string, string> = {};
        for (const item of list) {
          map[item.moduleId] = item;
          durMap[item.moduleId] = item.duration ?? "";
        }
        setRecords(map);
        setDurations(durMap);
      } catch (err: unknown) {
        if (!active) return;
        toast.error(
          extractErrorMessage(err, "Impossible de charger les vidéos d'aide."),
        );
      } finally {
        if (active) setLoading(false);
      }
    };
    void load();
    return () => {
      active = false;
    };
  }, []);

  const handleFileSelected = async (
    moduleId: string,
    lang: HelpVideoLanguage,
    file: File | null,
  ) => {
    if (!file) return;
    if (file.size > MAX_VIDEO_SIZE_BYTES) {
      toast.error("La vidéo dépasse la taille maximale de 40 Mo.");
      return;
    }

    const key = `${moduleId}:${lang}`;
    setUploadingKey(key);
    setUploadProgress(0);

    try {
      const res = await uploadSuperAdminHelpVideo(
        moduleId,
        lang,
        file,
        durations[moduleId],
        (pct) => setUploadProgress(pct),
      );
      setRecords((prev) => ({ ...prev, [moduleId]: res.video }));
      setDurations((prev) => ({
        ...prev,
        [moduleId]: res.video.duration ?? prev[moduleId] ?? "",
      }));
      toast.success(res.message);
    } catch (err: unknown) {
      toast.error(
        extractErrorMessage(err, "Échec de l'upload de la vidéo."),
      );
    } finally {
      setUploadingKey(null);
      setUploadProgress(0);
    }
  };

  const handleDelete = async (moduleId: string, lang: HelpVideoLanguage) => {
    const langLabel = lang === "wo" ? "Wolof" : "Français";
    if (!window.confirm(`Supprimer la vidéo ${langLabel} de cette rubrique ?`)) {
      return;
    }

    const key = `${moduleId}:${lang}`;
    setDeletingKey(key);
    try {
      const res = await deleteSuperAdminHelpVideo(moduleId, lang);
      setRecords((prev) => ({ ...prev, [moduleId]: res.video }));
      toast.success(res.message);
    } catch (err: unknown) {
      toast.error(
        extractErrorMessage(err, "Impossible de supprimer la vidéo."),
      );
    } finally {
      setDeletingKey(null);
    }
  };

  const handleSaveDuration = async (moduleId: string) => {
    setSavingDurationId(moduleId);
    try {
      const res = await updateSuperAdminHelpVideoDuration(
        moduleId,
        durations[moduleId]?.trim() || null,
      );
      setRecords((prev) => ({ ...prev, [moduleId]: res.video }));
      toast.success(res.message);
    } catch (err: unknown) {
      toast.error(
        extractErrorMessage(err, "Impossible d'enregistrer la durée."),
      );
    } finally {
      setSavingDurationId(null);
    }
  };

  const totalModules = helpModules.length;
  const frCount = helpModules.filter((m) => Boolean(records[m.id]?.fr)).length;
  const woCount = helpModules.filter((m) => Boolean(records[m.id]?.wo)).length;
  const completeCount = helpModules.filter(
    (m) => Boolean(records[m.id]?.fr && records[m.id]?.wo),
  ).length;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-emerald-700">
            Centre d'aide public
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900">
            Vidéos d'aide (Français &amp; Wolof)
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Téléversez les vidéos explicatives par rubrique (MP4, WebM ou MOV · max 40 Mo). Elles s'affichent immédiatement sur les pages <code className="rounded bg-slate-100 px-1.5 py-0.5 text-xs text-slate-700">/help/:moduleId</code>.
          </p>
        </div>
      </div>

      {/* Résumé couverture */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-4">
          <p className="text-xs font-medium text-slate-500">Versions Français</p>
          <p className="mt-1 text-2xl font-bold tabular-nums text-slate-900">
            {frCount} <span className="text-sm font-medium text-slate-400">/ {totalModules}</span>
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4">
          <p className="text-xs font-medium text-slate-500">Versions Wolof</p>
          <p className="mt-1 text-2xl font-bold tabular-nums text-slate-900">
            {woCount} <span className="text-sm font-medium text-slate-400">/ {totalModules}</span>
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4">
          <p className="text-xs font-medium text-slate-500">Rubriques bilingues complètes</p>
          <p className="mt-1 text-2xl font-bold tabular-nums text-emerald-700">
            {completeCount} <span className="text-sm font-medium text-slate-400">/ {totalModules}</span>
          </p>
        </div>
      </div>

      {loading ? (
        <div className="flex items-center justify-center rounded-2xl border border-slate-200 bg-white py-16">
          <Loader2 className="h-6 w-6 animate-spin text-emerald-600" />
        </div>
      ) : (
        <div className="space-y-4">
          {helpModules.map((mod) => {
            const Icon = mod.icon;
            const rec = records[mod.id];
            const isComplete = Boolean(rec?.fr && rec?.wo);

            return (
              <section
                key={mod.id}
                className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs"
              >
                <div className="flex flex-col gap-4 border-b border-slate-100 pb-4 lg:flex-row lg:items-center lg:justify-between">
                  <div className="flex items-start gap-3">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
                      <Icon size={20} />
                    </span>
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="text-base font-bold text-slate-900">
                          {mod.title}
                        </h2>
                        {isComplete && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700">
                            <CheckCircle2 size={12} /> FR + Wolof
                          </span>
                        )}
                      </div>
                      <p className="mt-0.5 text-xs text-slate-500">
                        {mod.shortDescription}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <div className="flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-1.5">
                      <Clock size={14} className="text-slate-400" />
                      <input
                        type="text"
                        value={durations[mod.id] ?? ""}
                        onChange={(e) =>
                          setDurations((prev) => ({
                            ...prev,
                            [mod.id]: e.target.value,
                          }))
                        }
                        placeholder="ex. 1 min 15"
                        maxLength={32}
                        aria-label={`Durée vidéo pour ${mod.title}`}
                        className="w-24 bg-transparent text-xs font-medium text-slate-800 outline-none placeholder:text-slate-400"
                      />
                      <button
                        type="button"
                        onClick={() => handleSaveDuration(mod.id)}
                        disabled={savingDurationId === mod.id}
                        className="rounded-lg bg-slate-900 px-2 py-1 text-[11px] font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
                      >
                        {savingDurationId === mod.id ? "..." : "OK"}
                      </button>
                    </div>

                    <a
                      href={`/help/${mod.id}`}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                    >
                      Voir la page
                      <ExternalLink size={13} />
                    </a>
                  </div>
                </div>

                {/* Deux emplacements : Français & Wolof */}
                <div className="mt-4 grid gap-4 md:grid-cols-2">
                  {(["fr", "wo"] as HelpVideoLanguage[]).map((lang) => {
                    const label = lang === "fr" ? "Français" : "Wolof";
                    const videoUrl = lang === "fr" ? rec?.fr : rec?.wo;
                    const slotKey = `${mod.id}:${lang}`;
                    const isUploading = uploadingKey === slotKey;
                    const isDeleting = deletingKey === slotKey;
                    const inputId = `video-upload-${mod.id}-${lang}`;

                    return (
                      <div
                        key={lang}
                        className="flex flex-col justify-between rounded-xl border border-slate-200/80 bg-slate-50/70 p-4"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-700">
                            <Video size={14} className="text-emerald-600" />
                            Version {label}
                          </span>
                          <span
                            className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                              videoUrl
                                ? "bg-emerald-100 text-emerald-800"
                                : "bg-slate-200/80 text-slate-600"
                            }`}
                          >
                            {videoUrl ? "Publiée" : "Non ajoutée"}
                          </span>
                        </div>

                        {videoUrl ? (
                          <div className="mt-3 overflow-hidden rounded-lg border border-slate-200 bg-black">
                            <video
                              key={videoUrl}
                              src={videoUrl}
                              controls
                              playsInline
                              preload="metadata"
                              className="aspect-video w-full"
                            />
                          </div>
                        ) : (
                          <div className="mt-3 flex aspect-video items-center justify-center rounded-lg border border-dashed border-slate-300 bg-white px-4 text-center text-xs text-slate-400">
                            Aucune vidéo {label} téléversée pour le moment.
                          </div>
                        )}

                        {isUploading && (
                          <div className="mt-3">
                            <div className="flex items-center justify-between text-xs font-medium text-emerald-700">
                              <span>Envoi en cours…</span>
                              <span className="tabular-nums">{uploadProgress}%</span>
                            </div>
                            <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-slate-200">
                              <div
                                className="h-full bg-emerald-600 transition-all duration-150"
                                style={{ width: `${uploadProgress}%` }}
                              />
                            </div>
                          </div>
                        )}

                        <div className="mt-3 flex flex-wrap items-center gap-2">
                          <input
                            id={inputId}
                            type="file"
                            accept="video/mp4,video/webm,video/quicktime,.mp4,.webm,.mov"
                            disabled={Boolean(uploadingKey) || Boolean(deletingKey)}
                            onChange={(e) => {
                              const file = e.target.files?.[0] ?? null;
                              e.target.value = "";
                              void handleFileSelected(mod.id, lang, file);
                            }}
                            className="sr-only"
                          />
                          <label
                            htmlFor={inputId}
                            className={`inline-flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold transition-colors ${
                              uploadingKey || deletingKey
                                ? "pointer-events-none opacity-50"
                                : videoUrl
                                  ? "border border-slate-300 bg-white text-slate-700 hover:bg-slate-100"
                                  : "bg-emerald-600 text-white hover:bg-emerald-700"
                            }`}
                          >
                            {videoUrl ? (
                              <>
                                <RefreshCw size={13} /> Remplacer ({label})
                              </>
                            ) : (
                              <>
                                <Upload size={13} /> Uploader ({label})
                              </>
                            )}
                          </label>

                          {videoUrl && (
                            <button
                              type="button"
                              disabled={Boolean(uploadingKey) || isDeleting}
                              onClick={() => handleDelete(mod.id, lang)}
                              className="inline-flex items-center justify-center gap-1 rounded-xl border border-red-200 bg-white px-3 py-2 text-xs font-semibold text-red-600 transition-colors hover:bg-red-50 disabled:opacity-50"
                              title={`Supprimer la vidéo ${label}`}
                            >
                              {isDeleting ? (
                                <Loader2 size={13} className="animate-spin" />
                              ) : (
                                <Trash2 size={13} />
                              )}
                              Supprimer
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
}
