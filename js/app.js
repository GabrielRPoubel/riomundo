/**
 * RIO MUNDO — Arquitetura Bauhaus Monumental V3
 * - Cabeçalho monumental com emblema geométrico duplo e tipografia condensada de cartaz
 * - Dobra principal em 3 colunas assimétricas:
 *   1. Capa com composição diagonal construtivista + manchete condensada
 *   2. Matriz 2x2 de cards geométricos (círculo cortado, triângulo recortado, diagonal, círculos concêntricos)
 *   3. Últimas atualizações numeradas (01, 02, 03) + bloco escuro de opinião
 * - Feed modular sem lacunas + leitura interna com barra de progresso
 */

function sanitizeText(raw) {
  if (!raw || typeof raw !== 'string') return '';
  return raw
    .normalize('NFC')
    .replace(/✅\s*Clique aqui para seguir.*$/gi, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function computeReadingMinutes(paragraphs = []) {
  const cleanText = paragraphs.map(sanitizeText).join(' ');
  const words = cleanText ? cleanText.split(/\s+/).length : 0;
  return Math.max(1, Math.ceil(words / 180));
}

function escapeHTML(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function getFormatSymbol(formato) {
  if (formato === 'Opinião') return '<span class="sym-tr" aria-hidden="true"></span>';
  if (formato === 'Podcast' || formato === 'Entrevista') return '<span class="sym-ci" aria-hidden="true"></span>';
  return '<span class="sym-sq" aria-hidden="true"></span>';
}

// Arte Construtivista Diagonal Monumental (Capa Principal & Artigos)
function getDiagonalPosterSVG() {
  return `
    <svg viewBox="0 0 640 310" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <rect width="640" height="310" fill="#FAF7F0"/>
      <!-- Faixa diagonal verde-floresta -->
      <polygon points="0,0 135,0 385,310 185,310 0,95" fill="#244834"/>
      <!-- Bloco verde vertical esquerdo -->
      <rect x="0" y="75" width="95" height="235" fill="#244834"/>
      <!-- Diagonal cruzada verde-sálvia -->
      <polygon points="395,0 485,0 245,310 140,310" fill="#738C77"/>
      <!-- Feixe bege/areia superior -->
      <polygon points="155,0 285,0 445,175 375,230" fill="#C5B38D"/>
      <!-- Feixe preto construtivista -->
      <polygon points="575,0 640,0 415,245 365,205" fill="#121513"/>
      <!-- Bloco maciço preto inferior direito -->
      <polygon points="415,170 640,170 640,310 315,310" fill="#121513"/>
      <!-- Triângulo bege recortado -->
      <polygon points="555,95 640,95 640,170 490,170" fill="#E4D8C1"/>
      <!-- Detalhe geométrico sálvia na base -->
      <polygon points="345,235 425,310 315,310" fill="#738C77"/>
      <!-- Filetes estruturais -->
      <line x1="0" y1="310" x2="640" y2="310" stroke="#121513" stroke-width="3"/>
    </svg>
  `;
}

// Símbolos Geométricos Bauhaus dos 4 Cards da Matriz Central (Exatos como na referência)
function getMatrixSymbolSVG(variant) {
  if (variant === 0) {
    // Círculo dividido por diagonal (Rio)
    return `
      <svg viewBox="0 0 120 120" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
        <circle cx="60" cy="60" r="46" fill="#E4D8C1" stroke="#121513" stroke-width="3"/>
        <path d="M27 27 A46 46 0 0 1 93 93 Z" fill="#244834"/>
        <line x1="16" y1="104" x2="104" y2="16" stroke="#121513" stroke-width="6"/>
        <line x1="16" y1="104" x2="104" y2="16" stroke="#738C77" stroke-width="2"/>
      </svg>
    `;
  }
  if (variant === 1) {
    // Triângulo vazado e forma geométrica angular (Opinião)
    return `
      <svg viewBox="0 0 120 120" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
        <polygon points="22,102 98,18 98,102" fill="#738C77" stroke="#121513" stroke-width="3"/>
        <polygon points="22,18 68,52 22,52" fill="#E4D8C1" stroke="#121513" stroke-width="2.5"/>
        <line x1="22" y1="102" x2="98" y2="18" stroke="#121513" stroke-width="4"/>
      </svg>
    `;
  }
  if (variant === 2) {
    // Triângulo retângulo verde-sálvia cortado na diagonal (Análise)
    return `
      <svg viewBox="0 0 120 120" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
        <rect x="14" y="14" width="92" height="92" fill="#FAF7F0" stroke="#121513" stroke-width="2.5"/>
        <polygon points="14,14 106,106 14,106" fill="#738C77" stroke="#121513" stroke-width="2.5"/>
        <rect x="94" y="14" width="12" height="92" fill="#E4D8C1" stroke="#121513" stroke-width="2"/>
      </svg>
    `;
  }
  // Olho / Círculos concêntricos Bauhaus (Podcast / Entrevista)
  return `
    <svg viewBox="0 0 120 120" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <path d="M10 60 Q60 16 110 60 Q60 104 10 60 Z" fill="#E4D8C1" stroke="#121513" stroke-width="3"/>
      <circle cx="60" cy="60" r="24" fill="#738C77" stroke="#121513" stroke-width="3"/>
      <circle cx="60" cy="60" r="10" fill="#FAF7F0" stroke="#121513" stroke-width="2.5"/>
    </svg>
  `;
}

// Arte compacta para cards expandidos do feed
function getFeedArtworkSVG(editoria = 'Brasil') {
  if (editoria === 'Rio') return getMatrixSymbolSVG(0);
  if (editoria === 'Mundo') return getMatrixSymbolSVG(3);
  if (editoria === 'Economia') return getMatrixSymbolSVG(2);
  return getMatrixSymbolSVG(1);
}

// Web Component <rm-card>
class RmCard extends HTMLElement {
  set post(data) {
    this._post = data;
    this.render();
  }

  render() {
    const p = this._post;
    if (!p) return;

    const title = sanitizeText(p.title);
    const excerpt = sanitizeText(p.excerpt);
    const mins = computeReadingMinutes(p.content);

    this.setAttribute('data-format', p.formato);
    this.setAttribute('data-editoria', p.editoria);
    this.classList.toggle('is-row-end', Boolean(p.isRowEnd));

    if (p.span === 2) {
      this.setAttribute('data-span', '2');
    } else {
      this.removeAttribute('data-span');
    }

    const actionLabel = p.formato === 'Podcast' ? 'OUVIR / LER →' : 'LER ARTIGO →';

    const mainContentHTML = `
      <div>
        <div class="card-top">
          <div class="badge-group">
            <span class="format-pill">
              ${getFormatSymbol(p.formato)}
              <span>${escapeHTML(p.formato)}</span>
            </span>
            <span class="editoria-tag">${escapeHTML(p.editoria)}</span>
          </div>
          <span class="read-time">${String(mins).padStart(2, '0')} MIN</span>
        </div>

        <h3 class="card-title">
          <a href="#/artigo/${encodeURIComponent(p.id)}" data-open-article="${escapeHTML(p.id)}">
            ${escapeHTML(title)}
          </a>
        </h3>

        <p class="card-excerpt">${escapeHTML(excerpt)}</p>
      </div>
    `;

    const middleLayout =
      p.span === 2
        ? `
          <div class="card-featured-split">
            ${mainContentHTML}
            <div class="card-art-frame">
              ${getFeedArtworkSVG(p.editoria)}
            </div>
          </div>
        `
        : mainContentHTML;

    this.innerHTML = `
      <article class="card-inner">
        ${middleLayout}
        <div class="card-bottom">
          <span>${escapeHTML(p.author)} • ${escapeHTML(p.date)}</span>
          <a href="#/artigo/${encodeURIComponent(p.id)}" class="card-action" data-open-article="${escapeHTML(p.id)}">
            ${actionLabel}
          </a>
        </div>
      </article>
    `;
  }
}

if (!customElements.get('rm-card')) {
  customElements.define('rm-card', RmCard);
}

// Estado Global
const state = {
  posts: [],
  filterType: 'all',
  filterValue: 'todos',
  editoria: 'Todas',
  search: '',
  visibleLimit: 6
};

const elements = {
  homeView: document.getElementById('home-view'),
  articleView: document.getElementById('article-view'),
  heroLead: document.getElementById('hero-lead'),
  posterMatrix: document.getElementById('poster-matrix'),
  latestList: document.getElementById('latest-numbered-list'),
  sidebarOpinion: document.getElementById('sidebar-opinion-spotlight'),
  modularFeed: document.getElementById('modular-feed'),
  feedStatus: document.getElementById('feed-status-text'),
  loadMoreBtn: document.getElementById('load-more-btn'),
  feedFooter: document.getElementById('feed-footer'),
  searchInput: document.getElementById('search-input'),
  clearBtn: document.getElementById('clear-filters-btn'),
  articleHeader: document.getElementById('article-header'),
  articleBody: document.getElementById('article-body'),
  articleToolbarMeta: document.getElementById('article-toolbar-meta'),
  relatedList: document.getElementById('related-articles-list'),
  progressContainer: document.getElementById('reading-progress'),
  progressBar: document.getElementById('reading-progress-bar'),
  editionDate: document.getElementById('edition-date'),
  opinionCounter: document.getElementById('opinion-counter')
};

async function init() {
  const now = new Date();
  elements.editionDate.textContent = `EDIÇÃO • ${now.toLocaleDateString('pt-BR')}`;

  try {
    const res = await fetch('data/posts.json');
    const rawPosts = await res.json();
    state.posts = rawPosts.map((item) => ({
      ...item,
      title: sanitizeText(item.title),
      excerpt: sanitizeText(item.excerpt),
      content: (item.content || []).map(sanitizeText)
    }));
  } catch (err) {
    console.error('Erro ao carregar publicações:', err);
    state.posts = [];
  }

  const totalOpinion = state.posts.filter((p) => p.formato === 'Opinião').length;
  elements.opinionCounter.textContent = `${state.posts.length} PUBLICAÇÕES • ${totalOpinion} OPINIÕES`;

  renderHero();
  renderFeed();
  bindEvents();
  handleHashRoute();
}

function renderHero() {
  if (!state.posts.length) return;

  // 1. Capa Principal (Coluna Esquerda)
  const lead = state.posts.find((p) => p.featured) || state.posts[0];
  const leadMins = computeReadingMinutes(lead.content);

  elements.heroLead.innerHTML = `
    <div class="poster-lead__art-box">
      <span class="poster-lead__badge-overlay">EDITORIAL • ${escapeHTML(lead.editoria)}</span>
      ${getDiagonalPosterSVG()}
    </div>
    <div class="poster-lead__content">
      <div>
        <h1 class="poster-lead__title">
          <a href="#/artigo/${encodeURIComponent(lead.id)}" data-open-article="${escapeHTML(lead.id)}">
            ${escapeHTML(lead.title)}
          </a>
        </h1>
        <div style="margin-top: 0.75rem;">
          <span class="poster-lead__kicker-bar">${escapeHTML(lead.formato)} • ${String(leadMins).padStart(2, '0')} MIN DE LEITURA</span>
        </div>
        <p class="poster-lead__excerpt" style="margin-top: 0.75rem;">${escapeHTML(lead.excerpt)}</p>
      </div>

      <div class="poster-lead__footer">
        <span class="meta-mono">${escapeHTML(lead.author)} • ${escapeHTML(lead.date)}</span>
        <a href="#/artigo/${encodeURIComponent(lead.id)}" class="cta-solid-dark" data-open-article="${escapeHTML(lead.id)}">LER MATÉRIA</a>
      </div>
    </div>
  `;

  // 2. Matriz 2x2 Central (Rio, Opinião, Análise/Economia, Podcast/Entrevista)
  const usedIds = new Set([lead.id]);
  const pickUnique = (predicate) => {
    const found = state.posts.find((p) => !usedIds.has(p.id) && predicate(p)) || state.posts.find((p) => !usedIds.has(p.id)) || state.posts[0];
    usedIds.add(found.id);
    return found;
  };

  const cardRio = pickUnique((p) => p.editoria === 'Rio');
  const cardOpinion1 = pickUnique((p) => p.formato === 'Opinião');
  const cardOpinion2 = pickUnique((p) => p.editoria === 'Economia' || p.formato === 'Opinião');
  const cardPodcast = pickUnique((p) => p.formato === 'Podcast' || p.formato === 'Entrevista');

  const matrixConfigs = [
    { post: cardRio, label: cardRio.editoria, variant: 0, styleClass: '' },
    { post: cardOpinion1, label: 'OPINIÃO', variant: 1, styleClass: 'matrix-card--opinion' },
    { post: cardOpinion2, label: cardOpinion2.editoria, variant: 2, styleClass: 'matrix-card--opinion' },
    { post: cardPodcast, label: cardPodcast.formato, variant: 3, styleClass: 'matrix-card--podcast' }
  ];

  elements.posterMatrix.innerHTML = matrixConfigs
    .map(({ post, label, variant, styleClass }) => {
      const mins = computeReadingMinutes(post.content);
      return `
        <article class="matrix-card ${styleClass}">
          <div>
            <div class="matrix-card__head">
              <span>${escapeHTML(label)}</span>
              <span>${String(mins).padStart(2, '0')}M</span>
            </div>
            <div class="matrix-card__symbol">
              ${getMatrixSymbolSVG(variant)}
            </div>
            <div class="matrix-card__body">
              <h2 class="matrix-card__title">
                <a href="#/artigo/${encodeURIComponent(post.id)}" data-open-article="${escapeHTML(post.id)}">
                  ${escapeHTML(post.title)}
                </a>
              </h2>
              <span class="matrix-card__meta">${escapeHTML(post.date)}</span>
            </div>
          </div>
          <div class="matrix-card__foot">
            <span>${escapeHTML(post.formato)}</span>
            <span>${escapeHTML(post.editoria)}</span>
          </div>
        </article>
      `;
    })
    .join('');

  // 3. Coluna Direita: Últimas Atualizações (01, 02, 03) + Bloco Escuro de Opinião
  const latestItems = state.posts.filter((p) => p.ultimas).slice(0, 3);
  elements.latestList.innerHTML = latestItems
    .map((item, idx) => {
      const num = String(idx + 1).padStart(2, '0');
      const mins = computeReadingMinutes(item.content);
      return `
        <li class="latest-item">
          <span class="latest-num">${num}</span>
          <div class="latest-content">
            <h3>
              <a href="#/artigo/${encodeURIComponent(item.id)}" data-open-article="${escapeHTML(item.id)}">
                ${escapeHTML(item.title)}
              </a>
            </h3>
            <span class="meta-mono">${escapeHTML(item.date)} • ${String(mins).padStart(2, '0')} MIN</span>
          </div>
        </li>
      `;
    })
    .join('');

  const spotlightPost =
    state.posts.find((p) => !usedIds.has(p.id) && (p.formato === 'Opinião' || p.formato === 'Entrevista')) ||
    state.posts[state.posts.length - 1];

  if (spotlightPost) {
    elements.sidebarOpinion.innerHTML = `
      <div class="sidebar-opinion-spotlight__bar">NOSSA OPINIÃO</div>
      <div class="sidebar-opinion-spotlight__body">
        <h3 class="sidebar-opinion-spotlight__title">
          <a href="#/artigo/${encodeURIComponent(spotlightPost.id)}" data-open-article="${escapeHTML(spotlightPost.id)}">
            ${escapeHTML(spotlightPost.title)}
          </a>
        </h3>
        <span class="meta-mono">${escapeHTML(spotlightPost.author)} • ${escapeHTML(spotlightPost.date)}</span>
      </div>
      <div class="sidebar-opinion-spotlight__foot">
        <span>${escapeHTML(spotlightPost.formato)}</span>
        <span>${escapeHTML(spotlightPost.editoria)}</span>
      </div>
    `;
  }
}

function getFilteredPosts() {
  return state.posts.filter((post) => {
    if (state.filterType === 'format' && post.formato !== state.filterValue) {
      return false;
    }
    if (state.filterType === 'tag') {
      if (state.filterValue === 'em-voga' && !post.emVoga) return false;
      if (state.filterValue === 'ultimas' && !post.ultimas) return false;
    }
    if (state.editoria !== 'Todas' && post.editoria !== state.editoria) {
      return false;
    }
    if (state.search) {
      const q = state.search.toLowerCase();
      const hay = `${post.title} ${post.excerpt} ${post.editoria} ${post.formato}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });
}

function computeBalancedGridItems(posts) {
  const layoutItems = [];
  let colCursor = 0;

  for (let i = 0; i < posts.length; i++) {
    const post = posts[i];
    const remainingSlotsInRow = 3 - colCursor;
    const isLastItem = i === posts.length - 1;

    let desiredSpan = i === 0 || post.formato === 'Opinião' ? 2 : 1;

    if (desiredSpan === 2 && remainingSlotsInRow < 2) {
      desiredSpan = 1;
    }

    if (isLastItem && remainingSlotsInRow === 2) {
      desiredSpan = 2;
    }

    colCursor += desiredSpan;
    const isRowEnd = colCursor === 3;
    if (colCursor >= 3) {
      colCursor = 0;
    }

    layoutItems.push({
      ...post,
      span: desiredSpan,
      isRowEnd
    });
  }

  return layoutItems;
}

function renderFeed() {
  const filtered = getFilteredPosts();
  const visible = filtered.slice(0, state.visibleLimit);

  const hasActiveFilter =
    state.filterType !== 'all' || state.editoria !== 'Todas' || state.search.length > 0;
  elements.clearBtn.hidden = !hasActiveFilter;

  elements.feedStatus.textContent = `EXIBINDO ${visible.length} DE ${filtered.length} PUBLICAÇÕES`;

  elements.modularFeed.innerHTML = '';

  if (visible.length === 0) {
    elements.modularFeed.innerHTML = `
      <div class="empty-state">
        <h3>Nenhuma publicação encontrada para este filtro</h3>
        <p>Tente limpar os filtros ativos ou buscar por outro termo.</p>
      </div>
    `;
    elements.feedFooter.hidden = true;
    return;
  }

  const balancedItems = computeBalancedGridItems(visible);

  balancedItems.forEach((item) => {
    const card = document.createElement('rm-card');
    card.post = item;
    elements.modularFeed.appendChild(card);
  });

  elements.feedFooter.hidden = visible.length >= filtered.length;
}

function openArticle(id) {
  const post = state.posts.find((p) => p.id === id);
  if (!post) return;

  const mins = computeReadingMinutes(post.content);

  elements.articleToolbarMeta.textContent = `${post.formato} • ${post.editoria} • ${String(mins).padStart(2, '0')} MIN DE LEITURA`;

  elements.articleHeader.innerHTML = `
    <span class="poster-lead__kicker-bar">${escapeHTML(post.formato)} • ${escapeHTML(post.editoria)}</span>
    <h1>${escapeHTML(post.title)}</h1>
    <p class="article-lead-summary">${escapeHTML(post.excerpt)}</p>
    <div class="meta-mono">POR ${escapeHTML(post.author)} • PUBLICADO EM ${escapeHTML(post.date)}</div>
  `;

  const bodyHtml =
    `<div class="article-artwork">${getDiagonalPosterSVG()}</div>` +
    post.content
      .map((paragraph, index) => {
        let block = `<p>${escapeHTML(paragraph)}</p>`;
        if (index === 1 && post.quote) {
          block += `<blockquote class="article-pullquote">“${escapeHTML(post.quote)}”</blockquote>`;
        }
        return block;
      })
      .join('');

  elements.articleBody.innerHTML = bodyHtml;

  const related = state.posts
    .filter((p) => p.id !== post.id && (p.editoria === post.editoria || p.formato === post.formato))
    .slice(0, 3);

  elements.relatedList.innerHTML = related
    .map(
      (rel) => `
      <div class="related-item">
        <span class="editoria-tag">${escapeHTML(rel.formato)} • ${escapeHTML(rel.editoria)}</span>
        <h3>
          <a href="#/artigo/${encodeURIComponent(rel.id)}" data-open-article="${escapeHTML(rel.id)}">
            ${escapeHTML(rel.title)}
          </a>
        </h3>
        <span class="meta-mono">${escapeHTML(rel.date)}</span>
      </div>
    `
    )
    .join('');

  elements.homeView.hidden = true;
  elements.articleView.hidden = false;
  elements.progressContainer.classList.add('is-visible');
  window.scrollTo({ top: 0, behavior: 'smooth' });
  updateReadingProgress();
}

function closeArticle() {
  elements.articleView.hidden = true;
  elements.homeView.hidden = false;
  elements.progressContainer.classList.remove('is-visible');
  elements.progressBar.style.width = '0%';
  if (window.location.hash.startsWith('#/artigo/')) {
    history.pushState(null, '', '#/');
  }
}

function updateReadingProgress() {
  if (elements.articleView.hidden) return;
  const scrollTop = window.scrollY;
  const docHeight = document.documentElement.scrollHeight - window.innerHeight;
  const progress = docHeight > 0 ? Math.min(100, Math.max(0, (scrollTop / docHeight) * 100)) : 0;
  elements.progressBar.style.width = `${progress}%`;
}

function handleHashRoute() {
  const hash = window.location.hash;
  if (hash.startsWith('#/artigo/')) {
    const id = decodeURIComponent(hash.replace('#/artigo/', ''));
    openArticle(id);
  } else {
    closeArticle();
  }
}

function bindEvents() {
  document.querySelectorAll('.nav-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      closeArticle();
      document.querySelectorAll('.nav-btn').forEach((b) => b.classList.remove('is-active'));
      btn.classList.add('is-active');

      state.filterType = btn.dataset.filterType;
      state.filterValue = btn.dataset.filterValue;
      state.visibleLimit = 6;
      renderFeed();
    });
  });

  document.querySelectorAll('.tab-chip').forEach((chip) => {
    chip.addEventListener('click', () => {
      document.querySelectorAll('.tab-chip').forEach((c) => c.classList.remove('is-selected'));
      chip.classList.add('is-selected');

      state.editoria = chip.dataset.editoria;
      state.visibleLimit = 6;
      renderFeed();
    });
  });

  elements.searchInput.addEventListener('input', (e) => {
    state.search = e.target.value.trim();
    state.visibleLimit = 6;
    renderFeed();
  });

  elements.clearBtn.addEventListener('click', () => {
    state.filterType = 'all';
    state.filterValue = 'todos';
    state.editoria = 'Todas';
    state.search = '';
    state.visibleLimit = 6;
    elements.searchInput.value = '';

    document.querySelectorAll('.nav-btn').forEach((b, idx) => {
      b.classList.toggle('is-active', idx === 0);
    });
    document.querySelectorAll('.tab-chip').forEach((c, idx) => {
      c.classList.toggle('is-selected', idx === 0);
    });

    renderFeed();
  });

  elements.loadMoreBtn.addEventListener('click', () => {
    state.visibleLimit += 6;
    renderFeed();
  });

  document.addEventListener('click', (e) => {
    const link = e.target.closest('[data-open-article]');
    if (link) {
      e.preventDefault();
      const id = link.dataset.openArticle;
      history.pushState(null, '', `#/artigo/${encodeURIComponent(id)}`);
      openArticle(id);
    }

    const footerEd = e.target.closest('[data-footer-ed]');
    if (footerEd) {
      e.preventDefault();
      closeArticle();
      const ed = footerEd.dataset.footerEd;
      state.editoria = ed;
      document.querySelectorAll('.tab-chip').forEach((c) => {
        c.classList.toggle('is-selected', c.dataset.editoria === ed);
      });
      renderFeed();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }

    const footerFmt = e.target.closest('[data-footer-fmt]');
    if (footerFmt) {
      e.preventDefault();
      closeArticle();
      const fmt = footerFmt.dataset.footerFmt;
      state.filterType = 'format';
      state.filterValue = fmt;
      document.querySelectorAll('.nav-btn').forEach((b) => {
        b.classList.toggle('is-active', b.dataset.filterValue === fmt);
      });
      renderFeed();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  });

  document.getElementById('back-to-home-btn').addEventListener('click', closeArticle);
  window.addEventListener('hashchange', handleHashRoute);
  window.addEventListener('scroll', updateReadingProgress, { passive: true });
}

init();
