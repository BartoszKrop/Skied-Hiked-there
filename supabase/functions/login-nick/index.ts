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
const BAD = () => out({ error_code: "invalid_credentials", msg: "Invalid login credentials" }, 400);

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  if (req.method !== "POST") return out({ error_code: "bad_request" }, 405);
  let nick = "", password = "";
  try { const b = await req.json(); nick = String(b.nick || "").trim().toLowerCase().replace(/^@/, ""); password = String(b.password || ""); } catch (_) { return BAD(); }
  if (!/^[a-z0-9_-]{3,20}$/.test(nick) || !password) return BAD();

  const url = Deno.env.get("SUPABASE_URL")!;
  const admin = createClient(url, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
  const { data: p } = await admin.from("profiles").select("user_id").eq("username", nick).maybeSingle();
  let email = "";
  if (p && p.user_id) { const { data: u } = await admin.auth.admin.getUserById(p.user_id); email = (u && u.user && u.user.email) || ""; }
  // nieznany nick: i tak wykonaj próbę logowania, żeby czas odpowiedzi był podobny
  if (!email) email = "nobody-" + crypto.randomUUID() + "@invalid.example";

  const anon = Deno.env.get("SUPABASE_ANON_KEY") || req.headers.get("apikey") || "";
  const r = await fetch(url + "/auth/v1/token?grant_type=password", {
    method: "POST", headers: { apikey: anon, "Content-Type": "application/json" }, body: JSON.stringify({ email, password }),
  });
  const j = await r.json().catch(() => ({}));
  if (!r.ok || !j.access_token) return j.error_code === "email_not_confirmed" && p ? out({ error_code: "email_not_confirmed" }, 400) : BAD();
  return out(j);
});
