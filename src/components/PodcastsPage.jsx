import { useMedia } from '../context/MediaContext.jsx'
import { podcastEpisodes } from '../data.js'
import { parseMediaSource } from '../utils/media.js'
import { assetUrl } from '../utils/assets.js'
import SiteLayout from './SiteLayout.jsx'

export default function PodcastsPage() {
  const { audioTrack, audioPlaying, playAudio } = useMedia()

  const buildTrack = (item) => ({
    id: item.id,
    title: item.title,
    author: item.author,
    date: item.date,
    cover: item.cover || '/podcasts.png',
    coverBg: item.coverBg || '#dbe3a5',
    articleId: item.id,
    returnHref: `#materia/${item.id}`,
    src: item.audio || item.src,
    durationLabel: item.audioDuration || item.durationLabel || '',
  })

  return (
    <SiteLayout pageClassName="category-page podcasts-page" activeSlug="podcasts">
      <section className="category" id="conteudo">
        <header className="category-header">
          <a className="back-link" href="#top">← Voltar à capa</a>
          <span className="article-kicker">Categoria · Podcasts</span>
          <h1 className="category-title">Podcasts</h1>
        </header>

        {podcastEpisodes.length === 0 ? (
          <div className="coming-soon-wrap">
            <div className="coming-soon-card">
              <div className="coming-soon-art" style={{ backgroundColor: '#dbe3a5' }}>
                <img
                  src={assetUrl('/podcasts.png')}
                  alt="Podcasts RioMundo em breve"
                />
              </div>
              <div className="coming-soon-body">
                <span className="coming-soon-badge">Em breve</span>
                <h2 className="coming-soon-title">
                  Nossos podcasts entram no ar em breve
                </h2>
                <p className="coming-soon-text">
                  Estamos preparando os primeiros episódios originais do RioMundo, com debates,
                  apuração e conversas sobre o Rio, o Brasil e o mundo.
                </p>
                <a className="read-button" href="#top">
                  ← Voltar para a página inicial
                </a>
              </div>
            </div>
          </div>
        ) : (
          <div className="podcast-list-wrap">
            <ul className="podcast-list" aria-label="Lista de episódios de podcast">
              {podcastEpisodes.map((item) => {
                const isCurrent = Boolean(audioTrack && audioTrack.id === item.id)
                const isPlayingCurrent = isCurrent && audioPlaying
                const parsed = parseMediaSource(item.audio || item.src, 'audio')

                return (
                  <li
                    key={item.id}
                    className={`podcast-row${isCurrent ? ' is-active' : ''}${
                      isPlayingCurrent ? ' is-playing' : ''
                    }`}
                  >
                    <div className="podcast-row-lead">
                      <span className="podcast-ep-num" aria-hidden="true">
                        {item.episodeNumber}
                      </span>

                      <button
                        type="button"
                        className="podcast-play-btn"
                        onClick={() => playAudio(buildTrack(item))}
                        aria-label={
                          isPlayingCurrent ? `Pausar ${item.title}` : `Ouvir ${item.title}`
                        }
                      >
                        {isPlayingCurrent ? '❚❚' : '▶'}
                      </button>

                      <div
                        className="podcast-thumb"
                        style={item.coverBg ? { backgroundColor: item.coverBg } : undefined}
                      >
                        <img
                          src={assetUrl(item.cover || '/podcasts.png')}
                          alt=""
                          aria-hidden="true"
                          loading="lazy"
                        />
                      </div>
                    </div>

                    <div className="podcast-row-body">
                      <div className="podcast-row-top">
                        <span className="media-pill">{parsed.label}</span>
                        {item.audioDuration && (
                          <span className="podcast-duration">{item.audioDuration}</span>
                        )}
                        {isPlayingCurrent && (
                          <span className="podcast-live-label">Tocando agora</span>
                        )}
                      </div>

                      <h2 className="podcast-row-title">
                        <a href={`#materia/${item.id}`}>{item.title}</a>
                      </h2>

                      {item.lead && <p className="podcast-row-summary">{item.lead}</p>}

                      <p className="podcast-row-meta">
                        Por {item.author} · {item.date}
                      </p>
                    </div>

                    <div className="podcast-row-actions">
                      <button
                        type="button"
                        className="podcast-action-play"
                        onClick={() => playAudio(buildTrack(item))}
                      >
                        {isPlayingCurrent ? 'Pausar' : isCurrent ? 'Retomar' : 'Ouvir episódio'}
                      </button>
                      <a className="podcast-action-link" href={`#materia/${item.id}`}>
                        Notas e matéria →
                      </a>
                    </div>
                  </li>
                )
              })}
            </ul>
          </div>
        )}
      </section>
    </SiteLayout>
  )
}
