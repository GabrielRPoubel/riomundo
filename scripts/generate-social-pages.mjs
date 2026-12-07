// Gera páginas HTML estáticas por matéria em dist/materia/<slug>/index.html
// com metatags Open Graph e Twitter/X Card (summary_large_image) para que
// a thumb, o título e a linha fina carreguem automaticamente em formato embed no X,
// WhatsApp, Telegram, Discord e LinkedIn, redirecionando leitores humanos para a SPA.

import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { parseMarkdownArticle } from '../src/utils/markdown.js'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const DEFAULT_ROOT_DIR = path.resolve(__dirname, '..')
const DEFAULT_SITE_URL = 'https://gabrielrpoubel.github.io/riomundo'
const TWITTER_HANDLE = '@rionomundo'

function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

function stripMarkdown(text) {
  return String(text || '')
    .replace(/!\[[^\]]*\]\([^)]+\)/g, '')
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/[*_`>#~]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

function detectMimeType(filePath) {
  const ext = path.extname(filePath || '').toLowerCase()
  if (ext === '.jpg' || ext === '.jpeg') return 'image/jpeg'
  if (ext === '.png') return 'image/png'
  if (ext === '.webp') return 'image/webp'
  if (ext === '.gif') return 'image/gif'
  return ''
}

function readImageDimensions(filePath) {
  try {
    if (!filePath || !fs.existsSync(filePath)) return null
    const buf = fs.readFileSync(filePath)
    if (buf.length < 24) return null

    // PNG: assinatura 89 50 4E 47 0D 0A 1A 0A, IHDR width/height nos bytes 16..24
    if (
      buf[0] === 0x89 &&
      buf[1] === 0x50 &&
      buf[2] === 0x4e &&
      buf[3] === 0x47
    ) {
      const width = buf.readUInt32BE(16)
      const height = buf.readUInt32BE(20)
      return width > 0 && height > 0 ? { width, height } : null
    }

    // GIF: "GIF87a" / "GIF89a"
    if (buf.subarray(0, 3).toString('ascii') === 'GIF') {
      const width = buf.readUInt16LE(6)
      const height = buf.readUInt16LE(8)
      return width > 0 && height > 0 ? { width, height } : null
    }

    // WebP: RIFF....WEBP
    if (
      buf.subarray(0, 4).toString('ascii') === 'RIFF' &&
      buf.subarray(8, 12).toString('ascii') === 'WEBP'
    ) {
      const chunk = buf.subarray(12, 16).toString('ascii')
      if (chunk === 'VP8X' && buf.length >= 30) {
        const width = 1 + buf.readUIntLE(24, 3)
        const height = 1 + buf.readUIntLE(27, 3)
        return { width, height }
      }
      if (chunk === 'VP8 ' && buf.length >= 30) {
        const width = buf.readUInt16LE(26) & 0x3fff
        const height = buf.readUInt16LE(28) & 0x3fff
        return { width, height }
      }
      if (chunk === 'VP8L' && buf.length >= 25) {
        const bits = buf.readUInt32LE(21)
        const width = (bits & 0x3fff) + 1
        const height = ((bits >> 14) & 0x3fff) + 1
        return { width, height }
      }
    }

    // JPEG: FF D8 ... SOFn
    if (buf[0] === 0xff && buf[1] === 0xd8) {
      let offset = 2
      while (offset + 9 < buf.length) {
        if (buf[offset] !== 0xff) {
          offset += 1
          continue
        }
        while (offset < buf.length && buf[offset] === 0xff) {
          offset += 1
        }
        if (offset >= buf.length) break
        const marker = buf[offset]
        offset += 1
        if (marker === 0xd8 || marker === 0xd9 || marker === 0x01 || (marker >= 0xd0 && marker <= 0xd7)) {
          continue
        }
        if (offset + 2 > buf.length) break
        const segmentLength = buf.readUInt16BE(offset)
        if (segmentLength < 2) break
        const isSof =
          (marker >= 0xc0 && marker <= 0xc3) ||
          (marker >= 0xc5 && marker <= 0xc7) ||
          (marker >= 0xc9 && marker <= 0xcb) ||
          (marker >= 0xcd && marker <= 0xcf)
        if (isSof && offset + 7 < buf.length) {
          const height = buf.readUInt16BE(offset + 3)
          const width = buf.readUInt16BE(offset + 5)
          return width > 0 && height > 0 ? { width, height } : null
        }
        offset += segmentLength
      }
    }
  } catch {
    return null
  }
  return null
}

export function resolveSiteUrl(explicitUrl) {
  if (explicitUrl) return String(explicitUrl).replace(/\/+$/, '')
  if (process.env.SITE_URL) return String(process.env.SITE_URL).replace(/\/+$/, '')
  if (process.env.VITE_SITE_URL) return String(process.env.VITE_SITE_URL).replace(/\/+$/, '')
  if (process.env.GITHUB_REPOSITORY && process.env.GITHUB_REPOSITORY.includes('/')) {
    const [owner, repo] = process.env.GITHUB_REPOSITORY.split('/')
    return `https://${owner.toLowerCase()}.github.io/${repo}`
  }
  return DEFAULT_SITE_URL
}

