let localAtualBruto = null;
let utilizadorAtual = null;
let favoritos = new Set();

const IMAGE_FALLBACK = "imagens/praia.jpg";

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

function setText(id, text) {
  const el = document.getElementById(id);
  if (el) el.textContent = text ?? "";
}

function setState(message, kind = "info") {
  const state = qs("#detailState");
  if (!state) return;
  state.hidden = false;
  state.textContent = message;
  state.className = `detail-state ${kind}`;
}

function setContentVisible(visible) {
  const content = qs("#detailContent");
  if (content) content.hidden = !visible;
  const state = qs("#detailState");
  if (state && visible) state.hidden = true;
}

// Translate Category name helper
function translateCategory(name) {
  if (window.getLang() !== 'en') return name;
  const catMap = {
    "Pontos Turísticos": "Tourist Places",
    "Hotéis": "Hotels",
    "Natureza": "Nature",
    "Cultura": "Culture"
  };
  return catMap[name] || name;
}

// Check session
async function loadSessao() {
  try {
    const me = await fetchJson("api/utilizadores.php?action=me");
    utilizadorAtual = me && me.autenticado ? me.utilizador : null;
  } catch {
    utilizadorAtual = null;
  }
  renderUserArea();
}

// Render dynamic user area in nav
function renderUserArea() {
  const area = qs("#detailUserArea");
  if (!area) return;

  if (!utilizadorAtual) {
    area.innerHTML = `<a href="login.html" class="user-login-btn">${window.t("entrar")}</a>`;
    return;
  }

  area.innerHTML = `
    <a href="perfil.html" class="user-profile-link">${window.getLang() === 'en' ? 'Hello' : 'Olá'}, ${escapeHtml(utilizadorAtual.nome.split(" ")[0])}</a>
    <button id="btnDetailLogout" class="user-logout user-login-btn" type="button">${window.t("btn_sair")}</button>
  `;

  qs("#btnDetailLogout").addEventListener("click", async () => {
    await fetchJson("api/utilizadores.php?action=logout", { method: "POST" });
    window.location.reload();
  });
}

// Fetch user favorites list
async function loadFavoritos() {
  favoritos = new Set();
  if (!utilizadorAtual) return;

  try {
    const lista = await fetchJson("api/favoritos.php");
    favoritos = new Set((Array.isArray(lista) ? lista : []).map((item) => Number(item.local_id)));
  } catch {
    favoritos = new Set();
  }
}

// Render Favorite and Login tools
function renderLocalTools(local) {
  const actions = qs("#detailActions");
  if (!actions) return;

  if (utilizadorAtual && utilizadorAtual.e_admin) {
    actions.innerHTML = `
      <span class="action-msg" style="color: var(--primary-glow); margin: 0;">${window.t("sessao_admin_ativa")}</span>
      <a href="admin.html" class="btn btn-primary">${window.t("ir_painel_admin")}</a>
    `;
    return;
  }

  const isFav = favoritos.has(Number(local.id));
  const loginAction = utilizadorAtual 
    ? "" 
    : `<a href="login.html" class="btn btn-secondary btn-action secondary">${window.t("iniciar_sessao_detalhe")}</a>`;

  actions.innerHTML = `
    <button class="btn favorite-btn ${isFav ? "active" : ""}" type="button" id="btnToggleFav">
      ${isFav ? window.t("remover_favoritos") : window.t("guardar_favoritos")}
    </button>
    ${loginAction}
    <span class="action-msg" id="actionMsg"></span>
  `;

  qs("#btnToggleFav").addEventListener("click", () => toggleFavorito(local));
}

// Toggle Favorite state
async function toggleFavorito(local) {
  const msg = qs("#actionMsg");
  if (!utilizadorAtual) {
    if (msg) msg.textContent = window.t("msg_iniciar_sessao_fav");
    return;
  }

  const localId = Number(local.id);
  const isFav = favoritos.has(localId);

  try {
    if (isFav) {
      await fetchJson(`api/favoritos.php?local_id=${encodeURIComponent(localId)}`, { method: "DELETE" });
      favoritos.delete(localId);
    } else {
      await fetchJson("api/favoritos.php", {
        method: "POST",
        body: JSON.stringify({ local_id: localId }),
      });
      favoritos.add(localId);
    }
    renderLocalTools(local);
  } catch (err) {
    if (msg) msg.textContent = err.message;
  }
}

