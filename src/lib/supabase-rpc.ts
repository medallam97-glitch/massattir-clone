const DEFAULT_TIMEOUT_MS = 12000;

function getSupabaseConfig(): {
  url: string;
  key: string;
  secret: string;
} {
  const url = (
    process.env.SUPABASE_URL ||
    process.env.NEXT_PUBLIC_SUPABASE_URL ||
    ""
  )
    .trim()
    .replace(/\/+$/, "");

  const key = (
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    process.env.SUPABASE_ANON_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
    ""
  ).trim();

  const secret = (process.env.AVOCATPRO_DB_SECRET || "").trim();

  return { url, key, secret };
}

export function isSupabaseRpcConfigured(): boolean {
  const { url, key, secret } = getSupabaseConfig();
  return Boolean(url && key && secret);
}

export async function callAvocatProRpc<T = unknown>(
  op: string,
  payload: Record<string, unknown> = {}
): Promise<T> {
  const { url, key, secret } = getSupabaseConfig();
  if (!url || !key || !secret) {
    throw new Error(
      "Supabase AvocatPro RPC is not configured (missing SUPABASE_URL, SUPABASE_ANON_KEY, or AVOCATPRO_DB_SECRET)."
    );
  }

  const endpoint = `${url}/rest/v1/rpc/avocatpro_rpc`;
  let lastErr: unknown;

  for (let attempt = 1; attempt <= 2; attempt++) {
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), DEFAULT_TIMEOUT_MS);
      const res = await fetch(endpoint, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          apikey: key,
          Authorization: `Bearer ${key}`,
        },
        body: JSON.stringify({
          p_secret: secret,
          p_op: op,
          p_payload: payload,
        }),
        cache: "no-store",
        signal: controller.signal,
      });
      clearTimeout(timer);

      const text = await res.text();
      if (!res.ok) {
        throw new Error(
          `Supabase RPC ${op} failed (${res.status}): ${text.slice(0, 300)}`
        );
      }

      return (text ? JSON.parse(text) : null) as T;
    } catch (err) {
      lastErr = err;
      if (attempt < 2) {
        await new Promise((r) => setTimeout(r, 250));
      }
    }
  }

  throw lastErr instanceof Error ? lastErr : new Error(String(lastErr));
}
