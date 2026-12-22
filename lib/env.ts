import { getCloudflareContext } from "@opennextjs/cloudflare";

/**
 * Reads a server-only variable from the Cloudflare binding first, then process.env
 * (local dev). Never import this from a client component.
 */
export async function getEnvVar(name: string): Promise<string | undefined> {
  try {
    const { env } = await getCloudflareContext({ async: true });
    const value = (env as unknown as Record<string, unknown>)[name];
    if (typeof value === "string" && value.length > 0) return value;
  } catch {
    // Not running inside the Cloudflare context (build, tests).
  }
  const fallback = process.env[name];
  return fallback && fallback.length > 0 ? fallback : undefined;
}

export async function getSiteUrl(): Promise<string> {
  return (await getEnvVar("SITE_URL")) ?? "https://atelier-rewear-d4943l.freebuff.site";
}
