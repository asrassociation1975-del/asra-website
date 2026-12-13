// ASRA Board Desk: Google Analytics 4 reports for the Website Analytics tab.
// Signs in to Google as the asraga service account and returns summary numbers to board members only.
// Secret needed: GA_SA_KEY (the whole JSON key file for the service account). Never put the key in the repo.
// Optional secret: GA_PROPERTY_ID (defaults to 569543690).
// Needs the ga_cache table from supabase/ga-cache.sql.
// Deploy with: supabase functions deploy desk-ga --no-verify-jwt
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const SB_URL = Deno.env.get("SUPABASE_URL")!;
const SB_SERVICE = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const SB_ANON = Deno.env.get("SUPABASE_ANON_KEY")!;
const PROPERTY = (Deno.env.get("GA_PROPERTY_ID") || "569543690").replace(/\D/g, "");
const CACHE_MINUTES = 15;
const PERIODS = [7, 30, 90, 365];

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};
const admin = createClient(SB_URL, SB_SERVICE, { auth: { persistSession: false } });
const json = (b: unknown, status = 200) =>
  new Response(JSON.stringify(b), { status, headers: { ...CORS, "Content-Type": "application/json" } });

// Same check as desk-mail: a signed in user who is on the board list and not paused.
async function isBoard(req: Request) {
  const auth = req.headers.get("Authorization") || "";
  if (!auth.startsWith("Bearer ")) return false;
  const u = createClient(SB_URL, SB_ANON, { global: { headers: { Authorization: auth } }, auth: { persistSession: false } });
  const { data } = await u.auth.getUser();
  const email = data?.user?.email?.toLowerCase();
  if (!email) return false;
  const { data: m } = await admin.from("board_members").select("status").ilike("email", email).maybeSingle();
  return !!m && m.status !== "paused";
}

// ---- Google sign in (service account, RS256 JWT), kept in memory only ----
let token: { value: string; exp: number } | null = null;
const b64url = (buf: ArrayBuffer | Uint8Array) => {
  const bytes = buf instanceof Uint8Array ? buf : new Uint8Array(buf);
  let s = ""; for (const x of bytes) s += String.fromCharCode(x);
  return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
};
const enc = (o: unknown) => b64url(new TextEncoder().encode(JSON.stringify(o)));

class SetupError extends Error {}

function readKey(): { client_email: string; private_key: string } {
  const raw = Deno.env.get("GA_SA_KEY");
  if (!raw) throw new SetupError("The Google key has not been added to Supabase yet (secret GA_SA_KEY).");
  let k: { client_email?: string; private_key?: string };
  try { k = JSON.parse(raw); } catch { throw new SetupError("The GA_SA_KEY secret is not a valid JSON key file. Paste the whole file contents."); }
  if (!k.client_email || !k.private_key) throw new SetupError("The GA_SA_KEY secret is missing client_email or private_key.");
  return { client_email: k.client_email, private_key: k.private_key };
}

async function googleToken(): Promise<string> {
  const now = Math.floor(Date.now() / 1000);
  if (token && token.exp - 120 > now) return token.value;
  const key = readKey();
  const pem = key.private_key.replace(/-----[^-]+-----/g, "").replace(/\s+/g, "");
  const der = Uint8Array.from(atob(pem), (c) => c.charCodeAt(0));
  const ck = await crypto.subtle.importKey("pkcs8", der, { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" }, false, ["sign"]);
  const unsigned = enc({ alg: "RS256", typ: "JWT" }) + "." + enc({
    iss: key.client_email, scope: "https://www.googleapis.com/auth/analytics.readonly",
    aud: "https://oauth2.googleapis.com/token", iat: now, exp: now + 3600,
  });
  const sig = await crypto.subtle.sign("RSASSA-PKCS1-v1_5", ck, new TextEncoder().encode(unsigned));
  const r = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer", assertion: unsigned + "." + b64url(sig) }),
  });
  const j = await r.json().catch(() => ({}));
  if (!r.ok || !j.access_token) throw new Error("Google sign in failed: " + (j.error_description || j.error || r.status));
  token = { value: j.access_token, exp: now + (j.expires_in || 3600) };
  return token.value;
}

