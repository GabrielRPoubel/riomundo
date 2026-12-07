import { useEffect, useState } from 'react'
import { HeroArt } from './components/Artworks.jsx'
import ArticlePage from './components/ArticlePage.jsx'
import CategoryPage from './components/CategoryPage.jsx'
import EditorPage from './components/EditorPage.jsx'
import PersistentMediaHost from './components/PersistentMediaHost.jsx'
import SiteLayout from './components/SiteLayout.jsx'
import { MediaProvider, useMedia } from './context/MediaContext.jsx'
import { cards, heroArticle, opinions, updates } from './data.js'
import { assetUrl } from './utils/assets.js'

function SectionCard({ id, label, Art, cover, coverBg, title, excerpt, lead, author, date, format, desk }) {
  const snippet = excerpt || lead
  return (
    <article className="card" id={id}>
      <div className="card-head">
        <span>{label}</span>
        <span className="card-head-dash" aria-hidden="true">—</span>
      </div>
      <a className="card-link" href={`#materia/${id}`}>
        <div className="card-art" style={coverBg ? { backgroundColor: coverBg } : undefined}>
          {cover ? (
            <img className="card-cover" src={assetUrl(cover)} alt="" aria-hidden="true" loading="lazy" />
          ) : (
            <Art />
          )}
        </div>
        <h2 className="card-title">{title}</h2>
        {snippet && <p className="card-excerpt">{snippet}</p>}
        <p className="card-meta">
          Por {author}
          <br />
          Data: {date}
        </p>
      </a>
      <div className="card-foot">
        <span>{format}</span>
        <span>{desk}</span>
      </div>
    </article>
  )
}

function Updates() {
  return (
    <section className="panel" id="atualizacoes" aria-labelledby="updates-title">
      <h2 className="panel-head" id="updates-title">Últimas atualizações</h2>
      {updates.length > 0 ? (
        <div className="update-list">
          {updates.map((item) => (
            <a className="update" key={item.id} href={`#materia/${item.id}`}>
              <span className="update-number" aria-hidden="true">{item.number}</span>
              <span className="update-body">
                <span className="update-title">{item.title}</span>
                <span className="update-date">{item.date}</span>
              </span>
            </a>
          ))}
        </div>
      ) : (
        <p className="panel-empty">Novas atualizações em breve.</p>
      )}
    </section>
  )
}

function Opinions() {
  return (
    <section className="panel" id="opinioes" aria-labelledby="opinions-title">
      <h2 className="panel-head" id="opinions-title">Opiniões</h2>
      {opinions.length > 0 ? (
        <div className="opinion-list">
          {opinions.map((item) => (
            <a className="opinion" key={item.id} href={`#materia/${item.id}`}>
              <span className="opinion-title">{item.title}</span>
              <span className="opinion-meta">
                Por {item.author}
                <br />
                {item.date}
              </span>
              <span className="opinion-foot">
                <span>{item.format}</span>
                <span>{item.desk}</span>
              </span>
            </a>
          ))}
        </div>
      ) : (
        <p className="panel-empty">Novos textos de opinião em breve.</p>
      )}
    </section>
  )
}

function readRoute() {
  const hash = window.location.hash
  if (hash === '#editor') {
    return { type: 'editor', id: null }
  }
  if (hash.startsWith('#editor/')) {
    return { type: 'editor', id: decodeURIComponent(hash.slice('#editor/'.length)) }
  }
  if (hash === '#materia') {
    return { type: 'article', id: heroArticle?.id || null }
  }
  if (hash.startsWith('#materia/')) {
    return { type: 'article', id: decodeURIComponent(hash.slice('#materia/'.length)) }
  }
  if (hash.startsWith('#categoria/')) {
    return { type: 'category', slug: decodeURIComponent(hash.slice('#categoria/'.length)) }
  }
  return { type: 'home' }
}

function AppContent() {
  const { shellRef, audioTrack } = useMedia()
  const [route, setRoute] = useState(readRoute)

  useEffect(() => {
    const syncRoute = () => setRoute(readRoute())
    window.addEventListener('hashchange', syncRoute)
    return () => window.removeEventListener('hashchange', syncRoute)
  }, [])

  useEffect(() => {
    window.scrollTo(0, 0)
  }, [route.type, route.id, route.slug])

  let pageView
  if (route.type === 'editor') {
    pageView = <EditorPage initialId={route.id} />
  } else if (route.type === 'article') {
    pageView = <ArticlePage id={route.id} />
  } else if (route.type === 'category') {
    pageView = <CategoryPage slug={route.slug} />
  } else {
    pageView = (
      <SiteLayout>
        <main className="layout" id="conteudo">
          {heroArticle ? (
            <article className="hero" id="manchete">
              <div className="hero-art">
                {heroArticle.cover ? (
                  <img
                    className="hero-cover"
                    src={assetUrl(heroArticle.cover)}
                    alt={heroArticle.coverAlt || heroArticle.title}
                  />
                ) : (
                  <HeroArt />
                )}
                <span className="hero-tag">{heroArticle.tag}</span>
              </div>
              <div className="hero-content">
                <h1 className="hero-title">{heroArticle.title}</h1>
                <span className="hero-kicker">{heroArticle.badge}</span>
                {heroArticle.lead && <p className="hero-lead">{heroArticle.lead}</p>}
                <div className="hero-extra">
                  {heroArticle.readTime && (
                    <span className="read-time">{heroArticle.readTime}</span>
                  )}
                  {heroArticle.quote && (
                    <blockquote className="hero-quote">{heroArticle.quote}</blockquote>
                  )}
                </div>
                {heroArticle.openingParagraphs?.length > 0 && (
                  <div className="hero-preview">
                    {heroArticle.openingParagraphs.map((paragraph, idx) => (
                      <p key={idx}>{paragraph}</p>
                    ))}
                  </div>
                )}
                <p className="hero-byline">
                  {heroArticle.author} · {heroArticle.date}
                </p>
                <a className="read-button" href={`#materia/${heroArticle.id}`}>
                  Ler matéria <span className="read-arrow" aria-hidden="true">→</span>
                </a>
              </div>
            </article>
          ) : (
            <article className="hero" id="manchete">
              <div className="hero-art">
                <HeroArt />
                <span className="hero-tag">Redação · RioMundo</span>
              </div>
              <div className="hero-content">
                <h1 className="hero-title">Novas matérias em breve</h1>
                <p className="hero-lead">
                  A redação do RioMundo está atualizando as próximas reportagens e análises.
                </p>
              </div>
            </article>
          )}

          <div className="card-grid" id="destaques">
            {cards.map((card) => (
              <SectionCard key={card.id} {...card} />
            ))}
          </div>

          <aside className="sidebar" aria-label="Atualizações e opiniões">
            <Updates />
            <Opinions />
          </aside>
        </main>
      </SiteLayout>
    )
  }

  return (
    <div
      ref={shellRef}
      className={`app-shell${audioTrack ? ' has-audio-dock' : ''}`}
    >
      {pageView}
      <PersistentMediaHost />
    </div>
  )
}

export default function App() {
  return (
    <MediaProvider>
      <AppContent />
    </MediaProvider>
  )
}
