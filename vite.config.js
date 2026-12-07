import crypto from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { generateSocialPages } from './scripts/generate-social-pages.mjs'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const CONTENT_DIR = path.resolve(__dirname, 'src/content')
const PUBLIC_DIR = path.resolve(__dirname, 'public')
const UPLOADS_DIR = path.resolve(PUBLIC_DIR, 'uploads')

const EDITOR_PASSWORD_ENV = process.env.RIOMUNDO_EDITOR_PASSWORD || ''
const EDITOR_PASSWORD_SALT = '916e9c6748426f7ba47b795d065518c7'
const EDITOR_PASSWORD_PBKDF2_HASH =
  '6db10c586d63f9376b5fbf3885450fa59a50f526c890a2703137e8d08817472d'
const EDITOR_PASSWORD_ITERATIONS = 100000
const activeTokens = new Set()

function verifyPassword(candidate) {
  if (typeof candidate !== 'string' || !candidate) return false
  if (EDITOR_PASSWORD_ENV) {
    const a = crypto.createHash('sha256').update(candidate).digest()
    const b = crypto.createHash('sha256').update(EDITOR_PASSWORD_ENV).digest()
    return crypto.timingSafeEqual(a, b)
  }
  const derived = crypto.pbkdf2Sync(
    candidate,
    EDITOR_PASSWORD_SALT,
    EDITOR_PASSWORD_ITERATIONS,
    32,
    'sha256',
  )
  const expected = Buffer.from(EDITOR_PASSWORD_PBKDF2_HASH, 'hex')
  return derived.length === expected.length && crypto.timingSafeEqual(derived, expected)
}

function isRequestAuthorized(req) {
  const token = req.headers['x-editor-token']
  if (typeof token === 'string' && activeTokens.has(token)) return true
  const headerPass = req.headers['x-editor-password']
  if (typeof headerPass === 'string' && verifyPassword(headerPass)) return true
  return false
}

function sanitizeSlug(input) {
  return String(input || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 90)
}

function sanitizeFilename(input) {
  const ext = path.extname(input || '').toLowerCase().replace(/[^.a-z0-9]/g, '')
  const base = sanitizeSlug(path.basename(input || 'arquivo', path.extname(input || ''))) || 'arquivo'
  return `${base}${ext}`
}

function readJsonBody(req, maxBytes = 25 * 1024 * 1024) {
  return new Promise((resolve, reject) => {
    let size = 0
    const chunks = []
    req.on('data', (chunk) => {
      size += chunk.length
      if (size > maxBytes) {
        reject(new Error('Payload muito grande (limite de 25 MB).'))
        req.destroy()
        return
      }
      chunks.push(chunk)
    })
    req.on('end', () => {
      try {
        const raw = Buffer.concat(chunks).toString('utf8')
        resolve(raw ? JSON.parse(raw) : {})
      } catch (err) {
        reject(err)
      }
    })
    req.on('error', reject)
  })
}

function sendJson(res, status, payload) {
  res.statusCode = status
  res.setHeader('Content-Type', 'application/json; charset=utf-8')
  res.end(JSON.stringify(payload))
}

function listPublicAssets() {
  const results = []
  const imageExts = new Set(['.png', '.jpg', '.jpeg', '.webp', '.gif', '.svg'])
  const audioExts = new Set(['.mp3', '.wav', '.ogg', '.m4a', '.aac'])
  const videoExts = new Set(['.mp4', '.webm', '.mov', '.ogv'])

  const scanDir = (dir, urlPrefix) => {
    if (!fs.existsSync(dir)) return
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      if (entry.isDirectory()) continue
      const ext = path.extname(entry.name).toLowerCase()
      const kind = imageExts.has(ext)
        ? 'image'
        : audioExts.has(ext)
          ? 'audio'
          : videoExts.has(ext)
            ? 'video'
            : null
      if (!kind) continue
      results.push({
        name: entry.name,
        url: `${urlPrefix}${entry.name}`,
        kind,
      })
    }
  }

  scanDir(PUBLIC_DIR, '/')
  scanDir(UPLOADS_DIR, '/uploads/')
  return results
}

