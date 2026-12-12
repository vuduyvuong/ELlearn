"use client";

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { SessionProvider, useSession } from "next-auth/react";
import { useEffect, useState } from "react";
import { getApiBaseUrlForPath } from "@/lib/api-client";
import { flushQueuedSrsReviews } from "@/lib/offline-sync";

function OfflinePwaSync() {
  const { data: session } = useSession();

  useEffect(() => {
    if (typeof window !== "undefined" && "serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js").catch(() => undefined);
    }
    // Silent background warm-up ping so Render Free wakes up immediately on first visit
    if (typeof window !== "undefined" && navigator.onLine) {
      const base = getApiBaseUrlForPath("/ping");
      fetch(`${base}/ping`, { method: "GET", keepalive: true }).catch(
        () => undefined,
      );
    }
  }, []);

  useEffect(() => {
    const token = session?.accessToken;
    if (!token || typeof window === "undefined") return;
    const sync = () => {
      if (navigator.onLine) {
        void flushQueuedSrsReviews(token);
      }
    };
    sync();
    window.addEventListener("online", sync);
    return () => window.removeEventListener("online", sync);
  }, [session?.accessToken]);

  return null;
}

export function Providers({ children }: { children: React.ReactNode }) {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: 5 * 60_000,
            gcTime: 30 * 60_000,
            refetchOnWindowFocus: false,
            refetchOnReconnect: false,
            retry: 1,
          },
        },
      }),
  );

  return (
    <SessionProvider>
      <QueryClientProvider client={queryClient}>
        <OfflinePwaSync />
        {children}
      </QueryClientProvider>
    </SessionProvider>
  );
}