function resolveCoverInfo(article, siteUrl, publicDir) {
  const category = String(article.category || 'rio').toLowerCase()
  const fallbackRel =
    category === 'podcasts'
      ? '/podcasts.png'
      : category === 'entrevistas'
        ? '/Entrevistas.png'
        : '/capa-materia.png'

  const rawCover = String(article.cover || '').trim()
  if (/^https?:\/\//i.test(rawCover)) {
    return {
      url: rawCover,
      mime: detectMimeType(rawCover.split('?')[0]),
      dims: null,
    }
  }

  let relPath = rawCover ? (rawCover.startsWith('/') ? rawCover : `/${rawCover}`) : fallbackRel
  let diskPath = path.join(publicDir, relPath.replace(/^\/+/, ''))

  if (!fs.existsSync(diskPath)) {
    relPath = fallbackRel
    diskPath = path.join(publicDir, relPath.replace(/^\/+/, ''))
  }

  const encodedRel = relPath
    .split('/')
    .map((seg) => encodeURIComponent(seg))
    .join('/')

  return {
    url: `${siteUrl}${encodedRel}`,
    mime: detectMimeType(diskPath),
    dims: readImageDimensions(diskPath),
  }
}

function buildArticleShareHtml(article, { siteUrl, publicDir }) {
  const slug = String(article.id || '').trim()
  const title = String(article.title || slug).trim()
  const fullTitle = `${title} — RioMundo`
  const descriptionSource =
    String(article.lead || '').trim() ||
    stripMarkdown(article.body || '').slice(0, 195) ||
    'RioMundo — uma nova visão do Brasil. Jornalismo, opinião e análise sobre o Rio, o país e o mundo.'
  const description =
    descriptionSource.length > 200
      ? `${descriptionSource.slice(0, 197).trimEnd()}...`
      : descriptionSource

  const shareUrl = `${siteUrl}/materia/${encodeURIComponent(slug)}/`
  const spaRelativeTarget = `../../#materia/${encodeURIComponent(slug)}`
  const cover = resolveCoverInfo(article, siteUrl, publicDir)
  const coverAlt = String(article.coverAlt || title).trim()
  const author = String(article.author || 'Redação Rio Mundo').trim()
  const section = String(article.desk || article.category || 'Brasil').trim()

  const extraImageTags = [
    cover.mime ? `    <meta property="og:image:type" content="${escapeHtml(cover.mime)}" />` : '',
    cover.dims?.width
      ? `    <meta property="og:image:width" content="${cover.dims.width}" />`
      : '',
    cover.dims?.height
      ? `    <meta property="og:image:height" content="${cover.dims.height}" />`
      : '',
  ]
    .filter(Boolean)
    .join('\n')

  return `<!doctype html>
<html lang="pt-BR">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <meta name="theme-color" content="#e1e3ac" />
    <title>${escapeHtml(fullTitle)}</title>
    <meta name="description" content="${escapeHtml(description)}" />
    <link rel="canonical" href="${escapeHtml(shareUrl)}" />
    <link rel="icon" type="image/png" href="../../logo1.png" />

    <!-- Open Graph -->
    <meta property="og:type" content="article" />
    <meta property="og:site_name" content="RioMundo" />
    <meta property="og:locale" content="pt_BR" />
    <meta property="og:url" content="${escapeHtml(shareUrl)}" />
    <meta property="og:title" content="${escapeHtml(title)}" />
    <meta property="og:description" content="${escapeHtml(description)}" />
    <meta property="og:image" content="${escapeHtml(cover.url)}" />
    <meta property="og:image:secure_url" content="${escapeHtml(cover.url)}" />
${extraImageTags ? `${extraImageTags}\n` : ''}    <meta property="og:image:alt" content="${escapeHtml(coverAlt)}" />
    <meta property="article:author" content="${escapeHtml(author)}" />
    <meta property="article:section" content="${escapeHtml(section)}" />

    <!-- X / Twitter Card -->
    <meta name="twitter:card" content="summary_large_image" />
    <meta name="twitter:site" content="${escapeHtml(TWITTER_HANDLE)}" />
    <meta name="twitter:title" content="${escapeHtml(title)}" />
    <meta name="twitter:description" content="${escapeHtml(description)}" />
    <meta name="twitter:image" content="${escapeHtml(cover.url)}" />
    <meta name="twitter:image:alt" content="${escapeHtml(coverAlt)}" />

    <script>
      window.location.replace(${JSON.stringify(spaRelativeTarget)});
    </script>
    <style>
      body {
        margin: 0;
        font-family: system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
        background: #f4f3e8;
        color: #151715;
        display: grid;
        place-items: center;
        min-height: 100vh;
        padding: 24px;
      }
      main {
        max-width: 640px;
        width: 100%;
        background: #fff;
        border: 1px solid #d7d8c2;
        padding: 24px;
      }
      img {
        width: 100%;
        aspect-ratio: 16 / 9;
        object-fit: cover;
        display: block;
        margin-bottom: 16px;
      }
      h1 {
        font-size: 1.4rem;
        line-height: 1.25;
        margin: 0 0 10px;
      }
      p {
        margin: 0 0 16px;
        line-height: 1.5;
        color: #3a3d38;
      }
      a {
        display: inline-block;
        padding: 10px 16px;
        background: #151715;
        color: #f4f3e8;
        text-decoration: none;
        font-weight: 600;
      }
    </style>
  </head>
  <body>
    <main>
      <img src="${escapeHtml(cover.url)}" alt="${escapeHtml(coverAlt)}" />
      <h1>${escapeHtml(title)}</h1>
      <p>${escapeHtml(description)}</p>
      <a href="${escapeHtml(spaRelativeTarget)}">Ler matéria completa no RioMundo</a>
    </main>
  </body>
</html>
`
}

