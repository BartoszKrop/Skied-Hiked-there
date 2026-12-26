/* === oceny i opinie społeczności (RATE, RATEH, opinie, polubienia) === */
/* opinie społeczności (Supabase: get_place_opinions + opinion_likes) */
const OPN = {},
  OPS = { sort: "likes" };
let RATE = { w: {}, s: {} },
  RATEH = {},
  COMN = {},
  rateT = 0;
const opKey = id => MODE + "|" + id;
const nRat = n =>
  n +
  " " +
  (LANG === "en"
    ? n === 1
      ? "rating"
      : "ratings"
    : LANG === "de"
      ? n === 1
        ? "Bewertung"
        : "Bewertungen"
      : LANG === "it"
        ? n === 1
          ? "voto"
          : "voti"
        : plur(n, "ocena", "oceny", "ocen"));
const fmtAvg = a => (Math.round(a * 10) / 10).toFixed(1).replace(".", ",");
async function loadRatings(force) {
  if (!(SBC && store && store.sb)) return;
  if (!force && Date.now() - rateT < 300000) return;
  rateT = Date.now();
  try {
    const out = { w: {}, s: {} };
    await Promise.all(
      ["w", "s"].map(async md => {
        const r = await store.sb.rpc("get_place_ratings", { md });
        if (r.error || !r.data) return;
        r.data.forEach(x => {
          out[md][x.place_id] = { a: +x.avg_rating, n: +x.n };
        });
      })
    );
    const rh = await store.sb.rpc("get_hike_ratings");
    const oh = {};
    if (!rh.error && rh.data)
      rh.data.forEach(x => {
        (oh[x.place_id] = oh[x.place_id] || {})[x.hike] = { a: +x.avg_rating, n: +x.n };
      });
    /* liczba komentarzy na miejsce (social20.sql); bez niej sortowanie liczy oceny */
    await Promise.all(
      ["w", "s"].map(async md => {
        const r = await store.sb.rpc("get_place_comment_counts", { md });
        if (!r.error && r.data) COMN[md] = Object.fromEntries(r.data.map(x => [x.place_id, +x.n]));
      })
    );
    RATE = out;
    RATEH = oh;
    renderRank();
    renderList();
    if (curId) sheetRatings();
  } catch (e) {}
}
const RKOPEN = {};
let COMP = null,
  COMH = null,
  compT = 0;
let COM = { w: null, s: null },
  comT = { w: 0, s: 0 };
