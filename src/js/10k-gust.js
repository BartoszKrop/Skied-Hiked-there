/* === co czat AI wie o moich ocenach: każdy cel i ośrodek z oceną, tierem, datą i notatką, plany oraz policzony z tego gust === */
const AI_CT = { g: "szczyt lub szlak", j: "jezioro", w: "wodospad", k: "kanion" };
/* ocena 1–5: tier, potem gwiazdki; 0 = bez oceny (to nie znaczy, że się nie podobało) */
const aiScore = (t, r) => ({ S: 5, A: 4.5, B: 4, C: 3, D: 2 })[t] || +r || 0;
/* „trudne 4,6 (5 ocen, byłem 8)”: średnia i liczba w każdej grupie, od najlepszej */
function aiGroups(title, L, key) {
  const G = {};
  L.forEach(x => {
    const k = key(x);
    if (!k) return;
    const g = (G[k] = G[k] || { n: 0, s: 0, c: 0 });
    g.c++;
    if (x.q) (g.n++, (g.s += x.q));
  });
  const a = Object.entries(G).sort((p, q) => q[1].s / (q[1].n || 1) - p[1].s / (p[1].n || 1) || q[1].c - p[1].c);
  return a.length
    ? `${title}: ` + a.map(([k, g]) => `${k} ${g.n ? (g.s / g.n).toFixed(1) + ` (ocen ${g.n}, byłem ${g.c})` : `bez ocen (byłem ${g.c})`}`).join("; ")
    : "";
}
/* notatki idą tylko wtedy, gdy i tak są publiczne (Konto i prywatność) */
function aiTaste() {
  const pub = !store.prof || store.prof.show_notes !== false,
    note = t => (pub && String(t || "").trim() ? ` „${String(t).replace(/\s+/g, " ").trim().slice(0, 140)}”` : ""),
    mark = (t, r) => (t ? ` tier ${t}` : "") + (+r ? ` ★${+r}` : "") + (t || +r ? "" : " bez oceny"),
    H = [],
    O = [],
    plans = [];
  Object.entries(sVisits).forEach(([id, v]) => {
    const r = byIdS[id];
    if (!r || !v) return;
    (r.hikes || []).forEach((h, i) => {
      if (h.del) return;
      if (v.hp && v.hp[i] && !(v.done && v.done[i])) plans.push(`${h.n} (${r.n})`);
      if (!v.done || !v.done[i]) return;
      const t = v.ht && v.ht[i],
        st = v.hr && v.hr[i],
        hg = hikeNameHgt(h);
      H.push({
        r,
        h,
        q: aiScore(t, st),
        hrs: hkHours(h.t),
        d: String((v.hd && v.hd[i]) || "")
          .split(",")
          .pop(),
        s: `${h.n}${hg && !h.n.includes(hg) ? ` ${hg} m` : ""}, ${[h.d, h.t, AI_CT[h.ct || "g"]].filter(Boolean).join(", ")}:${mark(t, st)}${v.hd && v.hd[i] ? " " + String(v.hd[i]).split(",").join(", ") : ""}${note(v.hn && v.hn[i])}`
      });
    });
  });
  Object.entries(wVisits).forEach(([id, v]) => {
    const r = byIdW[id];
    if (!r || !v || v.s !== "v") return;
    const T = Array.isArray(r.d) ? r.d.reduce((a, b) => a + b, 0) : 0,
      pc = i => Math.round((r.d[i] / T) * 100);
    O.push({
      r,
      T,
      q: aiScore(v.t, v.r),
      s: `${r.n} (${[r.k && Math.round(r.k) + " km", r.e && "do " + r.e + " m", T && `zielone ${pc(0)}%, niebieskie ${pc(1)}%, czerwone ${pc(2)}%, czarne ${pc(3)}%`].filter(Boolean).join(", ")}):${mark(v.t, v.r)}${note(v.n)}`
    });
  });
  const by = L => L.sort((a, b) => b.q - a.q || String(b.d || "").localeCompare(String(a.d || ""))),
    hubs = new Map(),
    avg = L => {
      const q = L.filter(x => x.q);
      return q.length ? `średnia moich ocen ${(q.reduce((a, x) => a + x.q, 0) / q.length).toFixed(1)} z ${q.length}` : "jeszcze nic nie oceniłem";
    },
    cty = x => cname(x.r.c.split(",")[0]);
  by(H).forEach(x => hubs.set(x.r, (hubs.get(x.r) || []).concat(x.s)));
  const out = [];
  if (H.length)
    out.push(
      `SZLAKI, GUST (${avg(H)}):`,
      aiGroups("trudność", H, x => x.h.d),
      aiGroups("czas", H, x => (!x.hrs ? "" : x.hrs <= 3 ? "do 3 h" : x.hrs <= 6 ? "3–6 h" : "ponad 6 h")),
      aiGroups("rodzaj", H, x => AI_CT[x.h.ct || "g"]),
      aiGroups("kraj", H, cty),
      "SZLAKI, GDZIE BYŁEM (od najlepszych): " +
        [...hubs].map(([r, L]) => `[${r.n}${sVisits[r.id].r ? " ★" + sVisits[r.id].r : ""}${note(sVisits[r.id].n)}] ${L.join("; ")}`).join(" | ")
    );
  if (plans.length) out.push("SZLAKI, PLANUJĘ: " + plans.slice(0, 60).join("; "));
  if (O.length)
    out.push(
      `NARTY, GUST (${avg(O)}):`,
      aiGroups("wielkość", O, x => (!x.r.k ? "" : x.r.k < 50 ? "do 50 km" : x.r.k < 150 ? "50–150 km" : "ponad 150 km")),
      aiGroups("najwyższy punkt", O, x => (!x.r.e ? "" : x.r.e < 2000 ? "do 2000 m" : x.r.e < 2800 ? "2000–2800 m" : "ponad 2800 m")),
      aiGroups("czarne trasy", O, x => (!x.T ? "" : x.r.d[3] / x.T >= 0.15 ? "dużo czarnych" : "mało czarnych")),
      aiGroups("kraj", O, cty),
      "NARTY, GDZIE BYŁEM (od najlepszych): " +
        by(O)
          .map(x => x.s)
          .join("; ")
    );
  const fav = {};
  Object.keys(FAVR).forEach(k => {
    const r = byIdW[k.split("|")[0]];
    if (r) fav[r.n] = (fav[r.n] || 0) + 1;
  });
  if (Object.keys(fav).length)
    out.push(
      "ULUBIONE TRASY NARCIARSKIE (ile w ośrodku): " +
        Object.entries(fav)
          .map(([n, c]) => n + " " + c)
          .join("; ")
    );
  return out.filter(Boolean).join("\n");
}
/* przy nazwie celu w bazie: trudność, czas i rodzaj w klamrach; aiBare zdejmuje je, gdy model przepisze je razem z nazwą */
const aiTag = h => {
  const t = [h.d && h.d[0], String(h.t || "").replace(/\s/g, ""), h.ct && h.ct !== "g" ? AI_CT[h.ct] : ""].filter(Boolean).join(",");
  return t ? ` {${t}}` : "";
};
const aiBare = n =>
  String(n || "")
    .replace(/\s*\{[^}]*\}/g, "")
    .trim();
