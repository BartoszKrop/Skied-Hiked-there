/* === testowy czatbot „Co polecasz?” (tylko admin; funkcja supabase/functions/ai-polecaj) === */
const AI = { chat: [], busy: false };
function aiContext() {
  const vis = [],
    plan = [];
  Object.entries(visits).forEach(([id, v]) => {
    const r = byId[id];
    if (!r || !v) return;
    if (v.s === "v") vis.push(r.n + (v.r ? ` (${v.r}/5)` : ""));
    else if (v.s === "p") plan.push(r.n);
  });
  return { mode: MODE, visited: vis.join("; "), planned: plan.join("; "), places: R.map(r => `${r.n}|${r.c}|${r.k || ""}`).join("\n") };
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
    const { data, error } = await store.sb.functions.invoke("ai-polecaj", { body: { ...aiContext(), chat: AI.chat.slice(-8) } });
    text = error ? "Nie udało się połączyć z funkcją ai-polecaj (czy jest wdrożona?)." : data.text || data.error;
  } catch (e) {
    text = "Błąd połączenia.";
  }
  AI.chat.push({ me: false, t: text });
  AI.busy = false;
  aiDraw();
}
