import type { IPanelRuntimeConfig } from "@lib/config/runtime";

declare global {
  interface Window {
    __PANEL_RUNTIME_CONFIG__?: IPanelRuntimeConfig;
  }
}

const runtimeConfig = (): Partial<IPanelRuntimeConfig> =>
  typeof window === "undefined" ? {} : window.__PANEL_RUNTIME_CONFIG__ || {};

export const Env = {
  // Configuration
  get apiUrl() {
    return (
      runtimeConfig().apiUrl ||
      process.env.API_URL ||
      process.env.NEXT_PUBLIC_API_URL
    );
  },
  get clientId() {
    return (
      runtimeConfig().clientId ||
      process.env.NEXT_PUBLIC_CLIENT_ID ||
      (process.env.NODE_ENV === "production" ? undefined : "slbd")
    );
  },
  webHostUrl: process.env.NEXT_PUBLIC_WEB_HOST_URL,
  get webIdentifier() {
    const clientId =
      runtimeConfig().clientId ||
      process.env.CLIENT_ID ||
      process.env.NEXT_PUBLIC_CLIENT_ID ||
      "slbd";

    return (
      runtimeConfig().webIdentifier ||
      process.env.WEB_IDENTIFIER ||
      process.env.NEXT_PUBLIC_WEB_IDENTIFIER ||
      (clientId === "slbd" ? "en" : clientId)
    );
  },
  get panelTitle() {
    return runtimeConfig().panelTitle || "Business Management Panel";
  },
  webMode: process.env.NEXT_PUBLIC_WEB_MODE,

  // Flag
  isDevelopment: process.env.NEXT_PUBLIC_WEB_MODE === "development",
  isStaging: process.env.NEXT_PUBLIC_WEB_MODE === "staging",
  isProduction: process.env.NEXT_PUBLIC_WEB_MODE === "production",
  isEnableRBAC: process.env.NEXT_PUBLIC_ENABLE_RBAC,
};
