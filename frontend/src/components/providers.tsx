"use client";

import { QueryClient, QueryClientProvider, useQueryClient } from "@tanstack/react-query";
import { SessionProvider, useSession } from "next-auth/react";
import { useEffect, useState } from "react";
import { apiGet, getApiBaseUrlForPath } from "@/lib/api-client";
import { flushQueuedSrsReviews } from "@/lib/offline-sync";

function OfflinePwaSync() {
  const { data: session } = useSession();
  const queryClient = useQueryClient();

  useEffect(() => {
    if (typeof window !== "undefined" && "serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js").catch(() => undefined);
    }
    // Silent background warm-up ping + idle prefetch of core curriculum lists
    if (typeof window !== "undefined" && navigator.onLine) {
      const base = getApiBaseUrlForPath("/ping");
      fetch(`${base}/ping`, { method: "GET", keepalive: true }).catch(
        () => undefined,
      );

      const timer = window.setTimeout(() => {
        void queryClient.prefetchQuery({
          queryKey: ["courses"],
          queryFn: () => apiGet("/courses"),
          staleTime: 10 * 60_000,
        });
        void queryClient.prefetchQuery({
          queryKey: ["vocabulary-list", "ALL", ""],
          queryFn: () => apiGet("/vocabulary?limit=250"),
          staleTime: 10 * 60_000,
        });
      }, 900);
      return () => window.clearTimeout(timer);
    }
    return undefined;
  }, [queryClient]);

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