let COMK = null;
async function loadCommunity(force) {
  const md = MODE;
  if (!(SBC && store && store.sb)) return;
  if (!force && Date.now() - comT[md] < 300000) return;
  comT[md] = Date.now();
  try {
    const r = await store.sb.rpc("get_community_stats", { md });
    if (r.error) throw r.error;
    const o = {};
    (r.data || []).forEach(x => {
      o[x.place_id] = { v: +x.visited, p: +x.planned };
    });
    COM[md] = o;
  } catch (e) {
    COM[md] = { err: 1 };
  }
  if (md === "s" && (force || !COMP || Date.now() - compT > 300000)) {
    compT = Date.now();
    try {
      const r = await store.sb.rpc("get_community_pies");
      if (r.error) throw r.error;
      COMP = (r.data || []).map(x => ({ n: x.pie, pid: x.place_id, a: x.avg_rating == null ? null : +x.avg_rating, nr: +x.n_rated, ate: +x.n_ate }));
    } catch (e) {
      COMP = { err: 1 };
    }
    try {
      const r = await store.sb.rpc("get_hike_stats");
      if (r.error) throw r.error;
      const o = {};
      (r.data || []).forEach(x => {
        (o[x.place_id] = o[x.place_id] || {})[x.hike] = { v: +x.visited, p: +x.planned };
      });
      COMH = o;
    } catch (e) {
      COMH = { err: 1 };
    }
  }
  if (md === "w") {
    try {
      const r = await store.sb.rpc("get_community_km");
      if (r.error) throw r.error;
      COMK = (r.data || []).map(x => ({ pid: x.place_id, km: +x.km, n: +x.n }));
    } catch (e) {
      COMK = { err: 1 };
    }
  }
  if (MODE === md) renderRank();
}
const rateOf = id => (RATE[MODE] || {})[id];
const comN = id => (COMN[MODE] ? COMN[MODE][id] || 0 : (rateOf(id) || {}).n || 0);
function ratingLine(id) {
  const q = rateOf(id);
  return q && q.n ? `<span style="color:var(--warn)">★ ${fmtAvg(q.a)}</span> <span class="small">(${nRat(q.n)})</span>` : "";
}
function opinionsHtml(id) {
  const o = OPN[opKey(id)];
  if (!o) return "";
  const fr = frLow();
  const base = o.list.filter(x => x.author !== store.uid && !fr.includes(String(x.username || "").toLowerCase()));
  const frs = friendRows(id),
    nAll = base.length + frs.length,
    sel =
      base.length > 1
        ? `<select id="opsort" class="sel"><option value="likes"${OPS.sort === "likes" ? " selected" : ""}>Najpopularniejsze</option><option value="new"${OPS.sort === "new" ? " selected" : ""}>Najnowsze</option></select>`
        : "",
    head = `<div style="display:flex;justify-content:space-between;align-items:center;margin:10px 0 4px"><span class="small" style="font-weight:700">Wszyscy${nAll ? " (" + nAll + ")" : ""}</span>${sel}</div>`;
  if (!nAll) return `<div>${head}<div class="small">${rateOf(id) ? "Brak opinii z tekstem." : "Jeszcze nikt nie dodał opinii."}</div></div>`;
  const L = base
    .slice()
    .sort(
      OPS.sort === "new"
        ? (a, b) => String(b.last_visit || "").localeCompare(String(a.last_visit || "")) || b.likes - a.likes
        : (a, b) => opOrd(b) - opOrd(a) || String(b.last_visit || "").localeCompare(String(a.last_visit || ""))
    );
  const n = o.shown || 3,
    V = L.slice(0, n);
  const rows = V.map(x => {
    const lv = String(x.last_visit || ""),
      ym = /^(\d{4})-(\d{2})$/.exec(lv);
    return `<div class="frow" style="align-items:flex-start;gap:8px"><div style="min-width:0;flex:1">${x.username ? `<b class="nick" data-u="${esc(x.username)}">@${esc(x.username)}</b>` : `<b class="hopan">${tr("Anonim")}</b>`}${x.rating ? ` <span style="color:var(--warn)">${"★".repeat(x.rating)}</span>` : ""}${ym ? ` <span class="small">${esc(fmtYM(ym[1], ym[2] === "00" ? "" : ym[2]))}</span>` : lv.length === 4 ? ` <span class="small">${esc(lv)}</span>` : ""}${x.note ? `<div class="small" style="white-space:pre-wrap;margin-top:2px">${esc(x.note)}${tlBtn(x.note)}</div>` : ""}</div><button class="btn sm opl ${x.liked ? "pri" : ""}" data-a="${esc(x.author)}">${IC.heart} ${x.likes}</button></div>`;
  });
  /* „Najpopularniejsze”: znajomi i reszta razem, najbardziej polubiona pierwsza (remis: znajomy) */
  const mix = [...frs, ...rows.map((h, i) => ({ l: opOrd(V[i]), h }))];
  if (OPS.sort !== "new") mix.sort((a, b) => b.l - a.l);
  return `<div>${head}${mix.map(x => x.h).join("")}${L.length > n ? `<button class="btn sm opmore" style="margin-top:6px">Pokaż kolejne (${L.length - n})</button>` : ""}</div>`;
}
/* do dwóch ulubionych tras znajomego w tym ośrodku; klucz to „ośrodek|nazwa lub numer|kolor”, trasy bez nazwy pomijamy */
function frFav(r, u) {
  const pre = r.id.slice(0, 8) + "|";
  const names = Object.keys((FRD[u] || {}).favr || {})
    .filter(k => k.startsWith(pre) && k.split("|").length === 3)
    .map(k => k.split("|")[1])
    .filter(Boolean)
    .sort((a, b) => psIsNum(a) - psIsNum(b))
    .slice(0, 2)
    .map(n => (psIsNum(n) ? tr("trasę {n}").replace("{n}", n) : n));
  return names.length ? tr("lubi") + " " + names.join(", ") : "";
}
function frWho(r, e, u) {
  /* kto tu był: zimą ile razy, latem w ilu punktach i co ocenia najwyżej; bez danych = nic */
  const n = (e.stays || []).length;
  if (MODE === "w") return [n ? n + " " + tr(n === 1 ? "raz" : "razy") : "", frFav(r, u)].filter(Boolean).join(", ");
  const ids = doneIx(r, e);
  if (!ids.length) return "";
  const st = i => (e.hr && +e.hr[i]) || 0,
    max = Math.max(...ids.map(st)),
    top = ids
      .filter(i => max && st(i) === max)
      .slice(0, 2)
      .map(i => r.hikes[i].n);
  return (
    tr(ids.length === 1 ? "w {n} miejscu" : "w {n} miejscach").replace("{n}", ids.length) +
    (top.length ? ", " + tr("najwyżej ocenia") + " " + top.join(", ") : "")
  );
}
const opOrd = x => (x ? (x.ord ?? (+x.likes || 0)) : 0); /* kolejność z chwili pobrania: polubienie nie przestawia listy */
/* znajomi w zwykłej liście opinii: te same wiersze, { l: polubienia, h } */
function friendRows(id) {
  const r = byId[id],
    W = MODE === "w";
  if (!r || RO) return [];
  const list = (OPN[opKey(id)] || {}).list || [];
  const note = t =>
    `<div class="small" data-nt style="white-space:pre-wrap;margin-top:2px">${esc(t.length > 160 ? t.slice(0, 159) + "…" : t)}${tlBtn(t)}</div>`;
  const stars = n => `<span style="color:var(--warn)">${"★".repeat(n)}</span>`;
  return friendsAt(id).map(x => {
    const lk = list.find(z => String(z.username).toLowerCase() === String(x.u).toLowerCase()),
      ys = [...new Set((x.e.stays || []).map(k => k.y).filter(Boolean))].sort().join(", "),
      nt = (x.e.n || "").trim(),
      trails = W
        ? ""
        : Object.keys(x.e.done || {})
            .map(i => {
              const h = r.hikes[i];
              if (!h) return "";
              const st = (x.e.hr && x.e.hr[i]) || 0,
                hn = ((x.e.hn && x.e.hn[i]) || "").trim();
              return `<div class="small" style="margin-top:4px"><b>${esc(h.n)}</b> ${st ? stars(st) : ""}${hn ? note(hn) : ""}</div>`;
            })
            .join("");
    const who = [frWho(r, x.e, x.u), ys].filter(Boolean).join(" · ");
    const h = `<div class="frow" style="align-items:flex-start;gap:8px"><div style="min-width:0;flex:1"><b class="nick" data-u="${esc(x.u)}">@${esc(x.u)}</b>${x.e.r && (W || rateOn()) ? " " + stars(x.e.r) : ""}${who ? ` <span class="small">${esc(who)}</span>` : ""}${nt ? note(nt) : ""}${trails}</div>${lk ? `<button class="btn sm opl ${lk.liked ? "pri" : ""}" data-a="${esc(lk.author)}">${IC.heart} ${lk.likes}</button>` : ""}</div>`;
    return { l: opOrd(lk), h };
  });
}
function friendsHtml(id) {
  const r = byId[id],
    W = MODE === "w",
    v = visits[id];
  if (!r || RO) return "";
  const fa = friendsAt(id);
  if (!fa.length) return "";
  const meV = !!(v && v.s === "v"),
    n = fa.length;
  const lkOf = u => ((OPN[opKey(id)] || {}).list || []).find(z => String(z.username).toLowerCase() === String(u).toLowerCase());
  /* osoba: nagłówek (nick, ile i kiedy), pod nim ocenione lub opisane cele, reszta jedną szarą linijką */
  const clip = t => esc(t.length > 160 ? t.slice(0, 159) + "…" : t) + tlBtn(t),
    note = t => `<div class="kbt" data-nt>${clip(t)}</div>`,
    stars = k => (k ? `<span class="kbs">${"★".repeat(k)}</span>` : ""),
    short = h => esc(h.n.replace(/\s*\([^)]*\)/g, ""));
  const rows = fa
    .slice()
    .sort((a, b) => opOrd(lkOf(b.u)) - opOrd(lkOf(a.u)))
    .map(x => {
      const lk = lkOf(x.u),
        ys = [...new Set((x.e.stays || []).map(k => k.y).filter(Boolean))].sort().join(", "),
        nt = (x.e.n || "").trim(),
        done = W
          ? []
          : Object.keys(x.e.done || {})
              .filter(i => r.hikes[i])
              .map(i => ({ h: r.hikes[i], st: (x.e.hr && +x.e.hr[i]) || 0, hn: ((x.e.hn && x.e.hn[i]) || "").trim() })),
        top = done.filter(d => d.st || d.hn).sort((a, b) => b.st - a.st),
        rest = done.filter(d => !d.st && !d.hn),
        count = W ? frWho(r, x.e, x.u) : done.length ? done.length + " " + plur(done.length, "cel", "cele", "celów") : "",
        who = [count, ys].filter(Boolean).join(" · ");
      return `<div class="kbp"><div class="kbh"><b class="nick" data-u="${esc(x.u)}">@${esc(x.u)}</b>${x.e.r && (W || rateOn()) ? stars(x.e.r) : ""}<span class="kbw">${esc(who)}</span>${lk ? `<button class="btn sm opl ${lk.liked ? "pri" : ""}" data-a="${esc(lk.author)}">${IC.heart} ${lk.likes}</button>` : ""}</div>${nt ? note(nt) : ""}${top
        .map(d => `<div class="kbg"><span>${short(d.h)}</span>${stars(d.st)}</div>${d.hn ? note(d.hn) : ""}`)
        .join("")}${rest.length ? `<div class="kbr">${rest.map(d => short(d.h)).join(" · ")}</div>` : ""}</div>`;
    })
    .join("");
  const inner = rows;
  return meV
    ? `<details class="frdet"${W ? " open" : ""}><summary><b>${tr("Kto był")}</b> ${n}</summary><div class="frcard">${inner}</div></details>`
    : `<details class="frdet"><summary><b>${tr("Kto był")}</b> ${n}</summary><div class="frcard">${inner}</div></details>`;
}
function bindOpinions(id) {
  document.querySelectorAll("#opfr .opl, #opsec .opl").forEach(b => (b.onclick = () => likeOpinion(id, b.dataset.a)));
  const m = document.querySelector("#opsec .opmore");
  if (m)
    m.onclick = () => {
      const o = OPN[opKey(id)];
      o.shown = (o.shown || 3) + 5;
      paintOpinions(id);
    };
  const so = $("opsort");
  if (so)
    so.onchange = () => {
      OPS.sort = so.value;
      const o = OPN[opKey(id)];
      if (o) o.shown = 3;
      paintOpinions(id);
    };
}
function paintOpinions(id) {
  if (curId !== id) return;
  const b = $("opsec");
  if (!b) return;
  const f = $("opfr");
  if (f) f.innerHTML = friendsHtml(id);
  b.innerHTML = opinionsHtml(id);
  phLeadFill(byId[id]);
  bindOpinions(id);
}
async function loadOpinions(id) {
  const k = opKey(id),
    o = OPN[k];
  if (o && Date.now() - o.t < 60000) {
    bindOpinions(id);
    return;
  }
  try {
    const r = await store.sb.rpc("get_place_opinions", { pid: id, md: MODE });
    if (r.error) throw r.error;
    OPN[k] = { t: Date.now(), list: (r.data || []).map(x => Object.assign({}, x, { likes: +x.likes || 0, ord: +x.likes || 0 })), shown: o ? o.shown : 3 };
  } catch (e) {
    return;
  }
  paintOpinions(id);
}
async function likeOpinion(id, author) {
  if (!store.authed) {
    openLogin();
    return;
  }
  if (author === store.uid) return;
  const o = OPN[opKey(id)],
    x = o && o.list.find(y => y.author === author);
  if (!x) return;
  const was = x.liked;
  x.liked = !was;
  x.likes += x.liked ? 1 : -1;
  paintOpinions(id);
  try {
    const r = x.liked
      ? await store.sb.from("opinion_likes").insert({ author, place_id: id, mode: MODE, liker: store.uid })
      : await store.sb.from("opinion_likes").delete().eq("author", author).eq("place_id", id).eq("mode", MODE).eq("liker", store.uid);
    if (r && r.error) throw r.error;
  } catch (e) {
    x.liked = was;
    x.likes += was ? 1 : -1;
    paintOpinions(id);
  }
}
function hideNickPop() {
  const p = $("nickpop");
  if (p && p.style.display !== "none") p.style.display = "none";
}
/* menu ⋮ wisi nad ekranem: znika, gdy treść pod nim się przewija ; „wstecz” zamyka je w lwLayers (11f) */
document.addEventListener("scroll", hideNickPop, { capture: true, passive: true });
document.addEventListener(
  "click",
  e => {
    const n = e.target.closest && e.target.closest(".nick");
    if (n) {
      e.stopPropagation();
      openPerson(n.dataset.u);
      return;
    }
    if (!e.target.closest || !e.target.closest("#nickpop")) hideNickPop();
  },
  true
);

