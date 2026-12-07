import { useEffect, useState } from 'react'
import { getArticleById } from '../data.js'
import { assetUrl } from '../utils/assets.js'
import { InlineAudioCard, VideoTheaterSlot } from './MediaWidgets.jsx'
import SiteLayout from './SiteLayout.jsx'

function renderInlineMarkdown(text) {
  if (!text) return null
  const parts = text.split(/(\*\*[^*]+\*\*|\*[^*]+\*|\[[^\]]+\]\([^)]+\))/g)
  return parts.map((part, idx) => {
    if (part.startsWith('**') && part.endsWith('**')) {
      return <strong key={idx}>{part.slice(2, -2)}</strong>
    }
    if (part.startsWith('*') && part.endsWith('*')) {
      return <em key={idx}>{part.slice(1, -1)}</em>
    }
    const linkMatch = part.match(/^\[([^\]]+)\]\(([^)]+)\)$/)
    if (linkMatch) {
      return (
        <a key={idx} href={linkMatch[2]} target="_blank" rel="noreferrer">
          {linkMatch[1]}
        </a>
      )
    }
    return part
  })
}

export default function ArticlePage({ id }) {
  const article = getArticleById(id)
  const [progress, setProgress] = useState(0)

  useEffect(() => {
    const updateProgress = () => {
      const scrollable = document.documentElement.scrollHeight - window.innerHeight
      if (scrollable <= 0) {
        setProgress(0)
        return
      }
      const value = Math.min(100, Math.max(0, (window.scrollY / scrollable) * 100))
      setProgress(value)
    }

    updateProgress()
    window.addEventListener('scroll', updateProgress, { passive: true })
    window.addEventListener('resize', updateProgress)
    return () => {
      window.removeEventListener('scroll', updateProgress)
      window.removeEventListener('resize', updateProgress)
    }
  }, [id])

  const videoTrack = article.video
    ? {
        id: article.id,
        title: article.videoTitle || article.title,
        author: article.author,
        date: article.date,
        cover: article.cover,
        coverBg: article.coverBg,
        articleId: article.id,
        returnHref: `#materia/${article.id}`,
        src: article.video,
        durationLabel: article.videoDuration || '',
      }
    : null

  const audioTrack = article.audio
    ? {
        id: article.video ? `${article.id}-audio` : article.id,
        title: article.audioTitle || article.title,
        author: article.author,
        date: article.date,
        cover: article.cover,
        coverBg: article.coverBg,
        articleId: article.id,
        returnHref: `#materia/${article.id}`,
        src: article.audio,
        durationLabel: article.audioDuration || '',
      }
    : null

  return (
    <SiteLayout
      pageClassName="article-page"
      activeSlug={article.category}
      progress={progress}
    >
      <article className="article" id="conteudo">
        <div className="article-body">
          <a className="back-link" href="#top">← Voltar à capa</a>
          <span className="article-kicker">{article.kicker}</span>
          <h1 className="article-title">{article.title}</h1>
          <p className="article-standfirst">{article.lead}</p>
          <p className="article-meta">
            Por {article.author} · {article.date} · {article.readTime}
          </p>

          <hr className="article-divider" />

          {videoTrack ? (
            <figure className="article-cover article-video-figure">
              <VideoTheaterSlot track={videoTrack} />
              <figcaption>{article.caption}</figcaption>
            </figure>
          ) : (
            <figure className="article-cover">
              {article.cover ? (
                <div
                  className={
                    article.coverBg
                      ? 'article-cover-frame is-contained'
                      : 'article-cover-frame'
                  }
                  style={article.coverBg ? { backgroundColor: article.coverBg } : undefined}
                >
                  <img src={assetUrl(article.cover)} alt={article.coverAlt} />
                </div>
              ) : (
                <div className="article-cover-art">
                  <article.Art />
                </div>
              )}
              <figcaption>{article.caption}</figcaption>
            </figure>
          )}

          {audioTrack && <InlineAudioCard track={audioTrack} />}

          {(article.blocks || []).map((block, index) => {
            if (block.type === 'subhead') {
              return block.level === 3 ? (
                <h3 className="article-subhead is-minor" key={index}>
                  {block.text}
                </h3>
              ) : (
                <h2 className="article-subhead" key={index}>
                  {block.text}
                </h2>
              )
            }
            if (block.type === 'pullquote') {
              return (
                <blockquote className="article-pullquote" key={index}>
                  {block.text}
                </blockquote>
              )
            }
            if (block.type === 'list') {
              return (
                <ul className="article-list" key={index}>
                  {block.items.map((item, idx) => (
                    <li key={idx}>{renderInlineMarkdown(item)}</li>
                  ))}
                </ul>
              )
            }
            if (block.type === 'image') {
              return (
                <figure className="article-cover" key={index}>
                  <div className="article-cover-frame">
                    <img src={assetUrl(block.src)} alt={block.alt || ''} />
                  </div>
                  {block.alt && <figcaption>{block.alt}</figcaption>}
                </figure>
              )
            }
            if (block.type === 'audio') {
              return (
                <InlineAudioCard
                  key={index}
                  track={{
                    id: `${article.id}-inline-audio-${index}`,
                    title: block.title || article.title,
                    author: article.author,
                    date: article.date,
                    cover: article.cover,
                    coverBg: article.coverBg,
                    articleId: article.id,
                    returnHref: `#materia/${article.id}`,
                    src: block.src,
                  }}
                />
              )
            }
            if (block.type === 'video') {
              return (
                <div className="article-inline-video" key={index}>
                  <VideoTheaterSlot
                    track={{
                      id: `${article.id}-inline-video-${index}`,
                      title: block.title || article.title,
                      author: article.author,
                      date: article.date,
                      cover: article.cover,
                      coverBg: article.coverBg,
                      articleId: article.id,
                      returnHref: `#materia/${article.id}`,
                      src: block.src,
                    }}
                  />
                </div>
              )
            }
            return <p key={index}>{renderInlineMarkdown(block.text)}</p>
          })}
        </div>
      </article>
    </SiteLayout>
  )
}
