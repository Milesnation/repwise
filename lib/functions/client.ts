import "server-only";
import { functionBaseUrl } from "@neon/env";

export const COACH_FUNCTION_SLUG = "coach";

export function getCoachFunctionUrl(): string {
  return functionBaseUrl(COACH_FUNCTION_SLUG);
}
