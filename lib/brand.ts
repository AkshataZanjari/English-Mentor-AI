export const APP_NAME = "Lexo AI";
export const TAGLINE = "Write and speak English with confidence.";

export function getPageTitle(pageName?: string): string {
  return pageName ? `${pageName} | ${APP_NAME}` : APP_NAME;
}
