import crypto from "node:crypto";

/**
 * Compares the incoming `x-webhook-secret` header against `process.env.N8N_WEBHOOK_SECRET`
 * using constant-time comparison to prevent timing attacks.
 */
export function verifyWebhookSecret(request: Request): boolean {
  const expected = process.env.N8N_WEBHOOK_SECRET;
  const provided = request.headers.get("x-webhook-secret");

  if (!expected || !provided) {
    return false;
  }

  const expectedBuf = Buffer.from(expected, "utf8");
  const providedBuf = Buffer.from(provided, "utf8");

  if (expectedBuf.length !== providedBuf.length) {
    return false;
  }

  return crypto.timingSafeEqual(expectedBuf, providedBuf);
}
