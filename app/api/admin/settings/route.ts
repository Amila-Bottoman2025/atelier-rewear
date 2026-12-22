import { tryGetReadyDb } from "@/lib/db";
import { readJson } from "@/lib/http";
import { isAdminRequest, isSameOrigin, jsonError, jsonOk } from "@/lib/security";
import { adminSettingsSchema, formatZodError } from "@/lib/validation";
import { writeSettings } from "@/lib/settings";

export const dynamic = "force-dynamic";

export async function PATCH(request: Request) {
  if (!isSameOrigin(request)) return jsonError(403, "Cross-origin request blocked");
  if (!(await isAdminRequest(request))) return jsonError(401, "Sign in to change settings.");
  const db = await tryGetReadyDb();
  if (!db) return jsonError(503, "Database unavailable");

  const parsed = adminSettingsSchema.safeParse(await readJson(request));
  if (!parsed.success) return jsonError(400, formatZodError(parsed.error));

  if (parsed.data.shippingConfirmed && parsed.data.flatShippingCents === null) {
    return jsonError(400, "Enter a delivery rate in rand before confirming delivery.");
  }
  if (
    parsed.data.freeShippingThresholdCents !== null &&
    parsed.data.flatShippingCents !== null &&
    parsed.data.freeShippingThresholdCents < parsed.data.flatShippingCents
  ) {
    return jsonError(400, "The free-delivery threshold cannot be lower than the delivery rate.");
  }

  await writeSettings(db, parsed.data);
  return jsonOk({ saved: true });
}
