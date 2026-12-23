import crypto from "node:crypto";

const KNOWN_INSECURE_SECRETS = new Set([
  "pgmitra-local-dev-secret-change-in-production-32chars",
  "dev-only-change-this-in-production-32chars-min",
  "change-me",
]);

const globalForCrypto = globalThis as unknown as {
  __staysetuEphemeralSecret?: string;
};

function getSessionSecret(): string {
  const secret = process.env.AUTH_SESSION_SECRET?.trim();
  const isProd =
    process.env.NODE_ENV === "production" ||
    Boolean(process.env.DATABASE_URL?.trim());

  if (isProd) {
    if (!secret || secret.length < 32 || KNOWN_INSECURE_SECRETS.has(secret)) {
      throw new Error(
        "AUTH_SESSION_SECRET must be set to a random 32+ character secret in production."
      );
    }
    return secret;
  }

  if (secret && secret.length >= 32 && !KNOWN_INSECURE_SECRETS.has(secret)) {
    return secret;
  }

  // Non-production fallback: ephemeral CSPRNG secret per process (never hardcoded)
  if (!globalForCrypto.__staysetuEphemeralSecret) {
    globalForCrypto.__staysetuEphemeralSecret = crypto
      .randomBytes(32)
      .toString("hex");
  }
  return globalForCrypto.__staysetuEphemeralSecret;
}

export function validatePasswordStrength(password: string): {
  valid: boolean;
  message?: string;
} {
  if (password.length < 8 || password.length > 128) {
    return {
      valid: false,
      message: "Password must be between 8 and 128 characters.",
    };
  }
  if (!/[a-z]/.test(password) || !/[A-Z]/.test(password) || !/\d/.test(password)) {
    return {
      valid: false,
      message:
        "Password must include at least one uppercase letter, one lowercase letter, and one number.",
    };
  }
  return { valid: true };
}

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  const parts = storedHash.split(":");
  if (parts.length !== 2) return false;
  const [salt, keyHex] = parts;
  const derived = crypto.scryptSync(password, salt, 64);
  const keyBuf = Buffer.from(keyHex, "hex");
  if (derived.length !== keyBuf.length) return false;
  return crypto.timingSafeEqual(derived, keyBuf);
}

export function hashToken(token: string): string {
  return crypto
    .createHmac("sha256", getSessionSecret())
    .update(token)
    .digest("hex");
}

export function generateToken(bytes = 32): string {
  return crypto.randomBytes(bytes).toString("hex");
}

export function newId(prefix = "id"): string {
  return `${prefix}_${crypto.randomUUID().replace(/-/g, "").slice(0, 16)}`;
}