// Render Review panel form
function renderReviewForm(local, minha) {
  if (utilizadorAtual && utilizadorAtual.e_admin) {
    return `
      <div class="review-login">
        <p>${window.t("txt_admin_nao_avalia")}</p>
      </div>`;
  }

  if (!utilizadorAtual) {
    return `
      <div class="review-login">
        <p>${window.t("txt_login_para_avaliar")}</p>
        <a href="login.html" class="btn btn-primary" style="padding:10px 24px;">${window.t("tab_entrar")} / ${window.t("tab_criar_conta")}</a>
      </div>`;
  }

  const nota = Number(minha && minha.nota ? minha.nota : 5);
  const comentario = escapeHtml(minha && minha.comentario ? minha.comentario : "");

  return `
    <form class="review-form" id="reviewForm">
      <label for="reviewNota">${window.t("titulo_classificacao")}</label>
      <select id="reviewNota" name="nota">
        <option value="5" ${nota === 5 ? "selected" : ""}>${window.t("opcao_excelente")}</option>
        <option value="4" ${nota === 4 ? "selected" : ""}>${window.t("opcao_muito_bom")}</option>
        <option value="3" ${nota === 3 ? "selected" : ""}>${window.t("opcao_satisfatorio")}</option>
        <option value="2" ${nota === 2 ? "selected" : ""}>${window.t("opcao_fraco")}</option>
        <option value="1" ${nota === 1 ? "selected" : ""}>${window.t("opcao_pessimo")}</option>
      </select>

      <label for="reviewComentario">${window.t("titulo_comentario")}</label>
      <textarea id="reviewComentario" name="comentario" rows="4" maxlength="500" placeholder="${window.t("placeholder_comentario")}" required>${comentario}</textarea>

      <button class="btn btn-primary" type="submit">${minha ? window.t("btn_atualizar_avaliacao") : window.t("btn_submeter_avaliacao")}</button>
      <span id="reviewMsg" class="action-msg" style="display:inline-block; margin-left:16px;"></span>
    </form>
  `;
}

// Submit review
async function submitReview(event, local) {
  event.preventDefault();
  const form = event.currentTarget;
  const msg = qs("#reviewMsg");
  const payload = {
    local_id: Number(local.id),
    nota: Number(form.elements.nota.value),
    comentario: form.elements.comentario.value.trim(),
  };

  try {
    const res = await fetchJson("api/avaliacoes.php", {
      method: "POST",
      body: JSON.stringify(payload),
    });
    if (msg) {
      msg.textContent = res.mensagem || "Avaliação guardada.";
      msg.style.color = "var(--primary-glow)";
    }
    setTimeout(() => loadAvaliacoes(local), 1000);
  } catch (err) {
    if (msg) {
      msg.textContent = err.message;
      msg.style.color = "var(--accent-coral)";
    }
  }
}

// Fetch and Render Reviews
async function loadAvaliacoes(local) {
  const panel = qs("#detailReviewsPanel");
  if (!panel) return;

  panel.innerHTML = `<p class="reviews-loading">${window.t("txt_carregando_avaliacoes")}</p>`;

  try {
    const data = await fetchJson(`api/avaliacoes.php?local_id=${encodeURIComponent(local.id)}`);
    const lista = Array.isArray(data.avaliacoes) ? data.avaliacoes : [];
    
    const commentsHtml = lista.length
      ? lista
          .map(
            (a) => `
              <article class="review-item">
                <div class="review-head">
                  <strong>${escapeHtml(a.utilizador_nome || "Utilizador")}</strong>
                  <span class="stars">${starsHtml(a.nota)}</span>
                </div>
                <p>${escapeHtml(a.comentario || (window.getLang() === 'en' ? "No review content." : "Sem comentário escrito."))}</p>
              </article>
            `
          )
          .join("")
      : `<p class="profile-empty">${window.t("txt_sem_avaliacoes")}</p>`;

    panel.innerHTML = `
      <div class="detail-reviews-head">
        <div>
          <span class="section-kicker">${window.t("txt_opinioes")}</span>
          <h2>${window.t("txt_avaliacoes_visitantes")}</h2>
        </div>
        <div class="reviews-summary">
          <strong>${Number(data.media || 0).toFixed(1)}</strong>
          <span class="stars">${starsHtml(data.media)}</span>
          <span style="font-size:0.9rem; color:var(--text-muted); font-weight:500;">(${Number(data.total || 0)} ${window.t("txt_total_avaliacoes")})</span>
        </div>
      </div>
      
      ${renderReviewForm(local, data.minha_avaliacao)}

      <div class="review-list">
        ${commentsHtml}
      </div>
    `;

    const form = qs("#reviewForm");
    if (form) {
      form.addEventListener("submit", (e) => submitReview(e, local));
    }
  } catch (err) {
    panel.innerHTML = `<p class="profile-empty">${escapeHtml(err.message)}</p>`;
  }
}

