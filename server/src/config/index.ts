import dotenv from "dotenv";

dotenv.config();

const requiredInProd = ["MONGODB_URI", "JWT_SECRET", "CLIENT_ORIGIN"] as const;

function env(name: string, fallback?: string): string {
  const v = process.env[name] ?? fallback;
  if (v === undefined || v === "") {
    if (process.env.NODE_ENV === "production") {
      throw new Error(`Missing required env: ${name}`);
    }
    return fallback ?? "";
  }
  return v;
}

/** Comma-separated origins (e.g. Vercel prod + preview). Trimmed, non-empty. */
function parseClientOrigins(): string[] {
  const raw = env(
    "CLIENT_ORIGIN",
    "http://localhost:5173,http://localhost:5174,http://127.0.0.1:5173,http://127.0.0.1:5174"
  );
  return raw
    .split(",")
    .map((s) => s.trim().replace(/\/$/, ""))
    .filter(Boolean);
}

export const config = {
  nodeEnv: process.env.NODE_ENV ?? "development",
  port: Number(process.env.PORT) || 4000,
  /** First origin (legacy single-string consumers) */
  clientOrigin: parseClientOrigins()[0] ?? "http://localhost:5173",
  clientOrigins: parseClientOrigins(),
  mongodbUri: env("MONGODB_URI", "mongodb://127.0.0.1:27017/whatsapp-lite"),
  /** Default DB name; also passed to mongoose so Atlas URIs without a path still use whatsapp-lite */
  mongodbDbName: env("MONGODB_DB_NAME", "whatsapp-lite"),
  jwtSecret: env("JWT_SECRET", "dev-only-change-me-in-production-min-32-chars-long"),
  jwtExpiresIn: env("JWT_EXPIRES_IN", "7d"),
  cloudinary: {
    cloudName: process.env.CLOUDINARY_CLOUD_NAME ?? "",
    apiKey: process.env.CLOUDINARY_API_KEY ?? "",
    apiSecret: process.env.CLOUDINARY_API_SECRET ?? "",
  },
  openaiApiKey: process.env.OPENAI_API_KEY ?? "",
  ollamaBaseUrl: env("OLLAMA_BASE_URL", "http://127.0.0.1:11434"),
};

/**
 * In development, allow the configured list plus typical private LAN origins (same Wi‑Fi: other PCs & phones).
 * In production, only `CLIENT_ORIGIN` entries are allowed.
 */
export function isAllowedClientOrigin(origin: string | undefined): boolean {
  if (!origin) return true;
  const normalized = origin.replace(/\/$/, "");
  if (config.clientOrigins.includes(normalized)) return true;
  if (config.nodeEnv === "production") return false;
  try {
    const u = new URL(normalized);
    if (u.protocol !== "http:" && u.protocol !== "https:") return false;
    const h = u.hostname;
    if (h === "localhost" || h === "127.0.0.1") return true;
    if (/^192\.168\.\d{1,3}\.\d{1,3}$/.test(h)) return true;
    if (/^10\.\d{1,3}\.\d{1,3}\.\d{1,3}$/.test(h)) return true;
    if (/^172\.(1[6-9]|2\d|3[0-1])\.\d{1,3}\.\d{1,3}$/.test(h)) return true;
    return false;
  } catch {
    return false;
  }
}

export function assertProdEnv(): void {
  if (config.nodeEnv !== "production") return;
  for (const key of requiredInProd) {
    if (!process.env[key]?.trim()) throw new Error(`Missing required env in production: ${key}`);
  }
  if (config.jwtSecret.length < 32) {
    throw new Error("JWT_SECRET must be at least 32 characters in production");
  }
}
