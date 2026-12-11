import { useEffect, useState } from "react";
import {
  getPublicHelpVideos,
  type HelpVideoRecord,
} from "../features/help-videos/api";

let cachedVideos: Record<string, HelpVideoRecord> | null = null;
let inflightPromise: Promise<Record<string, HelpVideoRecord>> | null = null;

function fetchVideosOnce(): Promise<Record<string, HelpVideoRecord>> {
  if (cachedVideos) return Promise.resolve(cachedVideos);
  if (!inflightPromise) {
    inflightPromise = getPublicHelpVideos()
      .then((data) => {
        cachedVideos = data;
        return data;
      })
      .catch(() => ({}))
      .finally(() => {
        inflightPromise = null;
      });
  }
  return inflightPromise;
}

export function usePublicHelpVideos() {
  const [videos, setVideos] = useState<Record<string, HelpVideoRecord>>(
    () => cachedVideos ?? {},
  );
  const [loading, setLoading] = useState<boolean>(() => cachedVideos === null);

  useEffect(() => {
    if (cachedVideos) return;
    let active = true;
    void fetchVideosOnce().then((data) => {
      if (!active) return;
      setVideos(data);
      setLoading(false);
    });
    return () => {
      active = false;
    };
  }, []);

  return { videos, loading };
}
