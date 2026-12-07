import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useMedia } from '../context/MediaContext.jsx'
import { categories, getArticleById, heroArticle, markdownArticles, publications } from '../data.js'
import {
  ARTICLE_FRONTMATTER_SCHEMA,
  VALID_CATEGORIES,
  blocksToMarkdownBody,
  formatTodayBr,
  normalizeDraftForPublish,
  parseMarkdownArticle,
  parseMarkdownBlocks,
  serializeMarkdownArticle,
  slugifyId,
} from '../utils/markdown.js'
import { parseMediaSource } from '../utils/media.js'
import { assetUrl } from '../utils/assets.js'
import SiteLayout from './SiteLayout.jsx'

const DEFAULT_THUMBS = [
  { name: 'capa-materia.png', url: '/capa-materia.png', kind: 'image' },
  { name: 'Entrevistas.png', url: '/Entrevistas.png', kind: 'image' },
  { name: 'podcasts.png', url: '/podcasts.png', kind: 'image' },
]

const TOKEN_STORAGE_KEY = 'riomundo_editor_token'
const STATIC_AUTH_STORAGE_KEY = 'riomundo_editor_static_auth'
const STATIC_PASSWORD_SALT = '916e9c6748426f7ba47b795d065518c7'
const STATIC_PASSWORD_PBKDF2_HASH =
  '6db10c586d63f9376b5fbf3885450fa59a50f526c890a2703137e8d08817472d'
const STATIC_PASSWORD_ITERATIONS = 100000

async function pbkdf2Hex(password, salt, iterations) {
  const enc = new TextEncoder()
  const keyMaterial = await window.crypto.subtle.importKey(
    'raw',
    enc.encode(password),
    'PBKDF2',
    false,
    ['deriveBits'],
  )
  const bits = await window.crypto.subtle.deriveBits(
    {
      name: 'PBKDF2',
      salt: enc.encode(salt),
      iterations,
      hash: 'SHA-256',
    },
    keyMaterial,
    256,
  )
  return Array.from(new Uint8Array(bits))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('')
}

function createEmptyDraft(preset = 'artigo') {
  const today = formatTodayBr()
  if (preset === 'podcast') {
    return {
      id: '',
      title: '',
      category: 'podcasts',
      kicker: 'Podcast · Cultura',
      badge: '',
      tag: '',
      lead: '',
      quote: '',
      author: 'Redação RioMundo',
      date: today,
      readTime: '',
      format: 'Podcast',
      desk: 'Cultura',
      cover: '/podcasts.png',
      coverAlt: '',
      coverBg: '#dbe3a5',
      caption: 'Episódio RioMundo.',
      featured: false,
      audio: '',
      audioTitle: '',
      audioDuration: '',
      video: '',
      videoTitle: '',
      videoDuration: '',
      body: '## Sobre o episódio\n\nResumo do episódio e principais temas discutidos.\n\n## Destaques\n\n- Primeiro ponto debatido\n- Segundo ponto debatido',
    }
  }
  if (preset === 'video') {
    return {
      id: '',
      title: '',
      category: 'entrevistas',
      kicker: 'Entrevista · Rio',
      badge: '',
      tag: '',
      lead: '',
      quote: '',
      author: 'Redação RioMundo',
      date: today,
      readTime: '',
      format: 'Entrevista',
      desk: 'Rio',
      cover: '/Entrevistas.png',
      coverAlt: '',
      coverBg: '#d7e59e',
      caption: 'Entrevista em vídeo · Estúdio RioMundo.',
      featured: false,
      audio: '',
      audioTitle: '',
      audioDuration: '',
      video: '',
      videoTitle: '',
      videoDuration: '',
      body: '## O ponto de partida\n\nContextualização da entrevista.\n\n> “Frase de destaque do entrevistado.”\n\n## Principais temas\n\nDesenvolvimento da conversa.',
    }
  }
  return {
    id: '',
    title: '',
    category: 'rio',
    kicker: '',
    badge: '',
    tag: '',
    lead: '',
    quote: '',
    author: 'Redação RioMundo',
    date: today,
    readTime: '',
    format: 'Reportagem',
    desk: 'Rio',
    cover: '/capa-materia.png',
    coverAlt: '',
    coverBg: '',
    caption: '',
    featured: false,
    audio: '',
    audioTitle: '',
    audioDuration: '',
    video: '',
    videoTitle: '',
    videoDuration: '',
    body: '## Abertura\n\nEscreva aqui o texto principal da matéria.\n\n> “Citação em destaque.”\n\n## Desenvolvimento\n\nContinue a análise com dados, contexto e fontes.',
  }
}

function articleToDraft(article) {
  return {
    id: article.id || '',
    title: article.title || '',
    category: VALID_CATEGORIES.includes(article.category) ? article.category : 'rio',
    kicker: article.kicker || '',
    badge: article.badge || '',
    tag: article.tag || '',
    lead: article.lead || '',
    quote: article.quote || '',
    author: article.author || 'Redação RioMundo',
    date: article.date || formatTodayBr(),
    readTime: article.readTime || '',
    format: article.format || '',
    desk: article.desk || '',
    cover: article.cover || '',
    coverAlt: article.coverAlt || '',
    coverBg: article.coverBg || '',
    caption: article.caption || '',
    featured: Boolean(article.featured),
    audio: article.audio || '',
    audioTitle: article.audioTitle || '',
    audioDuration: article.audioDuration || '',
    video: article.video || '',
    videoTitle: article.videoTitle || '',
    videoDuration: article.videoDuration || '',
    body:
      typeof article.body === 'string' && article.body.trim()
        ? article.body.trim()
        : blocksToMarkdownBody(article.blocks || []),
  }
}

function fileToBase64(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result || ''))
    reader.onerror = () => reject(new Error('Falha ao ler o arquivo.'))
    reader.readAsDataURL(file)
  })
}

