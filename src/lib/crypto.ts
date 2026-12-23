import crypto from "node:crypto";

const DEV_FALLBACK_SECRET =
  "pgmitra-local-dev-secret-change-in-production-32chars";

function getSessionSecret(): string {
  const secret = process.env.AUTH_SESSION_SECRET?.trim();
  const isProdDb = Boolean(process.env.DATABASE_URL?.trim());
  if (
    isProdDb &&
    (!secret || secret.length < 32 || secret === DEV_FALLBACK_SECRET)
  ) {
    throw new Error(
      "AUTH_SESSION_SECRET must be set to a random 32+ character secret in production."
    );
  }
  return secret || DEV_FALLBACK_SECRET;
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
