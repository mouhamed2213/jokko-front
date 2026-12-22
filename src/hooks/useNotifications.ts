import { useEffect, useRef, useState } from "react";
import { useAuth } from "../contexts/AuthContext";
import { apiUrl } from "../services/api";

type StockAlert = {
  id: number;
  name: string;
  quantity: number;
  alertThreshold?: number;
};

type NotificationState = {
  lowStock: StockAlert[];
  outOfStock: StockAlert[];
  total: number;
  lastUpdate: Date | null;
};

const API_URL = import.meta.env.VITE_API_URL || `${apiUrl}`;

export function useNotifications() {
  const { user } = useAuth();
  const [alerts, setAlerts] = useState<NotificationState>({
    lowStock: [],
    outOfStock: [],
    total: 0,
    lastUpdate: null,
  });
  const [connected, setConnected] = useState(false);
  const eventSourceRef = useRef<EventSource | null>(null);
  const reconnectTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const reconnectDelayRef = useRef<number>(5000);

  // Le flux SSE (/notifications/stream) pousse déjà l'état initial ("type: initial")
  // dès la connexion — plus besoin de charger products?limit=1000 sur chaque page !
  useEffect(() => {
    if (!user) return;
    let disposed = false;

    function connect() {
      if (disposed) return;

      if (eventSourceRef.current) {
        eventSourceRef.current.close();
      }

      const url = `${API_URL}/notifications/stream`;
      const es = new EventSource(url, { withCredentials: true });
      eventSourceRef.current = es;

      es.addEventListener("connected", () => {
        setConnected(true);
        reconnectDelayRef.current = 5000;
      });

      es.addEventListener("stock_alert", (e) => {
        try {
          const data = JSON.parse(e.data);
          setAlerts({
            lowStock: data.lowStock || [],
            outOfStock: data.outOfStock || [],
            total: data.total || 0,
            lastUpdate: new Date(),
          });
        } catch {
          // Ignore payload malformé
        }
      });

      es.onerror = () => {
        setConnected(false);
        es.close();
        if (disposed) return;
        const delay = reconnectDelayRef.current;
        reconnectDelayRef.current = Math.min(delay * 2, 60_000);
        reconnectTimerRef.current = setTimeout(connect, delay);
      };
    }

    connect();
    return () => {
      disposed = true;
      eventSourceRef.current?.close();
      if (reconnectTimerRef.current) clearTimeout(reconnectTimerRef.current);
    };
  }, [user]);

  return { alerts, connected };
}