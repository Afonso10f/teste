let categorias = [];
let locais = [];
let conteudos = [];

function escapeHtml(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function qs(sel) {
  return document.querySelector(sel);
}

function setMsg(el, text, kind = "") {
  if (!el) return;
  el.textContent = text || "";
  el.className = "auth-msg" + (kind ? " " + kind : "");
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

// Convert files to base64 DataURL
function getBase64(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = () => resolve(reader.result);
    reader.onerror = (error) => reject(error);
  });
}

// Tab switcher
function setupTabs() {
  document.querySelectorAll(".tab-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll(".tab-btn").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      
      const tab = btn.dataset.tab;
      document.querySelectorAll(".admin-content-pane").forEach((pane) => {
        pane.classList.toggle("active", pane.id === `pane-${tab}`);
      });
    });
  });
}

// Load categories list
async function loadCategorias() {
  try {
    categorias = await fetchJson("api/categorias.php");
    if (!Array.isArray(categorias)) categorias = [];

    // Populate local form dropdown
    const select = qs("#localCategoria");
    if (select) {
      select.innerHTML = categorias
        .map((c) => `<option value="${c.id}">${escapeHtml(window.translateCategory(c.nome))}</option>`)
        .join("");
    }

    // Render list
    const tbody = qs("#categoriasTbody");
    if (tbody) {
      tbody.innerHTML = categorias.length
        ? categorias
            .map(
              (c) => `
              <tr>
                <td>${c.id}</td>
                <td><strong>${escapeHtml(window.translateCategory(c.nome))}</strong></td>
                <td>
                  <button class="btn btn-secondary" style="padding:6px 12px; font-size:0.8rem;" onclick="editCategory(${c.id}, '${escapeHtml(c.nome)}')">${window.t("btn_editar")}</button>
                  <button class="btn btn-secondary danger" style="padding:6px 12px; font-size:0.8rem;" onclick="deleteCategory(${c.id})">${window.t("btn_apagar")}</button>
                </td>
              </tr>
            `
            )
            .join("")
        : `<tr><td colspan="3" style="text-align:center;">${window.t("txt_nenhuma_cat")}</td></tr>`;
    }
  } catch (err) {
    console.error("Erro ao carregar categorias:", err);
  }
}

// Load places list
async function loadLocais() {
  try {
    locais = await fetchJson("api/locais.php");
    if (!Array.isArray(locais)) locais = [];

    const tbody = qs("#locaisTbody");
    if (tbody) {
      tbody.innerHTML = locais.length
        ? locais
            .map(
              (l) => `
              <tr>
                <td>${l.id}</td>
                <td><strong>${escapeHtml(l.nome)}</strong></td>
                <td>${escapeHtml(window.translateCategory(l.categoria_nome || window.t("txt_sem_categoria")))}</td>
                <td>${escapeHtml(l.distrito || "-")}</td>
                <td>${Number(l.mostrar_slider) === 1 ? window.t("txt_sim") : window.t("txt_nao")}</td>
                <td>
                  <button class="btn btn-secondary" style="padding:6px 12px; font-size:0.8rem;" onclick="editLocal(${l.id})">${window.t("btn_editar")}</button>
                  <button class="btn btn-secondary danger" style="padding:6px 12px; font-size:0.8rem;" onclick="deleteLocal(${l.id})">${window.t("btn_apagar")}</button>
                </td>
              </tr>
            `
            )
            .join("")
        : `<tr><td colspan="6" style="text-align:center;">${window.t("txt_nenhum_local")}</td></tr>`;
    }
  } catch (err) {
    console.error("Erro ao carregar locais:", err);
  }
}

// Load site static contents
async function loadConteudo() {
  try {
    conteudos = await fetchJson("api/conteudo.php");
    if (!Array.isArray(conteudos)) conteudos = [];

    const tbody = qs("#conteudoTbody");
    if (tbody) {
      tbody.innerHTML = conteudos.length
        ? conteudos
            .map(
              (c) => `
              <tr>
                <td><code>${escapeHtml(c.chave)}</code></td>
                <td><span style="color:var(--text-muted); font-size:0.9rem;">${escapeHtml(c.valor.slice(0, 75))}${c.valor.length > 75 ? "..." : ""}</span></td>
                <td>
                  <button class="btn btn-secondary" style="padding:6px 12px; font-size:0.8rem;" onclick="editConteudo('${escapeHtml(c.chave)}')">${window.t("btn_editar")}</button>
                </td>
              </tr>
            `
            )
            .join("")
        : `<tr><td colspan="3" style="text-align:center;">${window.t("txt_nenhum_conteudo")}</td></tr>`;
    }
  } catch (err) {
    console.error("Erro ao carregar conteúdos:", err);
  }
}

