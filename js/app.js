/**
 * RIO MUNDO — Arquitetura Modular Bauhaus (Web Components + Sanitização + Roteamento)
 */

// 1. Sanitização de texto e cálculo exato de tempo de leitura (Prioridades 1, 2 e 3)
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

// 2. Web Component <rm-card> (Proposta 3: Componentes Modulares)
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
    if (p.span === 2) {
      this.setAttribute('data-span', '2');
    } else {
      this.removeAttribute('data-span');
    }

    const actionLabel = p.formato === 'Podcast' ? 'OUVIR / LER →' : 'LER ARTIGO →';

    this.innerHTML = `
      <article class="card-inner">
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

// 3. Estado Global da Aplicação
const state = {
  posts: [],
  filterType: 'all',      // 'all' | 'format' | 'tag'
  filterValue: 'todos',
  editoria: 'Todas',
  search: '',
  visibleLimit: 6
};

const elements = {
  homeView: document.getElementById('home-view'),
  articleView: document.getElementById('article-view'),
  heroLead: document.getElementById('hero-lead'),
  heroOpinion: document.getElementById('hero-opinion-box'),
  heroRio: document.getElementById('hero-rio-box'),
  latestList: document.getElementById('latest-numbered-list'),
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
  editionDate: document.getElementById('edition-date')
};

// 4. Inicialização e Carregamento de Dados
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

  renderHero();
  renderFeed();
  bindEvents();
  handleHashRoute();
}

// 5. Renderização da Dobra Principal Assimétrica
function renderHero() {
  if (!state.posts.length) return;

  const lead = state.posts.find((p) => p.featured) || state.posts[0];
  const opinion = state.posts.find((p) => p.formato === 'Opinião' && p.id !== lead.id) || state.posts[1];
  const rioPick = state.posts.find((p) => p.editoria === 'Rio' && p.id !== lead.id) || state.posts[2];
  const latestItems = state.posts.filter((p) => p.ultimas).slice(0, 3);

  const leadMins = computeReadingMinutes(lead.content);

  elements.heroLead.innerHTML = `
    <div class="hero-lead__banner">
      <div class="hero-lead__kicker">
        <span>${escapeHTML(lead.formato)} — DESTAQUE</span>
        <span>•</span>
        <span>${escapeHTML(lead.editoria)}</span>
      </div>
      <h1 class="hero-lead__title">
        <a href="#/artigo/${encodeURIComponent(lead.id)}" data-open-article="${escapeHTML(lead.id)}">
          ${escapeHTML(lead.title)}
        </a>
      </h1>
    </div>
    <div class="hero-lead__body">
      <p class="hero-lead__excerpt">${escapeHTML(lead.excerpt)}</p>
      <div class="hero-lead__footer">
        <span class="meta-line">${escapeHTML(lead.author)} • ${escapeHTML(lead.date)} • ${String(leadMins).padStart(2, '0')} MIN</span>
        <a href="#/artigo/${encodeURIComponent(lead.id)}" class="cta-read" data-open-article="${escapeHTML(lead.id)}">LER MATÉRIA →</a>
      </div>
    </div>
  `;

  if (opinion) {
    const opMins = computeReadingMinutes(opinion.content);
    elements.heroOpinion.innerHTML = `
      <div>
        <span class="mini-section-tag">${getFormatSymbol('Opinião')} NOSSA OPINIÃO</span>
        <h2 class="middle-headline">
          <a href="#/artigo/${encodeURIComponent(opinion.id)}" data-open-article="${escapeHTML(opinion.id)}">
            ${escapeHTML(opinion.title)}
          </a>
        </h2>
        <p class="middle-excerpt">${escapeHTML(opinion.excerpt)}</p>
      </div>
      <span class="meta-line">${escapeHTML(opinion.date)} • ${String(opMins).padStart(2, '0')} MIN</span>
    `;
  }

  if (rioPick) {
    const rioMins = computeReadingMinutes(rioPick.content);
    elements.heroRio.innerHTML = `
      <div>
        <span class="mini-section-tag">${getFormatSymbol(rioPick.formato)} EM FOCO • ${escapeHTML(rioPick.editoria)}</span>
        <h2 class="middle-headline">
          <a href="#/artigo/${encodeURIComponent(rioPick.id)}" data-open-article="${escapeHTML(rioPick.id)}">
            ${escapeHTML(rioPick.title)}
          </a>
        </h2>
        <p class="middle-excerpt">${escapeHTML(rioPick.excerpt)}</p>
      </div>
      <span class="meta-line">${escapeHTML(rioPick.date)} • ${String(rioMins).padStart(2, '0')} MIN</span>
    `;
  }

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
            <span class="meta-line">${escapeHTML(item.editoria)} • ${String(mins).padStart(2, '0')} MIN</span>
          </div>
        </li>
      `;
    })
    .join('');
}

// 6. Filtragem e Renderização da Grade Modular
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

  visible.forEach((post, index) => {
    const card = document.createElement('rm-card');
    const mins = computeReadingMinutes(post.content);
    // Destaques longos ou primeiro item ganham largura dupla na grade Bauhaus
    const span = index === 0 || mins >= 5 ? 2 : 1;
    card.post = { ...post, span };
    elements.modularFeed.appendChild(card);
  });

  elements.feedFooter.hidden = visible.length >= filtered.length;
}

// 7. Visão Interna de Leitura com Barra de Progresso
function openArticle(id) {
  const post = state.posts.find((p) => p.id === id);
  if (!post) return;

  const mins = computeReadingMinutes(post.content);

  elements.articleToolbarMeta.textContent = `${post.formato} • ${post.editoria} • ${String(mins).padStart(2, '0')} MIN DE LEITURA`;

  elements.articleHeader.innerHTML = `
    <span class="mini-section-tag">${getFormatSymbol(post.formato)} ${escapeHTML(post.formato)} • ${escapeHTML(post.editoria)}</span>
    <h1>${escapeHTML(post.title)}</h1>
    <p class="article-lead-summary">${escapeHTML(post.excerpt)}</p>
    <div class="meta-line">POR ${escapeHTML(post.author)} • PUBLICADO EM ${escapeHTML(post.date)}</div>
  `;

  const bodyHtml = post.content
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
        <span class="meta-line">${escapeHTML(rel.date)}</span>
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

// 8. Eventos de Interação
function bindEvents() {
  // Navegação superior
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

  // Abas de Editoria
  document.querySelectorAll('.tab-chip').forEach((chip) => {
    chip.addEventListener('click', () => {
      document.querySelectorAll('.tab-chip').forEach((c) => c.classList.remove('is-selected'));
      chip.classList.add('is-selected');

      state.editoria = chip.dataset.editoria;
      state.visibleLimit = 6;
      renderFeed();
    });
  });

  // Busca
  elements.searchInput.addEventListener('input', (e) => {
    state.search = e.target.value.trim();
    state.visibleLimit = 6;
    renderFeed();
  });

  // Limpar filtros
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

  // Carregar mais
  elements.loadMoreBtn.addEventListener('click', () => {
    state.visibleLimit += 6;
    renderFeed();
  });

  // Delegação de clique para abrir artigos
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
