"use client";

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useState, type ReactNode } from "react";

const liveQueries = new Set([
  "dashboard",
  "patients",
  "appointments",
  "appointment",
  "appointment-history",
  "visits",
  "users",
  "vitals",
]);

export function QueryProvider({ children }: { children: ReactNode }) {
  const [client] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: 0,
            refetchOnWindowFocus: false,
            refetchInterval: (query) =>
              typeof query.queryKey[0] === "string" && liveQueries.has(query.queryKey[0])
                ? 3000
                : false,
            retry: 1,
          },
        },
      }),
  );

  return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
}