// Category Actions
window.editCategory = function (id, nome) {
  qs("#categoriaId").value = id;
  qs("#categoriaNome").value = nome;
  qs("#catFormTitle").textContent = window.t("txt_admin_editar_cat_title");
  qs("#btnCancelCategory").style.display = "inline-block";
};

window.deleteCategory = async function (id) {
  if (!confirm(window.t("confirm_del_cat"))) return;
  try {
    await fetchJson(`api/categorias.php?id=${id}`, { method: "DELETE" });
    await loadCategorias();
    await loadLocais();
    resetCategoryForm();
  } catch (err) {
    alert(err.message);
  }
};

function resetCategoryForm() {
  qs("#categoriaId").value = "";
  qs("#categoriaNome").value = "";
  qs("#catFormTitle").textContent = window.t("admin_title_add_cat");
  qs("#btnCancelCategory").style.display = "none";
  setMsg(qs("#categoriaMsg"), "");
}

// Places Actions
window.editLocal = function (id) {
  const local = locais.find((l) => Number(l.id) === Number(id));
  if (!local) return;

  qs("#localId").value = local.id;
  qs("#localNome").value = local.nome;
  qs("#localSubtitulo").value = local.subtitulo || "";
  qs("#localDescricao").value = local.descricao || "";
  qs("#localDistrito").value = local.distrito || "";
  qs("#localCategoria").value = local.categoria_id;
  qs("#localPreco").value = local.preco || "";
  qs("#localImagemPath").value = local.imagem || "";
  
  // Format extras tags
  let extras = [];
  try {
    extras = JSON.parse(local.extras_json) || [];
  } catch {
    extras = [];
  }
  qs("#localExtras").value = extras.join(", ");
  qs("#localMostrarSlider").checked = Number(local.mostrar_slider) === 1;

  // Format gallery paths text
  let gallery = [];
  try {
    gallery = JSON.parse(local.imagens_json) || [];
  } catch {
    gallery = [];
  }
  qs("#localGalleryPaths").value = gallery.join("\n");

  qs("#localLatitude").value = local.latitude || "";
  qs("#localLongitude").value = local.longitude || "";

  qs("#localFormTitle").textContent = `${window.t("txt_admin_editar_local_title")} (ID: ${local.id})`;
  qs("#localFormBox").style.display = "block";
  qs("#localFormBox").scrollIntoView({ behavior: "smooth" });
};

window.deleteLocal = async function (id) {
  if (!confirm(window.t("confirm_del_local"))) return;
  try {
    await fetchJson(`api/locais.php?id=${id}`, { method: "DELETE" });
    await loadLocais();
    resetLocalForm();
  } catch (err) {
    alert(err.message);
  }
};

function resetLocalForm() {
  qs("#localForm").reset();
  qs("#localId").value = "";
  qs("#localImagemPath").value = "";
  qs("#localGalleryPaths").value = "";
  qs("#localFormTitle").textContent = window.t("admin_title_edit_local");
  qs("#localFormBox").style.display = "none";
  setMsg(qs("#localMsg"), "");
}

// Content Actions
window.editConteudo = function (chave) {
  const item = conteudos.find((c) => c.chave === chave);
  if (!item) return;

  qs("#conteudoChave").value = item.chave;
  qs("#conteudoValor").value = item.valor;
  qs("#conteudoFormBox").style.display = "block";
  qs("#conteudoFormBox").scrollIntoView({ behavior: "smooth" });
};

function resetConteudoForm() {
  qs("#conteudoForm").reset();
  qs("#conteudoFormBox").style.display = "none";
  setMsg(qs("#conteudoMsg"), "");
}

// Form Handlers
async function handleCategorySubmit(e) {
  e.preventDefault();
  setMsg(qs("#categoriaMsg"), "");

  const id = qs("#categoriaId").value;
  const nome = qs("#categoriaNome").value.trim();

  const method = id ? "PUT" : "POST";
  const body = id ? { id: Number(id), nome } : { nome };

  try {
    const res = await fetchJson("api/categorias.php", {
      method,
      body: JSON.stringify(body),
    });
    setMsg(qs("#categoriaMsg"), res.mensagem || "Sucesso!", "ok");
    setTimeout(() => {
      loadCategorias();
      resetCategoryForm();
    }, 800);
  } catch (err) {
    setMsg(qs("#categoriaMsg"), err.message, "err");
  }
}

