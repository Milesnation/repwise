import { defineConfig } from "@neon/config/v1";

export default defineConfig({
  auth: true,
  aiGateway: true,
  buckets: {
    repwise: {
      access: "private",
    },
  },
  functions: {
    coach: {
      name: "Repwise AI Coach",
      source: "functions/coach/index.ts",
    },
  },
  preview: {
    realtime: {
      allowedOrigins: [
        "http://localhost:3000",
        "http://127.0.0.1:3000",
        ...(process.env.NEXT_PUBLIC_APP_URL &&
        process.env.NEXT_PUBLIC_APP_URL !== "http://localhost:3000"
          ? [process.env.NEXT_PUBLIC_APP_URL]
          : []),
      ],
    },
  },
});
