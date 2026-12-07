"use client";

import { useEffect, useState } from "react";
import { ODOMETER_READING_SAVED } from "@/lib/odometer-events";
import { getOdometerHistory, type OdometerHistory } from "@/lib/odometer-history";

export function useOdometerHistory() {
  const [history, setHistory] = useState<OdometerHistory>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    let active = true;
    let request = 0;

    async function load() {
      const current = ++request;
      try {
        const data = await getOdometerHistory();
        if (active && current === request) {
          setHistory(data);
          setError(false);
        }
      } catch {
        if (active && current === request) setError(true);
      } finally {
        if (active && current === request) setLoading(false);
      }
    }

    function refreshWhenVisible() {
      if (document.visibilityState === "visible") void load();
    }

    void load();
    window.addEventListener(ODOMETER_READING_SAVED, load);
    window.addEventListener("focus", load);
    window.addEventListener("pageshow", load);
    document.addEventListener("visibilitychange", refreshWhenVisible);
    return () => {
      active = false;
      window.removeEventListener(ODOMETER_READING_SAVED, load);
      window.removeEventListener("focus", load);
      window.removeEventListener("pageshow", load);
      document.removeEventListener("visibilitychange", refreshWhenVisible);
    };
  }, [retry]);

  return { history, loading, error, retry: () => setRetry((count) => count + 1) };
}
