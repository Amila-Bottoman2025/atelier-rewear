import { getEnvVar } from "../env";

const PAYSTACK_API = "https://api.paystack.co";

export async function getPaystackSecret(): Promise<string | null> {
  const key = await getEnvVar("PAYSTACK_SECRET_KEY");
  if (!key) return null;
  return /^sk_(test|live)_[A-Za-z0-9]+$/.test(key) ? key : null;
}

export async function paymentsConfigured(): Promise<boolean> {
  return (await getPaystackSecret()) !== null;
}

function toHex(buffer: ArrayBuffer): string {
  return Array.from(new Uint8Array(buffer))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

/** X-Paystack-Signature: lowercase hex HMAC-SHA512 of the raw request body, keyed by the secret key. */
export async function signPaystackBody(rawBody: string, secret: string): Promise<string> {
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(secret), { name: "HMAC", hash: "SHA-512" }, false, [
    "sign",
  ]);
  const signature = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(rawBody));
  return toHex(signature);
}

export async function verifyPaystackSignature(rawBody: string, signatureHeader: string | null, secret: string): Promise<boolean> {
  if (!signatureHeader) return false;
  const expected = await signPaystackBody(rawBody, secret);
  const given = signatureHeader.trim().toLowerCase();
  if (expected.length !== given.length) return false;
  let diff = 0;
  for (let i = 0; i < expected.length; i++) diff |= expected.charCodeAt(i) ^ given.charCodeAt(i);
  return diff === 0;
}

export interface InitializeInput {
  email: string;
  amountCents: number;
  reference: string;
  callbackUrl: string;
  metadata?: Record<string, string | number>;
}

export type InitializeResult =
  | { ok: true; authorizationUrl: string; reference: string }
  | { ok: false; error: string };

/** Creates a hosted Paystack checkout in ZAR. Amounts are integer cents (kobo). */
export async function initializeTransaction(secret: string, input: InitializeInput): Promise<InitializeResult> {
  try {
    const response = await fetch(`${PAYSTACK_API}/transaction/initialize`, {
      method: "POST",
      headers: { Authorization: `Bearer ${secret}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        email: input.email,
        amount: input.amountCents,
        currency: "ZAR",
        reference: input.reference,
        callback_url: input.callbackUrl,
        metadata: input.metadata ?? {},
      }),
    });
    const payload = (await response.json().catch(() => null)) as
      | { status?: boolean; message?: string; data?: { authorization_url?: string; reference?: string } }
      | null;
    if (!response.ok || !payload?.status || !payload.data?.authorization_url) {
      return { ok: false, error: payload?.message ?? `Paystack refused the request (${response.status})` };
    }
    return { ok: true, authorizationUrl: payload.data.authorization_url, reference: payload.data.reference ?? input.reference };
  } catch (error) {
    console.error("Paystack initialize failed", error);
    return { ok: false, error: "Could not reach the payment provider" };
  }
}

export interface VerifyResult {
  ok: boolean;
  status?: string;
  amountCents?: number;
  currency?: string;
  reference?: string;
}

/** Server-side verification. This, not the browser redirect, decides whether an order is paid. */
export async function verifyTransaction(secret: string, reference: string): Promise<VerifyResult> {
  try {
    const response = await fetch(`${PAYSTACK_API}/transaction/verify/${encodeURIComponent(reference)}`, {
      headers: { Authorization: `Bearer ${secret}` },
      cache: "no-store",
    });
    const payload = (await response.json().catch(() => null)) as
      | { status?: boolean; data?: { status?: string; amount?: number; currency?: string; reference?: string } }
      | null;
    if (!response.ok || !payload?.status || !payload.data) return { ok: false };
    return {
      ok: true,
      status: payload.data.status,
      amountCents: Number(payload.data.amount),
      currency: payload.data.currency,
      reference: payload.data.reference,
    };
  } catch (error) {
    console.error("Paystack verify failed", error);
    return { ok: false };
  }
}

export function isSuccessfulCharge(result: VerifyResult, expectedCents: number): boolean {
  return result.ok && result.status === "success" && result.currency === "ZAR" && result.amountCents === expectedCents;
}
