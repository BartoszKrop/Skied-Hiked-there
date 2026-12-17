/* === skan paragonu w „Dodaj wydatek” (na razie tylko admin; funkcja supabase/functions/paragon) === */
const rcptOn = () => !!(store.sb && store.admin);

// zdjęcie pomniejszone do 1600 px (JPEG), żeby wysyłka była mała
async function rcptImage(file) {
  const url = URL.createObjectURL(file);
  try {
    const im = new Image();
    im.src = url;
    await im.decode();
    const k = Math.min(1, 1600 / Math.max(im.width, im.height)),
      cv = document.createElement("canvas");
    cv.width = Math.round(im.width * k);
    cv.height = Math.round(im.height * k);
    cv.getContext("2d").drawImage(im, 0, 0, cv.width, cv.height);
    return cv.toDataURL("image/jpeg", 0.82).split(",")[1];
  } finally {
    URL.revokeObjectURL(url);
  }
}

// kwoty osób z pozycji; różnica do sumy (rabat, napiwek) rozkłada się proporcjonalnie
function rcptShares(items, total) {
  const sh = {};
  let sum = 0;
  items.forEach(it => {
    if (!it.who.length) return;
    sum += it.a;
    it.who.forEach(p => (sh[p] = (sh[p] || 0) + it.a / it.who.length));
  });
  const ks = Object.keys(sh);
  if (!ks.length || !sum || !(total > 0)) return {};
  let left = Math.round(total * 100);
  ks.forEach((p, i) => {
    const c = i === ks.length - 1 ? left : Math.round((sh[p] / sum) * total * 100);
    left -= c;
    sh[p] = c / 100;
  });
  return sh;
}

// podpina przycisk i listę pozycji; ppl = [] dla wyjazdu bez współdzielenia
function rcptWire(root, ppl) {
  const btn = root.querySelector("#rcbtn");
  if (!btn) return;
  const inp = root.querySelector("#rcfile"),
    list = root.querySelector("#rclist"),
    total = () => parseFloat(String($("qca").value).replace(",", "."));
  let items = [],
    read = [];
  // suma pozycji inna niż kwota: rabat, napiwek albo błąd odczytu – zawsze to pokazujemy
  const check = () => {
    const el = list.querySelector(".rcwarn");
    if (!el) return;
    const sm = read.reduce((q, it) => q + it.a, 0),
      off = Math.abs(sm - total()) > 0.01;
    el.hidden = !off;
    el.textContent = off ? tr("Pozycje nie zgadzają się z kwotą, sprawdź z paragonem. Suma pozycji:") + " " + sm.toFixed(2).replace(".", ",") : "";
  };
  const apply = () => {
    const blk = root.querySelector('.spblk[data-k="qc"]');
    if (!blk) return;
    items.forEach((it, n) => {
      it.who = [...list.querySelectorAll('input[data-n="' + n + '"]:checked')].map(x => x.value);
    });
    const all = items.every(it => it.who.length === ppl.length),
      sh = all ? {} : rcptShares(items, total());
    blk.querySelector('.spm button[data-m="' + (all ? "eq" : "am") + '"]').click();
    blk.querySelectorAll(".spa").forEach(i => {
      i.value = sh[i.dataset.p] > 0 ? sh[i.dataset.p].toFixed(2).replace(".", ",") : "";
      i.dataset.auto = "";
    });
    blk._sum();
  };
  btn.onclick = () => inp.click();
  $("qca").addEventListener("input", check);
  $("qca").addEventListener("change", () => {
    if (items.length) apply();
  });
  inp.onchange = async () => {
    const file = inp.files[0];
    if (!file) return;
    inp.value = "";
    btn.disabled = true;
    btn.textContent = "Czytam paragon…";
    let d = null;
    try {
      const { data, error } = await store.sb.functions.invoke("paragon", { body: { image: await rcptImage(file) } });
      d = error ? { error: "Nie udało się połączyć z funkcją paragon (czy jest wdrożona?)." } : data;
    } catch (e) {
      d = { error: "Nie udało się odczytać zdjęcia." };
    }
    if (!btn.isConnected) return;
    btn.disabled = false;
    btn.textContent = "📷 Skanuj paragon";
    if (!d || d.error) {
      alert((d && d.error) || "Nie udało się odczytać zdjęcia.");
      return;
    }
    $("qca").value = String(d.total).replace(".", ",");
    if (d.shop) $("qcw").value = d.shop;
    const sel = $("qccu"),
      cu = d.currency && cNorm(d.currency),
      opt = cu && [...sel.options].find(o => o.value === cu);
    if (opt) sel.value = cu;
    else if (cu) toast("Sprawdź walutę");
    $("qca").dispatchEvent(new Event("input", { bubbles: true }));
    sel.dispatchEvent(new Event("change"));
    read = d.items;
    items = ppl.length > 1 ? d.items.map(it => ({ n: it.n, a: it.a, who: ppl.slice() })) : [];
    list.innerHTML = `<div class="rcwarn" role="alert" hidden></div>`;
    list.innerHTML += items.length
      ? `<div class="tflab">Kto się dokłada do czego</div>` +
        items
          .map(
            (it, n) =>
              `<div class="rcit"><div class="rchd"><span>${esc(it.n)}</span><b>${it.a.toFixed(2).replace(".", ",")}</b></div><div class="tspl">${ppl.map(p => `<label style="--pc:${pc(p)}"><input type="checkbox" data-n="${n}" value="${esc(p)}" checked> ${pn(p)}</label>`).join("")}</div></div>`
          )
          .join("")
      : "";
    list.querySelectorAll("input").forEach(x => (x.onchange = apply));
    if (items.length) apply();
    check();
  };
}