export function generateSocialPages(options = {}) {
  const rootDir = options.rootDir || DEFAULT_ROOT_DIR
  const contentDir = path.join(rootDir, 'src', 'content')
  const publicDir = path.join(rootDir, 'public')
  const distDir = options.distDir || path.join(rootDir, 'dist')
  const siteUrl = resolveSiteUrl(options.siteUrl)

  if (!fs.existsSync(contentDir) || !fs.existsSync(distDir)) {
    return { generated: 0, siteUrl, pages: [] }
  }

  const outBaseDir = path.join(distDir, 'materia')
  fs.rmSync(outBaseDir, { recursive: true, force: true })
  fs.mkdirSync(outBaseDir, { recursive: true })

  const mdFiles = fs.readdirSync(contentDir).filter((file) => file.endsWith('.md'))
  const pages = []

  for (const filename of mdFiles) {
    const raw = fs.readFileSync(path.join(contentDir, filename), 'utf8')
    const fallbackId = filename.replace(/\.md$/i, '')
    const article = parseMarkdownArticle(raw, fallbackId)
    const slug = String(article.id || fallbackId).trim()
    if (!slug) continue

    const targetDir = path.join(outBaseDir, slug)
    fs.mkdirSync(targetDir, { recursive: true })
    const html = buildArticleShareHtml(article, { siteUrl, publicDir })
    const outFile = path.join(targetDir, 'index.html')
    fs.writeFileSync(outFile, html, 'utf8')
    pages.push({
      slug,
      url: `${siteUrl}/materia/${slug}/`,
      file: path.relative(rootDir, outFile),
    })
  }

  return { generated: pages.length, siteUrl, pages }
}

const isDirectRun =
  process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)

if (isDirectRun) {
  const result = generateSocialPages()
  console.log(
    `[social-cards] ${result.generated} página(s) de embed gerada(s) em dist/materia/<slug>/ (${result.siteUrl})`,
  )
}