function rioMundoEditorApiPlugin() {
  return {
    name: 'riomundo-editor-api',
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        if (!req.url || !req.url.startsWith('/api/editor/')) {
          return next()
        }

        const urlObj = new URL(req.url, 'http://localhost')
        const pathname = urlObj.pathname

        try {
          if (req.method === 'GET' && pathname === '/api/editor/status') {
            return sendJson(res, 200, {
              ok: true,
              mode: 'dev-fs',
              authenticated: isRequestAuthorized(req),
              contentDir: 'src/content',
              uploadsDir: 'public/uploads',
            })
          }

          if (req.method === 'POST' && pathname === '/api/editor/auth') {
            const body = await readJsonBody(req)
            if (!verifyPassword(body.password)) {
              return sendJson(res, 401, { ok: false, error: 'Senha incorreta.' })
            }
            const token = crypto.randomBytes(24).toString('hex')
            activeTokens.add(token)
            return sendJson(res, 200, { ok: true, token })
          }

          if (req.method === 'POST' && pathname === '/api/editor/logout') {
            const token = req.headers['x-editor-token']
            if (typeof token === 'string') activeTokens.delete(token)
            return sendJson(res, 200, { ok: true })
          }

          // Todos os endpoints de leitura/escrita do editor exigem autenticação
          if (!isRequestAuthorized(req)) {
            return sendJson(res, 401, { ok: false, error: 'Acesso não autorizado. Faça login.' })
          }

          if (req.method === 'GET' && pathname === '/api/editor/assets') {
            return sendJson(res, 200, { ok: true, assets: listPublicAssets() })
          }

          if (req.method === 'GET' && pathname === '/api/editor/posts') {
            fs.mkdirSync(CONTENT_DIR, { recursive: true })
            const files = fs
              .readdirSync(CONTENT_DIR)
              .filter((f) => f.endsWith('.md'))
              .map((filename) => {
                const fullPath = path.join(CONTENT_DIR, filename)
                const stat = fs.statSync(fullPath)
                return {
                  id: filename.replace(/\.md$/i, ''),
                  filename,
                  updatedAt: stat.mtime.toISOString(),
                  markdown: fs.readFileSync(fullPath, 'utf8'),
                }
              })
              .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
            return sendJson(res, 200, { ok: true, posts: files })
          }

          if (req.method === 'POST' && pathname === '/api/editor/posts') {
            const body = await readJsonBody(req)
            const slug = sanitizeSlug(body.id)
            if (!slug) {
              return sendJson(res, 400, { ok: false, error: 'Endereço da matéria inválido.' })
            }
            if (typeof body.markdown !== 'string' || !body.markdown.trim()) {
              return sendJson(res, 400, { ok: false, error: 'O texto da publicação está vazio.' })
            }

            fs.mkdirSync(CONTENT_DIR, { recursive: true })
            const targetPath = path.join(CONTENT_DIR, `${slug}.md`)
            fs.writeFileSync(targetPath, body.markdown, 'utf8')

            return sendJson(res, 200, {
              ok: true,
              id: slug,
              path: `src/content/${slug}.md`,
              url: `/#materia/${slug}`,
            })
          }

          if (req.method === 'DELETE' && pathname.startsWith('/api/editor/posts/')) {
            const rawId = decodeURIComponent(pathname.slice('/api/editor/posts/'.length))
            const slug = sanitizeSlug(rawId)
            const targetPath = path.join(CONTENT_DIR, `${slug}.md`)
            if (!slug || !fs.existsSync(targetPath)) {
              return sendJson(res, 404, { ok: false, error: 'Publicação não encontrada.' })
            }
            fs.unlinkSync(targetPath)
            return sendJson(res, 200, { ok: true, id: slug })
          }

          if (req.method === 'POST' && pathname === '/api/editor/upload') {
            const body = await readJsonBody(req)
            const safeName = sanitizeFilename(body.filename || 'upload.png')
            const dataBase64 = String(body.dataBase64 || '').replace(/^data:[^;]+;base64,/, '')
            if (!dataBase64) {
              return sendJson(res, 400, { ok: false, error: 'Arquivo vazio.' })
            }
            fs.mkdirSync(UPLOADS_DIR, { recursive: true })
            const buffer = Buffer.from(dataBase64, 'base64')
            const targetPath = path.join(UPLOADS_DIR, safeName)
            fs.writeFileSync(targetPath, buffer)
            return sendJson(res, 200, {
              ok: true,
              filename: safeName,
              url: `/uploads/${safeName}`,
            })
          }

          return sendJson(res, 404, { ok: false, error: 'Recurso não encontrado.' })
        } catch (err) {
          return sendJson(res, 500, {
            ok: false,
            error: err instanceof Error ? err.message : 'Erro interno no editor.',
          })
        }
      })
    },
  }
}

function rioMundoSocialCardsPlugin() {
  let outDir = path.resolve(__dirname, 'dist')
  return {
    name: 'riomundo-social-cards',
    configResolved(config) {
      outDir = path.resolve(config.root, config.build.outDir)
    },
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        if (!req.url) return next()
        const match = req.url.match(/^\/(?:[^/]+\/)?materia\/([^/?#]+)\/?(?:\?.*)?$/)
        if (match) {
          const slug = decodeURIComponent(match[1])
          res.statusCode = 302
          res.setHeader('Location', `/#materia/${encodeURIComponent(slug)}`)
          res.end()
          return
        }
        next()
      })
    },
    closeBundle() {
      const result = generateSocialPages({ rootDir: __dirname, distDir: outDir })
      console.log(
        `[riomundo-social-cards] ${result.generated} página(s) de embed X/OG gerada(s) em ${path.relative(__dirname, path.join(outDir, 'materia'))} (${result.siteUrl})`,
      )
    },
  }
}

export default defineConfig({
  base: process.env.VITE_BASE_PATH || './',
  plugins: [react(), rioMundoEditorApiPlugin(), rioMundoSocialCardsPlugin()],
})
