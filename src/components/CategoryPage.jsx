import { categories, publications } from '../data.js'
import { assetUrl } from '../utils/assets.js'
import EntrevistasPage from './EntrevistasPage.jsx'
import PodcastsPage from './PodcastsPage.jsx'
import SiteLayout from './SiteLayout.jsx'

export default function CategoryPage({ slug }) {
  if (slug === 'podcasts') return <PodcastsPage />
  if (slug === 'entrevistas') return <EntrevistasPage />

  const category = categories.find((item) => item.slug === slug) ?? categories[0]
  const items = publications.filter((item) => item.category === category.slug)

  return (
    <SiteLayout pageClassName="category-page" activeSlug={category.slug}>
      <section className="category" id="conteudo">
        <header className="category-header">
          <a className="back-link" href="#top">← Voltar à capa</a>
          <span className="article-kicker">Categoria · {category.label}</span>
          <h1 className="category-title">{category.label}</h1>
        </header>

        {items.length === 0 ? (
          <div className="coming-soon-wrap">
            <div className="coming-soon-card is-compact">
              <div className="coming-soon-body">
                <span className="coming-soon-badge">Em breve</span>
                <h2 className="coming-soon-title">
                  Novas publicações de {category.label} em breve
                </h2>
                <p className="coming-soon-text">
                  Ainda não há matérias publicadas nesta editoria. Acompanhe a capa para ver as
                  últimas atualizações da redação.
                </p>
                <a className="read-button" href="#top">
                  ← Voltar para a página inicial
                </a>
              </div>
            </div>
          </div>
        ) : (
          <div className="category-grid">
            {items.map((item) => (
              <article className="card" key={item.id}>
                <div className="card-head">
                  <span>{item.label}</span>
                  <span className="card-head-dash" aria-hidden="true">—</span>
                </div>
                <a className="card-link" href={`#materia/${item.id}`}>
                  <div
                    className="card-art"
                    style={item.coverBg ? { backgroundColor: item.coverBg } : undefined}
                  >
                    {item.cover ? (
                      <img
                        className="card-cover"
                        src={assetUrl(item.cover)}
                        alt=""
                        aria-hidden="true"
                        loading="lazy"
                      />
                    ) : (
                      <item.Art />
                    )}
                  </div>
                  <h2 className="card-title">{item.title}</h2>
                  {(item.excerpt || item.lead) && (
                    <p className="card-excerpt">{item.excerpt || item.lead}</p>
                  )}
                  <p className="card-meta">
                    Por {item.author}
                    <br />
                    Data: {item.date}
                  </p>
                </a>
                <div className="card-foot">
                  <span>{item.format}</span>
                  <span>{item.desk}</span>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </SiteLayout>
  )
}
