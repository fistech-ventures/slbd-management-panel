export interface IPanelRuntimeConfig {
  clientId: "slbd" | "rs";
  apiUrl: string;
  webIdentifier: string;
  panelTitle: string;
}

export const getPanelRuntimeConfig = (): IPanelRuntimeConfig => {
  const isProductionBuild = process.env.NEXT_PHASE === "phase-production-build";
  const clientId =
    process.env.CLIENT_ID ||
    (process.env.NODE_ENV === "production" && !isProductionBuild
      ? undefined
      : "slbd");
  if (clientId !== "slbd" && clientId !== "rs") {
    throw new Error('CLIENT_ID must be set to either "slbd" or "rs".');
  }

  const apiUrl =
    process.env.API_URL ||
    process.env.NEXT_PUBLIC_API_URL ||
    (isProductionBuild ? "http://127.0.0.1:4000/api/v1/{{scope}}" : undefined);
  if (!apiUrl) {
    throw new Error("API_URL must be set to the active client's API base URL.");
  }

  return {
    clientId,
    apiUrl,
    webIdentifier:
      process.env.WEB_IDENTIFIER ||
      process.env.NEXT_PUBLIC_WEB_IDENTIFIER ||
      (clientId === "slbd" ? "en" : clientId),
    panelTitle:
      process.env.PANEL_TITLE ||
      (clientId === "slbd"
        ? "SLBD Business Management Panel"
        : "RS Business Management Panel"),
  };
};

export const validatePanelRuntimeConfig = (): void => {
  getPanelRuntimeConfig();
};
