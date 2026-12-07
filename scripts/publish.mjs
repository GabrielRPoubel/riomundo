#!/usr/bin/env node
// CLI headless para publicação e edição de matérias, podcasts e vídeos em src/content/*.md.
// Otimizado para agentes de IA e automações, usando o mesmo schema do RioMundo Studio.
//
// Uso:
//   node scripts/publish.mjs --list
//   node scripts/publish.mjs --schema
//   node scripts/publish.mjs --json caminho/post.json
//   echo '{"title":"...","category":"rio","body":"..."}' | node scripts/publish.mjs --stdin
//   node scripts/publish.mjs --delete slug-da-materia

import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import {
  ARTICLE_FRONTMATTER_SCHEMA,
  normalizeDraftForPublish,
  parseMarkdownArticle,
  serializeMarkdownArticle,
  slugifyId,
} from '../src/utils/markdown.js'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const ROOT_DIR = path.resolve(__dirname, '..')
const CONTENT_DIR = path.join(ROOT_DIR, 'src', 'content')

function getArg(flag) {
  const index = process.argv.indexOf(flag)
  if (index === -1) return null
  return process.argv[index + 1] ?? true
}

function readStdin() {
  return new Promise((resolve, reject) => {
    const chunks = []
    process.stdin.on('data', (c) => chunks.push(c))
    process.stdin.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')))
    process.stdin.on('error', reject)
  })
}

async function main() {
  if (process.argv.includes('--schema')) {
    console.log(
      JSON.stringify(
        {
          schema: ARTICLE_FRONTMATTER_SCHEMA,
          categories: ['rio', 'brasil', 'mundo', 'opiniao', 'podcasts', 'entrevistas'],
          example: {
            id: 'nova-materia-rio',
            title: 'Título da matéria',
            category: 'rio',
            kicker: 'Reportagem · Rio',
            lead: 'Linha fina explicativa.',
            author: 'Redação RioMundo',
            date: '07/12/2026',
            cover: '/capa-materia.png',
            audio: 'https://open.spotify.com/episode/...',
            video: 'https://www.youtube.com/watch?v=...',
            body: '## Abertura\n\nPrimeiro parágrafo em Markdown.',
          },
        },
        null,
        2,
      ),
    )
    return
  }

  if (process.argv.includes('--list')) {
    fs.mkdirSync(CONTENT_DIR, { recursive: true })
    const posts = fs
      .readdirSync(CONTENT_DIR)
      .filter((f) => f.endsWith('.md'))
      .map((filename) => {
        const raw = fs.readFileSync(path.join(CONTENT_DIR, filename), 'utf8')
        const parsed = parseMarkdownArticle(raw, filename.replace(/\.md$/i, ''))
        return {
          id: parsed.id,
          title: parsed.title,
          category: parsed.category,
          author: parsed.author,
          date: parsed.date,
          featured: parsed.featured,
          hasAudio: Boolean(parsed.audio),
          hasVideo: Boolean(parsed.video),
          file: `src/content/${filename}`,
        }
      })
    console.log(JSON.stringify({ ok: true, count: posts.length, posts }, null, 2))
    return
  }

  const deleteId = getArg('--delete')
  if (deleteId && typeof deleteId === 'string') {
    const slug = slugifyId(deleteId)
    const target = path.join(CONTENT_DIR, `${slug}.md`)
    if (!fs.existsSync(target)) {
      console.error(JSON.stringify({ ok: false, error: `Arquivo não encontrado: ${slug}.md` }))
      process.exit(1)
    }
    fs.unlinkSync(target)
    console.log(JSON.stringify({ ok: true, deleted: slug }))
    return
  }

  let rawJson = null
  const jsonFile = getArg('--json')
  if (jsonFile && typeof jsonFile === 'string') {
    rawJson = fs.readFileSync(path.resolve(process.cwd(), jsonFile), 'utf8')
  } else if (process.argv.includes('--stdin')) {
    rawJson = await readStdin()
  }

  if (!rawJson) {
    console.log(
      'Uso: node scripts/publish.mjs [--list | --schema | --json arquivo.json | --stdin | --delete slug]',
    )
    process.exit(0)
  }

  const payload = JSON.parse(rawJson)
  const normalized = normalizeDraftForPublish(payload)
  if (!normalized.id || !normalized.title) {
    console.error(JSON.stringify({ ok: false, error: 'Campos "title" e/ou "id" são obrigatórios.' }))
    process.exit(1)
  }

  const markdown = serializeMarkdownArticle(normalized)
  fs.mkdirSync(CONTENT_DIR, { recursive: true })
  const filePath = path.join(CONTENT_DIR, `${normalized.id}.md`)
  fs.writeFileSync(filePath, markdown, 'utf8')

  console.log(
    JSON.stringify(
      {
        ok: true,
        id: normalized.id,
        category: normalized.category,
        file: `src/content/${normalized.id}.md`,
        url: `/materia/${normalized.id}/`,
        hashUrl: `/#materia/${normalized.id}`,
      },
      null,
      2,
    ),
  )
}

main().catch((err) => {
  console.error(JSON.stringify({ ok: false, error: err.message }))
  process.exit(1)
})
