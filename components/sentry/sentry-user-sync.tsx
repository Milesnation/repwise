"use client";

import * as Sentry from "@sentry/nextjs";
import { useEffect } from "react";
import { authClient } from "@/lib/auth/client";

export function SentryUserSync() {
  const { data: session } = authClient.useSession();

  useEffect(() => {
    const user = session?.user;
    if (user) {
      Sentry.setUser({
        id: user.id,
        email: user.email,
        username: user.name,
      });
    } else {
      Sentry.setUser(null);
    }
  }, [session?.user]);

  return null;
}
