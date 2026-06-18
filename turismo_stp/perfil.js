let utilizadorAtual = null;

function qs(sel) {
  return document.querySelector(sel);
}

function escapeHtml(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

async function fetchJson(url, opts = {}) {
  const headers = { Accept: "application/json", ...(opts.headers || {}) };
  if (opts.body && !headers["Content-Type"]) {
    headers["Content-Type"] = "application/json";
  }

  const res = await fetch(url, {
    credentials: "same-origin",
    headers,
    ...opts,
  });
  const data = await res.json().catch(() => null);
  if (!res.ok) {
    throw new Error(data && data.erro ? data.erro : `HTTP ${res.status}`);
  }
  return data;
}

function starsHtml(nota) {
  const value = Math.max(1, Math.min(5, Number(nota) || 5));
  return "★".repeat(value) + "☆".repeat(5 - value);
}

// Render profile data
function renderUserProfile() {
  if (!utilizadorAtual) return;
  qs("#profileName").textContent = utilizadorAtual.nome;
  qs("#profileEmail").textContent = utilizadorAtual.email;
}

// Fetch user session
async function loadSession() {
  try {
    const me = await fetchJson("api/utilizadores.php?action=me");
    if (!me || !me.autenticado) {
      window.location.href = "login.html";
      return false;
    }
    utilizadorAtual = me.utilizador;
    renderUserProfile();
    return true;
  } catch {
    window.location.href = "login.html";
    return false;
  }
}

// Render Favorites list
function renderFavoritos(items) {
  const translatedItems = items.map(window.translateLocal);
  qs("#favoriteCount").textContent = String(translatedItems.length);
  const list = qs("#favoriteList");

  if (translatedItems.length === 0) {
    list.innerHTML = `<p class="profile-empty">${window.t("empty_favoritos")}</p>`;
    return;
  }

  list.innerHTML = translatedItems
    .map(
      (item) => `
        <article class="profile-item">
          <img src="${escapeHtml(item.imagem)}" alt="${escapeHtml(item.nome)}">
          <div>
            <h3>${escapeHtml(item.nome)}</h3>
            <p>${escapeHtml(item.subtitulo || (window.getLang() === 'en' ? "Favorite place" : "Ponto favorito"))}</p>
            <div class="profile-actions">
              <a href="detalhe.html?id=${Number(item.local_id)}" class="btn btn-primary btn-action" style="padding:6px 14px; font-size:0.8rem;">${window.t("btn_detalhe")}</a>
              <button class="btn btn-secondary btn-action danger" type="button" data-remove-fav="${Number(item.local_id)}">${window.t("btn_remover")}</button>
            </div>
          </div>
        </article>
      `
    )
    .join("");

  // Attach delete listeners
  list.querySelectorAll("[data-remove-fav]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const localId = Number(btn.dataset.removeFav);
      try {
        await fetchJson(`api/favoritos.php?local_id=${encodeURIComponent(localId)}`, { method: "DELETE" });
        await loadFavoritos();
      } catch (err) {
        alert(err.message);
      }
    });
  });
}

// Render reviews list
function renderAvaliacoes(items) {
  qs("#reviewCount").textContent = String(items.length);
  const list = qs("#reviewList");

  if (items.length === 0) {
    list.innerHTML = `<p class="profile-empty">${window.t("empty_avaliacoes")}</p>`;
    return;
  }

  list.innerHTML = items
    .map(
      (item) => `
        <article class="profile-item">
          <img src="${escapeHtml(item.imagem)}" alt="${escapeHtml(item.local_nome)}">
          <div style="flex-grow: 1; justify-content: flex-start; gap: 4px;">
            <h3 style="margin-bottom: 2px;">${escapeHtml(item.local_nome)}</h3>
            <span class="stars" style="font-size:0.95rem;">${starsHtml(item.nota)}</span>
            <p style="margin-top: 6px; font-size:0.9rem; color:var(--text-dark); font-style:italic;">"${escapeHtml(item.comentario || (window.getLang() === 'en' ? "No written review." : "Sem comentário escrito."))}"</p>
          </div>
        </article>
      `
    )
    .join("");
}

async function loadFavoritos() {
  try {
    const data = await fetchJson("api/favoritos.php");
    renderFavoritos(Array.isArray(data) ? data : []);
  } catch {
    renderFavoritos([]);
  }
}

async function loadAvaliacoes() {
  try {
    const data = await fetchJson("api/avaliacoes.php?minhas=1");
    renderAvaliacoes(Array.isArray(data) ? data : []);
  } catch {
    renderAvaliacoes([]);
  }
}

// Setup page
async function init() {
  const ok = await loadSession();
  if (!ok) return;

  await Promise.all([loadFavoritos(), loadAvaliacoes()]);

  // Setup logout listener
  qs("#btnProfileLogout").addEventListener("click", async () => {
    try {
      await fetchJson("api/utilizadores.php?action=logout", { method: "POST" });
    } finally {
      window.location.href = "login.html";
    }
  });

  // Listen to language changes
  window.addEventListener('languageChanged', async () => {
    await Promise.all([loadFavoritos(), loadAvaliacoes()]);
  });
}

window.addEventListener("DOMContentLoaded", init);
