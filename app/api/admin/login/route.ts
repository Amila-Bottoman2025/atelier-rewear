import { tryGetReadyDb } from "@/lib/db";
import { enforceRateLimit, jsonRateLimited, jsonWithHeaders, readJson } from "@/lib/http";
import { adminCookie, adminIsConfigured, clearAdminCookie, createAdminSession, isSameOrigin, jsonError, jsonOk, verifyAdminPassword } from "@/lib/security";
import { loginSchema } from "@/lib/validation";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  if (!isSameOrigin(request)) return jsonError(403, "Cross-origin request blocked");

  const db = await tryGetReadyDb();
  const limit = await enforceRateLimit(db, "admin_login", request, 5, 900);
  if (!limit.allowed) return jsonRateLimited(limit);

  if (!(await adminIsConfigured())) {
    return jsonError(503, "Admin is locked. Add an ADMIN_PASSWORD secret to the site first.");
  }

  const parsed = loginSchema.safeParse(await readJson(request));
  if (!parsed.success) return jsonError(400, "Enter the admin password.");

  if (!(await verifyAdminPassword(parsed.data.password))) {
    return jsonError(401, "That password is not correct.");
  }

  const token = await createAdminSession();
  if (!token) return jsonError(500, "Could not start an admin session.");
  return jsonWithHeaders({ signedIn: true }, { "Set-Cookie": adminCookie(token) });
}

export async function DELETE(request: Request) {
  if (!isSameOrigin(request)) return jsonError(403, "Cross-origin request blocked");
  return jsonWithHeaders({ signedOut: true }, { "Set-Cookie": clearAdminCookie() });
}

export async function GET() {
  return jsonOk({ configured: await adminIsConfigured() });
}
