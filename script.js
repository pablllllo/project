// =====================
// MENU LATERAL
// =====================
const btn = document.querySelector(".botao-menu");
const menu = document.getElementById("side-bar");
const closeBtn = document.querySelector(".fechar-menu");
const overlay = document.querySelector(".sobreposicao");

function openMenu() {
  menu.hidden = false;
  overlay.hidden = false;
  menu.classList.add("aberto");
  overlay.classList.add("visivel");
  btn.setAttribute("aria-expanded", "true");
  document.body.classList.add("sem-scroll");
}

function closeMenu() {
  menu.classList.remove("aberto");
  overlay.classList.remove("visivel");
  btn.setAttribute("aria-expanded", "false");
  document.body.classList.remove("sem-scroll");
  btn.focus();
  setTimeout(() => {
    if (!menu.classList.contains("aberto")) {
      menu.hidden = true;
      overlay.hidden = true;
    }
  }, 280);
}

btn.addEventListener("click", () => {
  const expanded = btn.getAttribute("aria-expanded") === "true";
  expanded ? closeMenu() : openMenu();
});

closeBtn.addEventListener("click", closeMenu);
overlay.addEventListener("click", closeMenu);

document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && btn.getAttribute("aria-expanded") === "true") {
    closeMenu();
  }
});

// =====================
// TÓPICOS DO MENU (ACCORDION)
// =====================
document.querySelectorAll(".item-menu > span").forEach(function (item) {
  item.addEventListener("click", function () {
    const pai = this.parentElement;
    const jaEstaAberto = pai.classList.contains("aberto");

    // Fecha todos
    document.querySelectorAll(".item-menu").forEach(function (el) {
      el.classList.remove("aberto");
    });

    // Abre só se estava fechado
    if (!jaEstaAberto) {
      pai.classList.add("aberto");
    }
  });
});

// UTILITÁRIOS
function tempoRelativo(dataISO) {
  const agora = new Date();
  const data = new Date(dataISO);
  const diff = Math.floor((agora - data) / 1000); // diferença em segundos

  if (diff < 60)     return "agora mesmo";
  if (diff < 3600)   return `há ${Math.floor(diff / 60)} min`;
  if (diff < 86400)  return `há ${Math.floor(diff / 3600)} hora${Math.floor(diff / 3600) > 1 ? 's' : ''}`;
  return `há ${Math.floor(diff / 86400)} dia${Math.floor(diff / 86400) > 1 ? 's' : ''}`;
}

// API DE NOTÍCIAS
const API_KEY = "4672540cd08213737c04e6b4a4749d33";

async function buscarNoticias() {
  const container1 = document.getElementById("cartoes-noticias");
  const container2 = document.getElementById("cartoes-tecnologia");

  if (!container1 || !container2) {
    console.error("Containers HTML não encontrados");
    return;
  }

  buscarNoticiasPorPais("br", "cartoes-noticias", { lang: "pt", max: 10 });
  buscarNoticiasPorConsulta("tecnologia brasil", "cartoes-tecnologia", { lang: "pt", max: 10 });
}

async function buscarNoticiasPorConsulta(consulta, containerId, options = {}) {
  const { lang = "pt", max = 10 } = options;
  const query = encodeURIComponent(consulta);
  const url = `https://gnews.io/api/v4/search?q=${query}&lang=${lang}&max=${max}&apikey=${API_KEY}`;

  try {
    const dados = await carregarNoticiasComFallback(url);

    if (!dados.articles || dados.articles.length === 0) {
      console.warn(`Nenhuma notícia retornada para consulta ${consulta}.`);
      return renderErro(containerId, "Sem notícias no momento.");
    }

    const artigosComImagem = dados.articles.filter(a => a.image);
    const artigos = artigosComImagem.length >= 4 || artigosComImagem.length === dados.articles.length
      ? artigosComImagem
      : dados.articles;

    preencherCartoes(containerId, artigos, false);
  } catch (erro) {
    console.error(`Erro ao buscar notícias de tecnologia brasileira:`, erro);
    return renderErro(containerId, "Não foi possível carregar as notícias de tecnologia brasileira.");
  }
}

