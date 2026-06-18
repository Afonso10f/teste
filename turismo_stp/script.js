let indice = 0;
let slides = [];
let indicadores = [];
let intervalo;
let pontos = [];
let hoteis = [];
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

// Navbar scroll handler
window.addEventListener("scroll", () => {
  const nav = qs("#navbar");
  if (window.scrollY > 50) {
    nav.classList.add("scrolled");
  } else {
    nav.classList.remove("scrolled");
  }
});

// Scroll to top handler
const voltarTopoBtn = qs("#voltarTopo");
if (voltarTopoBtn) {
  window.addEventListener("scroll", () => {
    if (window.scrollY > 300) {
      voltarTopoBtn.classList.add("show");
    } else {
      voltarTopoBtn.classList.remove("show");
    }
  });

  voltarTopoBtn.addEventListener("click", () => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  });
}

// Render dynamic user area in nav
function renderUserArea() {
  const area = qs("#userArea");
  if (!area) return;

  if (!utilizadorAtual) {
    area.innerHTML = `<a href="login.html" class="user-login-btn">${window.t("tab_entrar")}</a>`;
    return;
  }

  const isEn = window.getLang() === 'en';
  const adminText = isEn ? 'Admin Dashboard' : 'Painel de Gestão';
  const helloText = isEn ? 'Hello' : 'Olá';

  if (utilizadorAtual.e_admin) {
    area.innerHTML = `
      <a href="admin.html" class="user-profile-link" style="color:var(--accent-gold); font-weight:700;">${adminText}</a>
      <a href="perfil.html" class="user-profile-link">${helloText}, ${escapeHtml(utilizadorAtual.nome.split(" ")[0])}</a>
    `;
  } else {
    area.innerHTML = `
      <a href="perfil.html" class="user-profile-link">${helloText}, ${escapeHtml(utilizadorAtual.nome.split(" ")[0])}</a>
    `;
  }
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

// Carousel slider logic
function mostrarSlide() {
  slides.forEach((slide, i) => {
    slide.classList.remove("ativo");
    if (indicadores[i]) indicadores[i].classList.remove("ativo");
  });

  if (slides[indice]) {
    slides[indice].classList.add("ativo");
    if (indicadores[indice]) indicadores[indice].classList.add("ativo");
  }
}

function mudarSlide(direcao) {
  if (!slides.length) return;
  indice += direcao;
  if (indice >= slides.length) indice = 0;
  if (indice < 0) indice = slides.length - 1;
  mostrarSlide();
  reiniciarAutoPlay();
}

function irParaSlide(n) {
  if (!slides.length) return;
  indice = n;
  mostrarSlide();
  reiniciarAutoPlay();
}

function proximoSlide() {
  if (!slides.length) return;
  indice++;
  if (indice >= slides.length) indice = 0;
  mostrarSlide();
}

function iniciarCarrossel() {
  intervalo = setInterval(proximoSlide, 6000);
}

function reiniciarAutoPlay() {
  clearInterval(intervalo);
  iniciarCarrossel();
}

// Render places slider
function renderPontosCarousel(items) {
  pontos = items.filter((item) => Number(item.mostrar_slider) === 1);
  const carrossel = qs("#pontosCarousel");
  const indicadoresEl = qs("#pontosIndicadores");
  if (!carrossel || !indicadoresEl) return;

  carrossel.innerHTML = "";
  indicadoresEl.innerHTML = "";

  if (pontos.length === 0) {
    const exploreText = window.getLang() === 'en' ? "Explore São Tomé and Príncipe" : "Explora São Tomé e Príncipe";
    carrossel.innerHTML = `
      <div class="slide ativo">
        <img src="imagens/praia.jpg" alt="Sem destaques">
        <div class="slide-overlay">
          <p class="slide-title">${exploreText}</p>
        </div>
      </div>`;
    return;
  }

  pontos.forEach((local, i) => {
    const localTrans = window.translateLocal(local);
    const slide = document.createElement("div");
    slide.className = "slide" + (i === 0 ? " ativo" : "");
    slide.innerHTML = `
      <img src="${escapeHtml(localTrans.imagem)}" alt="${escapeHtml(localTrans.nome)}">
      <div class="slide-overlay">
        <p class="slide-title">${escapeHtml(localTrans.nome)}</p>
        <p class="slide-subtitle">${escapeHtml(localTrans.subtitulo || (window.getLang() === 'en' ? "Point of Interest" : "Ponto de Interesse"))}</p>
      </div>
    `;
    slide.addEventListener("click", () => {
      window.location.href = `detalhe.html?id=${localTrans.id}`;
    });
    carrossel.appendChild(slide);

    const ind = document.createElement("span");
    ind.className = "indicador" + (i === 0 ? " ativo" : "");
    ind.addEventListener("click", () => irParaSlide(i));
    indicadoresEl.appendChild(ind);
  });

  slides = Array.from(document.querySelectorAll(".slide"));
  indicadores = Array.from(document.querySelectorAll(".indicador"));
  indice = 0;
  reiniciarAutoPlay();
}

// Render hotel grid
function renderHoteis(items) {
  hoteis = items.filter((item) => Number(item.categoria_id) === 2);
  const grid = qs("#hoteisGrid");
  if (!grid) return;

  grid.innerHTML = "";

  if (hoteis.length === 0) {
    const noHotels = window.getLang() === 'en' ? "No hotels available at this moment." : "Nenhum hotel disponível neste momento.";
    grid.innerHTML = `<p class="profile-empty" style="grid-column: 1/-1;">${noHotels}</p>`;
    return;
  }

  hoteis.forEach((local) => {
    const localTrans = window.translateLocal(local);
    let tags = [];
    try {
      tags = JSON.parse(localTrans.extras_json) || [];
    } catch {
      tags = [];
    }
    const tagsHtml = tags
      .slice(0, 4)
      .map((t) => `<span class="service-tag">${escapeHtml(t)}</span>`)
      .join("");

    const distText = window.getLang() === 'en' ? "District of" : "Distrito de";
    const unspecified = window.getLang() === 'en' ? "Unspecified" : "Não especificado";
    const priceLabel = window.getLang() === 'en' ? "Average Price" : "Preço Médio";
    const priceValue = localTrans.preco || (window.getLang() === 'en' ? "Inquire" : "Consultar");
    const btnText = window.getLang() === 'en' ? "View Details" : "Ver Detalhes";

    const card = document.createElement("div");
    card.className = "hotel-card";
    card.innerHTML = `
      <div class="hotel-image">
        <img src="${escapeHtml(localTrans.imagem)}" alt="${escapeHtml(localTrans.nome)}">
        <div class="hotel-badge">${escapeHtml(localTrans.subtitulo || (window.getLang() === 'en' ? "Accommodation" : "Alojamento"))}</div>
      </div>
      <div class="hotel-content">
        <h3>${escapeHtml(localTrans.nome)}</h3>
        <p class="hotel-location">📍 ${distText} ${escapeHtml(localTrans.distrito || unspecified)}</p>
        <div class="hotel-services">${tagsHtml}</div>
        <div class="hotel-price">
          <span class="price-label">${priceLabel}</span>
          <span class="price-value">${escapeHtml(priceValue)}</span>
        </div>
        <button class="btn-hotel" type="button">${btnText}</button>
      </div>
    `;

    card.querySelector(".btn-hotel").addEventListener("click", () => {
      window.location.href = `detalhe.html?id=${localTrans.id}`;
    });
    grid.appendChild(card);
  });
}

// Set dynamic page content from db
function loadConteudoToPage(itens) {
  const lang = window.getLang();
  const map = {};
  itens.forEach((i) => (map[i.chave] = i.valor));

  function getVal(key) {
    if (lang === 'en' && map[key + '_en'] !== undefined) {
      return map[key + '_en'];
    }
    return map[key];
  }

  const heroTitle = getVal('hero_title');
  const heroSubtitle = getVal('hero_subtitle');
  const historiaTitle = getVal('historia_title');
  const historiaP1 = getVal('historia_p1');
  const historiaP2 = getVal('historia_p2');
  const footerTitle = getVal('footer_title');
  const footerSubtitle = getVal('footer_subtitle');
  const footerEmail = getVal('footer_email');
  const footerPhone = getVal('footer_phone');

  if (heroTitle) qs("#heroTitle").textContent = heroTitle;
  if (heroSubtitle) qs("#heroSubtitle").textContent = heroSubtitle;
  if (historiaTitle) qs("#historiaTitle").textContent = historiaTitle;
  if (historiaP1) qs("#historiaP1").textContent = historiaP1;
  if (historiaP2) qs("#historiaP2").textContent = historiaP2;
  if (footerTitle) qs("#footerTitle").textContent = footerTitle;
  if (footerSubtitle) qs("#footerSubtitle").textContent = footerSubtitle;
  if (footerEmail) qs("#footerEmail").textContent = `E-mail: ${footerEmail}`;
  if (footerPhone) qs("#footerPhone").textContent = (lang === 'en' ? `Phone: ${footerPhone}` : `Telefone: ${footerPhone}`);
}

// Boot up
async function init() {
  await loadSessao();

  // Load texts
  try {
    const conteudo = await fetchJson("api/conteudo.php");
    window.conteudoData = Array.isArray(conteudo) ? conteudo : [];
    loadConteudoToPage(window.conteudoData);
  } catch {
    window.conteudoData = [];
    loadConteudoToPage([]);
  }

  // Load places and hotels
  try {
    const locaisData = await fetchJson("api/locais.php");
    if (Array.isArray(locaisData)) {
      window.locaisData = locaisData;
      renderPontosCarousel(locaisData);
      renderHoteis(locaisData);
    }
  } catch (err) {
    console.error("Erro ao carregar locais:", err);
  }

  // Setup slider button listeners
  const btnPrev = qs("#btnPrev");
  const btnNext = qs("#btnNext");
  if (btnPrev && btnNext) {
    btnPrev.addEventListener("click", () => mudarSlide(-1));
    btnNext.addEventListener("click", () => mudarSlide(1));
  }

  // Listen to language changes
  window.addEventListener('languageChanged', () => {
    renderUserArea();
    if (window.conteudoData) {
      loadConteudoToPage(window.conteudoData);
    }
    if (window.locaisData) {
      renderPontosCarousel(window.locaisData);
      renderHoteis(window.locaisData);
    }
  });
}

window.addEventListener("DOMContentLoaded", init);
