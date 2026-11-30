/* === oceny i opinie społeczności (RATE, RATEH, opinie, polubienia) === */
/* opinie społeczności (Supabase: get_place_opinions + opinion_likes) */
const OPN = {}, OPS = {sort: "likes"};
let RATE = {w: {}, s: {}}, RATEH = {}, rateT = 0;
const opKey = id => MODE + "|" + id;
const nRat = n => n + " " + (LANG === "en" ? (n === 1 ? "rating" : "ratings") : LANG === "de" ? (n === 1 ? "Bewertung" : "Bewertungen") : LANG === "it" ? (n === 1 ? "voto" : "voti") : plur(n, "ocena", "oceny", "ocen"));
const fmtAvg = a => (Math.round(a * 10) / 10).toFixed(1).replace(".", ",");
async function loadRatings(force){
  if (!(SBC && store && store.sb)) return; if (!force && Date.now() - rateT < 300000) return; rateT = Date.now();
  try { const out = {w: {}, s: {}};
    await Promise.all(["w", "s"].map(async md => { const r = await store.sb.rpc("get_place_ratings", {md}); if (r.error || !r.data) return; r.data.forEach(x => { out[md][x.place_id] = {a: +x.avg_rating, n: +x.n}; }); }));
    const rh = await store.sb.rpc("get_hike_ratings"); const oh = {}; if (!rh.error && rh.data) rh.data.forEach(x => { (oh[x.place_id] = oh[x.place_id] || {})[x.hike] = {a: +x.avg_rating, n: +x.n}; });
    RATE = out; RATEH = oh; renderList(); if (curId) renderSheet();
  } catch(e){}
}
const RKOPEN = {}; let COMP = null, compT = 0; let COM = {w: null, s: null}, comT = {w: 0, s: 0}, statScope = (() => { try { return localStorage.getItem("sht_rks") === "c" ? "c" : "m"; } catch (e) { return "m"; } })();
async function loadCommunity(force){
  const md = MODE; if (!(SBC && store && store.sb)) return; if (!force && COM[md] && Date.now() - comT[md] < 300000) return; comT[md] = Date.now();
  try { const r = await store.sb.rpc("get_community_stats", {md}); if (r.error) throw r.error; const o = {}; (r.data || []).forEach(x => { o[x.place_id] = {v: +x.visited, p: +x.planned}; }); COM[md] = o; }
  catch (e) { COM[md] = {err: 1}; }
  if (md === "s" && (force || !COMP || Date.now() - compT > 300000)) { compT = Date.now(); try { const r = await store.sb.rpc("get_community_pies"); if (r.error) throw r.error; COMP = (r.data || []).map(x => ({n: x.pie, pid: x.place_id, a: x.avg_rating == null ? null : +x.avg_rating, nr: +x.n_rated, ate: +x.n_ate})); } catch (e) { COMP = {err: 1}; } }
  if (statScope === "c" && $("v-statystyki").classList.contains("on") && MODE === md) renderStats();
}
const rateOf = id => (RATE[MODE] || {})[id];
function ratingLine(id){ const q = rateOf(id); return q && q.n ? `<span style="color:var(--warn)">★ ${fmtAvg(q.a)}</span> <span class="small">(${nRat(q.n)})</span>` : ""; }
function opinionsHtml(id){
  const o = OPN[opKey(id)]; if (!o) return "";
  const fr = (store.friends || []).map(x => String(x).toLowerCase());
  const base = o.list.filter(x => x.author !== store.uid && !fr.includes(String(x.username || "").toLowerCase()));
  const hasFr = !!friendsHtml(id), sel = base.length > 1 ? `<select id="opsort" style="font:inherit;font-size:12px;padding:2px 4px;border-radius:8px;background:var(--bg2);color:var(--text);border:1px solid rgba(255,255,255,.2)"><option value="likes"${OPS.sort === "likes" ? " selected" : ""}>Najpopularniejsze</option><option value="new"${OPS.sort === "new" ? " selected" : ""}>Najnowsze</option></select>` : "", head = `<div style="display:flex;justify-content:space-between;align-items:center;margin:10px 0 4px"><span class="small" style="font-weight:700">${hasFr ? "Pozostali" : "Wszyscy"}${base.length ? " (" + base.length + ")" : ""}</span>${sel}</div>`;
  if (!base.length) return `<div>${head}<div class="small">${rateOf(id) ? "Brak opinii z tekstem." : "Jeszcze nikt nie dodał opinii."} Po wizycie dodaj gwiazdki i notatkę, a pojawią się tutaj.</div></div>`;
  const L = base.slice().sort(OPS.sort === "new" ? (a, b) => String(b.last_visit || "").localeCompare(String(a.last_visit || "")) || b.likes - a.likes : (a, b) => b.likes - a.likes || String(b.last_visit || "").localeCompare(String(a.last_visit || "")));
  const n = o.shown || 3, V = L.slice(0, n);
  return `<div>${head}${V.map(x => { const lv = String(x.last_visit || ""), ym = /^(\d{4})-(\d{2})$/.exec(lv); return `<div class="frow" style="align-items:flex-start;gap:8px"><div style="min-width:0;flex:1">${x.username ? `<b class="nick" data-u="${esc(x.username)}">@${esc(x.username)}</b>` : `<b class="hopan">${tr("Anonim")}</b>`}${x.rating ? ` <span style="color:var(--warn)">${"★".repeat(x.rating)}</span>` : ""}${ym ? ` <span class="small">${esc(fmtYM(ym[1], ym[2] === "00" ? "" : ym[2]))}</span>` : (lv.length === 4 ? ` <span class="small">${esc(lv)}</span>` : "")}${x.note ? `<div class="small" style="white-space:pre-wrap;margin-top:2px">${esc(x.note)}</div>` : ""}</div><button class="btn sm opl ${x.liked ? "pri" : ""}" data-a="${esc(x.author)}">♥ ${x.likes}</button></div>`; }).join("")}${L.length > n ? `<button class="btn sm opmore" style="margin-top:6px">Pokaż kolejne (${L.length - n})</button>` : ""}</div>`;
}
function friendsHtml(id){
  const r = byId[id], W = MODE === "w", v = visits[id]; if (!r || RO) return "";
  const fa = friendsAt(id), fp = friendsPlan(id); if (!fa.length && !fp.length) return "";
  const meV = !!(v && v.s === "v"), meP = !!(v && v.s === "p"), n = new Set([...fa, ...fp].map(x => x.u)).size;
  const av = (u, c) => `<span class="av" style="--c:${c}">${esc(String(u).charAt(0).toUpperCase())}</span>`;
  const nk = x => `<b class="nick" data-u="${esc(x.u)}">@${esc(x.u)}</b>${x.e.pd ? ` <span class="small">${esc(fmtPd(x.e.pd))}</span>` : ""}`;
  const ban = fp.length ? `<div class="frban${meP ? "" : " plain"}"><span class="fi">${meP ? "🤝" : "🗓"}</span><div><b>${meP ? "Planujecie razem" : "Chcą tu pojechać"}</b><div class="small">${fp.map(nk).join(", ")}</div></div></div>` : "";
  const col = meV ? "#9aa6b2" : "#38e0a0";
  const rows = fa.map(x => { const lk = ((OPN[opKey(id)] || {}).list || []).find(z => String(z.username).toLowerCase() === String(x.u).toLowerCase()), ys = [...new Set((x.e.stays || []).map(k => k.y).filter(Boolean))].sort().join(", "), hd = x.e.done ? Object.keys(x.e.done).length : 0, nt = (x.e.n || "").trim();
    return `<div class="frp">${av(x.u, col)}<div class="frm"><div><b class="nick" data-u="${esc(x.u)}">@${esc(x.u)}</b> <span class="small">${esc(ys)}${!W && hd ? (ys ? " · " : "") + hd + " " + plur(hd, "szlak", "szlaki", "szlaków") : ""}</span>${x.e.r && (W || rateOn()) ? ` <span style="color:var(--warn)">${"★".repeat(x.e.r)}</span>` : ""}</div>${nt ? `<div class="small" data-nt style="white-space:pre-wrap;margin-top:2px">${IC.note} ${esc(nt.length > 160 ? nt.slice(0, 159) + "…" : nt)}</div>` : ""}${W ? "" : Object.keys(x.e.done || {}).map(i => { const h = r.hikes[i]; if (!h) return ""; const st = (x.e.hr && x.e.hr[i]) || 0, hn = ((x.e.hn && x.e.hn[i]) || "").trim(); return `<div class="small" style="margin-top:4px"><b>${esc(h.n)}</b> ${st ? `<span style="color:var(--warn)">${"★".repeat(st)}</span>` : ""}${hn ? `<div data-nt style="white-space:pre-wrap">${IC.note} ${esc(hn.length > 160 ? hn.slice(0, 159) + "…" : hn)}</div>` : ""}</div>`; }).join("")}</div>${lk ? `<button class="btn sm opl ${lk.liked ? "pri" : ""}" data-a="${esc(lk.author)}" style="flex:none">♥ ${lk.likes}</button>` : ""}</div>`; }).join("");
  const inner = ban + (rows ? (fp.length ? `<div class="small frh" style="margin:6px 0 2px">Byli</div>` : "") + rows : "");
  return meV ? `<details class="frdet"><summary>${IC.users} Znajomi w tym miejscu · ${n}</summary><div class="frcard">${inner}</div></details>` : `<div class="frcard"><div class="small frh">${IC.users} Znajomi</div>${inner}</div>`;
}
function bindOpinions(id){
  document.querySelectorAll("#opfr .opl, #opsec .opl").forEach(b => b.onclick = () => likeOpinion(id, b.dataset.a));
  const m = document.querySelector("#opsec .opmore"); if (m) m.onclick = () => { const o = OPN[opKey(id)]; o.shown = (o.shown || 3) + 5; paintOpinions(id); };
  const so = $("opsort"); if (so) so.onchange = () => { OPS.sort = so.value; const o = OPN[opKey(id)]; if (o) o.shown = 3; paintOpinions(id); };
}
function paintOpinions(id){ if (curId !== id) return; const b = $("opsec"); if (!b) return; const f = $("opfr"); if (f) f.innerHTML = friendsHtml(id); b.innerHTML = opinionsHtml(id); bindOpinions(id); }
async function loadOpinions(id){
  const k = opKey(id), o = OPN[k]; if (o && Date.now() - o.t < 60000) { bindOpinions(id); return; }
  try { const r = await store.sb.rpc("get_place_opinions", {pid: id, md: MODE}); if (r.error) throw r.error;
    OPN[k] = {t: Date.now(), list: (r.data || []).map(x => Object.assign({}, x, {likes: +x.likes || 0})), shown: o ? o.shown : 3};
  } catch(e){ return; }
  paintOpinions(id);
}
async function likeOpinion(id, author){
  if (!store.authed) { openAccount(); return; }
  if (author === store.uid) return;
  const o = OPN[opKey(id)], x = o && o.list.find(y => y.author === author); if (!x) return;
  const was = x.liked; x.liked = !was; x.likes += x.liked ? 1 : -1; paintOpinions(id);
  try { const r = x.liked ? await store.sb.from("opinion_likes").insert({author, place_id: id, mode: MODE, liker: store.uid}) : await store.sb.from("opinion_likes").delete().eq("author", author).eq("place_id", id).eq("mode", MODE).eq("liker", store.uid);
    if (r && r.error) throw r.error; }
  catch(e){ x.liked = was; x.likes += was ? 1 : -1; paintOpinions(id); }
}
function hideNickPop(){ const p = $("nickpop"); if (p) p.style.display = "none"; }
function showNickPop(el, u){
  let p = $("nickpop"); if (!p) { p = document.createElement("div"); p.id = "nickpop"; document.body.append(p); }
  const lu = String(u).toLowerCase(), isFr = (SOC.friends || []).map(x => String(x).toLowerCase()).includes(lu), pend = (SOC.outReq || []).some(r => String(r.to_name).toLowerCase() === lu), canF = lu !== String((store.prof && store.prof.username) || "").toLowerCase();
  p.innerHTML = `<div class="nh">@${esc(u)}</div><button data-a="p">${IC.user} Profil</button>${canF ? `<button data-a="f">${isFr ? "✕ Przestań obserwować" : pend ? "✕ Anuluj prośbę" : `${IC.users} Obserwuj (dodaj do znajomych)`}</button>` : ""}`;
  p.style.display = "flex";
  const r = el.getBoundingClientRect(), w = p.offsetWidth, h = p.offsetHeight;
  p.style.left = Math.max(8, Math.min(window.innerWidth - w - 8, r.left)) + "px";
  p.style.top = (r.bottom + 6 + h > window.innerHeight ? Math.max(8, r.top - h - 6) : r.bottom + 6) + "px";
  p.onclick = async e => { const b = e.target.closest("button"); if (!b) return; hideNickPop();
    if (b.dataset.a === "p") openProfile(u);
    else { if (!(store.authed && store.sb)) { openAccount(); return; } if (isFr || pend) await socAct("remove_friend", {uname: lu}); else await sendFriendReq(lu); await socLoad(); try { await loadFriendsData(); } catch(e){} if (curId) renderSheet(); renderList(); } };
}
document.addEventListener("click", e => { const n = e.target.closest && e.target.closest(".nick"); if (n) { e.stopPropagation(); showNickPop(n, n.dataset.u); return; } if (!e.target.closest || !e.target.closest("#nickpop")) hideNickPop(); }, true);
