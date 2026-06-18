let modoRegisto = false;

function qs(sel) {
  return document.querySelector(sel);
}

function setMsg(text, kind = "") {
  const el = qs("#authMsg");
  if (!el) return;
  el.textContent = text || "";
  el.className = "auth-msg" + (kind ? " " + kind : "");
}

async function fetchJson(url, opts = {}) {
  const res = await fetch(url, {
    credentials: "same-origin",
    headers: {
      Accept: "application/json",
      "Content-Type": "application/json",
      ...(opts.headers || {}),
    },
    ...opts,
  });
  const data = await res.json().catch(() => null);
  if (!res.ok) {
    throw new Error(data && data.erro ? data.erro : `HTTP ${res.status}`);
  }
  return data;
}

// Redirect if already logged in
async function checkLoginState() {
  try {
    const me = await fetchJson("api/utilizadores.php?action=me");
    if (me && me.autenticado) {
      if (me.utilizador.e_admin) {
        window.location.href = "admin.html";
      } else {
        window.location.href = "perfil.html";
      }
    }
  } catch {
    // Keep form visible
  }
}

// Toggle Mode: Login vs Register
function setMode(registo) {
  modoRegisto = registo;
  qs("#tabLogin").classList.toggle("active", !registo);
  qs("#tabRegisto").classList.toggle("active", registo);
  
  // Set tab accessibility state
  qs("#tabLogin").setAttribute("aria-selected", !registo);
  qs("#tabRegisto").setAttribute("aria-selected", registo);

  qs("#nomeGroup").hidden = !registo;
  qs("#nome").required = registo;
  qs("#password").autocomplete = registo ? "new-password" : "current-password";
  
  qs("#formSubtitle").textContent = registo
    ? window.t("register_subtitle")
    : window.t("login_subtitle");
  qs("#btnSubmitAuth").textContent = registo ? window.t("btn_submit_register") : window.t("btn_submit_login");
  setMsg("");
}

// Handle Form Submission
async function submitAuth(event) {
  event.preventDefault();
  setMsg("");

  const nome = qs("#nome").value.trim();
  const email = qs("#email").value.trim();
  const senha = qs("#password").value;

  if (modoRegisto && nome === "") {
    setMsg(window.t("err_nome_completo"), "err");
    return;
  }

  if (modoRegisto && senha.length < 6) {
    setMsg(window.t("err_senha_curta"), "err");
    return;
  }

  const action = modoRegisto ? "registar" : "login";
  const body = modoRegisto ? { nome, email, senha } : { email, senha };

  try {
    const data = await fetchJson(`api/utilizadores.php?action=${action}`, {
      method: "POST",
      body: JSON.stringify(body),
    });
    
    setMsg(data.mensagem || "Sucesso!", "ok");
    
    // Redirect logic
    setTimeout(() => {
      if (data.is_admin) {
        window.location.href = "admin.html";
      } else {
        window.location.href = "index.html";
      }
    }, 800);
  } catch (err) {
    setMsg(err.message, "err");
  }
}

// Boot up
document.addEventListener("DOMContentLoaded", () => {
  checkLoginState();

  qs("#tabLogin").addEventListener("click", () => setMode(false));
  qs("#tabRegisto").addEventListener("click", () => setMode(true));
  qs("#authForm").addEventListener("submit", submitAuth);
  
  qs("#btnGuest").addEventListener("click", async () => {
    try {
      // Clear session just in case
      await fetchJson("api/utilizadores.php?action=logout", { method: "POST" });
    } catch {}
    window.location.href = "index.html";
  });

  window.addEventListener('languageChanged', () => {
    setMode(modoRegisto);
  });
});
