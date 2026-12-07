import {
  CircleArt,
  TrianglesArt,
  TrianglePanelArt,
  EyeArt,
  HeroArt,
} from './components/Artworks.jsx'
import { parseMarkdownArticle } from './utils/markdown.js'

export const categories = [
  { slug: 'rio', label: 'Rio' },
  { slug: 'brasil', label: 'Brasil' },
  { slug: 'mundo', label: 'Mundo' },
  { slug: 'opiniao', label: 'Opinião' },
  { slug: 'podcasts', label: 'Podcasts' },
  { slug: 'entrevistas', label: 'Entrevistas' },
]

export const sections = categories.map((category) => ({
  slug: category.slug,
  label: category.label,
  href: `#categoria/${category.slug}`,
}))

const arts = [CircleArt, TrianglesArt, TrianglePanelArt, EyeArt]

function parseBrDate(dateStr) {
  const match = String(dateStr || '').match(/^(\d{2})\/(\d{2})\/(\d{4})/)
  if (!match) return 0
  return new Date(Number(match[3]), Number(match[2]) - 1, Number(match[1])).getTime()
}

// Carrega automaticamente apenas os arquivos .md reais em src/content/
const rawMarkdownModules = import.meta.glob('./content/**/*.md', {
  query: '?raw',
  import: 'default',
  eager: true,
})

export const markdownArticles = Object.entries(rawMarkdownModules)
  .map(([path, raw]) => {
    const filename = path.split('/').pop().replace(/\.md$/i, '')
    return parseMarkdownArticle(raw, filename)
  })
  .sort((a, b) => {
    if (Boolean(a.featured) !== Boolean(b.featured)) {
      return a.featured ? -1 : 1
    }
    const diff = parseBrDate(b.date) - parseBrDate(a.date)
    if (diff !== 0) return diff
    return String(a.id).localeCompare(String(b.id))
  })

const markdownById = new Map(markdownArticles.map((article) => [article.id, article]))

function stripInlineMarkdown(text) {
  return String(text || '')
    .replace(/!\[[^\]]*\]\([^)]+\)/g, '')
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/[*_`>#~]+/g, '')
    .replace(/\s+/g, ' ')
    .trim()
}

function extractOpeningParagraphs(md, maxParagraphs = 3, maxChars = 900) {
  const leadNorm = stripInlineMarkdown(md.lead || '').toLowerCase()
  const paragraphs = (md.blocks || [])
    .filter((block) => block.type === 'paragraph' && block.text)
    .map((block) => stripInlineMarkdown(block.text))
    .filter((text) => text && !/^com informações/i.test(text))
    .filter((text) => !leadNorm || text.toLowerCase() !== leadNorm)

  const selected = []
  let total = 0
  for (const para of paragraphs) {
    if (selected.length >= maxParagraphs) break
    const remaining = maxChars - total
    if (remaining < 90 && selected.length > 0) break
    if (para.length > remaining) {
      selected.push(`${para.slice(0, Math.max(80, remaining - 1)).trimEnd()}…`)
      break
    }
    selected.push(para)
    total += para.length
  }
  return selected
}

function extractOpeningText(md) {
  const paragraphs = (md.blocks || [])
    .filter((block) => block.type === 'paragraph' && block.text)
    .map((block) => stripInlineMarkdown(block.text))
    .filter((text) => text && !/^com informações/i.test(text))

  if (paragraphs.length > 0) {
    const joined = paragraphs.slice(0, 2).join(' ')
    return joined.length > 420 ? `${joined.slice(0, 417).trimEnd()}…` : joined
  }
  return stripInlineMarkdown(md.lead || '')
}

function toPublicationItem(md, index) {
  const categoryObj = categories.find((c) => c.slug === md.category) || categories[0]
  const isPodcast = categoryObj.slug === 'podcasts'
  const isInterview = categoryObj.slug === 'entrevistas'
  const cover = md.cover || (isPodcast ? '/podcasts.png' : isInterview ? '/Entrevistas.png' : null)

  return {
    ...md,
    id: md.id,
    category: categoryObj.slug,
    episodeNumber: String(index + 1).padStart(2, '0'),
    label: categoryObj.label,
    tag: md.tag || `${md.format || 'Hardnews'} · ${categoryObj.label}`,
    badge: md.badge || md.kicker || categoryObj.label,
    kicker: md.kicker || `${md.format || 'Hardnews'} · ${categoryObj.label}`,
    title: md.title || md.id,
    lead: md.lead || '',
    excerpt: extractOpeningText(md),
    openingParagraphs: extractOpeningParagraphs(md),
    quote: md.quote || '',
    author: md.author || 'Redação Rio Mundo',
    date: md.date || '',
    readTime: md.readTime || '3 min de leitura',
    format: md.format || categoryObj.label,
    desk: md.desk || categoryObj.label,
    cover,
    coverAlt: md.coverAlt || md.title || '',
    coverBg: md.coverBg || (isPodcast ? '#dbe3a5' : isInterview ? '#d7e59e' : undefined),
    caption: md.caption || 'Redação Rio Mundo.',
    Art: cover ? null : arts[index % arts.length],
    audio: md.audio || null,
    audioTitle: md.audioTitle || md.title,
    audioDuration: md.audioDuration || '',
    video: md.video || null,
    videoTitle: md.videoTitle || md.title,
    videoDuration: md.videoDuration || '',
    fromMarkdown: true,
  }
}

export const publications = markdownArticles.map((md, idx) => toPublicationItem(md, idx))

export const podcastEpisodes = publications.filter((item) => item.category === 'podcasts')
export const interviewVideos = publications.filter((item) => item.category === 'entrevistas')

const editorialPublications = publications.filter(
  (item) => item.category !== 'podcasts' && item.category !== 'entrevistas',
)

export const heroArticle =
  editorialPublications.find((article) => article.featured) ||
  editorialPublications[0] ||
  publications[0] ||
  null

export const cards = editorialPublications
  .filter((item) => !heroArticle || item.id !== heroArticle.id)
  .slice(0, 4)

export const updates = editorialPublications.slice(0, 5).map((item, idx) => ({
  id: item.id,
  category: item.category,
  number: String(idx + 1).padStart(2, '0'),
  title: item.title,
  date: item.date,
  author: item.author,
  format: item.format,
  desk: item.desk,
}))

export const opinions = publications
  .filter((item) => item.category === 'opiniao')
  .slice(0, 4)

export function getArticleById(id) {
  const md = (id && markdownById.get(id)) || (heroArticle && markdownById.get(heroArticle.id))
  if (md) {
    const pub = publications.find((p) => p.id === md.id) || toPublicationItem(md, 0)
    return {
      ...pub,
      Art: pub.cover ? null : HeroArt,
    }
  }

  return {
    id: 'em-breve',
    category: null,
    kicker: 'Redação · RioMundo',
    title: 'Novas matérias em breve',
    lead: 'A redação está preparando as próximas publicações do portal RioMundo.',
    author: 'Redação Rio Mundo',
    date: '',
    readTime: '',
    cover: null,
    coverAlt: '',
    Art: HeroArt,
    caption: 'RioMundo — Uma nova visão do Brasil.',
    audio: null,
    video: null,
    blocks: [],
  }
}