async function handleLocalSubmit(e) {
  e.preventDefault();
  setMsg(qs("#localMsg"), "");

  const id = qs("#localId").value;
  const payload = {
    id: id ? Number(id) : undefined,
    nome: qs("#localNome").value.trim(),
    subtitulo: qs("#localSubtitulo").value.trim(),
    descricao: qs("#localDescricao").value.trim(),
    distrito: qs("#localDistrito").value.trim(),
    categoria_id: Number(qs("#localCategoria").value),
    preco: qs("#localPreco").value.trim(),
    imagem: qs("#localImagemPath").value,
    imagens_json: JSON.stringify(
      qs("#localGalleryPaths").value.split("\n").filter(Boolean)
    ),
    latitude: qs("#localLatitude").value ? Number(qs("#localLatitude").value) : null,
    longitude: qs("#localLongitude").value ? Number(qs("#localLongitude").value) : null,
    extras_json: JSON.stringify(
      qs("#localExtras").value.split(",").map((t) => t.trim()).filter(Boolean)
    ),
    mostrar_slider: qs("#localMostrarSlider").checked ? 1 : 0,
  };

  // Check if a new single file has been uploaded
  const imgFile = qs("#localImagemFile").files[0];
  if (imgFile) {
    try {
      payload.imagem_base64 = await getBase64(imgFile);
      payload.imagem_nome = imgFile.name;
    } catch {
      setMsg(qs("#localMsg"), "Erro ao ler ficheiro de imagem de capa.", "err");
      return;
    }
  }

  // Check if new gallery files have been uploaded
  const galleryFiles = Array.from(qs("#localGaleriaFiles").files);
  if (galleryFiles.length) {
    try {
      payload.galeria_base64 = await Promise.all(galleryFiles.map((f) => getBase64(f)));
      payload.galeria_nomes = galleryFiles.map((f) => f.name);
    } catch {
      setMsg(qs("#localMsg"), "Erro ao ler ficheiros da galeria.", "err");
      return;
    }
  }

  try {
    const res = await fetchJson("api/locais.php", {
      method: "POST",
      body: JSON.stringify(payload),
    });
    setMsg(qs("#localMsg"), res.mensagem || "Sucesso!", "ok");
    setTimeout(() => {
      loadLocais();
      resetLocalForm();
    }, 1000);
  } catch (err) {
    setMsg(qs("#localMsg"), err.message, "err");
  }
}

async function handleConteudoSubmit(e) {
  e.preventDefault();
  setMsg(qs("#conteudoMsg"), "");

  const chave = qs("#conteudoChave").value;
  const valor = qs("#conteudoValor").value;

  try {
    const res = await fetchJson("api/conteudo.php", {
      method: "PUT",
      body: JSON.stringify({ chave, valor }),
    });
    setMsg(qs("#conteudoMsg"), res.mensagem || "Sucesso!", "ok");
    setTimeout(() => {
      loadConteudo();
      resetConteudoForm();
    }, 800);
  } catch (err) {
    setMsg(qs("#conteudoMsg"), err.message, "err");
  }
}

// Verify admin session
async function verifyAdmin() {
  try {
    const me = await fetchJson("api/auth.php?action=me");
    if (!me || !me.is_admin) {
      window.location.href = "login.html";
    } else {
      // Admin is active, load contents
      setupTabs();
      loadCategorias();
      loadLocais();
      loadConteudo();
    }
  } catch {
    window.location.href = "login.html";
  }
}

document.addEventListener("DOMContentLoaded", () => {
  verifyAdmin();

  // Setup cancel buttons
  qs("#btnCancelCategory").addEventListener("click", resetCategoryForm);
  qs("#btnCancelLocal").addEventListener("click", resetLocalForm);
  qs("#btnCancelConteudo").addEventListener("click", resetConteudoForm);
  
  qs("#btnNewLocal").addEventListener("click", () => {
    resetLocalForm();
    qs("#localFormTitle").textContent = window.t("admin_title_edit_local");
    qs("#localFormBox").style.display = "block";
    qs("#localFormBox").scrollIntoView({ behavior: "smooth" });
  });

  // Setup form submits
  qs("#categoriaForm").addEventListener("submit", handleCategorySubmit);
  qs("#localForm").addEventListener("submit", handleLocalSubmit);
  qs("#conteudoForm").addEventListener("submit", handleConteudoSubmit);

  // Setup global logout trigger
  qs("#btnLogoutAdmin").addEventListener("click", async () => {
    try {
      await fetchJson("api/auth.php?action=logout", { method: "POST" });
    } finally {
      window.location.href = "login.html";
    }
  });

  // Listen to language changes
  window.addEventListener('languageChanged', () => {
    loadCategorias();
    loadLocais();
    loadConteudo();
    resetCategoryForm();
    resetLocalForm();
    resetConteudoForm();
  });
});
