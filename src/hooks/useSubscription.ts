import { useCallback, useEffect, useState } from "react";
import { getSubscription } from "../features/shops/api";
import { getStoredUser } from "../types/auth";
import type { SubscriptionInfo } from "../types/index";

const CACHE_TTL_MS = 300_000; // 5 minutes
const SESSION_STORAGE_KEY = "jokko_subscription_cache";

interface CacheEntry {
  key: string;
  data: SubscriptionInfo;
  fetchedAt: number;
}

let cachedEntry: CacheEntry | null = null;
let inflightRequest: { key: string; promise: Promise<SubscriptionInfo> } | null =
  null;

function getCacheKey(): string {
  const user = getStoredUser();
  const shopId = user?.shopId ?? localStorage.getItem("activeShopId") ?? "";
  const userId = user?.id ?? "";
  return `${shopId}:${userId}`;
}

function readPersistedCache(key: string): CacheEntry | null {
  try {
    const raw = sessionStorage.getItem(SESSION_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as CacheEntry;
    if (
      parsed &&
      parsed.key === key &&
      Date.now() - parsed.fetchedAt < CACHE_TTL_MS
    ) {
      return parsed;
    }
  } catch {
    // Ignore storage errors
  }
  return null;
}

function writePersistedCache(entry: CacheEntry) {
  try {
    sessionStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(entry));
  } catch {
    // Ignore quota errors
  }
}

export function invalidateSubscriptionCache() {
  cachedEntry = null;
  inflightRequest = null;
  try {
    sessionStorage.removeItem(SESSION_STORAGE_KEY);
  } catch {
    // Ignore storage errors
  }
}

async function fetchSubscriptionCached(
  force = false,
): Promise<SubscriptionInfo> {
  const key = getCacheKey();
  const now = Date.now();

  if (!force) {
    if (
      cachedEntry &&
      cachedEntry.key === key &&
      now - cachedEntry.fetchedAt < CACHE_TTL_MS
    ) {
      return cachedEntry.data;
    }
    const persisted = readPersistedCache(key);
    if (persisted) {
      cachedEntry = persisted;
      return persisted.data;
    }
  }

  if (!force && inflightRequest && inflightRequest.key === key) {
    return inflightRequest.promise;
  }

  const promise = getSubscription()
    .then((data) => {
      const entry: CacheEntry = { key, data, fetchedAt: Date.now() };
      cachedEntry = entry;
      writePersistedCache(entry);
      return data;
    })
    .finally(() => {
      if (inflightRequest?.key === key) {
        inflightRequest = null;
      }
    });

  inflightRequest = { key, promise };
  return promise;
}

export function useSubscription(enabled = true) {
  const [subscription, setSubscription] = useState<
    SubscriptionInfo | undefined
  >(() => {
    if (!enabled) return undefined;
    const key = getCacheKey();
    if (
      cachedEntry &&
      cachedEntry.key === key &&
      Date.now() - cachedEntry.fetchedAt < CACHE_TTL_MS
    ) {
      return cachedEntry.data;
    }
    const persisted = readPersistedCache(key);
    if (persisted) {
      cachedEntry = persisted;
      return persisted.data;
    }
    return undefined;
  });
  const [hasFetched, setHasFetched] = useState<boolean>(
    () => subscription !== undefined,
  );
  const [refreshing, setRefreshing] = useState<boolean>(false);

  const refresh = useCallback(async () => {
    if (!enabled) return undefined;
    setRefreshing(true);
    try {
      const data = await fetchSubscriptionCached(true);
      setSubscription(data);
      return data;
    } catch {
      return undefined;
    } finally {
      setHasFetched(true);
      setRefreshing(false);
    }
  }, [enabled]);

  useEffect(() => {
    if (!enabled) return;
    let cancelled = false;
    fetchSubscriptionCached(false)
      .then((data) => {
        if (!cancelled) setSubscription(data);
      })
      .catch(() => undefined)
      .finally(() => {
        if (!cancelled) setHasFetched(true);
      });
    return () => {
      cancelled = true;
    };
  }, [enabled]);

  const loading =
    enabled && (refreshing || (!hasFetched && subscription === undefined));

  return { subscription, loading, refresh };
}
