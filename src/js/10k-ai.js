/* === testowy czatbot „Co polecasz?” (tylko admin; funkcja supabase/functions/ai-polecaj) === */
const AI = { chat: [], busy: false };
// tylko dane zbiorcze i publiczne (to, co aplikacja i tak pokazuje) – bez nicków, wiadomości i miejsc zbiórki
async function aiContext() {
  const md = MODE;
  await Promise.all([loadRatings(), loadCommunity()].map(p => p.catch(() => {})));
  const outs = await Promise.all(
    ["w", "s"].map(async m => {
      try {
        const r = await store.sb.rpc("list_outings", { pmode: m });
        const ids = m === "w" ? byIdW : byIdS;
        return (r.data || [])
          .filter(o => ids[o.place_id])
          .slice(0, 40)
          .map(o => `${o.day} ${m === "w" ? "narty" : "szlak"}: ${ids[o.place_id].n}${o.hike ? " – " + o.hike : ""}, osób ${o.cnt}/${o.lim}`);
      } catch (e) {
        return [];
      }
    })
  );
  const rate = RATE[md] || {},
    com = (COM[md] && !COM[md].err && COM[md]) || {};
  const vis = [],
    plan = [],
    cc = new Set();
  let days = 0,
    km = 0;
  Object.entries(visits).forEach(([id, v]) => {
    const r = byId[id];
    if (!r || !v) return;
    if (v.s === "v") {
      vis.push(r.n + (v.r ? ` (${v.r}/5)` : ""));
      cc.add(r.c);
      (v.stays || []).forEach(s => {
        days += +s.d || 0;
        km += +s.km || 0;
      });
    } else if (v.s === "p") plan.push(r.n);
  });
  const places = R.map(r => {
    const q = rate[r.id],
      c = com[r.id];
    return [
      r.n,
      r.c,
      r.k || "",
      md === "w" && r.e ? r.e + " m" : "",
      q && q.n ? `ocena ${(+q.a).toFixed(1)} z ${q.n}` : "",
      c && c.v ? `byli ${c.v}` : "",
      c && c.p ? `planują ${c.p}` : ""
    ].join("|");
  }).join("\n");
  const top = (L, n) => L.sort((a, b) => b[0] - a[0] || b[1] - a[1]).slice(0, n);
  const rank = (title, L) => (L.length ? `${title}: ` + L.map(x => x[2]).join("; ") : "");
  const info = [
    `MOJE STATYSTYKI: odwiedzone ${vis.length}, planowane ${plan.length}, krajów ${cc.size}` +
      (md === "w" ? `, dni na nartach ${days}, przejechane km ${Math.round(km)}` : ""),
    rank(
      "RANKING NAJWYŻEJ OCENIANE",
      top(
        Object.entries(rate)
          .filter(([id, q]) => byId[id] && q.n)
          .map(([id, q]) => [+q.a, q.n, `${byId[id].n} ${(+q.a).toFixed(1)} (${q.n})`]),
        15
      )
    ),
    rank(
      "RANKING NAJPOPULARNIEJSZE (ile osób było)",
      top(
        Object.entries(com)
          .filter(([id, c]) => byId[id] && c.v)
          .map(([id, c]) => [c.v, c.p, `${byId[id].n} ${c.v}`]),
        15
      )
    ),
    md === "s"
      ? rank(
          "NAJWYŻEJ OCENIANE SZLAKI",
          top(
            Object.entries(RATEH || {}).flatMap(([id, H]) =>
              byId[id] ? Object.entries(H).map(([h, q]) => [+q.a, q.n, `${h} – ${byId[id].n} ${(+q.a).toFixed(1)} (${q.n})`]) : []
            ),
            20
          )
        )
      : "",
    "OTWARTE WYJŚCIA (data, miejsce, liczba osób):\n" + (outs.flat().join("\n") || "brak")
  ]
    .filter(Boolean)
    .join("\n");
  return { mode: md, visited: vis.join("; "), planned: plan.join("; "), places, info };
}
function openAi() {
  ovBox().innerHTML = `<div class="card" style="width:min(440px,94vw)"><h3>Co polecasz?</h3><div class="sub">Czat testowy, widoczny tylko dla admina · ${MODE === "w" ? "narty" : "szlaki"}</div>
    <div id="ailog" style="height:min(46vh,360px);overflow-y:auto;display:flex;flex-direction:column;gap:8px;margin:8px 0"></div>
    <div style="display:flex;gap:8px"><input id="aiq" class="lin" style="flex:1" maxlength="300" placeholder="hej, co polecasz?"><button class="btn pri" id="ais">Wyślij</button></div>
    <button class="btn" id="aix" style="width:100%;margin-top:8px">Zamknij</button></div>`;
  $("aix").onclick = closeAccount;
  $("ais").onclick = aiSend;
  $("aiq").onkeydown = e => {
    if (e.key === "Enter") aiSend();
  };
  aiDraw();
}
function aiDraw() {
  const box = $("ailog");
  if (!box) return;
  const bubble = (t, me) =>
    `<div style="align-self:${me ? "flex-end" : "flex-start"};max-width:85%;padding:8px 12px;border-radius:14px;border:1px solid var(--line);background:${me ? "var(--accentbg)" : "var(--bg2)"};white-space:pre-wrap">${esc(t)}</div>`;
  box.innerHTML = AI.chat.map(m => bubble(m.t, m.me)).join("") + (AI.busy ? bubble("…", false) : "");
  box.scrollTop = box.scrollHeight;
}
async function aiSend() {
  const inp = $("aiq"),
    q = inp.value.trim();
  if (!q || AI.busy || !store.sb) return;
  inp.value = "";
  AI.chat.push({ me: true, t: q });
  AI.busy = true;
  aiDraw();
  let text = "";
  try {
    const { data, error } = await store.sb.functions.invoke("ai-polecaj", { body: { ...(await aiContext()), chat: AI.chat.slice(-8) } });
    text = error ? "Nie udało się połączyć z funkcją ai-polecaj (czy jest wdrożona?)." : data.text || data.error;
  } catch (e) {
    text = "Błąd połączenia.";
  }
  AI.chat.push({ me: false, t: text });
  AI.busy = false;
  aiDraw();
}