// ---- Reports ----
type Row = { dimensionValues?: { value: string }[]; metricValues?: { value: string }[] };
const num = (r: Row, i: number) => Number(r.metricValues?.[i]?.value || 0);
const dim = (r: Row, i: number) => r.dimensionValues?.[i]?.value || "";

async function fetchReports(days: number) {
  const range = [{ startDate: `${days - 1}daysAgo`, endDate: "today" }];
  const rep = (dims: string[], mets: string[], limit?: number) => ({
    dateRanges: range, dimensions: dims.map((name) => ({ name })), metrics: mets.map((name) => ({ name })),
    ...(dims.length ? { orderBys: [{ metric: { metricName: mets[0] }, desc: true }] } : {}),
    ...(limit ? { limit } : {}),
  });
  const body = { requests: [
    rep([], ["activeUsers", "newUsers", "sessions", "screenPageViews"]),
    rep(["pagePath"], ["screenPageViews", "activeUsers"], 25),
    rep(["sessionSourceMedium"], ["sessions", "activeUsers"], 15),
    rep(["country"], ["activeUsers", "sessions"], 15),
    rep(["deviceCategory"], ["activeUsers", "sessions"], 10),
  ] };
  const t = await googleToken();
  const r = await fetch(`https://analyticsdata.googleapis.com/v1beta/properties/${PROPERTY}:batchRunReports`, {
    method: "POST", headers: { Authorization: "Bearer " + t, "Content-Type": "application/json" }, body: JSON.stringify(body),
  });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error("Google returned an error: " + (j?.error?.message || r.status));
  const R: Row[][] = (j.reports || []).map((x: { rows?: Row[] }) => x.rows || []);
  const tot = R[0]?.[0];
  return {
    totals: { users: tot ? num(tot, 0) : 0, new_users: tot ? num(tot, 1) : 0, sessions: tot ? num(tot, 2) : 0, views: tot ? num(tot, 3) : 0 },
    pages: (R[1] || []).map((x) => ({ path: dim(x, 0), views: num(x, 0), users: num(x, 1) })),
    sources: (R[2] || []).map((x) => ({ source: dim(x, 0), sessions: num(x, 0), users: num(x, 1) })),
    countries: (R[3] || []).map((x) => ({ country: dim(x, 0), users: num(x, 0), sessions: num(x, 1) })),
    devices: (R[4] || []).map((x) => ({ device: dim(x, 0), users: num(x, 0), sessions: num(x, 1) })),
  };
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  try {
    if (!(await isBoard(req))) return json({ error: "Board members only." }, 403);
    const b = await req.json().catch(() => ({}));
    const days = PERIODS.includes(Number(b.days)) ? Number(b.days) : 30;

    const { data: c } = await admin.from("ga_cache").select("data,fetched_at").eq("days", days).maybeSingle();
    if (c && Date.now() - new Date(c.fetched_at).getTime() < CACHE_MINUTES * 60000) {
      return json({ ok: true, days, fetched_at: c.fetched_at, cached: true, ...c.data });
    }
    let data;
    try { data = await fetchReports(days); }
    catch (e) {
      // Google is down or refused: show the last saved numbers rather than nothing, and say why.
      if (c && !(e instanceof SetupError)) return json({ ok: true, days, fetched_at: c.fetched_at, cached: true, stale: String((e as Error).message || e), ...c.data });
      throw e;
    }
    const fetched_at = new Date().toISOString();
    await admin.from("ga_cache").upsert({ days, data, fetched_at }, { onConflict: "days" });
    return json({ ok: true, days, fetched_at, cached: false, ...data });
  } catch (e) {
    const setup = e instanceof SetupError;
    return json({ error: setup ? "setup" : "google", message: String((e as Error).message || e) });
  }
});
