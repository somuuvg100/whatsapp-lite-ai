/** Dev-time hints for misconfiguration. */
export function warnProductionEnv(): void {
  if (!import.meta.env.PROD) return;
  const api = import.meta.env.VITE_API_URL?.trim();
  if (!api) {
    console.warn(
      "[WhatsApp Lite AI] VITE_API_URL is not set. Configure it in Vercel for production API calls."
    );
  }
}
