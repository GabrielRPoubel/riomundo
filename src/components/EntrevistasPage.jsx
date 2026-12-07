import { useEffect, useState } from 'react'
import { useMedia } from '../context/MediaContext.jsx'
import { interviewVideos } from '../data.js'
import { parseMediaSource } from '../utils/media.js'
import { assetUrl } from '../utils/assets.js'
import { VideoTheaterSlot } from './MediaWidgets.jsx'
import SiteLayout from './SiteLayout.jsx'

export default function EntrevistasPage() {
  const {
    videoTrack,
    videoPlaying,
    videoForceFloating,
    setVideoForceFloating,
    playVideo,
  } = useMedia()

  const [selectedId, setSelectedId] = useState(() => {
    if (videoTrack && interviewVideos.some((v) => v.id === videoTrack.id)) {
      return videoTrack.id
    }
    return interviewVideos[0]?.id || ''
  })

  useEffect(() => {
    if (videoTrack && !videoForceFloating) {
      const exists = interviewVideos.some((v) => v.id === videoTrack.id)
      if (exists) {
        setSelectedId(videoTrack.id)
      }
    }
  }, [videoTrack?.id, videoForceFloating])

  if (interviewVideos.length === 0) {
    return (
      <SiteLayout pageClassName="category-page entrevistas-page" activeSlug="entrevistas">
        <section className="category" id="conteudo">
          <header className="category-header">
            <a className="back-link" href="#top">← Voltar à capa</a>
            <span className="article-kicker">Categoria · Entrevistas</span>
            <h1 className="category-title">Entrevistas</h1>
          </header>

          <div className="coming-soon-wrap">
            <div className="coming-soon-card">
              <div className="coming-soon-art" style={{ backgroundColor: '#d7e59e' }}>
                <img
                  src={assetUrl('/Entrevistas.png')}
                  alt="Entrevistas RioMundo em breve"
                />
              </div>
              <div className="coming-soon-body">
                <span className="coming-soon-badge">Em breve</span>
                <h2 className="coming-soon-title">
                  Nossas entrevistas em vídeo chegam em breve
                </h2>
                <p className="coming-soon-text">
                  Estamos produzindo conversas especiais em vídeo com lideranças, pesquisadores e
                  nomes que ajudam a pensar o presente e o futuro do Rio e do Brasil.
                </p>
                <a className="read-button" href="#top">
                  ← Voltar para a página inicial
                </a>
              </div>
            </div>
          </div>
        </section>
      </SiteLayout>
    )
  }

  const selected = interviewVideos.find((item) => item.id === selectedId) || interviewVideos[0]

  const buildTrack = (item) => ({
    id: item.id,
    title: item.title,
    author: item.author,
    date: item.date,
    cover: item.cover || '/Entrevistas.png',
    coverBg: item.coverBg || '#d7e59e',
    articleId: item.id,
    returnHref: '#categoria/entrevistas',
    src: item.video || item.src,
    durationLabel: item.videoDuration || item.durationLabel || '',
  })

  const activeTrack = buildTrack(selected)
  const isSelectedPlaying = Boolean(videoTrack && videoTrack.id === selected.id && videoPlaying)
  const isSelectedActive = Boolean(videoTrack && videoTrack.id === selected.id)
  const parsed = parseMediaSource(activeTrack.src, 'video')

  const handleSelectAndPlay = (item) => {
    setSelectedId(item.id)
    setVideoForceFloating(false)
    playVideo(buildTrack(item), { dock: true })
  }

  return (
    <SiteLayout pageClassName="category-page entrevistas-page" activeSlug="entrevistas">
      <section className="category" id="conteudo">
        <header className="category-header">
          <a className="back-link" href="#top">← Voltar à capa</a>
          <span className="article-kicker">Categoria · Entrevistas</span>
          <h1 className="category-title">Entrevistas</h1>
        </header>

        <div className="video-hub">
          <div className="video-main">
            <VideoTheaterSlot track={activeTrack} />

            <div className="video-info-panel">
              <div className="video-info-tags">
                <span className="media-pill">{parsed.label}</span>
                {selected.videoDuration && (
                  <span className="video-duration-tag">{selected.videoDuration}</span>
                )}
                {isSelectedPlaying && (
                  <span className="podcast-live-label">Em reprodução</span>
                )}
              </div>

              <h2 className="video-info-title">{selected.title}</h2>
              {selected.lead && <p className="video-info-lead">{selected.lead}</p>}

              <div className="video-info-footer">
                <p className="video-info-meta">
                  Por {selected.author} · {selected.date}
                </p>

                <div className="video-info-actions">
                  <button
                    type="button"
                    className="read-button video-primary-btn"
                    onClick={() => {
                      if (isSelectedActive && videoForceFloating) {
                        setVideoForceFloating(false)
                      } else {
                        playVideo(activeTrack, { dock: true })
                      }
                    }}
                  >
                    {isSelectedPlaying
                      ? 'Pausar entrevista'
                      : isSelectedActive
                        ? 'Retomar vídeo'
                        : 'Assistir agora'}
                  </button>

                  <a className="video-article-link" href={`#materia/${selected.id}`}>
                    Ler matéria completa →
                  </a>
                </div>
              </div>
            </div>
          </div>

          <aside className="video-queue" aria-label="Fila de entrevistas">
            <h2 className="panel-head">Próximas entrevistas</h2>
            <ul className="video-queue-list">
              {interviewVideos.map((item, idx) => {
                const isSelected = item.id === selected.id
                const isLive = Boolean(videoTrack && videoTrack.id === item.id)
                const itemParsed = parseMediaSource(item.video || item.src, 'video')

                return (
                  <li key={item.id}>
                    <button
                      type="button"
                      className={`video-queue-item${isSelected ? ' is-selected' : ''}${
                        isLive ? ' is-live' : ''
                      }`}
                      onClick={() => handleSelectAndPlay(item)}
                    >
                      <div
                        className="video-queue-thumb"
                        style={item.coverBg ? { backgroundColor: item.coverBg } : undefined}
                      >
                        <img
                          src={assetUrl(item.cover || '/Entrevistas.png')}
                          alt=""
                          aria-hidden="true"
                          loading="lazy"
                        />
                        <span className="video-queue-badge">
                          {isLive ? (videoPlaying ? 'NO AR' : 'PAUSA') : item.videoDuration || `0${idx + 1}`}
                        </span>
                      </div>

                      <div className="video-queue-meta">
                        <span className="video-queue-source">{itemParsed.label}</span>
                        <span className="video-queue-title">{item.title}</span>
                        <span className="video-queue-author">
                          {item.author} · {item.date}
                        </span>
                      </div>
                    </button>
                  </li>
                )
              })}
            </ul>
          </aside>
        </div>
      </section>
    </SiteLayout>
  )
}
