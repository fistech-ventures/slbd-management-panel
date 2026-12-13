import { validatePanelRuntimeConfig } from "@lib/config/runtime";

export function register(): void {
  if (process.env.NEXT_PHASE !== "phase-production-build") {
    validatePanelRuntimeConfig();
  }
}
