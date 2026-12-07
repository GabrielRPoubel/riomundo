// Pipeline bidirecional de Markdown (.md) + Frontmatter para o RioMundo.
// Usado pelo site, pelo RioMundo Studio (/#editor) e pela CLI headless (scripts/publish.mjs).

export const VALID_CATEGORIES = ['rio', 'brasil', 'mundo', 'opiniao', 'podcasts', 'entrevistas']

const CATEGORY_LABELS = {
  rio: 'Rio',
  brasil: 'Brasil',
  mundo: 'Mundo',
  opiniao: 'Opinião',
  podcasts: 'Podcasts',
  entrevistas: 'Entrevistas',
}

export const ARTICLE_FRONTMATTER_SCHEMA = {
  required: ['id', 'title', 'category', 'author', 'date'],
  optional: [
    'kicker',
    'badge',
    'tag',
    'lead',
    'quote',
    'readTime',
    'format',
    'desk',
    'cover',
    'coverAlt',
    'coverBg',
    'caption',
    'featured',
    'audio',
    'audioTitle',
    'audioDuration',
    'video',
    'videoTitle',
    'videoDuration',
  ],
}

export function slugifyId(input) {
  return String(input || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 90)
}

export function formatTodayBr() {
  const now = new Date()
  const dd = String(now.getDate()).padStart(2, '0')
  const mm = String(now.getMonth() + 1).padStart(2, '0')
  const yyyy = now.getFullYear()
  return `${dd}/${mm}/${yyyy}`
}

function unquote(value) {
  const trimmed = value.trim()
  if (
    (trimmed.startsWith('"') && trimmed.endsWith('"')) ||
    (trimmed.startsWith("'") && trimmed.endsWith("'"))
  ) {
    return trimmed.slice(1, -1).replace(/\\"/g, '"')
  }
  if (trimmed === 'true') return true
  if (trimmed === 'false') return false
  return trimmed
}

export function parseFrontmatter(raw) {
  const normalized = String(raw || '').replace(/\r\n/g, '\n')
  if (!normalized.startsWith('---\n')) {
    return { data: {}, content: normalized.trim() }
  }

  const endIndex = normalized.indexOf('\n---\n', 4)
  if (endIndex === -1) {
    const endAtEof = normalized.endsWith('\n---') ? normalized.length - 4 : -1
    if (endAtEof === -1) return { data: {}, content: normalized.trim() }
    const headerOnly = normalized.slice(4, endAtEof)
    const data = {}
    for (const line of headerOnly.split('\n')) {
      const trimmed = line.trim()
      if (!trimmed || trimmed.startsWith('#')) continue
      const sep = trimmed.indexOf(':')
      if (sep === -1) continue
      const key = trimmed.slice(0, sep).trim()
      const value = trimmed.slice(sep + 1)
      if (key) data[key] = unquote(value)
    }
    return { data, content: '' }
  }

  const headerBlock = normalized.slice(4, endIndex)
  const content = normalized.slice(endIndex + 5).trim()
  const data = {}

  for (const line of headerBlock.split('\n')) {
    const trimmed = line.trim()
    if (!trimmed || trimmed.startsWith('#')) continue
    const sep = trimmed.indexOf(':')
    if (sep === -1) continue
    const key = trimmed.slice(0, sep).trim()
    const value = trimmed.slice(sep + 1)
    if (key) data[key] = unquote(value)
  }

  return { data, content }
}

export function parseMarkdownBlocks(content) {
  const lines = String(content || '').replace(/\r\n/g, '\n').split('\n')
  const blocks = []
  let paragraphBuffer = []
  let listBuffer = []

  const flushParagraph = () => {
    if (paragraphBuffer.length > 0) {
      blocks.push({ type: 'paragraph', text: paragraphBuffer.join(' ').trim() })
      paragraphBuffer = []
    }
  }

  const flushList = () => {
    if (listBuffer.length > 0) {
      blocks.push({ type: 'list', items: [...listBuffer] })
      listBuffer = []
    }
  }

  for (const rawLine of lines) {
    const line = rawLine.trim()

    if (!line) {
      flushParagraph()
      flushList()
      continue
    }

    const mediaDirective = line.match(/^::(audio|video)\[([^\]]+)\](?:\{([^}]+)\})?$/)
    if (mediaDirective) {
      flushParagraph()
      flushList()
      blocks.push({
        type: mediaDirective[1],
        src: mediaDirective[2].trim(),
        title: mediaDirective[3]?.trim() || '',
      })
      continue
    }

    if (line.startsWith('## ')) {
      flushParagraph()
      flushList()
      blocks.push({ type: 'subhead', text: line.slice(3).trim() })
      continue
    }

    if (line.startsWith('### ')) {
      flushParagraph()
      flushList()
      blocks.push({ type: 'subhead', level: 3, text: line.slice(4).trim() })
      continue
    }

    if (line.startsWith('> ')) {
      flushParagraph()
      flushList()
      blocks.push({ type: 'pullquote', text: line.slice(2).trim() })
      continue
    }

    if (line.startsWith('- ') || line.startsWith('* ')) {
      flushParagraph()
      listBuffer.push(line.slice(2).trim())
      continue
    }

    const imageMatch = line.match(/^!\[([^\]]*)\]\(([^)]+)\)$/)
    if (imageMatch) {
      flushParagraph()
      flushList()
      blocks.push({
        type: 'image',
        alt: imageMatch[1].trim(),
        src: imageMatch[2].trim(),
      })
      continue
    }

    flushList()
    paragraphBuffer.push(line)
  }

  flushParagraph()
  flushList()

  return blocks
}