async function buscarNoticiasPorPais(pais, containerId, options = {}) {
  const { lang = "pt", max = 10 } = options;
  const urlBase = `https://gnews.io/api/v4/top-headlines?country=${pais}&lang=${lang}&max=${max}&apikey=${API_KEY}`;
  let dados;

  try {
    dados = await carregarNoticiasComFallback(urlBase);
  } catch (erro) {
    console.error(`Erro ao buscar notícias ${pais}:`, erro);
    return renderErro(containerId, "Não foi possível carregar as notícias.");
  }

  if (!dados.articles || dados.articles.length === 0) {
    console.warn(`Nenhuma notícia retornada para ${pais}.`);
    return renderErro(containerId, "Sem notícias no momento.");
  }

  const artigosComImagem = dados.articles.filter(a => a.image);
  const artigos = artigosComImagem.length >= 4 || artigosComImagem.length === dados.articles.length
    ? artigosComImagem
    : dados.articles;

  if (pais === "br") {
    preencherHero(artigos);
    preencherCartoes(containerId, artigos, true);
  } else {
    preencherCartoes(containerId, artigos, false);
  }
}

function carregarNoticias(url) {
  return fetch(url).then(resposta => {
    if (!resposta.ok) {
      throw new Error(`HTTP ${resposta.status} - ${resposta.statusText}`);
    }
    return resposta.json();
  });
}

function carregarNoticiasComProxy(url) {
  const proxyUrl = `https://api.allorigins.win/raw?url=${encodeURIComponent(url)}`;
  return fetch(proxyUrl).then(resposta => {
    if (!resposta.ok) {
      throw new Error(`Proxy falhou: HTTP ${resposta.status}`);
    }
    return resposta.text().then(text => JSON.parse(text));
  });
}

function carregarNoticiasComFallback(url) {
  return carregarNoticias(url).catch(erro => {
    console.warn(`fetch direto falhou, tentando proxy: ${erro.message}`);
    return carregarNoticiasComProxy(url);
  });
}

function renderErro(containerId, mensagem) {
  const container = document.getElementById(containerId);
  if (container) {
    container.innerHTML = `<p>${mensagem}</p>`;
  }
}

// Preenche o hero com a 1ª notícia + 3 secundárias
function preencherHero(artigos) {
  if (!artigos || artigos.length === 0) {
    return;
  }

  const principal = artigos[0];
  const secundarias = artigos.slice(1, 4);

  const heroPrincipal = document.getElementById("hero-principal");
  if (principal.image) {
    heroPrincipal.style.backgroundImage = `url('${principal.image}')`;
  } else {
    heroPrincipal.style.backgroundImage = "none";
  }

  document.getElementById("hero-etiqueta").textContent = principal.source?.name || "Notícia";
  document.getElementById("hero-titulo").textContent = principal.title || "Notícia em destaque";
  document.getElementById("hero-tempo").textContent = principal.publishedAt ? tempoRelativo(principal.publishedAt) : "";
  document.getElementById("hero-link").href = principal.url || "#";

  const lateral = document.getElementById("hero-lateral");
  lateral.innerHTML = secundarias.map(noticia => `
    <a class="hero-item" href="${noticia.url || '#'}" target="_blank">
      <span class="etiqueta">${noticia.source?.name || "Notícia"}</span>
      <h3>${noticia.title || "Sem título"}</h3>
      <span class="tempo">${noticia.publishedAt ? tempoRelativo(noticia.publishedAt) : ""}</span>
    </a>
  `).join("");
}

// Preenche os cartões com as demais notícias
function preencherCartoes(containerId, artigos, usarHero = false) {
  const container = document.getElementById(containerId);
  if (!container) return;

  const artigosExibidos = usarHero ? artigos.slice(4) : artigos;

  if (artigosExibidos.length === 0) {
    container.innerHTML = "<p>Sem mais notícias no momento.</p>";
    return;
  }

  container.innerHTML = artigosExibidos.map(noticia => {
    const estilo = noticia.image ? `style="background-image: url('${noticia.image}')"` : "";
    return `
      <article class="cartao-noticia" ${estilo}>
        <div class="cartao-conteudo">
          <span class="etiqueta">${noticia.source?.name || "Notícia"}</span>
          <h3>${noticia.title || "Sem título"}</h3>
          <a href="${noticia.url || '#'}" target="_blank">Leia mais →</a>
        </div>
      </article>
    `;
  }).join("");
}

document.addEventListener("DOMContentLoaded", () => {
  buscarNoticias();
});