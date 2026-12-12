/* === logowanie Google i podpinanie go do istniejącego konta ===
   Przyciski pojawiają się dopiero, gdy w Supabase włączony jest provider Google. */
let gOnP = null;
const googleOn = () =>
  (gOnP =
    gOnP ||
    fetch(SBC.url + "/auth/v1/settings", { headers: { apikey: SBC.key } })
      .then(r => r.json())
      .then(j => !!(j.external && j.external.google))
      .catch(() => {
        gOnP = null;
        return false;
      }));
const gRedirect = () => ({ provider: "google", options: { redirectTo: location.origin + location.pathname } });
async function googleUI() {
  if (!(SBC && store.sb) || !(await googleOn())) return;
  if ($("lgoogle") || $("glink")) return;
  const lin = $("lin");
  if (lin) {
    lin.parentNode.insertAdjacentHTML(
      "afterend",
      `<button class="btn lbtn" id="lgoogle" type="button" style="width:100%;margin-top:8px">Kontynuuj z Google</button><div class="small" style="margin-top:4px;text-align:center">Logując się przez Google akceptujesz <a href="prawne/#regulamin" target="_blank" rel="noopener">Regulamin</a> i <a href="prawne/#prywatnosc" target="_blank" rel="noopener">Politykę prywatności</a>.</div>`
    );
    $("lgoogle").onclick = async () => {
      noSplash();
      const r = await store.sb.auth.signInWithOAuth(gRedirect());
      if (r.error && $("lmsg")) $("lmsg").textContent = r.error.message;
    };
    return;
  }
  const box = document.querySelector("#accbox .sbox");
  if (!box) return;
  const r = await store.sb.auth.getUserIdentities().catch(() => null);
  if (!r || r.error || $("glink")) return;
  const linked = r.data.identities.some(i => i.provider === "google");
  box.insertAdjacentHTML(
    "beforeend",
    `<div class="fld" id="glink">${linked ? '<div class="small">Konto Google połączone ✓</div>' : '<button class="btn" type="button" id="glinkb" style="width:100%">Połącz z Google</button>'}<div class="small" id="gmsg"></div></div>`
  );
  const b = $("glinkb");
  if (b)
    b.onclick = async () => {
      noSplash();
      const x = await store.sb.auth.linkIdentity(gRedirect());
      if (x.error) $("gmsg").textContent = "Nie udało się połączyć: " + x.error.message;
    };
}
// nowe konto z Google nie ma nicku, a nick jest wymagany
function googleNick(user) {
  const P = (user.app_metadata && user.app_metadata.providers) || [];
  if (RO || !P.includes("google") || !store.prof || store.prof.username) return;
  ovBox().innerHTML = `<div class="card" style="width:min(400px,94vw)"><h3>Wybierz nick</h3><div class="sub" style="margin-bottom:10px">Po nicku inni Cię znajdą.</div>
    <input id="gnick" class="lin" autocapitalize="none" autocomplete="username" maxlength="20" placeholder="nick, np. bartek_ski">
    <div class="small" id="gnm" style="min-height:16px;margin-top:6px"></div><button class="btn pri" id="gns" style="width:100%">Zapisz</button></div>`;
  $("gns").onclick = async () => {
    const u = $("gnick").value.trim().toLowerCase().replace(/^@/, "");
    if (!/^[a-z0-9_-]{3,20}$/.test(u)) {
      $("gnm").textContent = "Nick: 3–20 znaków, małe litery, cyfry, _ lub -.";
      return;
    }
    const f = await store.sb.rpc("nick_free", { q: u }).catch(() => null);
    if (f && !f.error && f.data === false) {
      $("gnm").textContent = "Ten nick jest już zajęty.";
      return;
    }
    if (await saveProf({ username: u }, $("gnm"))) {
      closeAccount();
      updateAcct();
    }
  };
}
