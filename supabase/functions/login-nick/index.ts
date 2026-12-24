// Logowanie nickiem. Wdrożenie: supabase functions deploy login-nick --no-verify-jwt
// Przyjmuje {nick, password}, szuka konta po profiles.username, loguje hasłem po stronie serwera
// i zwraca tę samą odpowiedź co /auth/v1/token. E-mail nigdy nie opuszcza serwera;
// nieznany nick i złe hasło dają identyczny błąd.
import { createClient } from "npm:@supabase/supabase-js@2";

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const out = (b: unknown, s = 200) => new Response(JSON.stringify(b), { status: s, headers: { ...CORS, "Content-Type": "application/json" } });
const DEBUG = false; // true tylko na chwilę diagnozy: dopisuje powód błędu, więc zdradza, czy nick istnieje
const BAD = (why = "") => out({ error_code: "invalid_credentials", msg: "Invalid login credentials", ...(DEBUG && why ? { debug: why } : {}) }, 400);

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  if (req.method !== "POST") return out({ error_code: "bad_request" }, 405);
  let nick = "", password = "";
  try { const b = await req.json(); nick = String(b.nick || "").trim().toLowerCase().replace(/^@/, ""); password = String(b.password || ""); } catch (_) { return BAD(); }
  if (!/^[a-z0-9_-]{3,20}$/.test(nick) || !password) return BAD();

  const url = Deno.env.get("SUPABASE_URL")!;
  const admin = createClient(url, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
  const { data: p, error: pe } = await admin.from("profiles").select("user_id").ilike("username", nick.replace(/[\\%_]/g, "\\$&")).limit(1).maybeSingle(); // bez rozróżniania wielkości liter, _ i % bez znaczenia wildcard
  let email = "", why = "";
  if (pe) why = "profiles: " + pe.message;
  else if (!p) why = "brak profilu z takim nickiem";
  else { const { data: u, error: ue } = await admin.auth.admin.getUserById(p.user_id); email = (u && u.user && u.user.email) || ""; if (!email) why = "brak e-maila: " + (ue ? ue.message : "?"); }
  // nieznany nick: i tak wykonaj próbę logowania, żeby czas odpowiedzi był podobny
  if (!email) email = "nobody-" + crypto.randomUUID() + "@invalid.example";

  const anon = Deno.env.get("SUPABASE_ANON_KEY") || req.headers.get("apikey") || "";
  const r = await fetch(url + "/auth/v1/token?grant_type=password", {
    method: "POST", headers: { apikey: anon, "Content-Type": "application/json" }, body: JSON.stringify({ email, password }),
  });
  const j = await r.json().catch(() => ({}));
  if (!r.ok || !j.access_token) return j.error_code === "email_not_confirmed" && p ? out({ error_code: "email_not_confirmed" }, 400) : BAD(why || ("auth: " + (j.error_code || j.msg || r.status)));
  return out(j);
});
