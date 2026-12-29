"use client";

import {
  createContext,
  useContext,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import {
  createRealtimeClient,
  type RealtimeClient,
} from "@neon/realtime/client";
import { drizzleParsers } from "@neon/realtime-drizzle/client";
import { RealtimeProvider } from "@neon/realtime-react";

const RealtimeReadyContext = createContext(false);

export function useRealtimeReady(): boolean {
  return useContext(RealtimeReadyContext);
}

let cachedBrowserClient: RealtimeClient | null = null;

function subscribeNoop() {
  return () => {};
}

function getBrowserClient(): RealtimeClient | null {
  const url = process.env.NEXT_PUBLIC_NEON_REALTIME_URL?.trim();
  if (!url) return null;
  if (!cachedBrowserClient) {
    cachedBrowserClient = createRealtimeClient({
      url,
      parsers: { ...drizzleParsers },
    });
  }
  return cachedBrowserClient;
}

function getServerClient(): RealtimeClient | null {
  return null;
}

export function RealtimeRoot({ children }: { children: ReactNode }) {
  const client = useSyncExternalStore(
    subscribeNoop,
    getBrowserClient,
    getServerClient
  );

  if (!client) {
    return (
      <RealtimeReadyContext.Provider value={false}>
        {children}
      </RealtimeReadyContext.Provider>
    );
  }

  return (
    <RealtimeReadyContext.Provider value={true}>
      <RealtimeProvider client={client}>{children}</RealtimeProvider>
    </RealtimeReadyContext.Provider>
  );
}