// Render Gallery grid
function renderGallery(local) {
  const gallery = qs("#detailGallery");
  if (!gallery) return;

  let extraImgs = [];
  try {
    extraImgs = JSON.parse(local.imagens_json) || [];
  } catch {
    extraImgs = [];
  }

  // Combine cover image and additional images
  const allImages = [local.imagem, ...extraImgs].filter(Boolean);

  if (allImages.length === 0) {
    gallery.innerHTML = `<p class="profile-empty" style="grid-column: 1/-1;">${window.t("txt_sem_fotos_galeria")}</p>`;
    return;
  }

  gallery.innerHTML = allImages
    .map(
      (src, index) => `
        <figure class="detail-gallery-item ${index === 0 ? "featured" : ""}">
          <img src="${escapeHtml(src)}" alt="${escapeHtml(local.nome)}">
        </figure>
      `
    )
    .join("");

  // Attach cover error fallback triggers
  gallery.querySelectorAll("img").forEach((img) => {
    img.addEventListener("error", () => {
      img.src = IMAGE_FALLBACK;
    });
  });
}

// Render Detail values
function renderDetail(local) {
  const isHotel = Number(local.categoria_id) === 2;
  
  // Apply translation mapping
  const localTrans = window.translateLocal(local);
  const title = localTrans.nome || "Detalhe";
  document.title = `${title} | STP Guide`;

  const kickerText = isHotel ? window.t("txt_alojamento_recomendado") : translateCategory(localTrans.categoria_nome) || window.t("txt_destino_turistico");
  setText("detailKicker", kickerText);
  setText("detailTitle", title);

  const defaultSub = isHotel ? window.t("txt_estadia_premium") : window.t("txt_ponto_imperdivel");
  setText("detailSubtitle", localTrans.subtitulo || defaultSub);
  
  const heroImg = qs("#detailHeroImage");
  if (heroImg) {
    heroImg.src = localTrans.imagem || IMAGE_FALLBACK;
    heroImg.alt = title;
    heroImg.addEventListener("error", () => {
      heroImg.src = IMAGE_FALLBACK;
    });
  }

  // Set District/Category tags
  const meta = qs("#detailMeta");
  if (meta) {
    const distText = window.getLang() === 'en' ? "District of" : "Distrito de";
    const unspecified = window.getLang() === 'en' ? "Unspecified" : "Não especificado";
    meta.innerHTML = `
      <span>📍 ${distText} ${escapeHtml(localTrans.distrito || unspecified)}</span>
      <span>🏷️ ${escapeHtml(translateCategory(localTrans.categoria_nome) || (window.getLang() === 'en' ? "Uncategorized" : "Sem Categoria"))}</span>
    `;
  }

  // Set Description
  const desc = qs("#detailDescription");
  if (desc) {
    const paras = String(localTrans.descricao || (window.getLang() === 'en' ? "No description available." : "Sem descrição disponível."))
      .split(/\n{2,}/)
      .map((p) => p.trim())
      .filter(Boolean);
    desc.innerHTML = paras.map((p) => `<p>${escapeHtml(p)}</p>`).join("");
  }

  // Set Highlight tags
  let tags = [];
  try {
    tags = JSON.parse(localTrans.extras_json) || [];
  } catch {
    tags = [];
  }
  const tagsEl = qs("#detailTags");
  if (tagsEl) {
    tagsEl.innerHTML = tags.length
      ? tags.map((t) => `<span class="service-tag">${escapeHtml(t)}</span>`).join("")
      : `<p class="profile-empty" style="padding:10px 0;">${window.t("txt_sem_destaque_registado")}</p>`;
  }

  // Set Price/Category right column
  const priceEl = qs("#detailPrice");
  if (priceEl) {
    priceEl.innerHTML = localTrans.preco
      ? `<span>${window.t("txt_preco_estimado")}</span><strong>${escapeHtml(localTrans.preco)}</strong>`
      : `<span>${window.getLang() === 'en' ? "Access" : "Acesso"}</span><strong>${window.t("txt_acesso_gratis")}</strong>`;
  }

  renderLocalTools(localTrans);
  renderGallery(localTrans);
}

// Boot up
async function init() {
  const params = new URLSearchParams(window.location.search);
  const id = Number(params.get("id"));

  if (!id) {
    setState("Ponto de interesse ou alojamento inválido.", "error");
    return;
  }

  await loadSessao();
  await loadFavoritos();

  try {
    const local = await fetchJson(`api/locais.php?id=${encodeURIComponent(id)}`);
    if (!local) {
      throw new Error("Local não encontrado.");
    }
    localAtualBruto = local;
    renderDetail(local);
    setContentVisible(true);
    await loadAvaliacoes(local);
  } catch (err) {
    setContentVisible(false);
    setState(err.message || "Erro ao carregar detalhes.", "error");
  }

  // Listen to language changes
  window.addEventListener('languageChanged', () => {
    if (localAtualBruto) {
      renderDetail(localAtualBruto);
      loadAvaliacoes(localAtualBruto);
    }
    renderUserArea();
  });
}

window.addEventListener("DOMContentLoaded", init);
