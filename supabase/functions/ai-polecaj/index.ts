// Czat „Co polecasz?” – odpowiada każdemu zalogowanemu; wejście w aplikacji widzi tylko admin.
// Wdrożenie: supabase functions deploy ai-polecaj   (sekret: GEMINI_API_KEY)
import { createClient } from "npm:@supabase/supabase-js@2";

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
// błędy też idą ze statusem 200, żeby aplikacja mogła pokazać ich treść
const out = (b: unknown) => new Response(JSON.stringify(b), { headers: { ...CORS, "Content-Type": "application/json" } });
const MODELS = ["gemini-3.8-flash", "gemini-3.5-flash-lite", "gemini-3.6-flash", "gemini-3.1-flash-lite"]; // kolejne, gdy poprzedni jest przeciążony albo ma limit

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });

  const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
  const token = (req.headers.get("Authorization") || "").replace(/^Bearer\s+/i, "");
  const { data: u } = await db.auth.getUser(token);
  if (!u?.user) return out({ error: "Zaloguj się." });
  const key = Deno.env.get("GEMINI_API_KEY");
  if (!key) return out({ error: "Brak sekretu GEMINI_API_KEY w Supabase." });

  const b = await req.json().catch(() => ({}));
  const cut = (s: unknown, n: number) => String(s || "").slice(0, n);
  const chat = (Array.isArray(b.chat) ? b.chat : []).slice(-8).map((m: { me?: boolean; t?: string }) => ({
    role: m.me ? "user" : "model",
    parts: [{ text: cut(m.t, 1500) }],
  }));
  if (!chat.length) return out({ error: "Puste pytanie." });

  const system = `Jesteś doradcą wyjazdowym w aplikacji Mountained. Odpowiadasz tylko na pytania o to, gdzie pojechać: polecanie i porównywanie miejsc, ośrodków i szlaków planowanie takiego wyjazdu, a także rankingi, oceny, otwarte wyjścia (wspólne jednodniowe wypady w aplikacji) i statystyki użytkownika – korzystaj z sekcji DANE. Na inne tematy odpowiedz jednym miłym zdaniem, że pomagasz tylko w wyborze miejsc.
Tryb aplikacji: ${b.mode === "w" ? "zima (ośrodki narciarskie)" : "lato (miejscowości z górskimi szlakami)"}. Polecaj miejsca z listy BAZA i pisz ich nazwy tak jak tam. Uwzględnij, gdzie użytkownik był, jak to ocenił i co planuje; nie polecaj odwiedzonych, chyba że o to prosi.
Rozmawiaj naturalnie i dopytuj, gdy trzeba. Nie zmyślaj cen, warunków ani pogody. Odpowiadaj w języku pytania, zwięźle, zwykłym tekstem bez markdownu.

BYŁEM: ${cut(b.visited, 8000) || "nic"}
PLANUJĘ: ${cut(b.planned, 4000) || "nic"}
DANE:
${cut(b.info, 12000)}

BAZA (nazwa|kraj|${b.mode === "w" ? "km tras|najwyższy punkt" : "liczba szlaków|"}|ocena użytkowników|ile osób było|ile planuje):
${cut(b.places, 80000)}`;

  let status = 0;
  // dwie rundy po wszystkich modelach: 503 (przeciążenie) zwykle mija po chwili
  for (const [i, model] of [...MODELS, ...MODELS].entries()) {
    if (i === MODELS.length) await new Promise((ok) => setTimeout(ok, 2000));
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
  return out({ error: status === 429 ? "Darmowy limit wyczerpany, spróbuj później." : status === 503 ? "Modele Google są chwilowo przeciążone, spróbuj za minutę." : `Model nie odpowiedział (kod ${status}).` });
});
