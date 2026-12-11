import { adminApi, api } from "../../services/api";
import type { HelpVideoLanguage } from "../../data/helpModules";

export interface HelpVideoRecord {
  moduleId: string;
  fr: string | null;
  wo: string | null;
  duration: string | null;
  updatedAt: string | null;
}

export const getPublicHelpVideos = async (): Promise<
  Record<string, HelpVideoRecord>
> => {
  const res = await api.get<{ videos: Record<string, HelpVideoRecord> }>(
    "/help-videos",
  );
  return res.data.videos ?? {};
};

export const getSuperAdminHelpVideos = async (): Promise<HelpVideoRecord[]> => {
  const res = await adminApi.get<{ videos: HelpVideoRecord[] }>(
    "/super-admin/help-videos",
  );
  return res.data.videos ?? [];
};

export const uploadSuperAdminHelpVideo = async (
  moduleId: string,
  lang: HelpVideoLanguage,
  file: File,
  duration?: string,
  onProgress?: (percent: number) => void,
): Promise<{ message: string; video: HelpVideoRecord }> => {
  const formData = new FormData();
  formData.append("video", file);
  if (duration && duration.trim()) {
    formData.append("duration", duration.trim());
  }

  const res = await adminApi.post<{ message: string; video: HelpVideoRecord }>(
    `/super-admin/help-videos/${moduleId}/${lang}`,
    formData,
    {
      headers: { "Content-Type": "multipart/form-data" },
      timeout: 120000,
      onUploadProgress: (event) => {
        if (onProgress && event.total) {
          onProgress(Math.round((event.loaded * 100) / event.total));
        }
      },
    },
  );
  return res.data;
};

export const updateSuperAdminHelpVideoDuration = async (
  moduleId: string,
  duration: string | null,
): Promise<{ message: string; video: HelpVideoRecord }> => {
  const res = await adminApi.patch<{ message: string; video: HelpVideoRecord }>(
    `/super-admin/help-videos/${moduleId}`,
    { duration },
  );
  return res.data;
};

export const deleteSuperAdminHelpVideo = async (
  moduleId: string,
  lang: HelpVideoLanguage,
): Promise<{ message: string; video: HelpVideoRecord }> => {
  const res = await adminApi.delete<{ message: string; video: HelpVideoRecord }>(
    `/super-admin/help-videos/${moduleId}/${lang}`,
  );
  return res.data;
};
