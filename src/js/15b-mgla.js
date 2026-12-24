/* === brak internetu: mgła na mapie. „Pokaż mapę” chowa ją do następnej utraty zasięgu, powrót sieci zdejmuje ją sam === */
let mgOff = false; // schowana przez użytkownika
function mglaDraw() {
  const w = $("mapwrap"),
    old = $("mgla"),
    on = !navigator.onLine && !mgOff;
  if (!on || !w) return old && old.remove();
  if (old && old.dataset.m === MODE) return;
  if (old) old.remove();
  const d = document.createElement("div");
  d.id = "mgla";
  d.dataset.m = MODE;
  d.innerHTML = `<svg viewBox="0 0 390 240" preserveAspectRatio="none" aria-hidden="true"><path d="M0 240V150L56 98L98 126L168 52L206 92L262 40L318 108L390 70V240z"/><path class="b" d="M0 240V196L80 158L150 190L230 142L300 184L390 150V240z"/></svg><div class="mgb"><h2>${tr("Brak zasięgu")}</h2>${store.authed && dirty ? `<p>${tr("Zmiany zapiszą się na koncie, gdy wróci")}</p>` : ""}<div><button type="button" class="btn pri" data-m="r">${tr("Spróbuj ponownie")}</button><button type="button" class="btn" data-m="h">${tr("Pokaż mapę")}</button></div></div>`;
  d.onclick = e => {
    const b = e.target.closest("button");
    if (!b) return;
    if (b.dataset.m === "h") {
      mgOff = true;
      return mglaDraw();
    }
    b.disabled = true;
    fetch("manifest.webmanifest?t=" + Date.now(), { method: "HEAD", cache: "no-store" })
      .then(() => location.reload())
      .catch(() => {
        b.disabled = false;
        toast(tr("Nadal brak zasięgu"));
      });
  };
  w.append(d);
}
let mgT = 0;
addEventListener("offline", () => {
  mgOff = false;
  clearTimeout(mgT);
  mgT = setTimeout(mglaDraw, 3000); // krótkie zaniki (tunel, winda) nie zasłaniają mapy
});
addEventListener("online", () => {
  clearTimeout(mgT);
  mglaDraw();
});
setTimeout(mglaDraw, 3000);