export function blocksToMarkdownBody(blocks = []) {
  const lines = []
  for (const block of blocks) {
    if (block.type === 'subhead') {
      lines.push(`${block.level === 3 ? '###' : '##'} ${block.text}`, '')
    } else if (block.type === 'pullquote') {
      lines.push(`> ${block.text}`, '')
    } else if (block.type === 'list') {
      for (const item of block.items || []) {
        lines.push(`- ${item}`)
      }
      lines.push('')
    } else if (block.type === 'image') {
      lines.push(`![${block.alt || ''}](${block.src})`, '')
    } else if (block.type === 'audio' || block.type === 'video') {
      const label = block.title ? `{${block.title}}` : ''
      lines.push(`::${block.type}[${block.src}]${label}`, '')
    } else if (block.text) {
      lines.push(block.text, '')
    }
  }
  return lines.join('\n').trim()
}

export function parseMarkdownArticle(raw, fallbackId = 'artigo') {
  const { data, content } = parseFrontmatter(raw)
  const blocks = parseMarkdownBlocks(content)

  return {
    ...data,
    id: data.id || fallbackId,
    featured: Boolean(data.featured),
    body: content,
    blocks,
    rawMarkdown: raw,
  }
}

export function estimateReadTime(bodyText, fallback = '5 min de leitura') {
  const words = String(bodyText || '')
    .trim()
    .split(/\s+/)
    .filter(Boolean).length
  if (words < 20) return fallback
  const mins = Math.max(1, Math.round(words / 180))
  return `${mins} min de leitura`
}

export function normalizeDraftForPublish(draft) {
  const category = VALID_CATEGORIES.includes(draft.category) ? draft.category : 'rio'
  const categoryLabel = CATEGORY_LABELS[category]
  const title = String(draft.title || '').trim()
  const id = slugifyId(draft.id || title)
  const body =
    typeof draft.body === 'string' && draft.body.trim()
      ? draft.body.trim()
      : blocksToMarkdownBody(draft.blocks || [])

  const isPodcast = category === 'podcasts'
  const isInterview = category === 'entrevistas'

  const format =
    String(draft.format || '').trim() ||
    (isPodcast ? 'Podcast' : isInterview ? 'Entrevista' : category === 'opiniao' ? 'Opinião' : 'Reportagem')

  const desk = String(draft.desk || '').trim() || categoryLabel
  const kicker = String(draft.kicker || '').trim() || `${format} · ${desk}`
  const readTime =
    String(draft.readTime || '').trim() ||
    (isPodcast && draft.audioDuration
      ? `${draft.audioDuration} de áudio`
      : isInterview && draft.videoDuration
        ? `${draft.videoDuration} de vídeo`
        : estimateReadTime(body))

  return {
    id,
    title,
    category,
    tag: String(draft.tag || '').trim() || (draft.featured ? `Editorial · ${categoryLabel}` : ''),
    kicker,
    badge: String(draft.badge || '').trim() || (draft.featured ? categoryLabel : ''),
    lead: String(draft.lead || '').trim(),
    quote: String(draft.quote || '').trim(),
    author: String(draft.author || '').trim() || 'Redação RioMundo',
    date: String(draft.date || '').trim() || formatTodayBr(),
    readTime,
    format,
    desk,
    cover: String(draft.cover || '').trim(),
    coverAlt: String(draft.coverAlt || '').trim() || (draft.cover ? title : ''),
    coverBg: String(draft.coverBg || '').trim(),
    caption: String(draft.caption || '').trim(),
    featured: Boolean(draft.featured),
    audio: String(draft.audio || '').trim(),
    audioTitle: String(draft.audioTitle || '').trim(),
    audioDuration: String(draft.audioDuration || '').trim(),
    video: String(draft.video || '').trim(),
    videoTitle: String(draft.videoTitle || '').trim(),
    videoDuration: String(draft.videoDuration || '').trim(),
    body,
    blocks: parseMarkdownBlocks(body),
  }
}

function formatFrontmatterValue(value) {
  if (typeof value === 'boolean') return value ? 'true' : 'false'
  const str = String(value ?? '').replace(/\r?\n/g, ' ').trim()
  if (/[:#"'{}[\],&*?|><!%@`]|^\s|\s$/.test(str)) {
    return `"${str.replace(/"/g, '\\"')}"`
  }
  return str
}

// Serializa um objeto de matéria de volta para um arquivo .md limpo.
export function serializeMarkdownArticle(article) {
  const frontmatterKeys = [
    ...ARTICLE_FRONTMATTER_SCHEMA.required,
    ...ARTICLE_FRONTMATTER_SCHEMA.optional,
  ]

  const lines = ['---']
  for (const key of frontmatterKeys) {
    const val = article[key]
    if (val === undefined || val === null || val === '') continue
    if (key === 'featured' && !val) continue
    lines.push(`${key}: ${formatFrontmatterValue(val)}`)
  }
  lines.push('---', '')

  const bodyContent =
    typeof article.body === 'string' && article.body.trim()
      ? article.body.trim()
      : blocksToMarkdownBody(article.blocks || [])

  if (bodyContent) {
    lines.push(bodyContent)
  }

  return `${lines.join('\n').trim()}\n`
}
