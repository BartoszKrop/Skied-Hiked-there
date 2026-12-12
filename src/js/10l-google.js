/* === logowanie Google i Discord oraz podpinanie ich do istniejącego konta ===
   Przyciski pojawiają się dopiero, gdy provider jest włączony w Supabase. */
const OAUTH = { google: "Google", discord: "Discord" };
let oaP = null;
const oauthOn = () =>
  (oaP =
    oaP ||
    fetch(SBC.url + "/auth/v1/settings", { headers: { apikey: SBC.key } })
      .then(r => r.json())
      .then(j => Object.keys(OAUTH).filter(k => j.external && j.external[k]))
      .catch(() => {
        oaP = null;
        return [];
      }));
const oaArgs = provider => ({ provider, options: { redirectTo: location.origin + location.pathname } });
async function oauthUI() {
  if (!(SBC && store.sb)) return;
  const on = await oauthOn();
  if (!on.length || document.querySelector(".oabtn,#oalink")) return;
  const lin = $("lin");
  if (lin) {
    lin.parentNode.insertAdjacentHTML(
      "afterend",
      on.map(k => `<button class="btn lbtn oabtn" type="button" data-p="${k}" style="width:100%;margin-top:8px">Kontynuuj z ${OAUTH[k]}</button>`).join("") +
        `<div class="small" style="margin-top:4px;text-align:center">Kontynuując, akceptujesz <a href="prawne/#regulamin" target="_blank" rel="noopener">Regulamin</a> i <a href="prawne/#prywatnosc" target="_blank" rel="noopener">Politykę prywatności</a>.</div>`
    );
    document.querySelectorAll(".oabtn").forEach(
      b =>
        (b.onclick = async () => {
          noSplash();
          const r = await store.sb.auth.signInWithOAuth(oaArgs(b.dataset.p));
          if (r.error && $("lmsg")) $("lmsg").textContent = r.error.message;
        })
    );
    return;
  }
  const box = document.querySelector("#accbox .sbox");
  if (!box) return;
  const r = await store.sb.auth.getUserIdentities().catch(() => null);
  if (!r || r.error || $("oalink")) return;
  const has = k => r.data.identities.some(i => i.provider === k);
  box.insertAdjacentHTML(
    "beforeend",
    `<div class="fld" id="oalink">${on
      .map(k =>
        has(k)
          ? `<div class="small" style="margin-top:6px">Konto ${OAUTH[k]} połączone ✓</div>`
          : `<button class="btn" type="button" data-p="${k}" style="width:100%;margin-top:6px">Połącz z ${OAUTH[k]}</button>`
      )
      .join("")}<div class="small" id="oamsg"></div></div>`
  );
  box.querySelectorAll("#oalink button").forEach(
    b =>
      (b.onclick = async () => {
        noSplash();
        const x = await store.sb.auth.linkIdentity(oaArgs(b.dataset.p));
        if (x.error) $("oamsg").textContent = "Nie udało się połączyć: " + x.error.message;
      })
  );
}
// nowe konto z Google/Discorda nie ma nicku, a nick jest wymagany
function oauthNick(user) {
  const P = (user.app_metadata && user.app_metadata.providers) || [];
  if (RO || !P.some(p => OAUTH[p]) || !store.prof || store.prof.username) return;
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