/* tłumaczenie opinii na żądanie (MyMemory): przycisk tylko, gdy tekst wygląda na inny język niż ustawiony; wysyłany jest sam tekst opinii i dopiero po kliknięciu */
const TLW = {
  pl: "jest nie się bardzo trasy polecam ale oraz dla fajne dużo na po przy tylko widoki warto był była",
  en: "the and is are very great with was were but not you it good nice slopes this of for",
  de: "der die das und ist sehr nicht mit auch aber ein eine war schön gut pisten wir für",
  it: "il la le che non molto sono della delle piste una per con bella bello anche ma di"
};
const TLC = new Map();
function tlLang(t) {
  const w =
      String(t)
        .toLowerCase()
        .match(/\p{L}+/gu) || [],
    sc = { pl: 0, en: 0, de: 0, it: 0 };
  w.forEach(x => {
    for (const l in TLW) if ((" " + TLW[l] + " ").includes(" " + x + " ")) sc[l]++;
  });
  const s = String(t).toLowerCase();
  sc.pl += 2 * (s.match(/[ąęłśżźćń]/g) || []).length;
  sc.de += 2 * (s.match(/[ß]/g) || []).length + (s.match(/[äöü]/g) || []).length;
  sc.it += (s.match(/[àèìò]/g) || []).length;
  const L = Object.keys(sc).sort((a, b) => sc[b] - sc[a]);
  return sc[L[0]] > 0 && sc[L[0]] > sc[L[1]] ? L[0] : null;
}
function tlBtn(text) {
  const t = String(text || "").trim(),
    l = t && tlLang(t);
  return l && l !== LANG ? `<button type="button" class="tlbtn" data-from="${l}" data-tx="${encodeURIComponent(t)}">${tr("Przetłumacz")}</button>` : "";
}
async function tlFetch(text, from, to) {
  const key = from + to + text;
  if (TLC.has(key)) return TLC.get(key);
  const parts = [];
  let cur = "";
  for (const s of text.match(/[^.!?\n]+[.!?\n]*\s*/g) || [text])
    for (const p of s.match(/[\s\S]{1,400}/g)) {
      if ((cur + p).length > 400 && cur) {
        parts.push(cur);
        cur = "";
      }
      cur += p;
    }
  if (cur) parts.push(cur);
  const out = [];
  for (const p of parts) {
    const r = await fetch("https://api.mymemory.translated.net/get?langpair=" + from + "|" + to + "&q=" + encodeURIComponent(p.trim())),
      j = await r.json();
    if (!r.ok || +j.responseStatus !== 200 || !j.responseData) throw new Error("tl");
    out.push(hiUnent(j.responseData.translatedText));
  }
  const res = out.join(" ");
  TLC.set(key, res);
  return res;
}
document.addEventListener(
  "click",
  async e => {
    const b = e.target.closest && e.target.closest(".tlbtn");
    if (!b) return;
    e.preventDefault();
    e.stopPropagation();
    const nx = b.nextElementSibling;
    if (nx && nx.classList.contains("tlout")) {
      nx.remove();
      b.textContent = tr("Przetłumacz");
      return;
    }
    if (b.disabled) return;
    b.disabled = true;
    b.textContent = tr("Tłumaczę…");
    try {
      const res = await tlFetch(decodeURIComponent(b.dataset.tx), b.dataset.from, LANG),
        d = document.createElement("div"),
        i = document.createElement("i");
      d.className = "tlout";
      d.textContent = res;
      i.textContent = tr("Tłumaczenie automatyczne");
      d.append(i);
      b.after(d);
      b.textContent = tr("Ukryj tłumaczenie");
    } catch (err) {
      b.textContent = tr("Nie udało się, spróbuj ponownie");
    }
    b.disabled = false;
  },
  true
);
