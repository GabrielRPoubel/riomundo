/**
 * RIO MUNDO — Arquitetura Modular Bauhaus V2 (Refinada)
 * - Grade modular sem buracos (calcula spans completos de 3 colunas por linha)
 * - Superfícies harmonizadas (papel, creme e selos semânticos)
 * - Ilustrações geométricas Bauhaus SVG por editoria/tema
 * - Contadores dinâmicos alinhados ao acervo real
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

// Gerador de composições geométricas Bauhaus SVG por editoria e formato
function getBauhausArtworkSVG(editoria = 'Brasil', formato = 'Notícia', compact = false) {
  const viewBox = compact ? '0 0 320 180' : '0 0 640 220';

  if (editoria === 'Rio') {
    return `
      <svg viewBox="${viewBox}" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
        <rect width="100%" height="100%" fill="#E5D9C3"/>
        <circle cx="${compact ? 245 : 510}" cy="${compact ? 52 : 68}" r="${compact ? 26 : 36}" fill="#D4C2A1" stroke="#141815" stroke-width="2"/>
        <polygon points="${compact ? '20,180 110,48 200,180' : '50,220 210,45 370,220'}" fill="#234733" stroke="#141815" stroke-width="2"/>
        <polygon points="${compact ? '125,180 205,78 285,180' : '260,220 390,82 520,220'}" fill="#7D9681" stroke="#141815" stroke-width="2"/>
        <rect x="0" y="${compact ? 148 : 178}" width="100%" height="${compact ? 32 : 42}" fill="#141815"/>
        <line x1="0" y1="${compact ? 162 : 196}" x2="100%" y2="${compact ? 162 : 196}" stroke="#F4EFE6" stroke-width="2" stroke-dasharray="14 10"/>
      </svg>
    `;
  }

  if (editoria === 'Mundo') {
    return `
      <svg viewBox="${viewBox}" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
        <rect width="100%" height="100%" fill="#FAF7F1"/>
        <rect x="${compact ? 24 : 60}" y="${compact ? 22 : 28}" width="${compact ? 136 : 164}" height="${compact ? 136 : 164}" fill="#7D9681" stroke="#141815" stroke-width="2"/>
        <circle cx="${compact ? 185 : 350}" cy="${compact ? 90 : 110}" r="${compact ? 58 : 76}" fill="#E5D9C3" stroke="#141815" stroke-width="2"/>
        <ellipse cx="${compact ? 185 : 350}" cy="${compact ? 90 : 110}" rx="${compact ? 26 : 34}" ry="${compact ? 58 : 76}" stroke="#141815" stroke-width="2"/>
        <line x1="${compact ? 127 : 274}" y1="${compact ? 90 : 110}" x2="${compact ? 243 : 426}" y2="${compact ? 90 : 110}" stroke="#141815" stroke-width="2"/>
        <rect x="${compact ? 250 : 475}" y="${compact ? 35 : 42}" width="${compact ? 42 : 95}" height="${compact ? 110 : 136}" fill="#234733" stroke="#141815" stroke-width="2"/>
      </svg>
    `;
  }

  if (editoria === 'Economia') {
    return `
      <svg viewBox="${viewBox}" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
        <rect width="100%" height="100%" fill="#E5D9C3"/>
        <rect x="${compact ? 26 : 65}" y="${compact ? 96 : 118}" width="${compact ? 44 : 88}" height="${compact ? 64 : 82}" fill="#7D9681" stroke="#141815" stroke-width="2"/>
        <rect x="${compact ? 84 : 175}" y="${compact ? 68 : 82}" width="${compact ? 44 : 88}" height="${compact ? 92 : 118}" fill="#234733" stroke="#141815" stroke-width="2"/>
        <rect x="${compact ? 142 : 285}" y="${compact ? 38 : 44}" width="${compact ? 44 : 88}" height="${compact ? 122 : 156}" fill="#141815"/>
        <circle cx="${compact ? 248 : 495}" cy="${compact ? 74 : 92}" r="${compact ? 36 : 52}" fill="#FAF7F1" stroke="#141815" stroke-width="2"/>
        <line x1="${compact ? 20 : 45}" y1="${compact ? 160 : 200}" x2="${compact ? 300 : 595}" y2="${compact ? 160 : 200}" stroke="#141815" stroke-width="2.5"/>
      </svg>
    `;
  }

  // Padrão Brasil / Arquitetura Nacional
  return `
    <svg viewBox="${viewBox}" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <rect width="100%" height="100%" fill="#E5D9C3"/>
      <rect x="${compact ? 22 : 48}" y="${compact ? 22 : 28}" width="${compact ? 110 : 185}" height="${compact ? 136 : 164}" fill="#234733" stroke="#141815" stroke-width="2"/>
      <polygon points="${compact ? '132,158 215,22 215,158' : '233,192 405,28 405,192'}" fill="#7D9681" stroke="#141815" stroke-width="2"/>
      <circle cx="${compact ? 256 : 505}" cy="${compact ? 68 : 84}" r="${compact ? 34 : 48}" fill="#FAF7F1" stroke="#141815" stroke-width="2"/>
      <rect x="${compact ? 222 : 430}" y="${compact ? 116 : 146}" width="${compact ? 72 : 155}" height="${compact ? 42 : 46}" fill="#141815"/>
    </svg>
  `;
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
              ${getBauhausArtworkSVG(p.editoria, p.formato, true)}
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

  // Atualiza contador dinâmico no cabeçalho
  const totalOpinion = state.posts.filter((p) => p.formato === 'Opinião').length;
  elements.opinionCounter.textContent = `${state.posts.length} PUBLICAÇÕES • ${totalOpinion} OPINIÕES`;

  renderHero();
  renderFeed();
  bindEvents();
  handleHashRoute();
}

function renderHero() {
  if (!state.posts.length) return;

  const lead = state.posts.find((p) => p.featured) || state.posts[0];
  const opinion = state.posts.find((p) => p.formato === 'Opinião' && p.id !== lead.id) || state.posts[1];
  const rioPick = state.posts.find((p) => p.editoria === 'Rio' && p.id !== lead.id) || state.posts[2];
  const latestItems = state.posts.filter((p) => p.ultimas).slice(0, 3);

  const leadMins = computeReadingMinutes(lead.content);

  elements.heroLead.innerHTML = `
    <div>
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
      <div class="hero-lead__artwork">
        ${getBauhausArtworkSVG(lead.editoria, lead.formato, false)}
      </div>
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

// Calcula layout fechado em blocos de 3 colunas (evita lacunas e ajusta borda direita)
function computeBalancedGridItems(posts) {
  const layoutItems = [];
  let colCursor = 0;

  for (let i = 0; i < posts.length; i++) {
    const post = posts[i];
    const remainingSlotsInRow = 3 - colCursor;
    const isLastItem = i === posts.length - 1;

    // Decide se o item deve ocupar 2 colunas:
    // - Primeiro item ou artigos de opinião/destaque quando houver espaço na linha
    // - Ou para fechar uma linha que ficaria com 1 espaço sobrando no final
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
    <span class="mini-section-tag">${getFormatSymbol(post.formato)} ${escapeHTML(post.formato)} • ${escapeHTML(post.editoria)}</span>
    <h1>${escapeHTML(post.title)}</h1>
    <p class="article-lead-summary">${escapeHTML(post.excerpt)}</p>
    <div class="meta-line">POR ${escapeHTML(post.author)} • PUBLICADO EM ${escapeHTML(post.date)}</div>
  `;

  const bodyHtml =
    `<div class="article-artwork">${getBauhausArtworkSVG(post.editoria, post.formato, false)}</div>` +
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
