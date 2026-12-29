import "server-only";
import Stripe from "stripe";

declare global {
  var __repwiseStripe: Stripe | undefined;
}

export function isStripeConfigured(): boolean {
  const key = process.env.STRIPE_SECRET_KEY?.trim();
  return Boolean(key && key.startsWith("sk_"));
}

export function getStripe(): Stripe {
  if (globalThis.__repwiseStripe) {
    return globalThis.__repwiseStripe;
  }
  const key = process.env.STRIPE_SECRET_KEY?.trim();
  if (!key) {
    throw new Error("STRIPE_SECRET_KEY is not configured in .env.");
  }
  globalThis.__repwiseStripe = new Stripe(key);
  return globalThis.__repwiseStripe;
}
