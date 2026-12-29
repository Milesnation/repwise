import { auth } from "@/lib/auth/server";

export default auth.middleware({
  loginUrl: "/auth/sign-in",
  publicRoutes: [
    "/",
    "/trainers",
    "/programs",
    "/monitoring",
    "/api/programs",
    "/api/stripe/webhook",
    "/api/realtime/marketplace",
    "/api/bookings/slots",
  ],
});

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|mp4|ico)$).*)",
  ],
};