export default function EditorPage({ initialId = null }) {
  const { playAudio, playVideo } = useMedia()
  const bodyRef = useRef(null)

  const [authState, setAuthState] = useState({
    checked: false,
    authenticated: false,
    token: '',
  })
  const [passwordInput, setPasswordInput] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [loginError, setLoginError] = useState('')
  const [loggingIn, setLoggingIn] = useState(false)

  const [preset, setPreset] = useState('artigo')
  const [draft, setDraft] = useState(() => {
    if (initialId) {
      return articleToDraft(getArticleById(initialId))
    }
    return createEmptyDraft('artigo')
  })
  const [idLocked, setIdLocked] = useState(Boolean(initialId))
  const [rightTab, setRightTab] = useState('preview')
  const [searchQuery, setSearchQuery] = useState('')
  const [apiAvailable, setApiAvailable] = useState(false)
  const [diskPosts, setDiskPosts] = useState([])
  const [assets, setAssets] = useState(DEFAULT_THUMBS)
  const [aiInput, setAiInput] = useState('')
  const [busy, setBusy] = useState(false)
  const [status, setStatus] = useState({ type: 'idle', message: '' })

  const draftRef = useRef(draft)
  draftRef.current = draft

  const tokenRef = useRef(authState.token)
  tokenRef.current = authState.token

  const getAuthHeaders = useCallback(
    (extra = {}) => {
      const token = tokenRef.current
      return token ? { ...extra, 'X-Editor-Token': token } : extra
    },
    [],
  )

  const refreshServerState = useCallback(async (overrideToken = null) => {
    const token = overrideToken ?? tokenRef.current
    const headers = token ? { 'X-Editor-Token': token } : {}

    try {
      const statusRes = await fetch('/api/editor/status', { headers })
      if (!statusRes.ok) throw new Error('API indisponível')
      const statusData = await statusRes.json()
      setApiAvailable(Boolean(statusData.ok))

      if (!statusData.authenticated) {
        sessionStorage.removeItem(TOKEN_STORAGE_KEY)
        setAuthState({ checked: true, authenticated: false, token: '' })
        return
      }

      setAuthState({ checked: true, authenticated: true, token })

      const [postsRes, assetsRes] = await Promise.all([
        fetch('/api/editor/posts', { headers }),
        fetch('/api/editor/assets', { headers }),
      ])
      if (postsRes.ok) {
        const postsData = await postsRes.json()
        const parsed = (postsData.posts || []).map((entry) => ({
          ...parseMarkdownArticle(entry.markdown, entry.id),
          updatedAt: entry.updatedAt,
          isMarkdownFile: true,
        }))
        setDiskPosts(parsed)
      }
      if (assetsRes.ok) {
        const assetsData = await assetsRes.json()
        if (Array.isArray(assetsData.assets) && assetsData.assets.length > 0) {
          setAssets(assetsData.assets)
        }
      }
    } catch {
      setApiAvailable(false)
      const staticAuth = sessionStorage.getItem(STATIC_AUTH_STORAGE_KEY) === '1'
      setAuthState({ checked: true, authenticated: staticAuth, token: '' })
    }
  }, [])

  useEffect(() => {
    const savedToken = sessionStorage.getItem(TOKEN_STORAGE_KEY) || ''
    refreshServerState(savedToken)
  }, [refreshServerState])

  const handleLogin = useCallback(
    async (candidatePassword) => {
      const value = typeof candidatePassword === 'string' ? candidatePassword : passwordInput
      if (!value) {
        setLoginError('Digite a senha para entrar.')
        return { ok: false, error: 'Senha vazia.' }
      }

      setLoggingIn(true)
      setLoginError('')
      try {
        const res = await fetch('/api/editor/auth', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ password: value }),
        })
        const contentType = res.headers.get('content-type') || ''
        if (contentType.includes('application/json')) {
          const data = await res.json()
          if (!res.ok || !data.ok) {
            setLoginError(data.error || 'Senha incorreta.')
            return { ok: false, error: data.error || 'Senha incorreta.' }
          }
          sessionStorage.setItem(TOKEN_STORAGE_KEY, data.token)
          setPasswordInput('')
          await refreshServerState(data.token)
          return { ok: true }
        }
        throw new Error('fallback-static')
      } catch {
        // Fallback para build estático sem o servidor dev (PBKDF2-SHA256 com salt)
        try {
          const digest = await pbkdf2Hex(
            value,
            STATIC_PASSWORD_SALT,
            STATIC_PASSWORD_ITERATIONS,
          )
          if (digest !== STATIC_PASSWORD_PBKDF2_HASH) {
            setLoginError('Senha incorreta.')
            return { ok: false, error: 'Senha incorreta.' }
          }
          sessionStorage.setItem(STATIC_AUTH_STORAGE_KEY, '1')
          setPasswordInput('')
          setAuthState({ checked: true, authenticated: true, token: '' })
          return { ok: true }
        } catch {
          setLoginError('Não foi possível validar a senha neste navegador.')
          return { ok: false, error: 'Falha na validação.' }
        }
      } finally {
        setLoggingIn(false)
      }
    },
    [passwordInput, refreshServerState],
  )

  const handleLogout = useCallback(async () => {
    const currentToken = tokenRef.current
    sessionStorage.removeItem(TOKEN_STORAGE_KEY)
    sessionStorage.removeItem(STATIC_AUTH_STORAGE_KEY)
    setAuthState({ checked: true, authenticated: false, token: '' })
    setDiskPosts([])
    setStatus({ type: 'idle', message: '' })
    if (currentToken) {
      fetch('/api/editor/logout', {
        method: 'POST',
        headers: { 'X-Editor-Token': currentToken },
      }).catch(() => {})
    }
  }, [])

  useEffect(() => {
    if (initialId) {
      const target =
        diskPosts.find((p) => p.id === initialId) || getArticleById(initialId)
      if (target) {
        setDraft(articleToDraft(target))
        setIdLocked(true)
      }
    }
  }, [initialId])

  const imageAssets = useMemo(() => {
    const imgs = assets.filter((a) => a.kind === 'image' && a.name !== 'logo1.png')
    return imgs.length > 0 ? imgs : DEFAULT_THUMBS
  }, [assets])

  const allEditablePosts = useMemo(() => {
    const byId = new Map()
    for (const p of diskPosts) {
      byId.set(p.id, { ...p, isMarkdownFile: true })
    }
    for (const md of markdownArticles) {
      if (!byId.has(md.id)) {
        byId.set(md.id, { ...md, isMarkdownFile: true })
      }
    }
    if (heroArticle && !byId.has(heroArticle.id)) {
      byId.set(heroArticle.id, { ...heroArticle, isMarkdownFile: true })
    }
    for (const pub of publications) {
      if (!byId.has(pub.id)) {
        byId.set(pub.id, { ...pub, isMarkdownFile: Boolean(pub.fromMarkdown) })
      }
    }
    return Array.from(byId.values())
  }, [diskPosts])

  const filteredPosts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    if (!q) return allEditablePosts
    return allEditablePosts.filter(
      (item) =>
        (item.title || '').toLowerCase().includes(q) ||
        (item.category || '').toLowerCase().includes(q) ||
        (item.id || '').toLowerCase().includes(q),
    )
  }, [allEditablePosts, searchQuery])

  const normalizedDraft = useMemo(() => normalizeDraftForPublish(draft), [draft])
  const generatedMarkdown = useMemo(
    () => serializeMarkdownArticle(normalizedDraft),
    [normalizedDraft],
  )
  const previewBlocks = useMemo(
    () => parseMarkdownBlocks(draft.body),
    [draft.body],
  )

  const audioInfo = useMemo(
    () => (draft.audio ? parseMediaSource(draft.audio, 'audio') : null),
    [draft.audio],
  )
  const videoInfo = useMemo(
    () => (draft.video ? parseMediaSource(draft.video, 'video') : null),
    [draft.video],
  )

  const isExistingMarkdownFile = useMemo(
    () =>
      Boolean(
        normalizedDraft.id &&
          allEditablePosts.some((p) => p.id === normalizedDraft.id && p.isMarkdownFile),
      ),
    [normalizedDraft.id, allEditablePosts],
  )

  const updateField = useCallback(
    (field, value) => {
      setDraft((prev) => {
        const next = { ...prev, [field]: value }
        if (field === 'title' && !idLocked) {
          next.id = slugifyId(value)
        }
        return next
      })
    },
    [idLocked],
  )

  const handleSelectPreset = useCallback((nextPreset) => {
    setPreset(nextPreset)
    setDraft(createEmptyDraft(nextPreset))
    setIdLocked(false)
    setStatus({
      type: 'info',
      message: `Novo rascunho pronto no modo ${
        nextPreset === 'podcast' ? 'Podcast' : nextPreset === 'video' ? 'Vídeo / Entrevista' : 'Matéria'
      }.`,
    })
  }, [])

  const handleLoadPost = useCallback(
    (id) => {
      const fromDisk = diskPosts.find((p) => p.id === id)
      const source = fromDisk || getArticleById(id)
      if (!source) return false
      const loaded = articleToDraft(source)
      setDraft(loaded)
      setIdLocked(true)
      setPreset(
        loaded.category === 'podcasts'
          ? 'podcast'
          : loaded.category === 'entrevistas'
            ? 'video'
            : 'artigo',
      )
      setStatus({ type: 'info', message: `Editando "${loaded.title}" (${loaded.id}).` })
      return true
    },
    [diskPosts],
  )

  const handleUploadAsset = useCallback(
    async (file, targetField) => {
      if (!file) return
      if (!apiAvailable) {
        const localUrl = URL.createObjectURL(file)
        updateField(targetField, localUrl)
        setStatus({
          type: 'info',
          message: `Arquivo "${file.name}" carregado para pré-visualização.`,
        })
        return
      }

      setBusy(true)
      try {
        const dataBase64 = await fileToBase64(file)
        const res = await fetch('/api/editor/upload', {
          method: 'POST',
          headers: getAuthHeaders({ 'Content-Type': 'application/json' }),
          body: JSON.stringify({ filename: file.name, dataBase64 }),
        })
        const data = await res.json()
        if (!res.ok || !data.ok) {
          throw new Error(data.error || 'Erro ao enviar arquivo.')
        }
        updateField(targetField, data.url)
        await refreshServerState()
        setStatus({
          type: 'success',
          message: 'Arquivo enviado e vinculado à publicação.',
        })
      } catch (err) {
        setStatus({ type: 'error', message: err.message })
      } finally {
        setBusy(false)
      }
    },
    [apiAvailable, refreshServerState, updateField],
  )

  const handlePublish = useCallback(
    async (overrideDraft = null) => {
      const targetDraft = overrideDraft
        ? normalizeDraftForPublish(overrideDraft)
        : normalizeDraftForPublish(draftRef.current)

      if (!targetDraft.title) {
        const msg = 'Preencha o título antes de publicar.'
        setStatus({ type: 'error', message: msg })
        return { ok: false, error: msg }
      }
      if (!targetDraft.id) {
        const msg = 'Preencha o endereço da matéria antes de publicar.'
        setStatus({ type: 'error', message: msg })
        return { ok: false, error: msg }
      }

      const markdown = serializeMarkdownArticle(targetDraft)

      if (!apiAvailable) {
        const blob = new Blob([markdown], { type: 'text/markdown;charset=utf-8' })
        const url = URL.createObjectURL(blob)
        const link = document.createElement('a')
        link.href = url
        link.download = `${targetDraft.id}.md`
        link.click()
        URL.revokeObjectURL(url)
        const msg = `Arquivo "${targetDraft.id}.md" exportado com sucesso.`
        setStatus({ type: 'success', message: msg })
        return { ok: true, id: targetDraft.id, downloaded: true }
      }

      setBusy(true)
      try {
        const res = await fetch('/api/editor/posts', {
          method: 'POST',
          headers: getAuthHeaders({ 'Content-Type': 'application/json' }),
          body: JSON.stringify({ id: targetDraft.id, markdown }),
        })
        const data = await res.json()
        if (!res.ok || !data.ok) {
          throw new Error(data.error || 'Não foi possível salvar a publicação.')
        }
        setIdLocked(true)
        await refreshServerState()
        setStatus({
          type: 'success',
          message: 'Publicação salva! Já está disponível no site.',
        })
        return data
      } catch (err) {
        setStatus({ type: 'error', message: err.message })
        return { ok: false, error: err.message }
      } finally {
        setBusy(false)
      }
    },
    [apiAvailable, refreshServerState],
  )

  const handleDeletePost = useCallback(
    async (idToDelete = null) => {
      const targetId = slugifyId(idToDelete || normalizedDraft.id)
      if (!targetId) return { ok: false, error: 'Nenhum post selecionado.' }
      if (!apiAvailable) {
        setStatus({
          type: 'error',
          message: 'Não foi possível excluir esta publicação no momento.',
        })
        return { ok: false, error: 'Ação indisponível.' }
      }

      setBusy(true)
      try {
        const res = await fetch(`/api/editor/posts/${encodeURIComponent(targetId)}`, {
          method: 'DELETE',
          headers: getAuthHeaders(),
        })
        const data = await res.json()
        if (!res.ok || !data.ok) {
          throw new Error(data.error || 'Erro ao excluir publicação.')
        }
        await refreshServerState()
        setDraft(createEmptyDraft('artigo'))
        setIdLocked(false)
        setStatus({ type: 'success', message: 'Publicação excluída com sucesso.' })
        return data
      } catch (err) {
        setStatus({ type: 'error', message: err.message })
        return { ok: false, error: err.message }
      } finally {
        setBusy(false)
      }
    },
    [apiAvailable, normalizedDraft.id, refreshServerState],
  )

  const handleDownloadMd = () => {
    const filename = `${normalizedDraft.id || 'novo-post'}.md`
    const blob = new Blob([generatedMarkdown], { type: 'text/markdown;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = filename
    link.click()
    URL.revokeObjectURL(url)
    setStatus({ type: 'success', message: `Download iniciado: ${filename}` })
  }

  const handleCopyMd = async () => {
    try {
      await navigator.clipboard.writeText(generatedMarkdown)
      setStatus({ type: 'success', message: 'Texto copiado para a área de transferência.' })
    } catch {
      setStatus({ type: 'error', message: 'Não foi possível copiar automaticamente.' })
    }
  }

  const applyAiPayload = useCallback((rawText) => {
    const trimmed = String(rawText || '').trim()
    if (!trimmed) {
      setStatus({ type: 'error', message: 'Cole um rascunho válido antes de importar.' })
      return { ok: false, error: 'Entrada vazia.' }
    }

    try {
      if (trimmed.startsWith('{')) {
        const parsedJson = JSON.parse(trimmed)
        const basePreset =
          parsedJson.category === 'podcasts'
            ? 'podcast'
            : parsedJson.category === 'entrevistas'
              ? 'video'
              : 'artigo'
        const isDifferentPost = Boolean(
          parsedJson.id && parsedJson.id !== draftRef.current.id,
        )
        setDraft((prev) => {
          const base = isDifferentPost
            ? { ...createEmptyDraft(basePreset), body: '', cover: '', coverBg: '', caption: '', kicker: '' }
            : prev
          const merged = { ...base, ...parsedJson }
          if (!merged.id && merged.title) merged.id = slugifyId(merged.title)
          return merged
        })
        if (parsedJson.id) setIdLocked(true)
        setPreset(basePreset)
        setStatus({ type: 'success', message: 'Rascunho importado com sucesso.' })
        return { ok: true, mode: 'json' }
      }

      const parsedMd = parseMarkdownArticle(trimmed, slugifyId(draftRef.current.id || 'novo-post'))
      const loaded = articleToDraft(parsedMd)
      setDraft(loaded)
      if (loaded.id) setIdLocked(true)
      setStatus({ type: 'success', message: 'Rascunho importado com sucesso.' })
      return { ok: true, mode: 'markdown' }
    } catch {
      const msg = 'Não foi possível ler o rascunho colado. Verifique o formato e tente novamente.'
      setStatus({ type: 'error', message: msg })
      return { ok: false, error: msg }
    }
  }, [])

  const insertSnippet = (before, after = '', placeholder = 'texto') => {
    const el = bodyRef.current
    if (!el) {
      updateField('body', `${draft.body}\n\n${before}${placeholder}${after}`.trim())
      return
    }
    const start = el.selectionStart ?? draft.body.length
    const end = el.selectionEnd ?? draft.body.length
    const selected = draft.body.slice(start, end) || placeholder
    const nextValue =
      draft.body.slice(0, start) + before + selected + after + draft.body.slice(end)
    updateField('body', nextValue)
    window.requestAnimationFrame(() => {
      el.focus()
      const cursorStart = start + before.length
      el.setSelectionRange(cursorStart, cursorStart + selected.length)
    })
  }

  // Ponte programática dedicada para agentes de IA no navegador (window.RioMundoEditor)
  useEffect(() => {
    if (!authState.authenticated) {
      const lockedBridge = {
        version: '1.0',
        locked: true,
        login: (password) => handleLogin(password),
      }
      window.RioMundoEditor = lockedBridge
      return () => {
        if (window.RioMundoEditor === lockedBridge) {
          delete window.RioMundoEditor
        }
      }
    }

    const bridge = {
      version: '1.0',
      locked: false,
      logout: () => handleLogout(),
      getSchema: () => ({
        categories: VALID_CATEGORIES,
        presets: ['artigo', 'podcast', 'video'],
        frontmatter: ARTICLE_FRONTMATTER_SCHEMA,
        availableThumbs: imageAssets.map((a) => a.url),
        devApiConnected: apiAvailable,
      }),
      listPosts: () =>
        allEditablePosts.map((p) => ({
          id: p.id,
          title: p.title,
          category: p.category,
          author: p.author,
          date: p.date,
          isMarkdownFile: Boolean(p.isMarkdownFile),
        })),
      newPost: (mode = 'artigo') => {
        handleSelectPreset(mode)
        return { ok: true, mode }
      },
      loadPost: (id) => ({ ok: handleLoadPost(id), id }),
      getDraft: () => normalizeDraftForPublish(draftRef.current),
      getMarkdown: () => serializeMarkdownArticle(normalizeDraftForPublish(draftRef.current)),
      setDraft: (partial) => {
        if (!partial || typeof partial !== 'object') {
          return { ok: false, error: 'Objeto inválido.' }
        }
        setDraft((prev) => {
          const next = { ...prev, ...partial }
          if (!partial.id && partial.title && !prev.id) {
            next.id = slugifyId(partial.title)
          }
          return next
        })
        if (partial.id) setIdLocked(true)
        return { ok: true }
      },
      importMarkdown: (rawMd) => applyAiPayload(rawMd),
      publish: (optionalDraft) => handlePublish(optionalDraft || null),
      deletePost: (id) => handleDeletePost(id || null),
    }

    window.RioMundoEditor = bridge
    return () => {
      if (window.RioMundoEditor === bridge) {
        delete window.RioMundoEditor
      }
    }
  }, [
    authState.authenticated,
    apiAvailable,
    allEditablePosts,
    imageAssets,
    handleLogin,
    handleLogout,
    handleSelectPreset,
    handleLoadPost,
    applyAiPayload,
    handlePublish,
    handleDeletePost,
  ])

  const handleTestAudio = () => {
    if (!draft.audio) return
    playAudio({
      id: normalizedDraft.id || 'preview-audio',
      title: draft.audioTitle || draft.title || 'Prévia de áudio',
      author: draft.author || 'Redação RioMundo',
      date: draft.date,
      cover: draft.cover || '/podcasts.png',
      coverBg: draft.coverBg || '#dbe3a5',
      returnHref: '#editor',
      src: draft.audio,
      durationLabel: draft.audioDuration || '',
    })
  }

  const handleTestVideo = () => {
    if (!draft.video) return
    playVideo(
      {
        id: normalizedDraft.id || 'preview-video',
        title: draft.videoTitle || draft.title || 'Prévia de vídeo',
        author: draft.author || 'Redação RioMundo',
        date: draft.date,
        cover: draft.cover || '/Entrevistas.png',
        coverBg: draft.coverBg || '#d7e59e',
        returnHref: '#editor',
        src: draft.video,
        durationLabel: draft.videoDuration || '',
      },
      { floating: true },
    )
  }

  if (!authState.authenticated) {
    return (
      <SiteLayout pageClassName="editor-page" activeSlug={null}>
        <section className="studio-login-wrap" id="conteudo" data-ai-surface="riomundo-editor-login">
          <div className="studio-login-card">
            <a className="back-link" href="#top">← Voltar à capa</a>
            <span className="article-kicker">Acesso Restrito · Redação</span>
            <h1 className="studio-login-title">Entrar no editor</h1>
            <p className="studio-login-lead">
              Informe a senha editorial para escrever, editar e publicar matérias, podcasts e vídeos.
            </p>

            <form
              className="studio-login-form"
              onSubmit={(event) => {
                event.preventDefault()
                handleLogin()
              }}
            >
              <div className="studio-field">
                <label htmlFor="editor-password">Senha de acesso</label>
                <div className="studio-password-row">
                  <input
                    id="editor-password"
                    name="password"
                    data-ai-field="password"
                    className="studio-input"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    autoFocus
                    placeholder="Digite a senha"
                    value={passwordInput}
                    onChange={(e) => {
                      setPasswordInput(e.target.value)
                      if (loginError) setLoginError('')
                    }}
                  />
                  <button
                    type="button"
                    className="media-btn"
                    onClick={() => setShowPassword((prev) => !prev)}
                  >
                    {showPassword ? 'Ocultar' : 'Mostrar'}
                  </button>
                </div>
              </div>

              {loginError && (
                <div className="studio-status is-error" role="alert" data-ai-status="error">
                  {loginError}
                </div>
              )}

              <button
                type="submit"
                className="read-button studio-login-submit"
                data-ai-action="login"
                disabled={loggingIn || !authState.checked}
              >
                {loggingIn ? 'Verificando...' : 'Entrar no editor →'}
              </button>
            </form>
          </div>
        </section>
      </SiteLayout>
    )
  }

  return (
    <SiteLayout pageClassName="editor-page" activeSlug={null}>
      <section className="studio" id="conteudo" data-ai-surface="riomundo-editor">
        <header className="studio-header">
          <div className="studio-header-top">
            <div>
              <a className="back-link" href="#top">← Voltar à capa</a>
              <div className="studio-badges">
                <span className="article-kicker">Redação · RioMundo</span>
                <span className={`studio-api-pill${apiAvailable ? ' is-online' : ''}`}>
                  {apiAvailable ? '● Publicação ativa' : '○ Modo de exportação'}
                </span>
              </div>
              <h1 className="studio-title">Editor e Postagem</h1>
            </div>

            <div className="studio-top-actions">
              <button
                type="button"
                className="media-btn"
                data-ai-action="new-post"
                onClick={() => handleSelectPreset(preset)}
              >
                + Nova publicação
              </button>
              <button
                type="button"
                className="media-btn"
                data-ai-action="download"
                onClick={handleDownloadMd}
              >
                Exportar arquivo
              </button>
              {normalizedDraft.id && (
                <a
                  className="media-btn"
                  href={`#materia/${normalizedDraft.id}`}
                  data-ai-action="view-live"
                >
                  Ver matéria ↗
                </a>
              )}
              <button
                type="button"
                className="read-button studio-publish-btn"
                data-ai-action="publish"
                disabled={busy}
                onClick={() => handlePublish()}
              >
                {busy ? 'Salvando...' : apiAvailable ? 'Publicar' : 'Exportar'}
              </button>
              <button
                type="button"
                className="media-btn media-btn-close"
                data-ai-action="logout"
                onClick={handleLogout}
              >
                Sair
              </button>
            </div>
          </div>

          <div className="studio-presets" role="group" aria-label="Tipo de publicação">
            <button
              type="button"
              className={`studio-preset-btn${preset === 'artigo' ? ' is-active' : ''}`}
              data-ai-action="preset-artigo"
              onClick={() => handleSelectPreset('artigo')}
            >
              Matéria / Opinião
            </button>
            <button
              type="button"
              className={`studio-preset-btn${preset === 'podcast' ? ' is-active' : ''}`}
              data-ai-action="preset-podcast"
              onClick={() => handleSelectPreset('podcast')}
            >
              Publicar Podcast (Áudio)
            </button>
            <button
              type="button"
              className={`studio-preset-btn${preset === 'video' ? ' is-active' : ''}`}
              data-ai-action="preset-video"
              onClick={() => handleSelectPreset('video')}
            >
              Publicar Vídeo / Entrevista
            </button>
          </div>

          {status.message && (
            <div
              className={`studio-status is-${status.type}`}
              role="status"
              data-ai-status={status.type}
            >
              {status.message}
            </div>
          )}
        </header>

        <div className="studio-grid">
          {/* Coluna 1: Lista de publicações existentes */}
          <aside className="studio-sidebar" aria-label="Publicações existentes">
            <h2 className="panel-head">Publicações</h2>
            <div className="studio-sidebar-body">
              <input
                type="search"
                className="studio-input"
                placeholder="Filtrar por título ou categoria..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                data-ai-field="search-posts"
                aria-label="Filtrar publicações"
              />
              <ul className="studio-post-list">
                {filteredPosts.map((item) => {
                  const isCurrent = item.id === draft.id
                  return (
                    <li key={item.id}>
                      <button
                        type="button"
                        className={`studio-post-item${isCurrent ? ' is-active' : ''}`}
                        data-ai-post-id={item.id}
                        onClick={() => handleLoadPost(item.id)}
                      >
                        <span className="studio-post-item-top">
                          <span className="studio-post-cat">{item.category}</span>
                          <span className={`studio-post-src${item.isMarkdownFile ? ' is-md' : ''}`}>
                            {item.isMarkdownFile ? 'Editável' : 'Padrão'}
                          </span>
                        </span>
                        <span className="studio-post-title">{item.title}</span>
                        <span className="studio-post-meta">{item.date}</span>
                      </button>
                    </li>
                  )
                })}
              </ul>
            </div>
          </aside>

          {/* Coluna 2: Formulário principal (humano + atributos semânticos para IA) */}
          <div className="studio-form-col">
            <fieldset className="studio-section">
              <legend className="studio-section-title">1. Informações da publicação</legend>

              <div className="studio-field">
                <label htmlFor="ed-title">Título *</label>
                <input
                  id="ed-title"
                  name="title"
                  data-ai-field="title"
                  className="studio-input studio-input-lg"
                  type="text"
                  placeholder="Ex.: Reconstrução do Centro ganha novo cronograma"
                  value={draft.title}
                  onChange={(e) => updateField('title', e.target.value)}
                />
              </div>

              <div className="studio-row-3">
                <div className="studio-field">
                  <label htmlFor="ed-id">Endereço da matéria *</label>
                  <input
                    id="ed-id"
                    name="id"
                    data-ai-field="id"
                    className="studio-input"
                    type="text"
                    placeholder="ex-reconstrucao-do-centro"
                    value={draft.id}
                    onChange={(e) => {
                      setIdLocked(true)
                      updateField('id', slugifyId(e.target.value))
                    }}
                  />
                </div>

                <div className="studio-field">
                  <label htmlFor="ed-category">Categoria *</label>
                  <select
                    id="ed-category"
                    name="category"
                    data-ai-field="category"
                    className="studio-input"
                    value={draft.category}
                    onChange={(e) => updateField('category', e.target.value)}
                  >
                    {categories.map((cat) => (
                      <option key={cat.slug} value={cat.slug}>
                        {cat.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="studio-field">
                  <label htmlFor="ed-date">Data *</label>
                  <input
                    id="ed-date"
                    name="date"
                    data-ai-field="date"
                    className="studio-input"
                    type="text"
                    placeholder="DD/MM/AAAA"
                    value={draft.date}
                    onChange={(e) => updateField('date', e.target.value)}
                  />
                </div>
              </div>

              <div className="studio-row-3">
                <div className="studio-field">
                  <label htmlFor="ed-author">Autor *</label>
                  <input
                    id="ed-author"
                    name="author"
                    data-ai-field="author"
                    className="studio-input"
                    type="text"
                    value={draft.author}
                    onChange={(e) => updateField('author', e.target.value)}
                  />
                </div>

                <div className="studio-field">
                  <label htmlFor="ed-kicker">Etiqueta</label>
                  <input
                    id="ed-kicker"
                    name="kicker"
                    data-ai-field="kicker"
                    className="studio-input"
                    type="text"
                    placeholder="Ex.: Reportagem · Rio"
                    value={draft.kicker}
                    onChange={(e) => updateField('kicker', e.target.value)}
                  />
                </div>

                <div className="studio-field">
                  <label htmlFor="ed-readTime">Tempo / Duração</label>
                  <input
                    id="ed-readTime"
                    name="readTime"
                    data-ai-field="readTime"
                    className="studio-input"
                    type="text"
                    placeholder="Ex.: 6 min de leitura"
                    value={draft.readTime}
                    onChange={(e) => updateField('readTime', e.target.value)}
                  />
                </div>
              </div>

              <div className="studio-field">
                <label htmlFor="ed-lead">Linha fina / Resumo</label>
                <textarea
                  id="ed-lead"
                  name="lead"
                  data-ai-field="lead"
                  className="studio-textarea"
                  rows={2}
                  placeholder="Resumo exibido logo abaixo do título e nas listas do site."
                  value={draft.lead}
                  onChange={(e) => updateField('lead', e.target.value)}
                />
              </div>

              <div className="studio-row-2">
                <div className="studio-field">
                  <label htmlFor="ed-quote">Frase de destaque (capa)</label>
                  <input
                    id="ed-quote"
                    name="quote"
                    data-ai-field="quote"
                    className="studio-input"
                    type="text"
                    placeholder="“Citação curta exibida quando for manchete principal”"
                    value={draft.quote}
                    onChange={(e) => updateField('quote', e.target.value)}
                  />
                </div>

                <label className="studio-checkbox">
                  <input
                    id="ed-featured"
                    name="featured"
                    data-ai-field="featured"
                    type="checkbox"
                    checked={Boolean(draft.featured)}
                    onChange={(e) => updateField('featured', e.target.checked)}
                  />
                  <span>Destacar como manchete principal da capa</span>
                </label>
              </div>
            </fieldset>

            {/* Seletor de Imagem de Capa */}
            <fieldset className="studio-section">
              <legend className="studio-section-title">2. Imagem de capa</legend>

              <div className="thumb-picker" role="group" aria-label="Galeria de capas">
                <button
                  type="button"
                  className={`thumb-option${!draft.cover ? ' is-selected' : ''}`}
                  data-ai-thumb=""
                  onClick={() => {
                    updateField('cover', '')
                    updateField('coverBg', '')
                  }}
                >
                  <span className="thumb-option-svg">✦</span>
                  <span className="thumb-option-label">Capa ilustrada</span>
                </button>

                {imageAssets.map((img) => {
                  const isSelected = draft.cover === img.url
                  return (
                    <button
                      type="button"
                      key={img.url}
                      className={`thumb-option${isSelected ? ' is-selected' : ''}`}
                      data-ai-thumb={img.url}
                      onClick={() => updateField('cover', img.url)}
                    >
                      <img src={assetUrl(img.url)} alt={img.name} loading="lazy" />
                      <span className="thumb-option-label">{img.name}</span>
                    </button>
                  )
                })}

                <label className="thumb-option thumb-upload">
                  <span className="thumb-option-svg">+</span>
                  <span className="thumb-option-label">Enviar imagem</span>
                  <input
                    type="file"
                    accept="image/*"
                    data-ai-action="upload-cover"
                    onChange={(e) => {
                      const file = e.target.files?.[0]
                      if (file) handleUploadAsset(file, 'cover')
                      e.target.value = ''
                    }}
                  />
                </label>
              </div>

              <div className="studio-row-3">
                <div className="studio-field">
                  <label htmlFor="ed-cover">Link da imagem de capa</label>
                  <input
                    id="ed-cover"
                    name="cover"
                    data-ai-field="cover"
                    className="studio-input"
                    type="text"
                    placeholder="Cole o link da imagem ou envie acima"
                    value={draft.cover}
                    onChange={(e) => updateField('cover', e.target.value)}
                  />
                </div>

                <div className="studio-field">
                  <label htmlFor="ed-coverBg">Cor de fundo (opcional)</label>
                  <input
                    id="ed-coverBg"
                    name="coverBg"
                    data-ai-field="coverBg"
                    className="studio-input"
                    type="text"
                    placeholder="#dbe3a5"
                    value={draft.coverBg}
                    onChange={(e) => updateField('coverBg', e.target.value)}
                  />
                </div>

                <div className="studio-field">
                  <label htmlFor="ed-caption">Legenda da capa</label>
                  <input
                    id="ed-caption"
                    name="caption"
                    data-ai-field="caption"
                    className="studio-input"
                    type="text"
                    placeholder="Crédito ou descrição da imagem"
                    value={draft.caption}
                    onChange={(e) => updateField('caption', e.target.value)}
                  />
                </div>
              </div>
            </fieldset>

            {/* Áudio (Podcast) e Vídeo (Entrevista) */}
            <fieldset className="studio-section">
              <legend className="studio-section-title">3. Podcast (Áudio) e Vídeo</legend>

              <div className={`studio-media-box${preset === 'podcast' ? ' is-highlighted' : ''}`}>
                <div className="studio-media-head">
                  <strong>Áudio / Podcast</strong>
                  {audioInfo && <span className="media-pill">{audioInfo.label}</span>}
                </div>

                <div className="studio-row-2">
                  <div className="studio-field">
                    <label htmlFor="ed-audio">Link do Spotify, YouTube ou arquivo de áudio</label>
                    <input
                      id="ed-audio"
                      name="audio"
                      data-ai-field="audio"
                      className="studio-input"
                      type="text"
                      placeholder="Cole o link do Spotify, YouTube ou envie um arquivo abaixo"
                      value={draft.audio}
                      onChange={(e) => updateField('audio', e.target.value)}
                    />
                  </div>
                  <div className="studio-field">
                    <label htmlFor="ed-audioDuration">Duração do áudio</label>
                    <input
                      id="ed-audioDuration"
                      name="audioDuration"
                      data-ai-field="audioDuration"
                      className="studio-input"
                      type="text"
                      placeholder="Ex.: 32:10"
                      value={draft.audioDuration}
                      onChange={(e) => updateField('audioDuration', e.target.value)}
                    />
                  </div>
                </div>

                <div className="studio-media-actions">
                  <input
                    id="ed-audioTitle"
                    name="audioTitle"
                    data-ai-field="audioTitle"
                    className="studio-input"
                    type="text"
                    placeholder="Título exibido no player de áudio (opcional)"
                    value={draft.audioTitle}
                    onChange={(e) => updateField('audioTitle', e.target.value)}
                  />
                  <label className="media-btn studio-upload-btn">
                    Enviar áudio
                    <input
                      type="file"
                      accept="audio/*"
                      data-ai-action="upload-audio"
                      onChange={(e) => {
                        const file = e.target.files?.[0]
                        if (file) handleUploadAsset(file, 'audio')
                        e.target.value = ''
                      }}
                    />
                  </label>
                  <button
                    type="button"
                    className="media-btn"
                    disabled={!draft.audio}
                    onClick={handleTestAudio}
                  >
                    Testar áudio
                  </button>
                </div>
              </div>

              <div className={`studio-media-box${preset === 'video' ? ' is-highlighted' : ''}`}>
                <div className="studio-media-head">
                  <strong>Vídeo / Entrevista</strong>
                  {videoInfo && <span className="media-pill">{videoInfo.label}</span>}
                </div>

                <div className="studio-row-2">
                  <div className="studio-field">
                    <label htmlFor="ed-video">Link do YouTube, Spotify ou arquivo de vídeo</label>
                    <input
                      id="ed-video"
                      name="video"
                      data-ai-field="video"
                      className="studio-input"
                      type="text"
                      placeholder="Cole o link do YouTube, Spotify ou envie um arquivo abaixo"
                      value={draft.video}
                      onChange={(e) => updateField('video', e.target.value)}
                    />
                  </div>
                  <div className="studio-field">
                    <label htmlFor="ed-videoDuration">Duração do vídeo</label>
                    <input
                      id="ed-videoDuration"
                      name="videoDuration"
                      data-ai-field="videoDuration"
                      className="studio-input"
                      type="text"
                      placeholder="Ex.: 18:40"
                      value={draft.videoDuration}
                      onChange={(e) => updateField('videoDuration', e.target.value)}
                    />
                  </div>
                </div>

                <div className="studio-media-actions">
                  <input
                    id="ed-videoTitle"
                    name="videoTitle"
                    data-ai-field="videoTitle"
                    className="studio-input"
                    type="text"
                    placeholder="Título exibido no player de vídeo (opcional)"
                    value={draft.videoTitle}
                    onChange={(e) => updateField('videoTitle', e.target.value)}
                  />
                  <label className="media-btn studio-upload-btn">
                    Enviar vídeo
                    <input
                      type="file"
                      accept="video/*"
                      data-ai-action="upload-video"
                      onChange={(e) => {
                        const file = e.target.files?.[0]
                        if (file) handleUploadAsset(file, 'video')
                        e.target.value = ''
                      }}
                    />
                  </label>
                  <button
                    type="button"
                    className="media-btn"
                    disabled={!draft.video}
                    onClick={handleTestVideo}
                  >
                    Testar vídeo
                  </button>
                </div>
              </div>
            </fieldset>

            {/* Corpo do texto */}
            <fieldset className="studio-section">
              <legend className="studio-section-title">4. Texto da matéria</legend>

              <div className="studio-md-toolbar" role="toolbar" aria-label="Formatação do texto">
                <button type="button" className="media-btn media-btn-sm" onClick={() => insertSnippet('## ', '', 'Subtítulo')}>
                  Subtítulo
                </button>
                <button type="button" className="media-btn media-btn-sm" onClick={() => insertSnippet('### ', '', 'Intertítulo')}>
                  Intertítulo
                </button>
                <button type="button" className="media-btn media-btn-sm" onClick={() => insertSnippet('**', '**', 'negrito')}>
                  Negrito
                </button>
                <button type="button" className="media-btn media-btn-sm" onClick={() => insertSnippet('*', '*', 'itálico')}>
                  Itálico
                </button>
                <button type="button" className="media-btn media-btn-sm" onClick={() => insertSnippet('> “', '”', 'Citação em destaque')}>
                  Citação
                </button>
                <button type="button" className="media-btn media-btn-sm" onClick={() => insertSnippet('- ', '', 'Item da lista')}>
                  Lista
                </button>
                <button type="button" className="media-btn media-btn-sm" onClick={() => insertSnippet('[', '](https://)', 'texto do link')}>
                  Link
                </button>
                <button type="button" className="media-btn media-btn-sm" onClick={() => insertSnippet('::audio[', ']{Áudio complementar}', 'https://open.spotify.com/episode/...')}>
                  + Áudio
                </button>
                <button type="button" className="media-btn media-btn-sm" onClick={() => insertSnippet('::video[', ']{Vídeo complementar}', 'https://www.youtube.com/watch?v=...')}>
                  + Vídeo
                </button>
              </div>

              <textarea
                ref={bodyRef}
                id="ed-body"
                name="body"
                data-ai-field="body"
                className="studio-textarea studio-body-input"
                rows={12}
                placeholder="Escreva o texto da matéria..."
                value={draft.body}
                onChange={(e) => updateField('body', e.target.value)}
              />

              <div className="studio-bottom-bar">
                {isExistingMarkdownFile && apiAvailable && (
                  <button
                    type="button"
                    className="media-btn studio-delete-btn"
                    data-ai-action="delete"
                    disabled={busy}
                    onClick={() => handleDeletePost()}
                  >
                    Excluir publicação
                  </button>
                )}
                <button
                  type="button"
                  className="read-button studio-publish-btn"
                  disabled={busy}
                  onClick={() => handlePublish()}
                >
                  {busy ? 'Publicando...' : apiAvailable ? 'Publicar' : 'Exportar arquivo'}
                </button>
              </div>
            </fieldset>
          </div>

          {/* Coluna 3: Prévia ao vivo / Texto-fonte / Importar */}
          <aside className="studio-preview-col" aria-label="Prévia e importação">
            <div className="studio-tabs" role="tablist">
              <button
                type="button"
                role="tab"
                aria-selected={rightTab === 'preview'}
                className={`studio-tab${rightTab === 'preview' ? ' is-active' : ''}`}
                data-ai-tab="preview"
                onClick={() => setRightTab('preview')}
              >
                Prévia
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={rightTab === 'markdown'}
                className={`studio-tab${rightTab === 'markdown' ? ' is-active' : ''}`}
                data-ai-tab="markdown"
                onClick={() => setRightTab('markdown')}
              >
                Texto-fonte
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={rightTab === 'ai'}
                className={`studio-tab${rightTab === 'ai' ? ' is-active' : ''}`}
                data-ai-tab="ai"
                onClick={() => setRightTab('ai')}
              >
                Importar
              </button>
            </div>

            {rightTab === 'preview' && (
              <div className="studio-preview-body">
                <span className="article-kicker">{normalizedDraft.kicker}</span>
                <h2 className="studio-preview-title">
                  {normalizedDraft.title || 'Título da publicação'}
                </h2>
                {normalizedDraft.lead && (
                  <p className="studio-preview-lead">{normalizedDraft.lead}</p>
                )}
                <p className="article-meta">
                  Por {normalizedDraft.author} · {normalizedDraft.date} · {normalizedDraft.readTime}
                </p>

                <hr className="article-divider" />

                {normalizedDraft.cover && (
                  <div
                    className="studio-preview-cover"
                    style={
                      normalizedDraft.coverBg
                        ? { backgroundColor: normalizedDraft.coverBg }
                        : undefined
                    }
                  >
                    <img src={assetUrl(normalizedDraft.cover)} alt={normalizedDraft.coverAlt} />
                  </div>
                )}

                {(videoInfo || audioInfo) && (
                  <div className="studio-preview-media-badges">
                    {videoInfo && (
                      <span className="media-pill">
                        Vídeo · {videoInfo.label} {normalizedDraft.videoDuration}
                      </span>
                    )}
                    {audioInfo && (
                      <span className="media-pill is-light">
                        Áudio · {audioInfo.label} {normalizedDraft.audioDuration}
                      </span>
                    )}
                  </div>
                )}

                <div className="studio-preview-text">
                  {previewBlocks.map((block, idx) => {
                    if (block.type === 'subhead') {
                      return <h3 key={idx}>{block.text}</h3>
                    }
                    if (block.type === 'pullquote') {
                      return <blockquote key={idx}>{block.text}</blockquote>
                    }
                    if (block.type === 'list') {
                      return (
                        <ul key={idx}>
                          {block.items.map((li, i) => (
                            <li key={i}>{li}</li>
                          ))}
                        </ul>
                      )
                    }
                    if (block.type === 'audio' || block.type === 'video') {
                      return (
                        <p key={idx} className="studio-preview-directive">
                          [{block.type.toUpperCase()}] {block.title || block.src}
                        </p>
                      )
                    }
                    return <p key={idx}>{block.text}</p>
                  })}
                </div>
              </div>
            )}

            {rightTab === 'markdown' && (
              <div className="studio-code-body">
                <div className="studio-code-actions">
                  <span className="media-time">{normalizedDraft.id || 'nova-publicacao'}.md</span>
                  <button type="button" className="media-btn media-btn-sm" onClick={handleCopyMd}>
                    Copiar texto
                  </button>
                </div>
                <pre className="studio-code-pre" data-ai-output="markdown">
                  <code>{generatedMarkdown}</code>
                </pre>
              </div>
            )}

            {rightTab === 'ai' && (
              <div className="studio-ai-body">
                <p className="studio-ai-intro">
                  Cole um rascunho pronto para preencher os campos da publicação automaticamente.
                </p>

                <textarea
                  className="studio-textarea studio-ai-textarea"
                  rows={12}
                  data-ai-field="ai-payload"
                  placeholder="Cole aqui o texto ou os dados da publicação..."
                  value={aiInput}
                  onChange={(e) => setAiInput(e.target.value)}
                />

                <div className="studio-ai-actions">
                  <button
                    type="button"
                    className="media-btn media-btn-primary"
                    data-ai-action="apply-ai-payload"
                    onClick={() => applyAiPayload(aiInput)}
                  >
                    Carregar rascunho
                  </button>
                  <button
                    type="button"
                    className="media-btn"
                    onClick={() =>
                      setAiInput(
                        JSON.stringify(
                          {
                            id: normalizedDraft.id,
                            title: normalizedDraft.title,
                            category: normalizedDraft.category,
                            author: normalizedDraft.author,
                            date: normalizedDraft.date,
                            lead: normalizedDraft.lead,
                            cover: normalizedDraft.cover,
                            audio: normalizedDraft.audio,
                            video: normalizedDraft.video,
                            featured: normalizedDraft.featured,
                            body: normalizedDraft.body,
                          },
                          null,
                          2,
                        ),
                      )
                    }
                  >
                    Copiar campos atuais
                  </button>
                </div>
              </div>
            )}
          </aside>
        </div>
      </section>
    </SiteLayout>
  )
}
