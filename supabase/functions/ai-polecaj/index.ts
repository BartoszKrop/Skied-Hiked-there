// Testowy czatbot „Co polecasz?” – tylko dla kont z tabeli admins.
// Wdrożenie: supabase functions deploy ai-polecaj   (sekret: GEMINI_API_KEY)
import { createClient } from "npm:@supabase/supabase-js@2";

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
// błędy też idą ze statusem 200, żeby aplikacja mogła pokazać ich treść
const out = (b: unknown) => new Response(JSON.stringify(b), { headers: { ...CORS, "Content-Type": "application/json" } });
const MODELS = ["gemini-3.8-flash", "gemini-3.5-flash-lite"]; // drugi, gdy pierwszy ma limit albo jest niedostępny

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });

  const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
  const token = (req.headers.get("Authorization") || "").replace(/^Bearer\s+/i, "");
  const { data: u } = await db.auth.getUser(token);
  if (!u?.user) return out({ error: "Zaloguj się." });
  const { data: adm } = await db.from("admins").select("user_id").eq("user_id", u.user.id).maybeSingle();
  if (!adm) return out({ error: "Tylko dla admina." });

  const key = Deno.env.get("GEMINI_API_KEY");
  if (!key) return out({ error: "Brak sekretu GEMINI_API_KEY w Supabase." });

  const b = await req.json().catch(() => ({}));
  const cut = (s: unknown, n: number) => String(s || "").slice(0, n);
  const chat = (Array.isArray(b.chat) ? b.chat : []).slice(-8).map((m: { me?: boolean; t?: string }) => ({
    role: m.me ? "user" : "model",
    parts: [{ text: cut(m.t, 1500) }],
  }));
  if (!chat.length) return out({ error: "Puste pytanie." });

  const system = `Jesteś pomocnym czatbotem w aplikacji Mountained. Rozmawiaj normalnie i swobodnie, jak zwykły asystent: odpowiadaj na każde pytanie, także niezwiązane z górami, i dopytuj, gdy trzeba.
Tryb aplikacji: ${b.mode === "w" ? "zima (ośrodki narciarskie)" : "lato (miejscowości z górskimi szlakami)"}. Gdy polecasz miejsca, korzystaj przede wszystkim z listy BAZA i pisz ich nazwy tak jak tam; jeśli proponujesz coś spoza niej, zaznacz to. Uwzględnij, gdzie użytkownik był, jak to ocenił i co planuje.
Nie zmyślaj cen, warunków ani pogody; nie masz do nich dostępu na żywo. Odpowiadaj w języku pytania, zwięźle, zwykłym tekstem bez markdownu.

BYŁEM: ${cut(b.visited, 8000) || "nic"}
PLANUJĘ: ${cut(b.planned, 4000) || "nic"}
BAZA (nazwa|kraj|${b.mode === "w" ? "km tras" : "liczba szlaków"}):
${cut(b.places, 60000)}`;

  let status = 0;
  for (const model of MODELS) {
    const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": key },
      body: JSON.stringify({ system_instruction: { parts: [{ text: system }] }, contents: chat }),
    });
    status = r.status;
    const j = await r.json().catch(() => ({}));
    const text = (j.candidates?.[0]?.content?.parts || []).map((p: { text?: string; thought?: boolean }) => (p.thought ? "" : p.text || "")).join("").trim();
    if (r.ok && text) return out({ text });
    console.error(model, r.status, JSON.stringify(j).slice(0, 400));
  }
  return out({ error: status === 429 ? "Darmowy limit wyczerpany, spróbuj później." : `Model nie odpowiedział (kod ${status}).` });
});
